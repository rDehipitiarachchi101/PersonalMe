// Work and research roles, shown in the Experience section above Projects.
// Adding a role is one entry here. `projects` lists ids of files in
// src/content/projects/; a typo there fails the build instead of making a dead link.

export interface Role {
  role: string;
  org: string;
  /** Optional page that confirms the role, e.g. the lab's people page. */
  orgUrl?: string;
  /** Year and month the role started, e.g. '2026-08'. */
  start: string;
  /** Year and month it ended; leave out while the role is current. */
  end?: string;
  summary: string;
  projects?: string[];
  /** Titles held before `role` at the same org, newest first. Shows a promotion as one entry. */
  earlier?: Title[];
}

/** One title within a role: everything except the org. */
export type Title = Omit<Role, 'org' | 'orgUrl' | 'earlier'>;

export const experience: Role[] = [
  {
    role: 'Senior iOS Developer',
    org: 'Georgia Tech iOS Club',
    start: '2027-01',
    summary: 'Promoted to senior developer for Spring 2027.',
    earlier: [
      {
        role: 'Junior iOS Developer',
        start: '2026-01',
        end: '2026-12',
        summary:
          "Spring 2026: built the animated drinks screen for a team SwiftUI caffeine tracker. Fall 2026: built the computer vision pipeline for AccessAble, an iOS navigation app for blind and low-vision users, which won Overall Best App at the club's Fall 2026 Demo.",
        projects: ['accessable'],
      },
    ],
  },
  {
    role: 'Undergraduate Researcher',
    org: 'GT Animal Lab, BEATS',
    orgUrl: 'https://animallab.cc.gatech.edu/people',
    start: '2026-08',
    summary:
      'Built a browser-based rider lean tracker and a wireless IMU lean sensor for equine-assisted therapy research.',
    projects: ['lean-tracker', 'capsule-lean-sensor'],
  },
  {
    role: 'Software Engineer Intern',
    org: 'BloomStreet AI',
    orgUrl: 'https://www.bloomstreet.ai/',
    start: '2026-06',
    summary:
      'Work on an AI-powered CRM for small businesses. Made large email campaigns reach every recipient, and built the PostgreSQL tables behind email distribution lists (TypeScript, Next.js).',
  },
  {
    role: 'Developer',
    org: 'Meal Quest, CBC Hackathon (Spring 2026)',
    start: '2026-04',
    end: '2026-04',
    summary:
      'Team of 5, 3 hours, featured on NBC News: built the WhatsApp channel (Twilio webhooks, nudges, quick replies) and helped write Sage, the AI coach that uses Claude Opus to plan meals around your calendar.',
    projects: ['meal-quest'],
  },
  {
    role: 'Machine Learning Research Intern',
    org: 'Georgia State University, Optoelectronics Lab',
    start: '2024-05',
    end: '2024-10',
    summary:
      "Parallelized an ML program on GSU's Galileo HPC cluster (about 30% faster) and built a Random Forest that identified 20+ biomarkers for early detection of ulcerative colitis.",
  },
  {
    role: 'Research Assistant',
    org: 'Georgia State University, Radon Lab',
    orgUrl: 'https://csds.gsu.edu/profile/ashwin-ashok/',
    start: '2022-10',
    end: '2025-05',
    summary:
      "Under Dr. Ashwin Ashok, set up radon sensors in 10 Atlanta-area homes and logged their readings every month. Looked into possible causes of high readings, such as road vibrations and loose soil. Wrote reports comparing each home's radon with safe levels and told the most at-risk households what to do about it.",
  },
];

// Current roles first, then the most recent start.
export const sortedExperience = [...experience].sort(
  (a, b) => Number(Boolean(a.end)) - Number(Boolean(b.end)) || b.start.localeCompare(a.start),
);

const month = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export function dateRange({ start, end }: Title) {
  // A one-month role (like a hackathon) shows a single date, not "Apr 2026 – Apr 2026".
  if (end === start) return month(start);
  return `${month(start)} – ${end ? month(end) : 'Present'}`;
}
