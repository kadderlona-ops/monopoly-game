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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/84"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FFF8EA] dark:bg-[#10172A] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-[#10172A] dark:text-[#FFF8EA] font-display">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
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
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
