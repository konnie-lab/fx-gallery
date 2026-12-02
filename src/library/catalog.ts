import { demos } from '../playground/registry';
import { metadata, previews } from '../playground/catalogMetadata';

export const filterGroups = ['subject', 'behavior', 'games', 'technology', 'dimension'] as const;
export const filterLabels: Record<typeof filterGroups[number], string> = { subject: 'Tags', behavior: 'Behavior', games: 'Games', technology: 'Technology', dimension: 'Dimensions' };

export type CatalogComponent = {
  id: string;
  name: string;
  description: string;
  format: string;
  tags: Record<typeof filterGroups[number], string[]>;
  keywords: string;
  poster: string;
  video?: string;
  href: string;
};

export const components: CatalogComponent[] = demos.map(demo => ({
  id: demo.id,
  name: demo.name,
  description: demo.subtitle,
  format: demo.engine === 'three' ? 'Three.js / 3D' : 'Pixi.js / 2D',
  tags: {
    subject: metadata[demo.id].subject,
    behavior: metadata[demo.id].behavior,
    games: metadata[demo.id]?.games ?? [],
    technology: [demo.engine === 'three' ? 'Three.js' : 'Pixi.js'],
    dimension: [demo.engine === 'three' ? '3D' : '2D'],
  },
  keywords: metadata[demo.id]?.keywords ?? '',
  poster: previews[`../../assets/previews/${demo.engine}/${demo.id}.webp`],
  video: previews[`../../assets/previews/${demo.engine}/${demo.id}.mp4`],
  href: `#/fx/${demo.id}`,
}));
