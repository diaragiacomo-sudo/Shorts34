import React, { useState } from "react";
import { Search, Image, Film, Music, Mic, Check, Play, Settings, Wand2, Eye, Sparkles } from "lucide-react";
import { Scene, AudioTrack } from "../types";
import { EFFECT_LIBRARY } from "../data/effectOptions";

interface MediaLibraryProps {
  activeScene: Scene | null;
  onUpdateSceneBackground: (url: string, prompt: string) => void;
  onGenerateTts: (text: string, voiceName: string) => void;
  isTtsLoading: boolean;
  onUpdateFilter: (filter: string) => void;
  selectedFilter: string;
  onUpdateFont: (font: string) => void;
  selectedFont: string;
  onUpdateTransition: (transition: 'fade' | 'slide' | 'zoom' | 'none') => void;
  onUpdateAnimation: (animation: 'bounce' | 'typewriter' | 'fade-in' | 'pulse') => void;
  onUpdateSceneEffects: (sfxId?: string, vfxId?: string) => void;
  musicTracks: AudioTrack[];
  selectedMusicId: string;
  onSelectMusic: (id: string) => void;
  onUpdateMusicVolume: (volume: number) => void;
}

export default function MediaLibrary({
  activeScene,
  onUpdateSceneBackground,
  onGenerateTts,
  isTtsLoading,
  onUpdateFilter,
  selectedFilter,
  onUpdateFont,
  selectedFont,
  onUpdateTransition,
  onUpdateAnimation,
  onUpdateSceneEffects,
  musicTracks,
  selectedMusicId,
  onSelectMusic,
  onUpdateMusicVolume,
}: MediaLibraryProps) {
  const [activeTab, setActiveTab] = useState<"bg" | "audio" | "voice" | "fx" | "effects">("bg");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    source: string;
    images?: string[];
    generatedImage?: string;
    description?: string;
    searchLinks?: { title: string; uri: string }[];
  } | null>(null);

  const [selectedVoice, setSelectedVoice] = useState("Zephyr");

  // Filter list
  const filters = [
    { id: "normal", name: "Originale 💫", desc: "Colori naturali standard" },
    { id: "noir", name: "Noir Vintage 🎥", desc: "Toni drammatici bianco e nero" },
    { id: "vhs", name: "Glitch VHS Retro 📼", desc: "Linee di scansione vintage" },
    { id: "cyberpunk", name: "Cyberpunk Neon 🌆", desc: "Rosa e ciano saturo" },
    { id: "vintage", name: "Amarcord Warm 🎞️", desc: "Toni caldi nostalgici" },
    { id: "matrix", name: "Cold Code Matrix 🧪", desc: "Toni verdi da hacker" },
  ];

  // Fonts list
  const fonts = [
    "Inter",
    "Space Grotesk",
    "Playfair Display",
    "JetBrains Mono",
  ];

  // Handle stock searches and generator
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchResults(null);

    try {
      const res = await fetch("/api/search-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });

      if (!res.ok) throw new Error("Errore durante la ricerca");

      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error(err);
      alert("Impossibile completare la ricerca. Riprova.");
    } finally {
      setIsSearching(false);
    }
  };

  // Quick BG Swapper helper
  const handleBgSelect = (url: string, textIdea: string) => {
    onUpdateSceneBackground(url, textIdea || searchQuery);
  };

  return (
    <div className="flex flex-col h-full bg-transparent border-l border-zinc-850" id="media-library">
      {/* Tab select headers */}
      <div className="flex border-b border-zinc-800 bg-zinc-950/40">
        <button
          onClick={() => setActiveTab("bg")}
          className={`flex-1 flex flex-col items-center justify-center py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
            activeTab === "bg" ? "border-red-600 text-red-500 bg-zinc-900/40" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Image className="w-4 h-4 mb-1" />
          <span>Sfondi & AI</span>
        </button>

        <button
          onClick={() => setActiveTab("fx")}
          className={`flex-1 flex flex-col items-center justify-center py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
            activeTab === "fx" ? "border-red-600 text-red-500 bg-zinc-900/40" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Settings className="w-4 h-4 mb-1" />
          <span>Effetti & Font</span>
        </button>

        <button
          onClick={() => setActiveTab("voice")}
          className={`flex-1 flex flex-col items-center justify-center py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
            activeTab === "voice" ? "border-red-600 text-red-500 bg-zinc-900/40" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Mic className="w-4 h-4 mb-1" />
          <span>Doppiaggio AI</span>
        </button>

        <button
          onClick={() => setActiveTab("audio")}
          className={`flex-1 flex flex-col items-center justify-center py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
            activeTab === "audio" ? "border-red-600 text-red-500 bg-zinc-900/40" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Music className="w-4 h-4 mb-1" />
          <span>Musica Lofi</span>
        </button>

        <button
          onClick={() => setActiveTab("effects")}
          className={`flex-1 flex flex-col items-center justify-center py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
            activeTab === "effects" ? "border-red-600 text-red-500 bg-zinc-900/40" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Sparkles className="w-4 h-4 mb-1" />
          <span>Effetti</span>
        </button>
      </div>

      {/* Main Tab content container */}
      <div className="flex-1 overflow-y-auto p-4 max-h-[calc(100vh-220px)] w-full">
        {/* Tab 1: BACKGROUND & MEDIA ACCELERATION ENGINE */}
        {activeTab === "bg" && (
          <div className="flex flex-col gap-4">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide">
              Ricerca in Tempo Reale & Sfondi
            </h3>

            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca 'cyberpunk', 'spazio'..."
                  className="w-full text-xs text-zinc-100 placeholder-zinc-500 bg-zinc-950 pl-8 pr-3 py-2 border border-zinc-800 focus:outline-none focus:border-red-600 transition"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 text-white text-xs font-semibold px-3 py-2 rounded transition cursor-pointer"
              >
                {isSearching ? <div className="w-3.5 h-3.5 border-2 border-zinc-400 border-t-white rounded-full animate-spin"></div> : "Cerca"}
              </button>
            </form>

            {/* Results Grid */}
            {searchResults ? (
              <div className="flex flex-col gap-3 mt-2">
                {searchResults.source === "stock_photo" && searchResults.images && (
                  <div>
                    <span className="text-[10px] text-zinc-400 font-mono">Stock Foto Trovate:</span>
                    <div className="grid grid-cols-2 gap-2 mt-1.5">
                      {searchResults.images.map((img, i) => (
                        <div
                          key={i}
                          onClick={() => handleBgSelect(img, searchQuery)}
                          className="relative group rounded overflow-hidden aspect-[9/16] bg-zinc-950 border border-zinc-800 cursor-pointer hover:border-red-500 transition"
                        >
                          <img src={img} alt="Stock match" referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-110 transition duration-300" />
                          <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-center opacity-0 group-hover:opacity-100 transition">
                            <span className="text-[9px] text-white">Applica Sfondo</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.source === "generation_and_search" && (
                  <div className="flex flex-col gap-3 bg-zinc-950/40 p-3 rounded border border-zinc-800/80">
                    <div>
                      <span className="text-[10px] text-red-400 font-mono font-semibold flex items-center gap-1">
                        <Wand2 className="w-3 h-3" /> Auto-Generato con Imagen:
                      </span>
                      {searchResults.generatedImage ? (
                        <div
                          onClick={() => handleBgSelect(searchResults.generatedImage!, searchQuery)}
                          className="relative group rounded overflow-hidden aspect-[9/16] w-36 mx-auto mt-2 bg-black border border-zinc-800 cursor-pointer hover:border-red-500 transition"
                        >
                          <img src={searchResults.generatedImage} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <span className="text-[10px] text-white font-semibold">Clicca per applicare</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-500 italic">Generazione fallback non disponibile.</span>
                      )}
                    </div>

                    {searchResults.searchLinks && searchResults.searchLinks.length > 0 && (
                      <div className="pt-2 border-t border-zinc-800/60">
                        <span className="text-[10px] text-zinc-400 font-mono font-semibold flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Link di Grounding (Tempo Reale):
                        </span>
                        <div className="flex flex-col gap-1 mt-1">
                          {searchResults.searchLinks.map((link, idx) => (
                            <a
                              key={idx}
                              href={link.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-red-400 hover:text-red-300 truncate underline"
                            >
                              {link.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-6 bg-zinc-950/20 border border-zinc-800/40 rounded my-4">
                <p className="text-xs text-zinc-550">I risultati della libreria di sfondi o i grounding link generati da Gemini compariranno qui.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: SPECIFIC EFFECTS, SHADERS, TEXT OVERLAYS & TRANSITIONS */}
        {activeTab === "fx" && (
          <div className="flex flex-col gap-4">
            {/* Fonts list */}
            <div>
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide mb-2.5">
                Stile Font di Testo (Tutte le Scene)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {fonts.map((f) => (
                  <button
                    key={f}
                    onClick={() => onUpdateFont(f)}
                    className={`text-xs py-2 px-3 rounded border text-center transition cursor-pointer ${
                      selectedFont === f
                        ? "bg-red-955/20 text-red-450 border-red-500"
                        : "bg-zinc-950/50 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <span style={{ fontFamily: f === 'Space Grotesk' ? 'sans-serif' : f }}>{f}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Animations selector per active scene */}
            {activeScene && (
              <div>
                <h3 className="text-xs font-bold text-zinc-350 uppercase tracking-wide mb-2">
                  Animazione Testo (Scena #{activeScene.id})
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {["bounce", "pulse", "typewriter", "fade-in"].map((anim) => (
                    <button
                      key={anim}
                      onClick={() => onUpdateAnimation(anim as any)}
                      className={`py-2 px-3 rounded border text-center capitalize transition cursor-pointer ${
                        activeScene?.animation === anim
                          ? "bg-red-955/20 text-red-540 border-red-500"
                          : "bg-zinc-950/50 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      {anim.replace("-", " ")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Transition selector per active scene */}
            {activeScene && (
              <div>
                <h3 className="text-xs font-bold text-zinc-350 uppercase tracking-wide mb-2">
                  Transizione di Scena (Scena #{activeScene.id})
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {["fade", "slide", "zoom", "none"].map((tr) => (
                    <button
                      key={tr}
                      onClick={() => onUpdateTransition(tr as any)}
                      className={`py-2 px-3 rounded border text-center capitalize transition cursor-pointer ${
                        activeScene?.transition === tr
                          ? "bg-red-955/20 text-red-540 border-red-500"
                          : "bg-zinc-950/50 text-zinc-300 border-zinc-805 hover:border-zinc-700"
                      }`}
                    >
                      {tr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shaders Filter Selectors */}
            <div>
              <h3 className="text-xs font-bold text-zinc-350 uppercase tracking-wide mb-2.5">
                Filtro Atmosfera (Intero Short)
              </h3>
              <div className="flex flex-col gap-2">
                {filters.map((fil) => (
                  <button
                    key={fil.id}
                    onClick={() => onUpdateFilter(fil.id)}
                    className={`flex items-start justify-between p-2.5 rounded border text-left transition cursor-pointer ${
                      selectedFilter === fil.id
                        ? "bg-red-955/20 border-red-500 text-red-400"
                        : "bg-zinc-950/50 text-zinc-300 border-zinc-805 hover:bg-zinc-900"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{fil.name}</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">{fil.desc}</div>
                    </div>
                    {selectedFilter === fil.id && <Check className="w-4 h-4 text-red-500" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: VOICE SPEECH SYNTHESIS CONTROLS */}
        {activeTab === "voice" && (
          <div className="flex flex-col gap-4">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide">
              Doppiaggio e Narratore AI (TTS)
            </h3>

            {activeScene ? (
              <div className="bg-zinc-950/50 p-3.5 rounded border border-zinc-800 flex flex-col gap-3">
                <div>
                  <span className="text-[10px] text-zinc-400 font-mono font-medium">Testo Narrato Attivo (Scena #{activeScene.id}):</span>
                  <p className="text-xs text-zinc-200 font-medium italic bg-zinc-950/80 p-2.5 rounded border border-zinc-800/60 mt-1">
                    "{activeScene.voiceScript || "Nessuno script impostato."}"
                  </p>
                </div>

                {/* Voice Models List */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-mono">Modello Vocale:</span>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    {["Zephyr", "Kore", "Puck", "Charon", "Fenrir"].map((voice) => (
                      <button
                        key={voice}
                        onClick={() => setSelectedVoice(voice)}
                        className={`text-xs py-1.5 px-2 rounded border text-center transition cursor-pointer ${
                          selectedVoice === voice
                            ? "bg-red-950/20 border-red-500 text-red-400"
                            : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        {voice}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => onGenerateTts(activeScene.voiceScript, selectedVoice)}
                  disabled={isTtsLoading || !activeScene.voiceScript}
                  className="w-full mt-2 bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-550 text-white text-xs font-semibold py-2 rounded flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isTtsLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Generazione Voce in corso...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Genera Doppiaggio Scena</span>
                    </>
                  )}
                </button>

                {activeScene.voiceAudioUrl && (
                  <div className="flex items-center gap-2 text-emerald-400 text-xs mt-2 bg-emerald-950/10 p-2 rounded border border-emerald-900/30">
                    <Check className="w-4 h-4" />
                    <span>✓ Doppiaggio sintetizzato e registrato</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-6 bg-zinc-950/20 border border-zinc-800 rounded">
                <p className="text-xs text-zinc-500">Seleziona una scena sulla timeline per configurare ed elaborare il doppiaggio vocale.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: LOFI AMBIENT MUSIC CHANNELS */}
        {activeTab === "audio" && (
          <div className="flex flex-col gap-4">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide">
              Musica di Sottofondo (Royalty Free)
            </h3>

            <div className="flex flex-col gap-2">
              {musicTracks.map((track) => (
                <button
                  key={track.id}
                  onClick={() => onSelectMusic(track.id)}
                  className={`flex items-center justify-between p-3 rounded border text-left transition cursor-pointer ${
                    selectedMusicId === track.id
                      ? "bg-red-955/20 border-red-500 text-red-400"
                      : "bg-zinc-950/50 text-zinc-300 border-zinc-800 hover:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-zinc-500" />
                    <div>
                      <div className="text-xs font-medium">{track.name}</div>
                      <div className="text-[10px] text-zinc-500">Formato: MP3 (Loopable)</div>
                    </div>
                  </div>
                  {selectedMusicId === track.id && <Check className="w-4 h-4 text-red-500" />}
                </button>
              ))}
            </div>

            {/* Volume controls for background soundtrack */}
            <div className="bg-zinc-950/30 p-3 rounded border border-zinc-800 mt-4">
              <span className="text-[10px] text-zinc-400 font-mono">Volume Musica Sottofondo:</span>
              <input
                type="range"
                min={0}
                max={1.0}
                step={0.1}
                defaultValue={0.3}
                onChange={(e) => onUpdateMusicVolume(parseFloat(e.target.value))}
                className="w-full mt-2 accent-red-650"
              />
            </div>
          </div>
        )}

        {/* Tab 5: EFFECTS LIBRARY */}
        {activeTab === "effects" && (
          <div className="flex flex-col gap-5">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide">
              Libreria Effetti (SFX/VFX)
            </h3>

            {/* SFX Categories */}
            {(['comedy', 'action', 'transition'] as const).map(cat => (
              <div key={cat}>
                <h4 className="text-[10px] uppercase font-bold text-zinc-500 mb-2 capitalize">{cat}</h4>
                <div className="grid grid-cols-2 gap-2">
                  {EFFECT_LIBRARY.filter(e => e.category === cat && e.type === 'sfx').map(sfx => (
                     <button
                       key={sfx.id}
                       onClick={() => { onUpdateSceneEffects(sfx.id, activeScene?.vfxId); new Audio(sfx.url).play().catch(() => {}); }}
                       className={`flex flex-col items-center justify-center p-2 rounded border text-[10px] text-center transition cursor-pointer ${
                         activeScene?.sfxId === sfx.id
                           ? "bg-red-955/20 border-red-500 text-red-400"
                           : "bg-zinc-950/50 text-zinc-300 border-zinc-800 hover:bg-zinc-900"
                       }`}
                     >
                       <Play className="w-3 h-3 mb-1" />
                       {sfx.name}
                     </button>
                  ))}
                  {EFFECT_LIBRARY.filter(e => e.category === cat && e.type === 'vfx').map(vfx => (
                     <button
                       key={vfx.id}
                       onClick={() => { onUpdateSceneEffects(activeScene?.sfxId, vfx.id); }}
                       className={`flex flex-col items-center justify-center p-2 rounded border text-[10px] text-center transition cursor-pointer ${
                         activeScene?.vfxId === vfx.id
                           ? "bg-red-955/20 border-red-500 text-red-400"
                           : "bg-zinc-950/50 text-zinc-300 border-zinc-800 hover:bg-zinc-900"
                       }`}
                     >
                       <Sparkles className="w-3 h-3 mb-1" />
                       {vfx.name}
                     </button>
                  ))}
                </div>
              </div>
            ))}
            
            {!activeScene && (
              <div className="text-center p-6 bg-zinc-950/20 border border-zinc-800 rounded">
                <p className="text-xs text-zinc-500">Seleziona una scena dalla timeline per applicare SFX/VFX.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
