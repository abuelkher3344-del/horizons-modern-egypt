import { ENCYCLOPEDIA_SECTIONS } from '../data/encyclopedia';
import { DOCUMENTS_VAULT } from '../data/interactiveData';

export interface SearchHit {
  id: string;
  kind: 'branch' | 'document';
  sectionId: string;
  sectionNumber: number;
  sectionTitle: string;
  branchId?: string;
  title: string;
  snippet: string;
  period: string;
}

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652]/g, '')
    .trim();
}

export function searchEncyclopedia(rawQuery: string): Map<string, SearchHit[]> {
  const q = normalizeArabic(rawQuery);
  const grouped = new Map<string, SearchHit[]>();
  if (q.length < 2) return grouped;

  const pushHit = (groupName: string, hit: SearchHit) => {
    const arr = grouped.get(groupName) || [];
    arr.push(hit);
    grouped.set(groupName, arr);
  };

  for (const section of ENCYCLOPEDIA_SECTIONS) {
    const groupLabel = `${section.number}. ${section.shortTitle}`;
    for (const branch of section.branches) {
      const haystack = normalizeArabic(
        [
          section.title,
          branch.title,
          branch.period,
          branch.summary,
          branch.keyFigures.join(' '),
          branch.paragraphs.join(' '),
          branch.evidenceNote,
          branch.sources.join(' '),
          (branch.timeline || []).map((t) => `${t.year} ${t.title} ${t.detail}`).join(' '),
        ].join(' ')
      );

      if (haystack.includes(q)) {
        // Find best matching paragraph for snippet
        const matchingPara =
          branch.paragraphs.find((p) => normalizeArabic(p).includes(q)) || branch.summary;
        const snippet =
          matchingPara.length > 155 ? `${matchingPara.slice(0, 155)}...` : matchingPara;
        pushHit(groupLabel, {
          id: `b-${branch.id}`,
          kind: 'branch',
          sectionId: section.id,
          sectionNumber: section.number,
          sectionTitle: section.shortTitle,
          branchId: branch.id,
          title: branch.title,
          snippet,
          period: branch.period,
        });
      }
    }
  }

  for (const doc of DOCUMENTS_VAULT) {
    const haystack = normalizeArabic(
      `${doc.title} ${doc.date} ${doc.source} ${doc.summary} ${doc.quote} ${doc.tags.join(' ')}`
    );
    if (haystack.includes(q)) {
      pushHit('خزينة الوثائق والمواثيق', {
        id: `d-${doc.id}`,
        kind: 'document',
        sectionId: doc.sectionId,
        sectionNumber: 12,
        sectionTitle: doc.sectionTitle,
        title: doc.title,
        snippet: doc.quote,
        period: doc.date,
      });
    }
  }

  return grouped;
}
