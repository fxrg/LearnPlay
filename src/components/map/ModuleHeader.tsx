import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Module } from '@/types/curriculum';

interface ModuleHeaderProps {
  module: Module;
  completedCount: number;
  totalCount: number;
}

/**
 * Plain page card showing module title, file name, and slide count (DESIGN.md §6).
 */
export function ModuleHeader({ module, completedCount, totalCount }: ModuleHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="page-card rounded-lg p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h2
          className="text-xl md:text-2xl font-extrabold leading-[1.3] text-text"
          dir="auto"
        >
          {module.title}
        </h2>
        <span className="shrink-0 px-2.5 py-1 rounded-lg bg-surface border border-border text-xs font-extrabold tabular-nums text-muted">
          {completedCount}/{totalCount}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
        <span className="inline-flex items-center gap-1.5 font-mono truncate max-w-[220px]" dir="ltr">
          <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
          <span className="truncate">{module.fileName}</span>
        </span>
        <span>{t('map.slideCount', { count: module.slideCount })}</span>
      </div>
    </div>
  );
}
