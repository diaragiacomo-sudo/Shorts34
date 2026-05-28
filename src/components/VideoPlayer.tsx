import React, { useRef, useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Volume2, Type, Move, Columns3, Check } from "lucide-react";
import { Scene, AudioTrack } from "../types";

interface VideoPlayerProps {
  scenes: Scene[];
  activeSceneIndex: number;
  currentTime: number;
  isPlaying: boolean;
  onPlayToggle: () => void;
  onReset: () => void;
  onTimeChange: (time: number) => void;
  onUpdateSceneTextPosition: (x: number, y: number) => void;
  selectedFilter: string; // "normal" | "noir" | "cyberpunk" | "vhs" | "vintage" | "amber" | "matrix"
  selectedFont: string; // "Inter" | "Space Grotesk" | "Playfair Display" | "JetBrains Mono"
  onUpdateSceneText: (text: string) => void;
}

export default function VideoPlayer({
  scenes,
  activeSceneIndex,
  currentTime,
  isPlaying,
  onPlayToggle,
  onReset,
  onTimeChange,
  onUpdateSceneTextPosition,
  selectedFilter,
  selectedFont,
  onUpdateSceneText,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [prevIndex, setPrevIndex] = useState(activeSceneIndex);

  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const currentScene = scenes[activeSceneIndex] || null;

  // Trigger CSS transition class when scene changes
  useEffect(() => {
    if (activeSceneIndex !== prevIndex) {
      setTransitioning(true);
      const timer = setTimeout(() => setTransitioning(false), 350);
      setPrevIndex(activeSceneIndex);
      return () => clearTimeout(timer);
    }
  }, [activeSceneIndex, prevIndex]);

  // Handle Dragging text overlay inside the player
  const handleDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    setIsDragging(true);

    const rect = containerRef.current.getBoundingClientRect();

    const handleMouseMove = (mvEvent: MouseEvent) => {
      // Calculate coordinates relative to screen scaling, keep as percent (0-100)
      const relativeX = ((mvEvent.clientX - rect.left) / rect.width) * 100;
      const relativeY = ((mvEvent.clientY - rect.top) / rect.height) * 100;

      const boundedX = Math.min(95, Math.max(5, relativeX));
      const boundedY = Math.min(95, Math.max(5, relativeY));

      onUpdateSceneTextPosition(boundedX, boundedY);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  // Get active filter style string
  const getFilterStyle = (): string => {
    switch (selectedFilter) {
      case "noir":
        return "grayscale(100%) contrast(140%) brightness(90%)";
      case "cyberpunk":
        return "hue-rotate(180deg) saturate(220%) brightness(85%) contrast(110%)";
      case "vhs":
        return "contrast(125%) saturate(140%) hue-rotate(5deg) brightness(1.05) sepia(5%)";
      case "vintage":
        return "sepia(70%) saturate(110%) contrast(90%) brightness(95%)";
      case "amber":
        return "saturate(130%) sepia(20%) hue-rotate(-15deg) contrast(100%)";
      case "matrix":
        return "sepia(20%) saturate(70%) hue-rotate(95deg) contrast(125%) brightness(85%)";
      default:
        return "none";
    }
  };

  // Font class selection
  const getFontFamily = () => {
    switch (selectedFont) {
      case "Space Grotesk":
        return "font-sans-display";
      case "Playfair Display":
        return "font-serif-display";
      case "JetBrains Mono":
        return "font-mono";
      default:
        return "font-sans";
    }
  };

  // Text Animation CSS class selection
  const getTextAnimationClass = () => {
    if (!currentScene) return "";
    switch (currentScene.animation) {
      case "bounce":
        return "animate-[bounce_1.5s_infinite]";
      case "pulse":
        return "animate-[pulse_2s_infinite]";
      case "typewriter":
        return "animate-[pulse_1s_infinite] border-r-2 border-white/50 pr-1";
      case "fade-in":
        return "transition-all duration-700 ease-out opacity-100 translate-y-0 scale-100";
      default:
        return "";
    }
  };

  // Transition classes based on selected scene transition
  const getTransitionClass = () => {
    if (!transitioning || !currentScene) return "";
    switch (currentScene.transition) {
      case "fade":
        return "opacity-0 scale-95 duration-300 transition-all";
      case "slide":
        return "-translate-x-full duration-300 transition-all";
      case "zoom":
        return "scale-125 opacity-0 duration-300 transition-all";
      default:
        return "";
    }
  };

  const getFormattedTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms}`;
  };

  return (
    <div className="flex flex-col items-center justify-center bg-zinc-950 p-6 flex-1 h-full select-none" id="player-container">
      {/* 9:16 Video Canvas Area */}
      <div
        ref={containerRef}
        className="relative w-[340px] h-[580px] rounded overflow-hidden bg-black shadow-2xl border-2 border-zinc-800 flex flex-col justify-between"
        style={{ aspectRatio: "9/16" }}
      >
        {/* VHS Overlay FX lines */}
        {selectedFilter === "vhs" && (
          <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden mix-blend-overlay opacity-30">
            <div className="absolute inset-0 w-full h-[3px] bg-white animate-[scanline_4s_linear_infinite]" style={{ top: "10%" }}></div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent animate-[shake_1.5s_ease-in-out_infinite]"></div>
          </div>
        )}

        {/* Dynamic Scene Background Background layer */}
        <div className="absolute inset-0 w-full h-full overflow-hidden z-0">
          {currentScene ? (
            <img
              src={currentScene.backgroundImageUrl}
              alt="Shorts Background"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition duration-500 ease-in-out ${getTransitionClass()}`}
              style={{ filter: getFilterStyle() }}
            />
          ) : (
            <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
              <span className="text-xs text-zinc-500 font-mono font-medium">Nessuna Scena</span>
            </div>
          )}
        </div>

        {/* Ambient Darkened Vignette Edge Filter */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-none z-10"></div>

        {/* YouTube Premium UI Watermarks overlay to simulate a real YouTube Interface! */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
          <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md py-1 px-2.5 rounded">
            <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></div>
            <span className="text-[10px] text-white/90 font-mono font-medium tracking-wide">YouTube Short Draft</span>
          </div>
          <span className="text-[10px] font-mono text-white/80 bg-black/40 px-2 py-1 rounded backdrop-blur-md">
            {getFormattedTime(currentTime)} / {getFormattedTime(totalDuration)}
          </span>
        </div>

        {/* Interactive Overlay text (Draggable) */}
        {currentScene && (
          <div
            ref={textRef}
            onMouseDown={handleDragStart}
            className={`absolute z-10 px-4 py-2 cursor-pointer touch-none bg-black/60 backdrop-blur-sm rounded border border-white/15 select-none text-center ${getFontFamily()} ${getTextAnimationClass()}`}
            style={{
              left: `${currentScene.textX ?? 50}%`,
              top: `${currentScene.textY ?? 65}%`,
              transform: "translate(-50%, -50%)",
              color: currentScene.textColor || "#ffffff",
              fontSize: `${currentScene.fontSize || 28}px`,
            }}
          >
            <div className="relative group/text">
              <span className="font-bold tracking-tight shadow-glow leading-tight select-none border-b-2 border-transparent hover:border-red-500">
                {currentScene.textOverlay || "Scrivi testo..."}
              </span>
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover/text:opacity-100 transition whitespace-nowrap pointer-events-none flex items-center gap-1">
                <Move className="w-2.5 h-2.5" /> Trascina per posizionare
              </div>
            </div>
          </div>
        )}

        {/* Quick text direct editor inside the canvas footer */}
        <div className="absolute bottom-4 left-4 right-4 z-10 bg-zinc-950/80 backdrop-blur-lg border border-zinc-800 p-2.5 rounded flex items-center gap-2">
          <span className="text-zinc-400"><Type className="w-4 h-4" /></span>
          <input
            type="text"
            value={currentScene?.textOverlay || ""}
            onChange={(e) => onUpdateSceneText(e.target.value)}
            placeholder="Modifica testo scena..."
            className="flex-1 bg-transparent text-xs text-white placeholder-zinc-650 border-none outline-none focus:ring-0"
          />
        </div>
      </div>

      {/* Playback controls below */}
      <div className="mt-5 flex flex-col items-center gap-2.5 w-[340px]">
        {/* Playback sliders progress bar */}
        <div className="w-full flex items-center gap-2 bg-zinc-900 px-3 py-2 rounded border border-zinc-800/80">
          <input
            type="range"
            min={0}
            max={totalDuration || 1}
            step={0.1}
            value={currentTime}
            onChange={(e) => onTimeChange(parseFloat(e.target.value))}
            className="flex-1 accent-red-600 h-1 rounded cursor-pointer bg-zinc-700 hover:accent-red-500"
          />
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-between w-full">
          <button
            onClick={onReset}
            className="w-10 h-10 rounded bg-zinc-900 border border-zinc-800/80 hover:bg-zinc-800 active:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white transition duration-200 cursor-pointer"
            title="Sbobina dall'inizio"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={onPlayToggle}
            className="w-12 h-12 rounded bg-red-600 hover:bg-red-500 active:bg-red-700 scale-100 hover:scale-105 active:scale-95 flex items-center justify-center text-white shadow-lg shadow-red-600/25 transition duration-200 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white pl-0.5" />}
          </button>

          <div className="flex items-center justify-center w-10 h-10 rounded bg-zinc-900 border border-zinc-800/80 text-zinc-500">
            <Volume2 className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
