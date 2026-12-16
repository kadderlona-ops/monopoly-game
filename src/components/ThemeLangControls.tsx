import React from 'react';
import { Globe, Moon, Sun } from 'lucide-react';
import { Language, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';

interface ThemeLangControlsProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ThemeLangControls: React.FC<ThemeLangControlsProps> = ({
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
}) => {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] bg-[#FFF8EA] dark:bg-[#18223D] p-1">
        <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 mx-1.5" aria-hidden="true" />
        {(['en', 'fr', 'ar'] as Language[]).map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => {
              soundManager.unlock();
              soundManager.play('click');
              onChangeLanguage(lang);
            }}
            className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              language === lang
                ? 'bg-gradient-to-r from-[#6941C6] to-[#3987FF] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#10172A] dark:hover:text-[#FFF8EA]'
            }`}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          soundManager.unlock();
          soundManager.play('click');
          onToggleTheme();
        }}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="p-2 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] bg-[#FFF8EA] dark:bg-[#18223D] text-[#10172A] dark:text-[#FFF8EA] hover:border-[#24D6C5] transition-colors cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4C76B]" /> : <Moon className="w-4 h-4 text-[#6941C6]" />}
      </button>
    </div>
  );
};
