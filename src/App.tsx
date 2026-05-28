import React, { useState, useEffect, useRef } from "react";
import { Scene, AudioTrack } from "./types";
import SidebarGenerator from "./components/SidebarGenerator";
import VideoPlayer from "./components/VideoPlayer";
import Timeline from "./components/Timeline";
import MediaLibrary from "./components/MediaLibrary";
import VideoExporter from "./components/VideoExporter";
import { Sparkles, Video, Settings, FolderClosed, Music, Layers, AlertCircle } from "lucide-react";

// Pre-seeded high quality royalty-free background soundtrack loops
const MUSIC_TRACKS: AudioTrack[] = [
  { id: "energetic", name: "🔋 Synth Neon Groove", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", volume: 0.3, loop: true },
  { id: "lofi", name: "🍵 Chill Study Rain", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", volume: 0.3, loop: true },
  { id: "cinematic", name: "🎻 Epic Cinematic Brass", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3", volume: 0.3, loop: true },
  { id: "cyberpunk", name: "👾 Synthwave Future Noir", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", volume: 0.3, loop: true },
];

// Helper to convert Raw PCM signed 16-bit audio into playable WAV format
function encodeWAV(pcmBuffer: ArrayBuffer, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + pcmBuffer.byteLength);
  const view = new DataView(buffer);
  
  // Write WAV RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmBuffer.byteLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // Integer PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // 16-bit mono = 2 bytes/sample
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmBuffer.byteLength, true);
  
  // Append binary PCM samples
  const pcmBytes = new Uint8Array(pcmBuffer);
  const wavBytes = new Uint8Array(buffer, 44);
  wavBytes.set(pcmBytes);
  
  return buffer;
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export default function App() {
  // Main states
  const [projectTitle, setProjectTitle] = useState("Il Segreto della Lucidità");
  const [scenes, setScenes] = useState<Scene[]>([
    {
      id: 1,
      duration: 4.5,
      textOverlay: "LA MENTE È COME L'ACQUA",
      backgroundPrompt: "A serene minimalist zen garden at dawn, portrait 9:16 background, high detail cinematic",
      backgroundImageUrl: "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=400&h=700&q=80",
      voiceScript: "La mente è come l'acqua. Quando è agitata, è difficile vedere. Ma se le permetti di calmarsi, la risposta diventa chiara.",
      textColor: "#FFFFFF",
      animation: "bounce",
      transition: "fade",
      textX: 50,
      textY: 65,
      fontSize: 28,
    },
    {
      id: 2,
      duration: 5.0,
      textOverlay: "SORGENTE DI FORZA INTERIORE",
      backgroundPrompt: "Dramatic misty mountain peak at sunrise, atmospheric and epic landscape theme portrait",
      backgroundImageUrl: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=400&h=700&q=80",
      voiceScript: "Nel profondo di te risiede una riserva di determinazione infinita. Ogni ostacolo è solo carburante per la tua crescita.",
      textColor: "#FACC15",
      animation: "pulse",
      transition: "zoom",
      textX: 50,
      textY: 65,
      fontSize: 28,
    },
    {
      id: 3,
      duration: 4.5,
      textOverlay: "RESPIRA E AGISCI ORA",
      backgroundPrompt: "Mystical starry cosmos space with glowing nebula dust background portrait",
      backgroundImageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&h=700&q=80",
      voiceScript: "Fai un respiro profondo. Rilascia ogni dubbio. Il momento di brillare è adesso.",
      textColor: "#38BDF8",
      animation: "typewriter",
      transition: "fade",
      textX: 50,
      textY: 65,
      fontSize: 28,
    },
  ]);

  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState("normal");
  const [selectedFont, setSelectedFont] = useState("Space Grotesk");
  const [isLibraryLoading, setIsLibraryLoading] = useState(false);
  const [isTtsLoading, setIsTtsLoading] = useState(false);

  // Audio elements references
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const voiceMusicRef = useRef<HTMLAudioElement | null>(null);
  const [selectedMusicId, setSelectedMusicId] = useState("lofi");
  const [musicVolume, setMusicVolume] = useState(0.25);

  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const activeScene = scenes[activeSceneIndex] || null;

  // Sync Soundtrack playing and volume
  useEffect(() => {
    if (bgMusicRef.current) {
      bgMusicRef.current.volume = musicVolume;
      if (isPlaying) {
        bgMusicRef.current.play().catch(() => {});
      } else {
        bgMusicRef.current.pause();
      }
    }
  }, [isPlaying, musicVolume]);

  // Sync Soundtrack Source changes
  useEffect(() => {
    const track = MUSIC_TRACKS.find((t) => t.id === selectedMusicId);
    if (track && bgMusicRef.current) {
      const wasPlaying = isPlaying;
      bgMusicRef.current.src = track.url;
      if (wasPlaying) {
        bgMusicRef.current.play().catch(() => {});
      }
    }
  }, [selectedMusicId]);

  // Playback ticking loop interval
  useEffect(() => {
    let intervalId: any;
    if (isPlaying) {
      const TICK_INTERVAL = 100; // tick every 100ms
      intervalId = setInterval(() => {
        setCurrentTime((prev) => {
          const nextTime = prev + TICK_INTERVAL / 1000;
          if (nextTime >= totalDuration) {
            setIsPlaying(false);
            if (bgMusicRef.current) bgMusicRef.current.pause();
            return 0; // Reset playhead
          }
          return nextTime;
        });
      }, TICK_INTERVAL);
    }
    return () => clearInterval(intervalId);
  }, [isPlaying, totalDuration]);

  // Map currentTime to activeSceneIndex
  useEffect(() => {
    let acc = 0;
    let targetIdx = 0;
    for (let i = 0; i < scenes.length; i++) {
      if (currentTime >= acc && currentTime < acc + scenes[i].duration) {
        targetIdx = i;
        break;
      }
      acc += scenes[i].duration;
      if (i === scenes.length - 1 && currentTime >= acc) {
        targetIdx = i;
      }
    }

    if (targetIdx !== activeSceneIndex && scenes[targetIdx]) {
      setActiveSceneIndex(targetIdx);

      // Auto play matching TTS Voice audio if playing and exists
      if (isPlaying && scenes[targetIdx]?.voiceAudioUrl) {
        if (voiceMusicRef.current) {
          voiceMusicRef.current.src = scenes[targetIdx].voiceAudioUrl!;
          voiceMusicRef.current.volume = 1.0;
          voiceMusicRef.current.play().catch(() => {});
        }
      }
    }
  }, [currentTime, scenes, isPlaying, activeSceneIndex]);

  // Handle Play toggle
  const handlePlayToggle = () => {
    setIsPlaying((prev) => !prev);
  };

  // Handle Playhead resets
  const handleReset = () => {
    setCurrentTime(0);
    setIsPlaying(false);
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
      bgMusicRef.current.currentTime = 0;
    }
  };

  // Handles timelines clicking/scrubbing
  const handleTimeChange = (time: number) => {
    setCurrentTime(time);
  };

  // Auto generated script applicator from uploader/prompter side-panel
  const handleScriptGenerated = (title: string, mood: string, generatedScenes: Scene[]) => {
    setProjectTitle(title);
    setScenes(generatedScenes);
    setActiveSceneIndex(0);
    setCurrentTime(0);
    setIsPlaying(false);

    // Auto map theme soundtrack based on recommended model music mood
    const matchingTrack = MUSIC_TRACKS.find(t => t.id === mood.toLowerCase()) || MUSIC_TRACKS[1];
    setSelectedMusicId(matchingTrack.id);
  };

  // Modifies active text position coordinates via dragging within bounds
  const handleUpdateSceneTextPosition = (x: number, y: number) => {
    setScenes((prev) =>
      prev.map((s, idx) => {
        if (idx === activeSceneIndex) {
          return { ...s, textX: x, textY: y };
        }
        return s;
      })
    );
  };

  // Text direct typing modification
  const handleUpdateSceneText = (text: string) => {
    setScenes((prev) =>
      prev.map((s, idx) => {
        if (idx === activeSceneIndex) {
          return { ...s, textOverlay: text };
        }
        return s;
      })
    );
  };

  // Background asset updating callback
  const handleUpdateSceneBackground = (url: string, prompt: string) => {
    setScenes((prev) =>
      prev.map((s, idx) => {
        if (idx === activeSceneIndex) {
          return { ...s, backgroundImageUrl: url, backgroundPrompt: prompt };
        }
        return s;
      })
    );
  };

  const handleUpdateSceneEffects = (sfxId?: string, vfxId?: string) => {
    setScenes((prev) =>
      prev.map((s, idx) => {
        if (idx === activeSceneIndex) {
          return { ...s, sfxId: sfxId, vfxId: vfxId };
        }
        return s;
      })
    );
  };

  // Synth TTS voice synthesize with WAV translation
  const handleGenerateTts = async (text: string, voiceName: string) => {
    setIsTtsLoading(true);
    try {
      const resp = await fetch("/api/generate-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName }),
      });

      if (!resp.ok) throw new Error("Errore durante la sintesi vocale");
      const data = await resp.json();

      if (data.base64Audio) {
        const binaryString = atob(data.base64Audio);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const wavBuffer = encodeWAV(bytes.buffer, 24000);
        const blob = new Blob([wavBuffer], { type: "audio/wav" });
        const blobUrl = URL.createObjectURL(blob);

        setScenes((prev) =>
          prev.map((s, idx) => {
            if (idx === activeSceneIndex) {
              return {
                ...s,
                voiceAudioUrl: blobUrl,
                voiceBase64: data.base64Audio,
                voiceVoiceName: voiceName as any,
              };
            }
            return s;
          })
        );
      }
    } catch (err: any) {
      console.error(err);
      alert("Sintesi fallita: " + err.message);
    } finally {
      setIsTtsLoading(false);
    }
  };

  // Direct editing sliders inputs
  const handleUpdateSceneDuration = (index: number, dur: number) => {
    setScenes((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, duration: dur } : s))
    );
  };

  const handleDeleteScene = (index: number) => {
    if (scenes.length <= 1) return;
    setScenes((prev) => prev.filter((_, idx) => idx !== index));
    setActiveSceneIndex(0);
    setCurrentTime(0);
  };

  const handleDuplicateScene = (index: number) => {
    const sToClone = scenes[index];
    if (!sToClone) return;
    const newId = Math.max(...scenes.map((s) => s.id)) + 1;
    const cloned: Scene = {
      ...sToClone,
      id: newId,
    };
    const clonedArray = [...scenes];
    clonedArray.splice(index + 1, 0, cloned);
    setScenes(clonedArray);
  };

  const handleAddScene = () => {
    if (totalDuration >= 39) return;
    const newId = Math.max(...scenes.map((s) => s.id)) + 1;
    const newScene: Scene = {
      id: newId,
      duration: 3.5,
      textOverlay: "Immagina e Innova",
      backgroundPrompt: "A cozy studio neon aesthetic wallpaper portrait",
      backgroundImageUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&h=700&q=80",
      voiceScript: "Ricorda di creare e innovare costantemente.",
      textColor: "#e11d48",
      animation: "fade-in",
      transition: "fade",
      textX: 50,
      textY: 65,
      fontSize: 28,
    };
    setScenes([...scenes, newScene]);
    setActiveSceneIndex(scenes.length);
  };

  return (
    <div className="flex flex-col h-screen text-zinc-100 bg-zinc-950 font-sans overflow-hidden" id="shorts-maker-workbench">
      {/* Hidden audio element drivers */}
      <audio ref={bgMusicRef} loop className="hidden" />
      <audio ref={voiceMusicRef} className="hidden" />

      {/* Primary Studio Header Panel */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-6 py-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-red-650 flex items-center justify-center -space-x-0.5 shadow-md">
            <Video className="w-4 h-4 text-white font-black" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-wide">ShortsLab AI</h1>
              <span className="text-[9px] bg-zinc-800 text-zinc-400 border border-zinc-700 px-2 py-0.5 rounded font-mono font-medium">v1.2</span>
            </div>
            <p className="text-[10px] text-zinc-400 tracking-tight">Progetto Attivo: <span className="text-zinc-300 italic font-mono font-semibold">{projectTitle}</span></p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs bg-zinc-900/80 px-3 py-1.5 rounded border border-zinc-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-zinc-500 font-mono text-[10px]">Gemini 3.5-Flash Online</span>
        </div>
      </header>

      {/* Main Sandbox Section */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Unit A: Left Sidebar Input panel */}
        <div className="w-80 border-r border-zinc-800 bg-zinc-900/30 shrink-0 h-full flex flex-col">
          <SidebarGenerator
            onScriptGenerated={handleScriptGenerated}
            isLoading={isLibraryLoading}
            setIsLoading={setIsLibraryLoading}
          />
        </div>

        {/* Unit B: Center Viewport Video Canvas */}
        <div className="flex-1 flex flex-col min-w-0 bg-zinc-950">
          <VideoPlayer
            scenes={scenes}
            activeSceneIndex={activeSceneIndex}
            currentTime={currentTime}
            isPlaying={isPlaying}
            onPlayToggle={handlePlayToggle}
            onReset={handleReset}
            onTimeChange={handleTimeChange}
            onUpdateSceneTextPosition={handleUpdateSceneTextPosition}
            selectedFilter={selectedFilter}
            selectedFont={selectedFont}
            onUpdateSceneText={handleUpdateSceneText}
          />
        </div>

        {/* Unit C: Right Sidebar Media tabs and Exporter */}
        <div className="w-88 border-l border-zinc-800 bg-zinc-900/30 shrink-0 h-full flex flex-col justify-between">
          <div className="flex-1 overflow-y-auto w-full">
            <MediaLibrary
              activeScene={activeScene}
              onUpdateSceneBackground={handleUpdateSceneBackground}
              onGenerateTts={handleGenerateTts}
              isTtsLoading={isTtsLoading}
              onUpdateFilter={setSelectedFilter}
              selectedFilter={selectedFilter}
              onUpdateFont={setSelectedFont}
              selectedFont={selectedFont}
              onUpdateTransition={(tr) => {
                setScenes(prev => prev.map((s, idx) => idx === activeSceneIndex ? { ...s, transition: tr } : s));
              }}
              onUpdateAnimation={(an) => {
                setScenes(prev => prev.map((s, idx) => idx === activeSceneIndex ? { ...s, animation: an } : s));
              }}
              onUpdateSceneEffects={handleUpdateSceneEffects}
              musicTracks={MUSIC_TRACKS}
              selectedMusicId={selectedMusicId}
              onSelectMusic={setSelectedMusicId}
              onUpdateMusicVolume={setMusicVolume}
            />
          </div>
          
          <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 shrink-0 w-full">
            <VideoExporter
              scenes={scenes}
              selectedFilter={selectedFilter}
              selectedFont={selectedFont}
              musicTracks={MUSIC_TRACKS}
              selectedMusicId={selectedMusicId}
              musicVolume={musicVolume}
            />
          </div>
        </div>
      </div>

      {/* Bottom Track Timeline Section */}
      <Timeline
        scenes={scenes}
        activeSceneIndex={activeSceneIndex}
        currentTime={currentTime}
        onSceneSelect={(idx) => {
          // Set cumulative times coordinate to jump directly to target scene start
          const targetStart = scenes.slice(0, idx).reduce((sum, s) => sum + s.duration, 0);
          setCurrentTime(targetStart);
        }}
        onUpdateSceneDuration={handleUpdateSceneDuration}
        onDeleteScene={handleDeleteScene}
        onDuplicateScene={handleDuplicateScene}
        onAddScene={handleAddScene}
      />
    </div>
  );
}
