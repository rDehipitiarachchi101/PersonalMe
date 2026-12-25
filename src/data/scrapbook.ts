// Content for the scrapbook About page (/about).
// Photos live in public/scrapbook/: `<id>.webp` (lightbox) and `<id>-sm.webp` (polaroid).

export interface ScrapbookPhoto {
  id: string;
  /** Large version, shown in the lightbox */
  image: string;
  /** Small version, shown on the polaroid */
  thumb: string;
  /** Pixel size of the large image, so the page reserves space before it loads */
  width: number;
  height: number;
  alt: string;
  /** Short handwritten line under the photo (optional: some photos speak for themselves) */
  caption?: string;
  date: string;
  location: string;
  /** One or two sentences shown when the photo is opened */
  story: string;
  /** Resting tilt in degrees (-3 to 3) */
  rotation: number;
  tapeColor: 'mint' | 'peach' | 'sky' | 'lilac';
}

// Cutout of Rison beside the page title. It's cropped at the waist, so it
// stands on the line under the title.
export const cutout = {
  src: '/scrapbook/me-cupcake.webp',
  alt: 'Rison smiling in a cream hoodie, holding a plate of desserts and a drink',
  width: 354,
  height: 621,
};

export const intro = [
  "You'll usually find me building something rather than searching for it, or in the library on a doomscroll session.",
  "I love my cat and working with animals in general, and I'll try any food once.",
  "In the summer of 2026 I studied abroad with Georgia Tech's College of Computing in Berlin, and these are a few pages from that trip.",
];

export interface Fact {
  label: string;
  value: string;
  /** Optional photo that pops up when the fact is hovered, focused or tapped */
  peek?: { src: string; alt: string; width: number; height: number };
}

export const facts: Fact[] = [
  {
    label: 'Currently reading',
    value: 'There Is No Antimemetics Division',
    // Cover from Open Library (openlibrary.org)
    peek: {
      src: '/scrapbook/fact-book.webp',
      alt: 'Book cover of There Is No Antimemetics Division by qntm: a tall dark monolith over a forest at sunset',
      width: 300,
      height: 500,
    },
  },
  {
    label: 'Currently listening to',
    value: '"So Many Details" by Toro y Moi',
    peek: {
      src: '/scrapbook/fact-song.webp',
      alt: "Album cover of Toro y Moi's Anything in Return: a colorful engraved portrait of a man lifting round blue glasses, inside a wavy black frame",
      width: 360,
      height: 360,
    },
  },
  {
    label: 'Off the keyboard',
    value: 'piano, hiking (or walking and talking)',
    peek: {
      src: '/scrapbook/fact-hiking.webp',
      width: 360,
      height: 480,
      alt: 'Selfie of Rison on a grassy mountain trail, with a friend walking behind',
    },
  },
  {
    label: 'Best friend',
    value: 'my cat',
    peek: {
      src: '/scrapbook/fact-cat.webp',
      width: 360,
      height: 480,
      alt: 'An orange and white tabby cat curled up in a fluffy grey bed, looking unimpressed',
    },
  },
];

// Stories are first drafts: rewrite them in your own words.
export const photos: ScrapbookPhoto[] = [
  {
    id: 'skydive',
    image: '/scrapbook/skydive.webp',
    thumb: '/scrapbook/skydive-sm.webp',
    width: 1200,
    height: 1600,
    alt: 'Rison and a friend in skydiving harnesses, smiling in front of a Skydive Luzern banner',
    caption: 'before the jump',
    date: 'Summer 2026',
    location: 'Skydive Luzern, Switzerland',
    story: 'Harnessed up and trying to look calm. The smiles are real, the calm was not.',
    rotation: -2.5,
    tapeColor: 'peach',
  },
  {
    id: 'eiger',
    image: '/scrapbook/eiger.webp',
    thumb: '/scrapbook/eiger-sm.webp',
    width: 1125,
    height: 1500,
    alt: 'Rison sitting in a green alpine meadow below an enormous grey rock face under a clear sky',
    date: 'Summer 2026',
    location: 'Eiger Trail, Grindelwald, Switzerland',
    story:
      'We stopped in the meadow under the north face. Photos never get the scale right, but this one comes close.',
    rotation: 2,
    tapeColor: 'mint',
  },
  {
    id: 'oeschinensee',
    image: '/scrapbook/oeschinensee.webp',
    thumb: '/scrapbook/oeschinensee-sm.webp',
    width: 1600,
    height: 1200,
    alt: 'A turquoise alpine lake with a band of low cloud across the cliffs behind it, two people on the pebbly shore',
    caption: 'rain day in Switzerland',
    date: 'Summer 2026',
    location: 'Oeschinensee, Kandersteg, Switzerland',
    story:
      'It rained the whole hike up. Then the cloud settled across the cliffs and the lake turned this color.',
    rotation: -1.5,
    tapeColor: 'sky',
  },
  {
    id: 'fondue',
    image: '/scrapbook/fondue.webp',
    thumb: '/scrapbook/fondue-sm.webp',
    width: 1200,
    height: 1600,
    alt: 'A fork dipping into cheese fondue in a red pot decorated with cows, next to a bottle of Rivella',
    caption: 'trying everything',
    date: 'Summer 2026',
    location: 'Switzerland',
    story: 'Fondue in a pot covered in cows, with a Rivella on the side. Of course I tried both.',
    rotation: 3,
    tapeColor: 'lilac',
  },
  {
    id: 'gosausee',
    image: '/scrapbook/gosausee.webp',
    thumb: '/scrapbook/gosausee-sm.webp',
    width: 1200,
    height: 1600,
    alt: 'Rison sitting on the rocky shore of a clear green lake, looking toward mountains reflected in the water',
    caption: 'bob ross painting',
    date: 'Summer 2026',
    location: 'Gosausee, Austria',
    story: 'The water was still enough to mirror the clouds.',
    rotation: -3,
    tapeColor: 'mint',
  },
  {
    id: 'train',
    image: '/scrapbook/train.webp',
    thumb: '/scrapbook/train-sm.webp',
    width: 766,
    height: 1021,
    alt: 'Rison and friends sitting and lying along the edge of a train platform at sunset, waiting',
    date: 'Summer 2026',
    location: 'Slovenia',
    story:
      'Somewhere between cities, with the train running late. Half the group gave up and lay down.',
    rotation: 1.5,
    tapeColor: 'peach',
  },
];
