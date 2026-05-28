export interface Effect {
  id: string;
  name: string;
  category: 'comedy' | 'action' | 'transition';
  type: 'sfx' | 'vfx';
  url: string; // URL for SFX, or CSS class/identifier for VFX
}

export const EFFECT_LIBRARY: Effect[] = [
  // SFX
  { id: 'laugh', name: 'Risata', category: 'comedy', type: 'sfx', url: 'https://actions.google.com/sounds/v1/human/laughter.ogg' },
  { id: 'applause', name: 'Applausi', category: 'comedy', type: 'sfx', url: 'https://actions.google.com/sounds/v1/crowd/applause.ogg' },
  { id: 'explosion', name: 'Esplosione', category: 'action', type: 'sfx', url: 'https://actions.google.com/sounds/v1/explosions/explosion.ogg' },
  { id: 'whoosh', name: 'Whoosh', category: 'transition', type: 'sfx', url: 'https://actions.google.com/sounds/v1/transitions/whoosh.ogg' },
  
  // VFX (Represented by a CSS class string)
  { id: 'shake', name: 'Shake', category: 'action', type: 'vfx', url: 'animate-shake' },
  { id: 'blur', name: 'Blur', category: 'transition', type: 'vfx', url: 'blur-sm' },
  { id: 'sepia', name: 'Sepia', category: 'comedy', type: 'vfx', url: 'sepia' },
];
