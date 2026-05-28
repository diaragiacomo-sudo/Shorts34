export interface Scene {
  id: number;
  duration: number; // in seconds
  textOverlay: string;
  backgroundPrompt: string;
  backgroundImageUrl: string; // Stock photo URL or AI-generated base64 image URL
  voiceScript: string;
  voiceVoiceName?: "Zephyr" | "Kore" | "Puck" | "Charon" | "Fenrir";
  voiceAudioUrl?: string; // Blob URL of the synthesized audio
  voiceBase64?: string; // Raw base64 PCM from Gemini TTS
  transition: 'fade' | 'slide' | 'zoom' | 'none';
  textColor: string;
  animation: 'bounce' | 'typewriter' | 'fade-in' | 'pulse';
  textX?: number; // percentage coordinate (0-100), default 50
  textY?: number; // percentage coordinate (0-100), default 65
  fontSize?: number; // default 28
  sfxId?: string; // Applied SFX ID
  vfxId?: string; // Applied VFX ID
}

export interface AudioTrack {
  id: string;
  name: string;
  url: string; // audio track URL (pre-seeded stock loops or user-uploaded)
  volume: number; // 0.0 - 1.0
  loop: boolean;
}

export interface ShortsProject {
  title: string;
  musicMood: string;
  scenes: Scene[];
}

export interface StockImageItem {
  id: string;
  url: string;
  title: string;
}

export type ActiveLayer = 'bg' | 'text' | 'voice' | 'audio' | 'effects';
