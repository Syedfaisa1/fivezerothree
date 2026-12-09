// Unambiguous alphabet (excludes O, 0, I, 1)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 6): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * CODE_CHARS.length);
    out += CODE_CHARS[idx];
  }
  return out;
}

const BLOCKED_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'slut'];

export function filterProfanity(text: string): string {
  let cleaned = text.trim();
  for (const word of BLOCKED_WORDS) {
    const re = new RegExp(`\\b${word}\\b`, 'gi');
    cleaned = cleaned.replace(re, '*'.repeat(word.length));
  }
  return cleaned;
}
