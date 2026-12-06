import React, { useState } from 'react';
import { ChevronDown, ChevronLeft, FileCheck, FolderOpen } from 'lucide-react';
import { ENCYCLOPEDIA_SECTIONS } from '../data/encyclopedia';
import { DOCUMENTS_VAULT } from '../data/interactiveData';
import { SectionIcon } from './SectionIcon';

interface IndexViewProps {
  offlineIds: string[];
  onOpenSection: (sectionId: string, branchId?: string) => void;
  onOpenVault: () => void;
}

export const IndexView: React.FC<IndexViewProps> = ({
  offlineIds,
  onOpenSection,
  onOpenVault,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    ENCYCLOPEDIA_SECTIONS.forEach((s) => {
      init[s.id] = true;
    });
    return init;
  });

  const toggle = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      <div className="card-gold rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-[#065F46]" />
            <span>الفهرس الهرمي الكامل للموسوعة</span>
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            تصفّح جميع الأقسام الـ 12 والفروع التفصيلية والفرع الرياضي وخزينة الوثائق للانتقال الفوري.
          </p>
        </div>
        <button
          onClick={onOpenVault}
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center gap-2 shrink-0 cursor-pointer"
          style={{ backgroundColor: '#1E3A8A' }}
        >
          <FileCheck className="w-4 h-4" />
          <span>خزينة الوثائق ({DOCUMENTS_VAULT.length})</span>
        </button>
      </div>

      <div className="space-y-3 pb-6">
        {ENCYCLOPEDIA_SECTIONS.map((section) => {
          const isOpen = !!expanded[section.id];
          const isSaved = offlineIds.includes(section.id);
          return (
            <div key={section.id} className="card-surface rounded-2xl overflow-hidden">
              <button
                onClick={() => toggle(section.id)}
                className="w-full p-4 flex items-center justify-between gap-3 text-right cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-sm"
                    style={{
                      backgroundColor: 'var(--accent-emerald-soft)',
                      color: 'var(--accent-emerald)',
                    }}
                  >
                    <SectionIcon name={section.iconName} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
                      القسم {section.number} • {section.period} {isSaved ? '• محفوظ أوفلاين ✓' : ''}
                    </div>
                    <div className="font-extrabold text-sm sm:text-base">{section.title}</div>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronDown className="w-5 h-5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                ) : (
                  <ChevronLeft className="w-5 h-5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                )}
              </button>

              {isOpen && (
                <div
                  className="border-t px-4 py-3 space-y-2"
                  style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-app)' }}
                >
                  {section.branches.map((branch, idx) => (
                    <button
                      key={branch.id}
                      onClick={() => onOpenSection(section.id, branch.id)}
                      className="w-full card-surface rounded-xl p-3 text-right hover:border-[#C89D3C] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="font-bold text-xs sm:text-sm">
                          {idx + 1}. {branch.title}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {branch.period} — {branch.summary}
                        </div>
                      </div>
                      <span
                        className="text-xs font-bold shrink-0"
                        style={{ color: 'var(--accent-emerald)' }}
                      >
                        اقرأ ←
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
