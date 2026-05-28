import React, { useState } from "react";
import { Sparkles, FileText, Upload, AlertCircle, HelpCircle } from "lucide-react";
import { Scene } from "../types";

interface SidebarGeneratorProps {
  onScriptGenerated: (title: string, mood: string, scenes: Scene[]) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
}

export default function SidebarGenerator({
  onScriptGenerated,
  isLoading,
  setIsLoading,
}: SidebarGeneratorProps) {
  const [prompt, setPrompt] = useState("");
  const [fileDetails, setFileDetails] = useState<{ name: string; type: string; size: string } | null>(null);
  const [fileTextContent, setFileTextContent] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleGenerate = async (customPrompt?: string) => {
    setIsLoading(true);
    setErrorMsg("");
    const activePrompt = customPrompt || prompt;

    try {
      const response = await fetch("/api/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activePrompt,
          fileContent: fileTextContent || undefined,
          filename: fileDetails?.name || undefined,
          fileType: fileDetails?.type || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Errore durante la generazione dello script");
      }

      const data = await response.json();
      if (data && data.scenes) {
        // Enforce the YouTube shorts limit < 40s
        let totalDur = data.scenes.reduce((acc: number, s: any) => acc + s.duration, 0);
        if (totalDur >= 40) {
          // Adjust scene durations to keep it under 40s
          const factor = 35 / totalDur;
          data.scenes = data.scenes.map((s: any) => ({
            ...s,
            duration: Math.max(2, Math.round(s.duration * factor * 10) / 10),
          }));
        }

        // Add standard visual placement if not present
        const processedScenes = data.scenes.map((s: any) => ({
          ...s,
          textX: s.textX ?? 50,
          textY: s.textY ?? 65,
          fontSize: s.fontSize ?? 28,
          backgroundImageUrl: s.backgroundImageUrl || "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=400&h=700&q=80",
        }));

        onScriptGenerated(data.title || "Nuovo Short AI", data.musicMood || "energetic", processedScenes);
      } else {
        throw new Error("Formato risposta non valido");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Impossibile generare lo Short. Riprova.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    setFileDetails({
      name: file.name,
      type: file.type || "text/plain",
      size: `${(file.size / 1024).toFixed(1)} KB`,
    });

    const reader = new FileReader();

    if (file.type.startsWith("image/")) {
      reader.onload = (event) => {
        const base64Url = event.target?.result as string;
        // Seed file context as image prompt or save to append to visual
        setFileTextContent(`[immagine caricata dall'utente in base64: ${file.name}]`);
        // Immediately notify user
        alert(`Immagine "${file.name}" caricata con successo! Potrai usarla nell'editor.`);
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setFileTextContent(text.substring(0, 8000)); // Limit to first 8000 characters for context limits
      };
      reader.readAsText(file);
    }
  };

  const clearFile = () => {
    setFileDetails(null);
    setFileTextContent("");
  };

  const applyTemplate = (theme: string, keywordValue: string) => {
    setPrompt(keywordValue);
    handleGenerate(keywordValue);
  };

  return (
    <div className="flex flex-col h-full bg-transparent p-4 overflow-y-auto" id="sidebar-generator">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded bg-red-500 flex items-center justify-center shadow-lg">
          <Sparkles className="w-5 h-5 text-white animate-pulse" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight">Creator di Shorts AI</h2>
          <p className="text-xs text-zinc-400">Durata controllata &lt; 40s</p>
        </div>
      </div>

      {/* Upload files */}
      <div className="mb-6">
        <label className="block text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-2">
          Carica Documenti o Immagini
        </label>
        <div className="relative border border-dashed border-zinc-700 hover:border-red-500/50 rounded p-4 bg-zinc-950/40 transition text-center cursor-pointer">
          <input
            type="file"
            accept=".txt,.md,.json,.csv,image/*"
            onChange={handleFileUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <Upload className="w-6 h-6 text-zinc-500 mx-auto mb-2" />
          <p className="text-xs font-medium text-zinc-300">Trascina o sfoglia i file</p>
          <p className="text-[10px] text-zinc-500 mt-1">Sostiene TXT, CSV, MD, JSON o immagini</p>
        </div>

        {fileDetails && (
          <div className="mt-3 flex items-center justify-between bg-zinc-800/60 p-2 rounded border border-zinc-700">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-red-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200 truncate">{fileDetails.name}</p>
                <p className="text-[10px] text-zinc-400">{fileDetails.size}</p>
              </div>
            </div>
            <button
              onClick={clearFile}
              className="text-xs font-semibold text-zinc-400 hover:text-red-400 px-1.5 py-0.5 rounded hover:bg-zinc-800 transition"
            >
              Rimuovi
            </button>
          </div>
        )}
      </div>

      {/* Main prompt generator */}
      <div className="mb-6">
        <label className="block text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-2">
          Descrivi l'idea del tuo Short
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Esempio: 3 curiosità affascinanti sulla luna, stile misterioso..."
          rows={3}
          className="w-full text-xs text-zinc-100 placeholder-zinc-500 bg-zinc-950 p-3 rounded border border-zinc-805 focus:outline-none focus:border-red-650 transition resize-none"
        />

        {errorMsg && (
          <div className="flex items-start gap-1.5 text-xs text-red-400 bg-red-950/30 p-2.5 rounded border border-red-900/30 my-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          onClick={() => handleGenerate()}
          disabled={isLoading || (!prompt && !fileTextContent)}
          className="w-full mt-3 bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-semibold py-2.5 px-4 rounded flex items-center justify-center gap-2 shadow-md transition duration-200 cursor-pointer"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Generazione in corso...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Genera Short Istantaneo</span>
            </>
          )}
        </button>
      </div>

      {/* Template buttons */}
      <div className="mt-2">
        <label className="block text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-2">
          Idee Pronta all'Uso (Templates)
        </label>
        <div className="grid grid-cols-1 gap-2">
          <button
            onClick={() => applyTemplate("Motivazione", "Un minuto di pura motivazione stoica per affrontare la giornata, citazione di Marco Aurelio.")}
            className="text-left text-xs bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 p-2.5 rounded text-zinc-200 transition cursor-pointer"
          >
            <div className="font-semibold text-red-500">🌅 Motivazione Stoica</div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Genera un video motivazionale, epico e saggio</div>
          </button>
          
          <button
            onClick={() => applyTemplate("Spazio", "Le 3 zone più spaventose e misteriose dell'universo infinito, stile fantascientifico.")}
            className="text-left text-xs bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 p-2.5 rounded text-zinc-200 transition cursor-pointer"
          >
            <div className="font-semibold text-purple-400">🌌 Zone Oscure dell'Universo</div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Segreti cosmici e buchi neri impressionanti</div>
          </button>

          <button
            onClick={() => applyTemplate("Curiosità", "Perché gli antichi romani lavavano le tuniche con l'urina? Curiosità storiche bizzarre.")}
            className="text-left text-xs bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 p-2.5 rounded text-zinc-200 transition cursor-pointer"
          >
            <div className="font-semibold text-yellow-500">🏛️ Curiosità Strane della Storia</div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Cose folli che le persone ignorano del passato</div>
          </button>
        </div>
      </div>

      {/* Tips */}
      <div className="mt-auto pt-6 border-t border-zinc-800">
        <div className="flex gap-2 p-3 rounded bg-zinc-950/50 border border-zinc-800/40 text-[10px] text-zinc-400">
          <HelpCircle className="w-4 h-4 text-zinc-500 flex-shrink-0 mt-0.5" />
          <p>
            Questo assistente rispetta rigorosamente i limiti di durata di 40 secondi previsti per questo Short. I testi narrati verranno allineati allo scorrere delle scene.
          </p>
        </div>
      </div>
    </div>
  );
}
