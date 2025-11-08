import { useState, useEffect, useRef, useCallback } from "react";
import "@/App.css";
import axios from "axios";
import { Volume2, VolumeX, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [journalText, setJournalText] = useState("");
  const [currentVibe, setCurrentVibe] = useState("default");
  const [microMessage, setMicroMessage] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [isMuted, setIsMuted] = useState(false);
  const [reflectionCount, setReflectionCount] = useState(0);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const audioRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastMessageTimestamp = useRef(0);
  const MESSAGE_COOLDOWN = 20000; // 20 seconds
  const sessionStartTime = useRef(Date.now());
  
  // Audio track configuration with user's custom tracks
  const vibeConfig = {
    default: {
      background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    calm: {
      background: "linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    peaceful: {
      background: "linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    anxious: {
      background: "linear-gradient(135deg, #e8dff5 0%, #d4c5e8 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    stressed: {
      background: "linear-gradient(135deg, #fce4ec 0%, #f8bbd0 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    sad: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3"]
    },
    melancholic: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3"]
    },
    happy: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3"]
    },
    uplifting: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3"]
    },
    joyful: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3"]
    },
    hopeful: {
      background: "linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/391d4iw5_Hope.mp3"]
    },
    optimistic: {
      background: "linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/391d4iw5_Hope.mp3"]
    },
    contemplative: {
      background: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    thoughtful: {
      background: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    reflective: {
      background: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    },
    energized: {
      background: "linear-gradient(135deg, #ffecb3 0%, #ffe082 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3"]
    },
    content: {
      background: "linear-gradient(135deg, #dcedc8 0%, #c5e1a5 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3"]
    }
  };

  // Session timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionDuration(Math.floor((Date.now() - sessionStartTime.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize audio on mount - play intro music
  useEffect(() => {
    if (audioRef.current) {
      const defaultTrack = vibeConfig.default.audioTracks[0];
      audioRef.current.src = defaultTrack;
      audioRef.current.volume = 0.3;
      audioRef.current.loop = true;
      
      // Attempt to play intro music
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log("Autoplay prevented. User interaction required.", error);
        });
      }
    }
  }, []);

  // Crossfade function (TFT-style)
  const crossfadeAudio = useCallback((newTrack) => {
    if (!audioRef.current) return;
    
    const oldAudio = audioRef.current;
    const newAudio = new Audio(newTrack);
    newAudio.volume = 0;
    newAudio.loop = true;
    
    // Start playing new track at zero volume
    newAudio.play().catch(e => console.log("Play error:", e));
    
    // Crossfade duration: 1500ms
    const fadeStep = 50;
    const fadeDuration = 1500;
    const steps = fadeDuration / fadeStep;
    const volumeStep = 0.3 / steps;
    
    let currentStep = 0;
    const fadeInterval = setInterval(() => {
      currentStep++;
      
      // Fade out old
      if (oldAudio.volume > 0) {
        oldAudio.volume = Math.max(0, oldAudio.volume - volumeStep);
      }
      
      // Fade in new
      if (newAudio.volume < 0.3) {
        newAudio.volume = Math.min(0.3, newAudio.volume + volumeStep);
      }
      
      if (currentStep >= steps) {
        clearInterval(fadeInterval);
        oldAudio.pause();
        audioRef.current = newAudio;
        
        if (isMuted) {
          newAudio.volume = 0;
        }
      }
    }, fadeStep);
  }, [isMuted]);

  // Trigger AI analysis
  const triggerAI = async () => {
    if (!journalText.trim() || journalText.length < 10) return;
    
    setIsAnalyzing(true);
    
    try {
      const response = await axios.post(`${API}/analyze-emotion`, {
        text: journalText,
        session_id: sessionId
      });
      
      const { vibe, message } = response.data;
      
      // Update vibe and background
      if (vibe && vibe !== currentVibe) {
        setCurrentVibe(vibe);
        
        // Get new track and crossfade
        const newVibeConfig = vibeConfig[vibe] || vibeConfig.default;
        const newTrack = newVibeConfig.audioTracks[0];
        crossfadeAudio(newTrack);
      }
      
      // Show micro-message (rate limited)
      if (Date.now() - lastMessageTimestamp.current > MESSAGE_COOLDOWN) {
        setMicroMessage(message);
        setShowMessage(true);
        lastMessageTimestamp.current = Date.now();
        setReflectionCount(prev => prev + 1);
        
        setTimeout(() => {
          setShowMessage(false);
        }, 6000);
      }
    } catch (error) {
      console.error("Error analyzing emotion:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle text change
  const handleTextChange = (e) => {
    const text = e.target.value;
    setJournalText(text);
    
    // Check for punctuation trigger
    const lastChar = text[text.length - 1];
    if (['.', '?', '!'].includes(lastChar)) {
      triggerAI();
      return;
    }
    
    // 2-second pause trigger
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    
    typingTimerRef.current = setTimeout(() => {
      triggerAI();
    }, 2000);
  };

  // Toggle mute
  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = 0.3;
      } else {
        audioRef.current.volume = 0;
      }
      setIsMuted(!isMuted);
    }
  };

  // Skip track (shuffle within current vibe)
  const skipTrack = () => {
    const currentVibeConfig = vibeConfig[currentVibe] || vibeConfig.default;
    const tracks = currentVibeConfig.audioTracks;
    const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
    crossfadeAudio(randomTrack);
  };

  // End session
  const handleEndSession = async () => {
    try {
      await axios.post(`${API}/end-session?session_id=${sessionId}`);
      
      // Show session summary
      const summaryMessage = `Session complete! You reflected ${reflectionCount} time${reflectionCount !== 1 ? 's' : ''}.`;
      setMicroMessage(summaryMessage);
      setShowMessage(true);
      
      setTimeout(() => {
        // Reset for new session
        setJournalText("");
        setCurrentVibe("default");
        setReflectionCount(0);
        setShowMessage(false);
        sessionStartTime.current = Date.now();
      }, 4000);
    } catch (error) {
      console.error("Error ending session:", error);
    }
  };

  const currentBackground = (vibeConfig[currentVibe] || vibeConfig.default).background;

  return (
    <div 
      className="app-container" 
      style={{ 
        background: currentBackground,
        transition: 'background 1.8s ease-in-out'
      }}
    >
      <audio ref={audioRef} />
      
      {/* Header with app name and timer */}
      <div className="app-header" data-testid="app-header">
        <h1 className="app-title" data-testid="app-title">Resonance</h1>
        <div className="session-timer" data-testid="session-timer">{formatTime(sessionDuration)}</div>
      </div>

      {/* Audio controls */}
      <div className="audio-controls" data-testid="audio-controls">
        <Button
          onClick={toggleMute}
          variant="ghost"
          size="icon"
          className="control-btn"
          data-testid="mute-button"
        >
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </Button>
        <Button
          onClick={skipTrack}
          variant="ghost"
          size="icon"
          className="control-btn"
          data-testid="skip-button"
        >
          <SkipForward size={20} />
        </Button>
      </div>

      {/* Main journal area */}
      <div className="journal-container" data-testid="journal-container">
        <textarea
          value={journalText}
          onChange={handleTextChange}
          placeholder="Begin writing... let your thoughts flow."
          className="journal-textarea"
          data-testid="journal-textarea"
          aria-label="Journal entry textarea"
        />
      </div>

      {/* Analyzing indicator */}
      {isAnalyzing && (
        <div className="analyzing-pulse" data-testid="analyzing-indicator">
          <span className="pulse-dot"></span>
          <span className="pulse-text">Reflecting...</span>
        </div>
      )}

      {/* Micro-message */}
      {showMessage && (
        <div 
          className={`micro-message ${showMessage ? 'fade-in' : 'fade-out'}`}
          data-testid="micro-message"
        >
          {microMessage}
        </div>
      )}

      {/* End session button */}
      <Button
        onClick={handleEndSession}
        className="end-session-btn"
        data-testid="end-session-button"
      >
        End Session
      </Button>
    </div>
  );
}

export default App;