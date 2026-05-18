export type PhaseName = 'LANCEMENT' | 'AUTORITÉ' | 'CONVERSION';
export type PillarName = 'MANIFESTE' | 'OFFRE' | 'PREUVE' | 'ÉDUCATION' | 'COULISSES';

export interface Post {
  id: string;
  phase: PhaseName;
  week: string;
  date: string; // YYYY-MM-DD
  day: string;
  time: string;
  pillar: PillarName;
  format: string;
  isCarousel: boolean;
  hook: string;
  description: string;
  cta: string;
  status: string;
}

export interface Phase {
  name: PhaseName;
  weeks: string;
  objective: string;
  kpi: string;
}

export interface Pillar {
  name: PillarName;
  share: string;
  role: string;
  angles: string;
}

export interface StoryDay {
  day: string;
  type: string;
  content: string;
  tool: string;
  goal: string;
}

export interface Kpi {
  indicator: string;
  objective: string;
  month1: string;
  month2: string;
  month3: string;
}

export interface HashtagGroup {
  level: string;
  tags: string;
  usage: string;
}

export interface CalendrierData {
  meta: {
    title: string;
    duration: string;
    rhythm: string;
    stories: string;
    startDate: string;
    endDate: string;
    totalPosts: number;
    totalCarousels: number;
  };
  phases: Phase[];
  pillars: Pillar[];
  posts: Post[];
  stories: StoryDay[];
  kpis: Kpi[];
  hashtags: HashtagGroup[];
}

export interface Carousel {
  file: string;
  title: string;
  date: string;
  style: 'light' | 'dark';
  tag?: string;
}
