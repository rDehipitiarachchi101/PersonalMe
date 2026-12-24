// Contributions to other people's projects, shown in the Open Source section between
// Projects and Skills. Adding one is a new entry here; put the newest first.
// Update `status` only once it's true on GitHub.

export interface Contribution {
  name: string;
  repoUrl: string;
  description: string;
  /** What I worked in, not everything the project uses. */
  tech: string[];
  /** Rounded down so it stays true, e.g. '470+'. */
  stars?: string;
  status: 'PR open' | 'Merged into contributor branch' | 'Merged';
  /** Short labeled paragraphs, in reading order. */
  notes: { label: string; text: string }[];
  links: { label: string; url: string }[];
}

export const openSource: Contribution[] = [
  {
    name: 'SheetAble',
    repoUrl: 'https://github.com/SheetAble/SheetAble',
    description: 'A self-hosted app for organizing sheet music',
    tech: ['Go'],
    stars: '470+',
    status: 'PR open',
    notes: [
      {
        label: 'Why SheetAble',
        text: 'I use it myself, and I want to contribute to projects I care about.',
      },
      { label: 'The bug', text: 'Renaming a sheet froze the app.' },
      {
        label: 'What I found',
        text: "The server was crashing. When a sheet's thumbnail was missing, a fatal error shut it down after the PDF had already been deleted. I posted the cause on the issue.",
      },
      {
        label: 'What I fixed',
        text: "While testing another contributor's fix, I noticed that renaming could leave the old PDF on disk. The author invited me to send a PR, so I wrote one that deletes the old file only after the database update commits.",
      },
    ],
    links: [
      { label: 'Issue #106', url: 'https://github.com/SheetAble/SheetAble/issues/106' },
      {
        label: "Other contributor's PR #108",
        url: 'https://github.com/SheetAble/SheetAble/pull/108',
      },
      { label: 'My PR', url: 'https://github.com/nicholasrossi0530/SheetAble/pull/1' },
    ],
  },
];
