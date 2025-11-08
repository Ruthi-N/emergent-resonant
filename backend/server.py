from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class EmotionAnalysisRequest(BaseModel):
    text: str
    session_id: str

class EmotionAnalysisResponse(BaseModel):
    vibe: str
    message: str
    intensity: Optional[int] = None

class JournalEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    text: str
    vibe: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SessionSummary(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    session_id: str
    total_entries: int
    duration: Optional[float] = None
    emotions_detected: List[str] = []
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# LLM Chat initialization
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')


@api_router.post("/analyze-emotion", response_model=EmotionAnalysisResponse)
async def analyze_emotion(request: EmotionAnalysisRequest):
    """
    Analyze the emotional content of journal text and return vibe + supportive message
    """
    try:
        # Initialize LLM chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=request.session_id,
            system_message="""You are an empathetic emotional intelligence assistant.
Analyze the user's journal text and respond with JSON in this exact format:
{
  "vibe": "calm" | "anxious" | "sad" | "happy" | "stressed" | "peaceful" | "hopeful" | "contemplative" | "overwhelmed" | "grateful" | "frustrated" | "energized" | "melancholic" | "content" | "uncertain",
  "intensity": 1-10,
  "message": "brief supportive message (max 12 words)"
}

Emotion detection guidelines:
- Detect all variations: calm/peaceful/serene, anxious/worried/nervous/stressed, sad/melancholic/down/depressed, happy/joyful/excited/uplifting, hopeful/optimistic, contemplative/reflective/thoughtful
- Consider synonyms and nuanced expressions of emotion
- The message should validate their feelings without trying to fix them
- Be warm, non-judgmental, and supportive
- Return ONLY valid JSON, no additional text"""
        ).with_model("openai", "gpt-4o-mini")
        
        # Create user message
        user_message = UserMessage(text=f"Analyze this journal entry: {request.text}")
        
        # Get AI response
        response_text = await chat.send_message(user_message)
        
        # Parse JSON response
        import json
        try:
            # Try to extract JSON from response
            response_text = response_text.strip()
            if response_text.startswith("```json"):
                response_text = response_text.replace("```json", "").replace("```", "").strip()
            elif response_text.startswith("```"):
                response_text = response_text.replace("```", "").strip()
            
            emotion_data = json.loads(response_text)
            
            # Save journal entry to database
            entry = JournalEntry(
                session_id=request.session_id,
                text=request.text,
                vibe=emotion_data.get('vibe')
            )
            doc = entry.model_dump()
            doc['timestamp'] = doc['timestamp'].isoformat()
            await db.journal_entries.insert_one(doc)
            
            return EmotionAnalysisResponse(
                vibe=emotion_data.get('vibe', 'calm'),
                message=emotion_data.get('message', 'You are doing great. Keep going.'),
                intensity=emotion_data.get('intensity', 5)
            )
        except json.JSONDecodeError:
            # Fallback if JSON parsing fails
            return EmotionAnalysisResponse(
                vibe="calm",
                message="Take a deep breath. You're doing fine.",
                intensity=5
            )
    
    except Exception as e:
        logger.error(f"Error analyzing emotion: {e}")
        # Return a safe fallback
        return EmotionAnalysisResponse(
            vibe="calm",
            message="You're allowed to feel whatever you're feeling.",
            intensity=5
        )


@api_router.post("/end-session")
async def end_session(session_id: str):
    """
    End a journaling session and return summary
    """
    try:
        # Get all entries for this session
        entries = await db.journal_entries.find({"session_id": session_id}).to_list(1000)
        
        # Calculate summary
        emotions_detected = list(set([entry.get('vibe', 'unknown') for entry in entries if entry.get('vibe')]))
        
        # Save session summary
        summary = SessionSummary(
            session_id=session_id,
            total_entries=len(entries),
            emotions_detected=emotions_detected
        )
        doc = summary.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.session_summaries.insert_one(doc)
        
        return {
            "success": True,
            "total_reflections": len(entries),
            "emotions": emotions_detected,
            "message": "Session ended. You've taken time to reflect."
        }
    except Exception as e:
        logger.error(f"Error ending session: {e}")
        return {
            "success": False,
            "message": "Error ending session"
        }


@api_router.get("/")
async def root():
    return {"message": "Resonance API"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()