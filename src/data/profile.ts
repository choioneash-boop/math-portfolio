export interface EducationItem {
  institution: string;
  unit: string;
  degree: string;
  period: string;
  location: string;
  details: string[];
}

export interface HonorItem {
  title: string;
  year: string;
  detail: string;
}

export interface LinkItem {
  label: string;
  href: string;
  external?: boolean;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export const PROFILE = {
  name: 'Wonjae Choi',
  tagline: 'Mathematics undergraduate at NYU Courant',
  location: 'New York, NY',
  bio: [
    'Undergraduate studying mathematics at the Courant Institute of Mathematical Sciences, New York University.',
    'Building rigorous theoretical foundations for applied mathematics and computer science—spanning real analysis, numerical algorithms, systems, and machine learning. This site serves as a concise CV alongside my distilled review notes, proofs, and problem write-ups.',
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/choioneash-boop', external: true },
    // Uncomment and update when ready:
    // { label: 'Email', href: 'mailto:your.email@nyu.edu' },
    // { label: 'LinkedIn', href: 'https://linkedin.com/in/your-handle', external: true },
    // { label: 'Resume (PDF)', href: './resume.pdf', external: true },
  ] as LinkItem[],
  education: [
    {
      institution: 'New York University',
      unit: 'Courant Institute of Mathematical Sciences',
      degree: 'B.A. in Mathematics',
      period: 'Expected 2029',
      location: 'New York, NY',
      details: [
        'Current / Upcoming: Honors Real Analysis, Honors Numerical Analysis.',
        'Completed: Honors Linear Algebra, Calculus III, Discrete Mathematics.',
      ],
    },
  ] as EducationItem[],
  honors: [
    {
      title: 'William Lowell Putnam Mathematical Competition',
      year: '2026',
      detail: '3 problems solved (first sitting).',
    },
    {
      title: 'American Invitational Mathematics Examination (AIME)',
      year: '2024',
      detail: 'Score: 10 / 15.',
    },
  ] as HonorItem[],
  skills: [
    {
      category: 'Mathematics & Theory',
      items: [
        'Real Analysis',
        'Numerical Analysis',
        'Linear Algebra',
        'Probability & Combinatorics',
      ],
    },
    {
      category: 'Engineering & Tools',
      items: ['Python', 'TypeScript', 'C++', 'React', 'LaTeX', 'Git'],
    },
  ] as SkillGroup[],
};
