import React, { useMemo, useState } from 'react';
import { FileCheck, Search, X } from 'lucide-react';
import { searchEncyclopedia } from '../utils/searchEngine';

interface SearchViewProps {
  onOpenSection: (sectionId: string, branchId?: string) => void;
  onOpenVault: () => void;
}

const SUGGESTED_QUERIES = [
  'محمد علي',
  'دار المحكمة',
  'طابا',
  'أكتوبر',
  'الأهلي',
  'الزمالك',
  'الأندلس',
  'تمبكتو',
  'قناة السويس',
  'دستور 1923',
  'ثورة 25 يناير',
];

export const SearchView: React.FC<SearchViewProps> = ({
  onOpenSection,
  onOpenVault,
}) => {
  const [query, setQuery] = useState('');

  const groupedResults = useMemo(() => searchEncyclopedia(query), [query]);
  const entries = Array.from(groupedResults.entries());
  const totalHits = entries.reduce((sum, [, hits]) => sum + hits.length, 0);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 pb-10">
      <div className="card-gold rounded-2xl p-4 space-y-3">
        <h1 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
          <Search className="w-5 h-5 text-[#065F46]" />
          <span>البحث الشامل والفوري في الموسوعة</span>
        </h1>

        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl subtle-surface border" style={{ borderColor: 'var(--border-soft)' }}>
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن حضارة، حاكم، رئيس، وثيقة، تاريخ، لاعب، أو بطولة..."
            className="w-full bg-transparent outline-none text-sm font-semibold"
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery('')} className="cursor-pointer" aria-label="مسح البحث">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_QUERIES.map((tag) => (
            <button
              key={tag}
              onClick={() => setQuery(tag)}
              className="text-xs font-bold px-2.5 py-1 rounded-lg subtle-surface hover:border-[#C89D3C] border border-transparent cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {query.trim().length >= 2 && (
        <div className="text-xs sm:text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
          عدد النتائج المطابقة: {totalHits} نتيجة في {entries.length} تصنيف
        </div>
      )}

      {query.trim().length >= 2 && totalHits === 0 && (
        <div className="card-surface rounded-2xl p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          لا توجد نتائج مطابقة لعبارة «{query}». جرّب كلمة أقصر أو اختر من الكلمات المقترحة أعلاه.
        </div>
      )}

      <div className="space-y-4">
        {entries.map(([groupTitle, hits]) => (
          <section key={groupTitle} className="space-y-2">
            <h2
              className="text-xs sm:text-sm font-extrabold px-2"
              style={{ color: 'var(--accent-emerald)' }}
            >
              {groupTitle} ({hits.length})
            </h2>
            <div className="space-y-2">
              {hits.map((hit) => (
                <button
                  key={hit.id}
                  onClick={() =>
                    hit.kind === 'document'
                      ? onOpenVault()
                      : onOpenSection(hit.sectionId, hit.branchId)
                  }
                  className="w-full card-surface rounded-xl p-3.5 text-right hover:border-[#C89D3C] transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm flex items-center gap-1.5">
                      {hit.kind === 'document' && <FileCheck className="w-4 h-4 text-[#B45309]" />}
                      {hit.title}
                    </span>
                    <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--accent-gold)' }}>
                      {hit.period}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {hit.snippet}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
