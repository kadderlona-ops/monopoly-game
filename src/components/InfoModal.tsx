import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface InfoModalProps {
  title: string;
  paragraphs: string[];
  closeLabel: string;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({
  title,
  paragraphs,
  closeLabel,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060B18]/75"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] font-display">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#192852] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 max-h-[60vh] overflow-y-auto pe-1">
          {paragraphs.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
