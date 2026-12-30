// The things buried in the ground below the beach. Pointing at one (or tapping it) shows its
// note. The drawings are in TrinketArt.astro. Adding one is one line here and one drawing there.
import { facts } from './scrapbook';

export type TrinketKind =
  | 'shell'
  | 'duck'
  | 'fossil'
  | 'cat'
  | 'chip'
  | 'book'
  | 'piano'
  | 'cassette'
  | 'boot'
  | 'fondue'
  | 'worm'
  | 'horseshoe'
  | 'globe'
  | 'bottle'
  | 'coin'
  | 'key'
  | 'fishbone'
  | 'anchor';

export interface Trinket {
  kind: TrinketKind;
  note: string;
  /** Where it lies: across the page in a gap, or down the page in the margin */
  at: string;
}

// The book and the song come from the About page, so these notes change along with it
function fact(label: string) {
  const found = facts.find((fact) => fact.label === label);
  if (!found) throw new Error(`No quick fact is called "${label}" any more (used by a trinket)`);
  return found.value;
}

/** In the gap above each section, on every screen size */
export const gaps = {
  experience: [
    { kind: 'shell', note: 'you can still hear the sea', at: '72%' },
    { kind: 'duck', note: 'debugging partner', at: '36%' },
  ],
  projects: [
    { kind: 'fossil', note: 'somebody’s first commit', at: '86%' },
    { kind: 'cat', note: 'my best friend. do not wake', at: '32%' },
  ],
  openSource: [
    { kind: 'chip', note: 'still blinking', at: '64%' },
    { kind: 'book', note: `reading: ${fact('Currently reading')}`, at: '26%' },
  ],
  skills: [
    { kind: 'piano', note: 'my other keyboard', at: '80%' },
    { kind: 'cassette', note: `on repeat: ${fact('Currently listening to')}`, at: '34%' },
  ],
  contact: [
    { kind: 'boot', note: 'for hiking, or walking and talking', at: '66%' },
    { kind: 'fondue', note: 'I’ll try any food once', at: '20%' },
  ],
} satisfies Record<string, Trinket[]>;

/** Down the right-hand margin, where the screen is wide enough to have one */
export const margin: Trinket[] = [
  { kind: 'worm', note: 'oh! hi', at: '5%' },
  { kind: 'coin', note: 'finders keepers', at: '15%' },
  { kind: 'horseshoe', note: 'from the lab with the horses', at: '27%' },
  { kind: 'bottle', note: 'the contact form is faster', at: '39%' },
  { kind: 'globe', note: 'Berlin, summer 2026', at: '52%' },
  { kind: 'fishbone', note: 'the cat was here', at: '64%' },
  { kind: 'key', note: 'opens nothing. yet', at: '76%' },
  { kind: 'anchor', note: 'so that’s where the boat’s went', at: '88%' },
];
