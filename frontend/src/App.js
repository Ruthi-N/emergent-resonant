import { useState, useEffect, useRef, useCallback } from "react";
import "@/App.css";
import axios from "axios";
import { Volume2, VolumeX, SkipForward, Clock } from "lucide-react";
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
  const [hasStartedWriting, setHasStartedWriting] = useState(false);
  const [isIntroPlaying, setIsIntroPlaying] = useState(true);
  
  const audioRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastMessageTimestamp = useRef(0);
  const MESSAGE_COOLDOWN = 20000;
  const sessionStartTime = useRef(Date.now());
  
  // Audio track configuration with all emotion-specific tracks including Vivaldi
  const vibeConfig = {
    default: {
      background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/beq2aaqj_Calm1.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/3v0b6fv1_Vivaldi_%20fast%20calm.mp3"
      ]
    },
    calm: {
      background: "linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/beq2aaqj_Calm1.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/xelmpeta_Calm2.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/3v0b6fv1_Vivaldi_%20fast%20calm.mp3"
      ]
    },
    peaceful: {
      background: "linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/beq2aaqj_Calm1.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/xelmpeta_Calm2.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/3v0b6fv1_Vivaldi_%20fast%20calm.mp3"
      ]
    },
    serene: {
      background: "linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/beq2aaqj_Calm1.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/xelmpeta_Calm2.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/3v0b6fv1_Vivaldi_%20fast%20calm.mp3"
      ]
    },
    anxious: {
      background: "linear-gradient(135deg, #e8dff5 0%, #d4c5e8 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    stressed: {
      background: "linear-gradient(135deg, #fce4ec 0%, #f8bbd0 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    overwhelmed: {
      background: "linear-gradient(135deg, #fce4ec 0%, #f8bbd0 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    nervous: {
      background: "linear-gradient(135deg, #e8dff5 0%, #d4c5e8 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    worried: {
      background: "linear-gradient(135deg, #e8dff5 0%, #d4c5e8 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    sad: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/4lg6s5ta_Sad.mp3",
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/6q0h1cj4_Vivaldi_%20sad.mp3"
      ]
    },
    melancholic: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/4lg6s5ta_Sad.mp3",
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/6q0h1cj4_Vivaldi_%20sad.mp3"
      ]
    },
    down: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/4lg6s5ta_Sad.mp3",
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/6q0h1cj4_Vivaldi_%20sad.mp3"
      ]
    },
    depressed: {
      background: "linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/4lg6s5ta_Sad.mp3",
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/y8cneg5t_Low%20energy.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/6q0h1cj4_Vivaldi_%20sad.mp3"
      ]
    },
    happy: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/f2ls9xka_Vivaldi%20happy.mp3"
      ]
    },
    uplifting: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/f2ls9xka_Vivaldi%20happy.mp3"
      ]
    },
    joyful: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/f2ls9xka_Vivaldi%20happy.mp3"
      ]
    },
    excited: {
      background: "linear-gradient(135deg, #fff9c4 0%, #fff59d 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/f2ls9xka_Vivaldi%20happy.mp3"
      ]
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
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/b1uq7rc7_Uplifting.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/f2ls9xka_Vivaldi%20happy.mp3"
      ]
    },
    content: {
      background: "linear-gradient(135deg, #dcedc8 0%, #c5e1a5 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/beq2aaqj_Calm1.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/3v0b6fv1_Vivaldi_%20fast%20calm.mp3"
      ]
    },
    grateful: {
      background: "linear-gradient(135deg, #dcedc8 0%, #c5e1a5 100%)",
      audioTracks: ["https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/391d4iw5_Hope.mp3"]
    },
    frustrated: {
      background: "linear-gradient(135deg, #ffccbc 0%, #ffab91 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/fc19r9iy_overwhelmed.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/d3ox0zvv_Vivaldi_%20anxious.mp3"
      ]
    },
    uncertain: {
      background: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/cd2esgy2_Vivaldi%20funny%20or%20confused.mp3"
      ]
    },
    confused: {
      background: "linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%)",
      audioTracks: [
        "https://customer-assets.emergentagent.com/job_6f090a65-dba6-441b-b544-b9d91bbe75c4/artifacts/1rjym2j0_Contemplative.mp3",
        "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/cd2esgy2_Vivaldi%20funny%20or%20confused.mp3"
      ]
    }
  };

  // Session timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionDuration(Math.floor((Date.now() - sessionStartTime.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize intro audio on mount
  useEffect(() => {
    if (audioRef.current) {
      const introTrack = "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/7p9uq70t_Intro.mp3";
      audioRef.current.src = introTrack;
      audioRef.current.volume = 0.3;
      audioRef.current.loop = false;
      
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log("Autoplay prevented. User interaction required.", error);
        });
      }
      
      // When intro ends, transition to default calm track
      audioRef.current.onended = () => {
        setIsIntroPlaying(false);
        transitionToDefaultMusic();
      };
    }
  }, []);

  const transitionToDefaultMusic = () => {
    if (!audioRef.current) return;
    
    const defaultTrack = vibeConfig.default.audioTracks[0];
    audioRef.current.src = defaultTrack;
    audioRef.current.loop = true;
    audioRef.current.volume = 0.3;
    audioRef.current.play().catch(e => console.log("Play error:", e));
  };

  // Optimized crossfade with requestAnimationFrame for smoother transitions
  const crossfadeAudio = useCallback((newTrack) => {
    if (!audioRef.current) return;
    
    const oldAudio = audioRef.current;
    const newAudio = new Audio(newTrack);
    newAudio.volume = 0;
    newAudio.loop = true;
    
    newAudio.play().catch(e => console.log("Play error:", e));
    
    const fadeDuration = 800;
    const startTime = performance.now();
    const targetVolume = isMuted ? 0 : 0.3;
    
    const fade = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / fadeDuration, 1);
      
      // Ensure volumes stay within valid range [0, 1]
      const oldVolume = targetVolume * (1 - progress);
      const newVolume = targetVolume * progress;
      
      oldAudio.volume = Math.max(0, Math.min(1, oldVolume));
      newAudio.volume = Math.max(0, Math.min(1, newVolume));
      
      if (progress < 1) {
        requestAnimationFrame(fade);
      } else {
        oldAudio.pause();
        oldAudio.volume = 0;
        audioRef.current = newAudio;
        audioRef.current.volume = targetVolume;
      }
    };
    
    requestAnimationFrame(fade);
  }, [isMuted]);

  const triggerAI = async () => {
    if (!journalText.trim() || journalText.length < 10) return;
    
    setIsAnalyzing(true);
    
    try {
      const response = await axios.post(`${API}/analyze-emotion`, {
        text: journalText,
        session_id: sessionId
      });
      
      const { vibe, message } = response.data;
      
      if (vibe && vibe !== currentVibe) {
        setCurrentVibe(vibe);
        
        const newVibeConfig = vibeConfig[vibe] || vibeConfig.default;
        const tracks = newVibeConfig.audioTracks;
        const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
        crossfadeAudio(randomTrack);
      }
      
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

  const handleTextChange = (e) => {
    const text = e.target.value;
    setJournalText(text);
    
    if (!hasStartedWriting && text.length > 0) {
      setHasStartedWriting(true);
    }
    
    const lastChar = text[text.length - 1];
    if (['.', '?', '!'].includes(lastChar)) {
      triggerAI();
      return;
    }
    
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    
    typingTimerRef.current = setTimeout(() => {
      triggerAI();
    }, 2000);
  };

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

  const skipTrack = () => {
    const currentVibeConfig = vibeConfig[currentVibe] || vibeConfig.default;
    const tracks = currentVibeConfig.audioTracks;
    const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
    crossfadeAudio(randomTrack);
  };

  const handleEndSession = async () => {
    try {
      await axios.post(`${API}/end-session?session_id=${sessionId}`);
      
      const summaryMessage = "Session complete. Take care of yourself.";
      setMicroMessage(summaryMessage);
      setShowMessage(true);
      
      setTimeout(() => {
        setJournalText("");
        setCurrentVibe("default");
        setReflectionCount(0);
        setShowMessage(false);
        setHasStartedWriting(false);
        sessionStartTime.current = Date.now();
        
        // Restart intro music
        if (audioRef.current) {
          const introTrack = "https://customer-assets.emergentagent.com/job_mindful-echo-1/artifacts/7p9uq70t_Intro.mp3";
          audioRef.current.src = introTrack;
          audioRef.current.loop = false;
          audioRef.current.volume = 0.3;
          audioRef.current.play();
          setIsIntroPlaying(true);
          
          audioRef.current.onended = () => {
            setIsIntroPlaying(false);
            transitionToDefaultMusic();
          };
        }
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
        background: currentBackground
      }}
    >
      <audio ref={audioRef} />
      
      {/* Top left - Brand */}
      <div className="brand-section" data-testid="brand-section">
        <svg className="leaf-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22L6.66 19.7C7.14 19.87 7.64 20 8 20C19 20 22 3 22 3C21 5 14 5.25 9 6.25C4 7.25 2 11.5 2 13.5C2 15.5 3.75 17.25 3.75 17.25C7 8 17 8 17 8Z" fill="#81c784"/>
        </svg>
        <span className="brand-text">Resonance</span>
      </div>

      {/* Top right - Controls */}
      <div className="top-controls" data-testid="top-controls">
        <button 
          className="control-icon-btn"
          data-testid="timer-display"
          title={`Session duration: ${formatTime(sessionDuration)}`}
        >
          <Clock size={18} />
          <span className="timer-text">{formatTime(sessionDuration)}</span>
        </button>
        <button
          onClick={skipTrack}
          className="control-icon-btn"
          data-testid="skip-button"
          title="Skip to next track"
        >
          <SkipForward size={18} />
        </button>
        <button
          onClick={toggleMute}
          className="control-icon-btn"
          data-testid="mute-button"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* Main content card */}
      <div className="content-card" data-testid="content-card">
        {!hasStartedWriting ? (
          <div className="welcome-content">
            <h1 className="welcome-title" data-testid="welcome-title">A space for your thoughts</h1>
            <p className="welcome-subtitle" data-testid="welcome-subtitle">Begin writing to start your journey</p>
          </div>
        ) : null}
        
        <textarea
          value={journalText}
          onChange={handleTextChange}
          placeholder={hasStartedWriting ? "" : ""}
          className={`journal-input ${hasStartedWriting ? 'active' : 'initial'}`}
          data-testid="journal-textarea"
          aria-label="Journal entry textarea"
        />
      </div>

      {/* Analyzing indicator */}
      {isAnalyzing && (
        <div className="analyzing-indicator" data-testid="analyzing-indicator">
          <span className="pulse-circle"></span>
          <span className="analyzing-text">Reflecting...</span>
        </div>
      )}

      {/* Micro-message */}
      {showMessage && (
        <div 
          className={`support-message ${showMessage ? 'show' : ''}`}
          data-testid="micro-message"
        >
          {microMessage}
        </div>
      )}

      {/* End session button */}
      <button
        onClick={handleEndSession}
        className="end-session-button"
        data-testid="end-session-button"
      >
        End Session
      </button>
      
      <div className="shortcuts-hint" data-testid="shortcuts-hint">
        <span className="shortcut-item">Ctrl + End</span>
        <span className="shortcut-divider">•</span>
        <span className="shortcut-item">Esc Clear</span>
      </div>
    </div>
  );
}

export default App;