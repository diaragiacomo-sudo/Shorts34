import React from "react";
import { Plus, Trash2, Clock, Copy, Layers, ShieldAlert } from "lucide-react";
import { Scene } from "../types";

interface TimelineProps {
  scenes: Scene[];
  activeSceneIndex: number;
  currentTime: number;
  onSceneSelect: (index: number) => void;
  onUpdateSceneDuration: (index: number, duration: number) => void;
  onDeleteScene: (index: number) => void;
  onDuplicateScene: (index: number) => void;
  onAddScene: () => void;
}

export default function Timeline({
  scenes,
  activeSceneIndex,
  currentTime,
  onSceneSelect,
  onUpdateSceneDuration,
  onDeleteScene,
  onDuplicateScene,
  onAddScene,
}: TimelineProps) {

  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);

  // Compute position of the playhead cursor as percentage
  const getPlayheadPosition = () => {
    if (totalDuration === 0) return 0;
    return (currentTime / totalDuration) * 100;
  };

  // Convert absolute current time to coordinates
  const getSceneStartTime = (targetIndex: number) => {
    return scenes.slice(0, targetIndex).reduce((sum, s) => sum + s.duration, 0);
  };

  return (
    <div className="bg-zinc-900/55 border-t border-zinc-800 p-4 shrink-0 flex flex-col gap-3 select-none" id="timeline">
      {/* Timeline Controls Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-350">
            <Layers className="w-4 h-4 text-red-500" />
            <span>Timeline Tracce</span>
          </div>
          <div className="h-4 w-[1px] bg-zinc-805"></div>
          <div className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <span className={`text-xs font-mono font-bold ${totalDuration >= 38 ? 'text-amber-500 animate-pulse' : 'text-zinc-200'}`}>
              Totale: {totalDuration.toFixed(1)}s
            </span>
            <span className="text-[10px] text-zinc-500">/ 40s max</span>
          </div>

          {totalDuration >= 39.5 && (
            <div className="flex items-center gap-1 bg-amber-950/20 px-2 py-0.5 rounded text-[10px] text-amber-400 border border-amber-900/30">
              <ShieldAlert className="w-3 h-3" />
              <span>Limite raggiunto!</span>
            </div>
          )}
        </div>

        <button
          onClick={onAddScene}
          disabled={totalDuration >= 39}
          className="flex items-center gap-1 cursor-pointer bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-650 disabled:cursor-not-allowed text-white text-xs font-semibold py-1.5 px-3 rounded transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Aggiungi Scena</span>
        </button>
      </div>

      {/* Main Track Grid Area */}
      <div className="relative bg-zinc-950 border border-zinc-800/80 rounded p-3 h-32 overflow-x-auto overflow-y-hidden scrollbar-thin">
        {/* Playhead Vertical Head Guide */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none transition-all duration-75"
          style={{ left: `calc(${getPlayheadPosition()}% + 12px)` }}
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full border border-white shadow-md"></div>
        </div>

        <div className="flex gap-3 h-full min-w-max items-center pr-10">
          {scenes.map((scene, index) => {
            const isActive = index === activeSceneIndex;
            const startTime = getSceneStartTime(index);
            const endTime = startTime + scene.duration;

            return (
              <div
                key={scene.id}
                onClick={() => onSceneSelect(index)}
                className={`relative flex flex-col h-24 rounded bg-zinc-900 border transition cursor-pointer overflow-hidden p-1.5 ${
                  isActive
                    ? "border-red-500 ring-2 ring-red-600/10 shadow-lg bg-zinc-850"
                    : "border-zinc-800 hover:border-zinc-700"
                }`}
                style={{ width: `${60 + scene.duration * 18}px` }}
              >
                {/* Visual Image Background representation */}
                <div className="absolute inset-0 z-0 opacity-40">
                  <img
                    src={scene.backgroundImageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover filter brightness-75 scale-105"
                  />
                </div>

                {/* Info Overlay Content */}
                <div className="relative z-10 flex flex-col justify-between h-full bg-zinc-950/70 p-1.5 rounded border border-zinc-800/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-zinc-400">
                      #{scene.id}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateScene(index);
                        }}
                        className="text-zinc-450 hover:text-white p-0.5 rounded transition"
                        title="Duplica Scena"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      {scenes.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteScene(index);
                          }}
                          className="text-zinc-450 hover:text-red-400 p-0.5 rounded transition"
                          title="Elimina"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Core subtitle fragment text */}
                  <div className="text-[10px] text-white font-medium truncate tracking-tight mb-1">
                    {scene.textOverlay || "(Nessun Testo)"}
                  </div>

                  {/* Draggable or Editable Scene Duration Slider */}
                  <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-zinc-800/30">
                    <span className="text-[9px] font-mono text-zinc-500">
                      {startTime.toFixed(1)}s - {endTime.toFixed(1)}s
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono font-bold text-red-450">
                        {scene.duration.toFixed(1)}s
                      </span>
                      <input
                        type="range"
                        min={1.5}
                        max={8.0}
                        step={0.5}
                        value={scene.duration}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          // Calculate projected total to make sure it doesn't cross 40s
                          const otherScenesDur = totalDuration - scene.duration;
                          if (otherScenesDur + val <= 40) {
                            onUpdateSceneDuration(index, val);
                          } else {
                            // Caps to max possible duration
                            onUpdateSceneDuration(index, 40 - otherScenesDur);
                          }
                        }}
                        className="w-12 h-1 accent-red-500 cursor-pointer"
                        title="Regola Durata Scena"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
