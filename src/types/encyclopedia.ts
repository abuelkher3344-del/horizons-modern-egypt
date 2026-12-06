export type ThemeMode = 'heritage' | 'sepia' | 'night';

export type SectionCategory = 'world' | 'egypt' | 'modern' | 'sports' | 'documents';

export interface TimelineEvent {
  year: string;
  title: string;
  detail: string;
}

export interface DocumentEvidence {
  id: string;
  title: string;
  date: string;
  source: string;
  summary: string;
  quote: string;
  sectionId: string;
  sectionTitle: string;
  tags: string[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SubBranch {
  id: string;
  sectionId: string;
  title: string;
  period: string;
  summary: string;
  keyFigures: string[];
  paragraphs: string[];
  evidenceNote: string;
  sources: string[];
  timeline?: TimelineEvent[];
}

export interface EncyclopediaSection {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  period: string;
  category: SectionCategory;
  accentColor: 'emerald' | 'lapis' | 'gold';
  iconName: string;
  overview: string;
  branches: SubBranch[];
  quiz: QuizQuestion[];
}

export interface EraIntersection {
  id: string;
  periodLabel: string;
  title: string;
  description: string;
  events: {
    region: string;
    year: string;
    event: string;
    sectionId: string;
  }[];
}

export interface EraComparisonItem {
  id: string;
  title: string;
  period: string;
  region: string;
  governance: string;
  economy: string;
  scienceAndCulture: string;
  turningPoint: string;
  legacy: string;
}

export interface ReadingPosition {
  sectionId: string;
  branchId: string;
  paragraphIndex: number;
  updatedAt: number;
}
