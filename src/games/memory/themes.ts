import { Member } from '../../types';

export type MemoryTheme =
  | 'emoji'
  | 'animals'
  | 'food'
  | 'landmarks'
  | 'shapes'
  | 'group';

export interface MemoryCardAsset {
  pairKey: string;
  label: string;
  symbol: string;
  accent?: string;
}

export const MEMORY_THEMES: { id: MemoryTheme; label: string }[] = [
  { id: 'emoji', label: 'Fun Emoji' },
  { id: 'animals', label: 'Animals' },
  { id: 'food', label: 'Chai & Food' },
  { id: 'landmarks', label: 'India' },
  { id: 'shapes', label: 'Shapes (Color-safe)' },
  { id: 'group', label: 'Our Group' },
];

const STATIC_ASSETS: Record<Exclude<MemoryTheme, 'group'>, MemoryCardAsset[]> = {
  emoji: [
    { pairKey: 'rocket', label: 'Rocket', symbol: '🚀' },
    { pairKey: 'fire', label: 'Fire', symbol: '🔥' },
    { pairKey: 'party', label: 'Party', symbol: '🎉' },
    { pairKey: 'star', label: 'Star', symbol: '⭐' },
    { pairKey: 'music', label: 'Music', symbol: '🎧' },
    { pairKey: 'bolt', label: 'Bolt', symbol: '⚡' },
    { pairKey: 'gem', label: 'Gem', symbol: '💎' },
    { pairKey: 'crown', label: 'Crown', symbol: '👑' },
    { pairKey: 'dice', label: 'Dice', symbol: '🎲' },
    { pairKey: 'rainbow', label: 'Rainbow', symbol: '🌈' },
    { pairKey: 'guitar', label: 'Guitar', symbol: '🎸' },
    { pairKey: 'camera', label: 'Camera', symbol: '📸' },
  ],
  animals: [
    { pairKey: 'fox', label: 'Fox', symbol: '🦊' },
    { pairKey: 'panda', label: 'Panda', symbol: '🐼' },
    { pairKey: 'koala', label: 'Koala', symbol: '🐨' },
    { pairKey: 'tiger', label: 'Tiger', symbol: '🐯' },
    { pairKey: 'frog', label: 'Frog', symbol: '🐸' },
    { pairKey: 'octopus', label: 'Octopus', symbol: '🐙' },
    { pairKey: 'owl', label: 'Owl', symbol: '🦉' },
    { pairKey: 'dolphin', label: 'Dolphin', symbol: '🐬' },
    { pairKey: 'butterfly', label: 'Butterfly', symbol: '🦋' },
    { pairKey: 'lion', label: 'Lion', symbol: '🦁' },
    { pairKey: 'penguin', label: 'Penguin', symbol: '🐧' },
    { pairKey: 'turtle', label: 'Turtle', symbol: '🐢' },
  ],
  food: [
    { pairKey: 'chai', label: 'Chai', symbol: '☕' },
    { pairKey: 'pizza', label: 'Pizza', symbol: '🍕' },
    { pairKey: 'burger', label: 'Burger', symbol: '🍔' },
    { pairKey: 'samosa', label: 'Samosa', symbol: '🥟' },
    { pairKey: 'mango', label: 'Mango', symbol: '🥭' },
    { pairKey: 'donut', label: 'Donut', symbol: '🍩' },
    { pairKey: 'icecream', label: 'Ice Cream', symbol: '🍦' },
    { pairKey: 'noodles', label: 'Noodles', symbol: '🍜' },
    { pairKey: 'taco', label: 'Taco', symbol: '🌮' },
    { pairKey: 'cake', label: 'Cake', symbol: '🍰' },
    { pairKey: 'fries', label: 'Fries', symbol: '🍟' },
    { pairKey: 'watermelon', label: 'Watermelon', symbol: '🍉' },
  ],
  landmarks: [
    { pairKey: 'taj', label: 'Taj Mahal', symbol: '🕌' },
    { pairKey: 'gate', label: 'India Gate', symbol: '🏛️' },
    { pairKey: 'train', label: 'Rail', symbol: '🚆' },
    { pairKey: 'auto', label: 'Auto', symbol: '🛺' },
    { pairKey: 'mountain', label: 'Himalayas', symbol: '🏔️' },
    { pairKey: 'palm', label: 'Goa', symbol: '🌴' },
    { pairKey: 'fort', label: 'Red Fort', symbol: '🏰' },
    { pairKey: 'lotus', label: 'Lotus', symbol: '🪷' },
    { pairKey: 'peacock', label: 'Peacock', symbol: '🦚' },
    { pairKey: 'diya', label: 'Diya', symbol: '🪔' },
    { pairKey: 'cricket', label: 'Cricket', symbol: '🏏' },
    { pairKey: 'kite', label: 'Kite', symbol: '🪁' },
  ],
  shapes: [
    { pairKey: 'circle', label: 'Circle', symbol: '●', accent: '#FF6B35' },
    { pairKey: 'square', label: 'Square', symbol: '■', accent: '#7C6AE6' },
    { pairKey: 'triangle', label: 'Triangle', symbol: '▲', accent: '#16A34A' },
    { pairKey: 'diamond', label: 'Diamond', symbol: '◆', accent: '#EAB308' },
    { pairKey: 'star', label: 'Star', symbol: '★', accent: '#EC4899' },
    { pairKey: 'hex', label: 'Hexagon', symbol: '⬡', accent: '#0284C7' },
    { pairKey: 'plus', label: 'Plus', symbol: '✚', accent: '#DC2626' },
    { pairKey: 'ring', label: 'Ring', symbol: '◎', accent: '#0D9488' },
    { pairKey: 'heart', label: 'Heart', symbol: '♥', accent: '#E11D48' },
    { pairKey: 'spade', label: 'Spade', symbol: '♠', accent: '#334155' },
    { pairKey: 'club', label: 'Club', symbol: '♣', accent: '#15803D' },
    { pairKey: 'moon', label: 'Crescent', symbol: '☾', accent: '#6D28D9' },
  ],
};

export function getThemeAssets(
  theme: MemoryTheme,
  members: Member[] = []
): MemoryCardAsset[] {
  if (theme !== 'group') {
    return STATIC_ASSETS[theme];
  }
  const memberCards: MemoryCardAsset[] = members.slice(0, 12).map((m) => ({
    pairKey: `member-${m.id}`,
    label: m.name,
    symbol: m.name.trim().charAt(0).toUpperCase() || '?',
    accent: m.color || '#FF6B35',
  }));

  // Pad with emoji assets if group has fewer than 12 members
  const seen = new Set(memberCards.map((c) => c.pairKey));
  for (const fallback of STATIC_ASSETS.emoji) {
    if (memberCards.length >= 12) break;
    if (!seen.has(fallback.pairKey)) {
      memberCards.push(fallback);
      seen.add(fallback.pairKey);
    }
  }
  return memberCards;
}
