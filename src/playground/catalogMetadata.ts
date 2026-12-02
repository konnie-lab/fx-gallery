export const metadata: Record<string, { subject: string[]; behavior: string[]; games: string[]; keywords: string }> = {
  confetti_side_cannons: { subject: ['Confetti'], behavior: ['Burst'], games: ['Splat'], keywords: 'win reward victory side cannons staggered particles' },
  fire: { subject: ['Fire', 'Smoke'], behavior: ['Loop'], games: [], keywords: 'flame burning sparks' },
  instanced_wind: { subject: ['Wind'], behavior: ['Loop'], games: ['Eatventure', 'Match Factory'], keywords: 'trees wheat grass foliage breeze' },
  clouds: { subject: ['Clouds'], behavior: ['Loop'], games: [], keywords: 'sky weather drifting' },
  waving_flags: { subject: ['Cloth', 'Wind'], behavior: ['Loop'], games: [], keywords: 'flag garland fabric banner' },
  shimmering_light: { subject: ['Light'], behavior: ['Loop'], games: [], keywords: 'sparkle star glow shine shimmer' },
};
export const previews = import.meta.glob('../../assets/previews/*/*.{webp,mp4}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const groups = ['subject', 'behavior', 'games'] as const;
export const tagTones: Record<string, string> = { Wind: 'olive', Clouds: 'olive', Fire: 'clay', Smoke: 'clay', Light: 'gold', Cloth: 'pink', Loop: 'blue', Confetti: 'pink', Burst: 'blue', Splat: 'pink', Eatventure: 'olive', 'Match Factory': 'blue' };
