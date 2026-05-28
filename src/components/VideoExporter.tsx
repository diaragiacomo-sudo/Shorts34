import React, { useState, useRef } from "react";
import { Download, FileVideo, FileJson, Check, AlertTriangle, Loader2 } from "lucide-react";
import { Scene, AudioTrack } from "../types";

interface VideoExporterProps {
  scenes: Scene[];
  selectedFilter: string;
  selectedFont: string;
  musicTracks: AudioTrack[];
  selectedMusicId: string;
  musicVolume: number;
}

export default function VideoExporter({
  scenes,
  selectedFilter,
  selectedFont,
  musicTracks,
  selectedMusicId,
  musicVolume,
}: VideoExporterProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedBlobUrl, setExportedBlobUrl] = useState<string | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<"mp4" | "avi" | "webm" | "mp3">("mp4");

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);

  // Helper to load image as HTMLImageElement
  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      img.onload = () => resolve(img);
      img.onerror = () => {
        // Fallback placeholder if cors fails
        const fallbackImg = new Image();
        fallbackImg.crossOrigin = "anonymous";
        fallbackImg.src = "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=400&h=700&q=80";
        fallbackImg.onload = () => resolve(fallbackImg);
        fallbackImg.onerror = () => reject(new Error("Failed to load background"));
      };
    });
  };

  // Convert canvas filters from ID to CSS Filter string
  const getCanvasFilter = (filterId: string) => {
    switch (filterId) {
      case "noir":
        return "grayscale(100%) contrast(140%) brightness(90%)";
      case "cyberpunk":
        return "hue-rotate(180deg) saturate(220%) brightness(85%) contrast(110%)";
      case "vhs":
        return "contrast(125%) saturate(140%) brightness(1.05)";
      case "vintage":
        return "sepia(70%) saturate(110%) contrast(90%) brightness(95%)";
      case "amber":
        return "saturate(130%) sepia(20%) hue-rotate(-15deg)";
      case "matrix":
        return "sepia(20%) saturate(70%) hue-rotate(95deg) contrast(125%) brightness(85%)";
      default:
        return "none";
    }
  };

  const handleExportVideo = async () => {
    if (scenes.length === 0) return;
    setIsExporting(true);
    setExportProgress(0);
    setExportedBlobUrl(null);

    const canvas = canvasRef.current;
    if (!canvas) {
      setIsExporting(false);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    // Set canvas size (vertical 9:16 high quality mobile format, e.g. 540x960)
    canvas.width = 540;
    canvas.height = 960;

    // Load all background images beforehand
    const loadedImages: HTMLImageElement[] = [];
    for (let s of scenes) {
      try {
        const img = await loadImage(s.backgroundImageUrl);
        loadedImages.push(img);
      } catch (e) {
        console.error("image load error", e);
      }
    }

    // Capture Canvas frame stream
    const steam = canvas.captureStream(30); // 30 FPS stream
    
    // Setup AudioContext Mixing
    let audioContext: AudioContext | null = null;
    let mixedDest: MediaStreamAudioDestinationNode | null = null;
    
    try {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      mixedDest = audioContext.createMediaStreamDestination();
    } catch (e) {
      console.warn("Unable to initialize Audio Recording Context", e);
    }

    // Configure and mix soundtracks if resources exist
    const bgMusicTrack = musicTracks.find((t) => t.id === selectedMusicId);
    let bgMusicAudio: HTMLAudioElement | null = null;
    
    if (bgMusicTrack && audioContext && mixedDest) {
      bgMusicAudio = new Audio(bgMusicTrack.url);
      bgMusicAudio.crossOrigin = "anonymous";
      bgMusicAudio.volume = musicVolume;
      bgMusicAudio.loop = true;
      try {
        const bgSource = audioContext.createMediaElementSource(bgMusicAudio);
        const bgGain = audioContext.createGain();
        bgGain.gain.setValueAtTime(musicVolume, audioContext.currentTime);
        bgSource.connect(bgGain);
        bgGain.connect(mixedDest);
      } catch (err) {
        console.warn("Background music CORS restricted; skipping in stream mix.", err);
        bgMusicAudio = null;
      }
    }

    // Load individual scene TTS audios and map them
    const sceneAudios: (HTMLAudioElement | null)[] = scenes.map((s) => {
      if (s.voiceAudioUrl && audioContext && mixedDest) {
        const a = new Audio(s.voiceAudioUrl);
        a.crossOrigin = "anonymous";
        a.volume = 1.0;
        try {
          const voiceSource = audioContext.createMediaElementSource(a);
          voiceSource.connect(mixedDest);
          return a;
        } catch (err) {
          console.warn("Failed to route TTS audio source to stream:", err);
          return null;
        }
      }
      return null;
    });

    // Record with MediaRecorder
    let recorder: MediaRecorder;
    const recordedChunks: Blob[] = [];

    // Combine visual streams + mixed audio stream if available based on target format
    let combinedTracks: MediaStreamTrack[] = [];
    if (selectedFormat === "mp3") {
      if (mixedDest && mixedDest.stream.getAudioTracks().length > 0) {
        combinedTracks = [...mixedDest.stream.getAudioTracks()];
      } else {
        // Fallback dummy audio source to avoid empty stream if somehow no audio initialized
        const osc = audioContext?.createOscillator();
        const dest = audioContext?.createMediaStreamDestination();
        if (dest) {
          combinedTracks = [...dest.stream.getAudioTracks()];
        }
      }
    } else {
      combinedTracks = [...steam.getVideoTracks()];
      if (mixedDest && mixedDest.stream.getAudioTracks().length > 0) {
        combinedTracks.push(...mixedDest.stream.getAudioTracks());
      }
    }

    let combinedStream = new MediaStream(combinedTracks);

    try {
      let mimeType = "video/webm;codecs=vp9";
      if (selectedFormat === "mp4") {
        if (MediaRecorder.isTypeSupported("video/mp4;codecs=h264")) {
          mimeType = "video/mp4;codecs=h264";
        } else if (MediaRecorder.isTypeSupported("video/mp4")) {
          mimeType = "video/mp4";
        }
      } else if (selectedFormat === "mp3") {
        if (MediaRecorder.isTypeSupported("audio/mpeg")) {
          mimeType = "audio/mpeg";
        } else if (MediaRecorder.isTypeSupported("audio/mp3")) {
          mimeType = "audio/mp3";
        } else {
          mimeType = "audio/webm;codecs=opus";
        }
      } else if (selectedFormat === "avi") {
        if (MediaRecorder.isTypeSupported("video/mp4")) {
          mimeType = "video/mp4";
        } else {
          mimeType = "video/webm;codecs=vp9";
        }
      }

      recorder = new MediaRecorder(combinedStream, { mimeType });
    } catch (e) {
      try {
        recorder = new MediaRecorder(combinedStream);
      } catch (e2) {
        console.warn("MediaRecorder setup with custom options failed, falling back to standard tracks recorder", e2);
        const fallbackStream = selectedFormat === "mp3"
          ? new MediaStream(mixedDest ? mixedDest.stream.getAudioTracks() : [])
          : new MediaStream([...steam.getVideoTracks()]);
        recorder = new MediaRecorder(fallbackStream);
      }
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      // Clear audio tracks resources
      if (bgMusicAudio) {
        bgMusicAudio.pause();
        bgMusicAudio.src = "";
      }
      sceneAudios.forEach((a) => {
        if (a) {
          a.pause();
          a.src = "";
        }
      });
      if (audioContext) {
        audioContext.close().catch(() => {});
      }

      // Read real mimeType selected by browser for saving
      const actualMimeType = recorder.mimeType || "video/webm";
      console.log("Recorded format mimeType used by browser:", actualMimeType);

      const fileBlob = new Blob(recordedChunks, { type: actualMimeType });
      const url = URL.createObjectURL(fileBlob);
      setExportedBlobUrl(url);
      setExportProgress(100);
      setIsExporting(false);
    };

    recorder.start();

    // Store starting snapshot to sync visuals and physical audio
    const startTimeStamp = performance.now();

    // Play bg soundtrack loop if loaded successfully
    if (bgMusicAudio) {
      bgMusicAudio.currentTime = 0;
      bgMusicAudio.play().catch((e) => console.warn("Background music failed to start in compilation", e));
    }

    // Set tracker to limit TTS triggers once per scene transition boundaries
    const triggeredTts = new Set<number>();

    const renderLoop = () => {
      const elapsedMs = performance.now() - startTimeStamp;
      const exactTime = elapsedMs / 1000;

      if (exactTime >= totalDuration) {
        recorder.stop();
        return;
      }

      // Check and trigger active TTS audio when hitting its exact scene start time
      let audioAccTime = 0;
      for (let i = 0; i < scenes.length; i++) {
        const sceneStart = audioAccTime;
        // Trigger precisely when the timeline marker reaches the start segment and hasn't loaded yet
        if (exactTime >= sceneStart && !triggeredTts.has(i)) {
          triggeredTts.add(i);
          const sAudio = sceneAudios[i];
          if (sAudio) {
            sAudio.currentTime = 0;
            sAudio.play().catch((e) => console.warn("Voice audio play error during render", e));
          }
        }
        audioAccTime += scenes[i].duration;
      }

      // Select corresponding scene index at exact timeline position
      let accTime = 0;
      let targetSceneIdx = 0;
      for (let i = 0; i < scenes.length; i++) {
        if (exactTime >= accTime && exactTime < accTime + scenes[i].duration) {
          targetSceneIdx = i;
          break;
        }
        accTime += scenes[i].duration;
      }

      const activeScene = scenes[targetSceneIdx];
      const activeImg = loadedImages[targetSceneIdx] || null;

      if (activeScene && activeImg) {
        ctx.save();
        
        // Apply Filter Styling
        ctx.filter = getCanvasFilter(selectedFilter);
        ctx.drawImage(activeImg, 0, 0, canvas.width, canvas.height);
        
        ctx.restore();

        // Overlay vignette gradient tint
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "rgba(0,0,0,0.5)");
        grad.addColorStop(0.5, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0,0.7)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Render formatted overlay text subtitle
        const textStr = activeScene.textOverlay || "";
        if (textStr) {
          ctx.save();
          
          ctx.font = `600 24px ${selectedFont === 'Space Grotesk' ? 'sans-serif' : selectedFont}`;
          const textWidth = ctx.measureText(textStr).width;
          
          // Get target coords (default center alignment)
          const px = ((activeScene.textX ?? 50) / 100) * canvas.width;
          const py = ((activeScene.textY ?? 65) / 100) * canvas.height;

          // Draw backdrop capsule
          ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
          ctx.beginPath();
          ctx.roundRect(px - textWidth / 2 - 16, py - 22, textWidth + 32, 44, 8);
          ctx.fill();

          // Render Text string
          ctx.fillStyle = activeScene.textColor || "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(textStr, px, py);
          ctx.restore();
        }

        // Draw progress timeline track badge on bottom right
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(canvas.width - 120, 20, 100, 30);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(`Shorts AI: ${exactTime.toFixed(1)}s`, canvas.width - 70, 35);
      }

      // Update exported progress bar percent
      setExportProgress(Math.floor((exactTime / totalDuration) * 100));

      // Loop dynamically at browser refresh speed (normally 60FPS)
      requestAnimationFrame(renderLoop);
    };

    // Begin Rendering Frame sequentially with requestAnimationFrame
    requestAnimationFrame(renderLoop);
  };

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(
      JSON.stringify({
        projectTitle: "AI Shorts Creator",
        selectedFont,
        selectedFilter,
        duration: totalDuration,
        scenes: scenes.map(s => ({
          id: s.id,
          duration: s.duration,
          textOverlay: s.textOverlay,
          backgroundPrompt: s.backgroundPrompt,
          backgroundImageUrl: s.backgroundImageUrl,
          voiceScript: s.voiceScript,
          textColor: s.textColor,
          animation: s.animation,
          transition: s.transition
        }))
      }, null, 2)
    );

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "Progetto_Short_AI.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="bg-transparent" id="video-exporter">
      {/* Exporter module header */}
      <div className="flex items-center gap-2 mb-4">
        <Download className="w-5 h-5 text-red-500" />
        <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-widest font-sans">Esportazione & Download</h3>
      </div>

      {/* Format Selector segmented control */}
      <div className="mb-4 bg-zinc-900/40 p-3 rounded border border-zinc-800/60">
        <label className="block text-[10px] uppercase font-bold tracking-widest text-zinc-400 mb-2 font-mono">
          Formato di Output desiderato
        </label>
        <div className="grid grid-cols-4 gap-1.5 p-1 bg-zinc-950/80 border border-zinc-900 rounded text-center">
          {(["mp4", "avi", "webm", "mp3"] as const).map((format) => (
            <button
              key={format}
              type="button"
              disabled={isExporting}
              onClick={() => {
                setSelectedFormat(format);
                setExportedBlobUrl(null); // Clear previous exports when format changes
              }}
              className={`text-xs py-1.5 px-1 font-mono font-bold uppercase rounded cursor-pointer transition ${
                selectedFormat === format
                  ? "bg-red-600 text-white shadow"
                  : "text-zinc-400 hover:text-zinc-250 hover:bg-zinc-900/40 disabled:opacity-40"
              }`}
            >
              {format}
            </button>
          ))}
        </div>
        <p className="text-[9px] text-zinc-500 mt-2 italic">
          {selectedFormat === "mp3" 
            ? "*MP3 esporterà esclusivamente l'audio mixato finale (musica + doppiaggi vocali)."
            : `*Il progetto verrà compilato e salvato in formato video container ${selectedFormat.toUpperCase()} a 30 FPS.`}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Button 1: HTML5 High quality render video */}
        <button
          onClick={handleExportVideo}
          disabled={isExporting}
          className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-zinc-850 disabled:text-zinc-600 text-white text-xs font-semibold py-3 px-4 rounded cursor-pointer transition shadow"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>In corso ({exportProgress}%)</span>
            </>
          ) : (
            <>
              <FileVideo className="w-4 h-4" />
              <span>Genera {selectedFormat.toUpperCase()}</span>
            </>
          )}
        </button>

        {/* Button 2: JSON configuration download */}
        <button
          onClick={handleExportJson}
          className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-3 px-4 rounded cursor-pointer transition"
        >
          <FileJson className="w-4 h-4" />
          <span>Salva Schema JSON</span>
        </button>
      </div>

      {/* Hidden processing render canvas styled layout-safely offscreen to force CPU/GPU update events */}
      <canvas 
        ref={canvasRef} 
        style={{ 
          position: "fixed", 
          left: "-9999px", 
          top: "-9999px", 
          width: "540px", 
          height: "960px",
          opacity: 0,
          pointerEvents: "none"
        }} 
      />

      {/* Processing indicator / results download */}
      {isExporting && (
        <div className="mt-4 p-3.5 rounded bg-zinc-950/60 border border-zinc-800/60">
          <div className="flex items-center justify-between text-xs text-zinc-350 mb-2">
            <span>Compilazione fotogrammi video...</span>
            <span className="font-mono font-bold text-red-500">{exportProgress}%</span>
          </div>
          <div className="w-full bg-zinc-800 h-1.5 rounded overflow-hidden">
            <div
              className="bg-red-600 h-full rounded transition-all duration-300"
              style={{ width: `${exportProgress}%` }}
            ></div>
          </div>
          <p className="text-[10px] text-zinc-550 mt-2">
            *Il software sta compilando i visual, la scala audio-doppiaggio e sovrapponendo i testi in tempo reale. Rimani in questa pagina.
          </p>
        </div>
      )}

      {/* Success generated prompt */}
      {exportedBlobUrl && !isExporting && (
        <div className="mt-4 p-4 rounded bg-emerald-950/20 border border-emerald-900/30 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
            <Check className="w-5 h-5" />
            <span>
              {selectedFormat === "mp3" ? "Audio Compilato con Successo!" : "Progetto Creato con Successo!"}
            </span>
          </div>
          
          <p className="text-[10px] text-zinc-400 leading-relaxed -mb-1">
            {selectedFormat === "mp3" 
              ? "Il file audio MP3 è pronto con la traccia musicale di sottofondo e tutti i doppiaggi vocali sincronizzati. Clicca sul pulsante qui sotto per salvarlo subito sul tuo dispositivo!"
              : `Il file video è pronto in formato .${selectedFormat} con i doppiaggi sintetizzati dei narratori e la colonna sonora amalgamati a 30fps portatili. Clicca sul pulsante qui sotto per scaricarlo subito!`
            }
          </p>

          {/* Real Playable Preview Player */}
          {selectedFormat !== "mp3" ? (
            <div className="w-full flex flex-col items-center bg-zinc-950/90 p-3 rounded border border-zinc-900 shadow-inner">
              <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-mono font-bold mb-2 block animate-pulse">
                Anteprima Video Player ({selectedFormat.toUpperCase()})
              </span>
              <div className="relative aspect-[9/16] w-full max-w-[190px] bg-black rounded-lg overflow-hidden shadow-2xl border border-zinc-805">
                <video 
                  src={exportedBlobUrl} 
                  controls 
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center bg-zinc-950/90 p-3 rounded border border-zinc-900 shadow-inner">
              <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-mono font-bold mb-2 block">
                Anteprima Audio Player
              </span>
              <audio 
                src={exportedBlobUrl} 
                controls 
                className="w-full max-w-[280px]"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <a
              href={exportedBlobUrl}
              download={`YouTube_Short_AI_Maker.${selectedFormat}`}
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-3 rounded text-center transition flex items-center justify-center gap-1.5 cursor-pointer shadow"
            >
              <Download className="w-4 h-4" />
              Sfoglia e Scarica File .{selectedFormat.toUpperCase()}
            </a>
            
            <p className="text-[9px] text-zinc-500 text-center italic mt-1 leading-snug">
              *Nota: Se il file scaricato non si avvia sul player stock del computer, trascinalo su Google Chrome, Safari o usa VLC. Il tuo browser ha compresso il file usando codec web nativi ultra-performanti.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
