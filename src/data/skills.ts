// One skills list for the whole site, merged from the resume's Skills section and
// the tools the projects actually use. Adding a skill is one line.

export interface SkillGroup {
  name: string;
  skills: string[];
}

export const skills: SkillGroup[] = [
  {
    name: 'Languages',
    skills: [
      'Python',
      'Java',
      'C++',
      'C',
      'JavaScript',
      'TypeScript',
      'Swift',
      'SQL',
      'HTML / CSS',
    ],
  },
  {
    name: 'Front end & mobile',
    skills: ['React', 'Next.js', 'SwiftUI', 'Astro', 'Tailwind CSS', 'HTML Canvas'],
  },
  {
    name: 'Back end & data',
    skills: [
      'Node.js',
      'Spring Boot',
      'REST APIs',
      'PostgreSQL',
      'MySQL',
      'Supabase',
      'Firebase',
      'Flyway',
    ],
  },
  {
    name: 'AI & computer vision',
    skills: [
      'ARKit',
      'Vision',
      'MediaPipe',
      'Claude API',
      'Machine learning',
      'pandas',
      'NumPy',
      'CuPy',
    ],
  },
  {
    name: 'Embedded',
    skills: ['C++ on ESP32-S3', 'Arduino', 'PlatformIO', 'IMU sensor fusion'],
  },
  {
    name: 'Tools & practices',
    skills: [
      'Git',
      'GitHub Actions',
      'Docker',
      'Testcontainers',
      'Claude Code',
      'Automated testing',
      'Agile',
    ],
  },
  {
    name: 'Certification',
    skills: ['AWS Certified Cloud Practitioner'],
  },
];
