import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Initialize Gemini client with standard user agent for telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const app = express();
app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // 1. Script generation
  app.post("/api/generate-script", async (req, res) => {
    try {
      const { prompt, fileContent, filename, fileType } = req.body;
      let userPrompt = prompt || "Un video motivazionale sulla crescita personale";

      if (fileContent) {
        userPrompt += `\n\n[Contenuto Documento Caricato: ${filename} (Tipo: ${fileType})]\n${fileContent}`;
      }

      console.log("Generating script for prompt:", userPrompt.substring(0, 100));

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userPrompt,
        config: {
          systemInstruction: `Sei un esperto regista e autore di YouTube Shorts di enorme successo virale.
Il tuo compito è creare una sequenza di scene per uno Short che dura TOTALMENTE meno di 40 secondi (ideale 15-30 secondi).
L'output deve essere un JSON valido che descrive le scene e l'atmosfera sonora del video.
Le frasi visualizzate a schermo (textOverlay) devono essere brevi (massimo 10-12 parole), impattanti e centrate per catturare l'attenzione in un secondo.
I prompt di sfondo (backgroundPrompt) devono essere in INGLESE e descrivere grafiche cinematiche, vivide, moderne 3D o scatti ad alto impatto visivo adatti ad essere generati o cercati.
I testi della voce narrante (voiceScript) devono essere fluidi e ritmati, pronti per essere letti ad alta voce dall'intelligenza artificiale.
Adatta il tono e i contenuti se l'utente ha fornito un documento, parsandolo in un riassunto dinamico.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Un titolo accattivante ed energico per lo Short" },
              musicMood: { type: Type.STRING, description: "Lo stile musicale di sottofondo (es. energetic, lofi, deep-house, cinematic, epic)" },
              scenes: {
                type: Type.ARRAY,
                description: "La lista di scene del video",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    duration: { type: Type.NUMBER, description: "Durata della scena in secondi (consigliato 3.5 a 5.5s)" },
                    textOverlay: { type: Type.STRING, description: "Sottotitolo impattante a schermo (in Italiano)" },
                    backgroundPrompt: { type: Type.STRING, description: "Detailed descriptive image generation prompt in English for 9:16 aspect ratio" },
                    voiceScript: { type: Type.STRING, description: "Testo da narrare in Italiano, coordinato alla durata della scena" },
                    transition: { type: Type.STRING, description: "Transizione in uscita ('fade', 'slide', 'zoom', 'none')" },
                    textColor: { type: Type.STRING, description: "Colore di evidenza del testo in esadecimale (es. #FACC15, #FFFFFF, #EF4444)" },
                    animation: { type: Type.STRING, description: "Animazione testo ('bounce', 'typewriter', 'fade-in', 'pulse')" }
                  },
                  required: ["id", "duration", "textOverlay", "backgroundPrompt", "voiceScript", "transition", "textColor", "animation"]
                }
              }
            },
            required: ["title", "musicMood", "scenes"]
          }
        }
      });

      const scriptText = response.text;
      if (!scriptText) {
        throw new Error("Nessuna risposta dal modello Gemini");
      }

      res.json(JSON.parse(scriptText));
    } catch (error: any) {
      console.error("Errore generazione script:", error);
      res.status(500).json({ error: error.message || "Errore sconosciuto nella generazione dello script" });
    }
  });

  // 2. TTS Voice generation
  app.post("/api/generate-voice", async (req, res) => {
    try {
      const { text, voiceName } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Il testo è obbligatorio per la sintesi vocale" });
      }

      const selectedVoice = voiceName || "Zephyr"; // Puck, Charon, Kore, Fenrir, Zephyr
      console.log(`Generating TTS speech for text: "${text.substring(0, 50)}" voice: ${selectedVoice}`);

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error("Impossibile generare l'audio vocale da Gemini TTS");
      }

      res.json({ base64Audio, format: "pcm", sampleRate: 24000 });
    } catch (error: any) {
      console.error("Errore TTS:", error);
      res.status(500).json({ error: error.message || "Errore sconosciuto nella sintesi vocale" });
    }
  });

  // 3. Image generation for background
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Il prompt dell'immagine è richiesto" });
      }

      console.log("Generating background image using prompt:", prompt);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `${prompt}, 9:16 vertical mobile aspect ratio, high resolution, highly detailed, vertical wallpaper format`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "9:16",
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts;
      let base64Image = "";

      if (parts) {
        for (const part of parts) {
          if (part.inlineData) {
            base64Image = part.inlineData.data;
            break;
          }
        }
      }

      if (!base64Image) {
        throw new Error("Nessuna immagine generata dal modello");
      }

      res.json({ imageUrl: `data:image/png;base64,${base64Image}` });
    } catch (error: any) {
      console.error("Errore generazione immagine:", error);
      res.status(500).json({ error: error.message || "Impossibile generare l'immagine" });
    }
  });

  // 4. Real-time media search or fallback generation
  app.post("/api/search-media", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: "La query di ricerca è vuota" });
      }

      console.log("Searching or generating stock background matching query:", query);

      // Pre-seeded high quality stock photos representing common categories
      const stockMedia: { [key: string]: string[] } = {
        nature: [
          "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=400&h=700&q=80"
        ],
        cyberpunk: [
          "https://images.unsplash.com/photo-1515621061946-eff1c2a352bd?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&h=700&q=80"
        ],
        city: [
          "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=400&h=700&q=80"
        ],
        code: [
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&h=700&q=80"
        ],
        space: [
          "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=400&h=700&q=80"
        ],
        neon: [
          "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&h=700&q=80",
          "https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?auto=format&fit=crop&w=400&h=700&q=80"
        ]
      };

      // Match simple categories by word checking
      const normalizedQuery = query.toLowerCase();
      let matchedCategory = "";
      for (const cat of Object.keys(stockMedia)) {
        if (normalizedQuery.includes(cat) || cat.includes(normalizedQuery)) {
          matchedCategory = cat;
          break;
        }
      }

      if (matchedCategory && stockMedia[matchedCategory]) {
        return res.json({
          source: "stock_photo",
          images: stockMedia[matchedCategory]
        });
      }

      console.log("Using Google search grounding or fallback generation for query:", query);
      const searchRes = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `What are 3 high-quality, descriptive photographic ideas for background wallpaper corresponding to the search concept: "${query}"? Provide a visual concept for each.`,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const description = searchRes.text || "Background based on search";
      
      // Let's generate a beautiful image on the fly with the search concept!
      const imgResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `${query}, cinematic background, vertical portrait composition, 9:16 aspect ratio, high resolution` }]
        },
        config: {
          imageConfig: { aspectRatio: "9:16" }
        }
      });

      let sampleGenImage = "";
      const parts = imgResponse.candidates?.[0]?.content?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData) {
            sampleGenImage = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      res.json({
        source: "generation_and_search",
        description,
        generatedImage: sampleGenImage || null,
        searchLinks: searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
          title: chunk.web?.title || "Stock Idea",
          uri: chunk.web?.uri || ""
        })) || []
      });

    } catch (error: any) {
      console.error("Errore ricerca media:", error);
      res.status(500).json({ error: error.message || "Errore sconosciuto nella ricerca" });
    }
  });

  // Vite Integration & Standalone Server Startup
  async function initViteAndStart() {
    const PORT = 3000;

    // Only set up Vite and app.listen when not running in Vercel Serverless environment
    if (!process.env.VERCEL) {
      if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: "spa",
        });
        app.use(vite.middlewares);
      } else {
        const distPath = path.join(process.cwd(), 'dist');
        app.use(express.static(distPath));
        app.get('*', (req, res) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
      }

      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server avviato su http://0.0.0.0:${PORT}`);
      });
    }
  }

  initViteAndStart();

export default app;
