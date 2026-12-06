import { EncyclopediaSection } from '../types/encyclopedia';
import { WORLD_SECTIONS_1 } from './worldSections1';
import { WORLD_SECTIONS_2 } from './worldSections2';
import { EGYPT_SECTIONS_1 } from './egyptSections1';
import { EGYPT_SECTIONS_2 } from './egyptSections2';
import { SPORTS_AND_DOCS_SECTIONS } from './sportsAndDocs';

export const ENCYCLOPEDIA_SECTIONS: EncyclopediaSection[] = [
  ...WORLD_SECTIONS_1,
  ...WORLD_SECTIONS_2.filter((s) => s.number < 7),
  ...EGYPT_SECTIONS_1,
  ...EGYPT_SECTIONS_2,
  ...WORLD_SECTIONS_2.filter((s) => s.number === 10),
  ...SPORTS_AND_DOCS_SECTIONS,
].sort((a, b) => a.number - b.number);

export function getSectionById(id: string): EncyclopediaSection | undefined {
  return ENCYCLOPEDIA_SECTIONS.find((s) => s.id === id);
}

export function getTotalBranchesCount(): number {
  return ENCYCLOPEDIA_SECTIONS.reduce((acc, s) => acc + s.branches.length, 0);
}
