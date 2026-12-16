import React, { useState } from 'react';
import { BookOpen, Cpu, Globe2, ShieldCheck, Users } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { Language, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';
import { BrandMark } from './BrandMark';
import { InfoModal } from './InfoModal';
import { ThemeLangControls } from './ThemeLangControls';

interface HomePageProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onPlayNow: () => void;
  onQuickBots: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  onPlayNow,
  onQuickBots,
}) => {
  const [activeInfo, setActiveInfo] = useState<'rules' | 'about' | 'privacy' | 'contact' | null>(null);

  const modalContent = (() => {
    if (activeInfo === 'rules') {
      return { title: t.infoModals.rulesTitle, paragraphs: t.infoModals.rulesBody };
    }
    if (activeInfo === 'about') {
      return { title: t.infoModals.aboutTitle, paragraphs: [t.infoModals.aboutBody] };
    }
    if (activeInfo === 'privacy') {
      return { title: t.infoModals.privacyTitle, paragraphs: [t.infoModals.privacyBody] };
    }
    if (activeInfo === 'contact') {
      return { title: t.infoModals.contactTitle, paragraphs: [t.infoModals.contactBody] };
    }
    return null;
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] dark:bg-[#10172A] text-[#10172A] dark:text-[#FFF8EA]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DCE3F0] dark:border-[#27355A] bg-[#FFF8EA]/95 dark:bg-[#0B1120]/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-wide font-display text-[#10172A] dark:text-[#FFF8EA] whitespace-nowrap shrink-0"
          >
            <BrandMark className="w-8 h-8" />
            <span>{t.brand}</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-[#10172A] dark:hover:text-[#FFF8EA] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.features}
            </a>
            <a
              href="#multiplayer"
              className="hover:text-[#10172A] dark:hover:text-[#FFF8EA] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.multiplayer}
            </a>
            <button
              type="button"
              onClick={() => {
                soundManager.unlock();
                soundManager.play('click');
                setActiveInfo('rules');
              }}
              className="hover:text-[#10172A] dark:hover:text-[#FFF8EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.rules}
            </button>
          </nav>

          <button
            type="button"
            data-start="true"
            onClick={() => {
              soundManager.unlock();
              soundManager.play('click');
              onPlayNow();
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-[#6941C6]/25"
          >
            {t.nav.playNow}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Stage */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-14">
          <div className="flex justify-end mb-4">
            <ThemeLangControls
              language={language}
              onChangeLanguage={onChangeLanguage}
              theme={theme}
              onToggleTheme={onToggleTheme}
            />
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-[#DCE3F0] dark:border-[#27355A] bg-[#10172A] text-[#FFF8EA] shadow-2xl">
            <div className="grid lg:grid-cols-12 items-stretch min-h-[460px]">
              <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-6 relative z-10">
                <h1 className="text-3xl sm:text-5xl font-bold leading-tight tracking-tight text-balance font-display text-[#FFF8EA]">
                  {t.hero.headline}
                </h1>
                <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      onPlayNow();
                    }}
                    className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 text-white text-base font-bold transition-all shadow-lg shadow-[#6941C6]/30 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.hero.playNow}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      setActiveInfo('rules');
                    }}
                    className="px-5 py-3.5 rounded-xl border border-[#27355A] hover:border-[#F4C76B] text-[#FFF8EA] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
                  >
                    <BookOpen className="w-4 h-4 text-[#F4C76B]" />
                    <span>{t.hero.howToPlay}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      onQuickBots();
                    }}
                    className="px-5 py-3.5 rounded-xl border border-[#27355A] bg-[#18223D]/85 hover:bg-[#1E2C4F] text-[#FFF8EA] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
                  >
                    <Cpu className="w-4 h-4 text-[#17B890]" />
                    <span>{t.hero.practiceBots}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-400 pt-2">
                  {t.hero.metaLine}
                </p>
              </div>

              <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-[#10172A]">
                <img
                  src="/src/assets/images/hero_board_tabletop_1797193259045.jpg"
                  alt="MONOPOLY ONLINE luxury tabletop board and brass dice"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#10172A] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#10172A] lg:via-[#10172A]/35 lg:to-transparent" />
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#10172A] dark:text-[#FFF8EA] mb-8 font-display">
            {t.features.heading}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {t.features.items.map((item, idx) => {
              const Icon = idx === 0 ? Users : idx === 1 ? Globe2 : ShieldCheck;
              const accent = idx === 0 ? '#24D6C5' : idx === 1 ? '#F4C76B' : '#17B890';
              return (
                <div
                  key={item.title}
                  className="rounded-2xl p-6 bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] space-y-3 shadow-sm hover:border-[#3987FF]/60 transition-colors"
                >
                  <Icon className="w-6 h-6" style={{ color: accent }} />
                  <h3 className="text-lg font-bold text-[#10172A] dark:text-[#FFF8EA]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How Multiplayer Works */}
        <section id="multiplayer" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#10172A] dark:text-[#FFF8EA] mb-8 font-display">
            {t.howItWorks.heading}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {t.howItWorks.steps.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl p-6 bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] space-y-2.5 shadow-sm"
              >
                <h3 className="text-base font-bold text-[#6941C6] dark:text-[#F4C76B]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DCE3F0] dark:border-[#27355A] bg-[#FFF8EA] dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <span>{t.footer.copyright}</span>
          <div className="flex items-center gap-6">
            {(['about', 'rules', 'privacy', 'contact'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  soundManager.unlock();
                  soundManager.play('click');
                  setActiveInfo(key);
                }}
                className="hover:text-[#10172A] dark:hover:text-[#FFF8EA] transition-colors cursor-pointer"
              >
                {t.footer[key]}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {modalContent && (
        <InfoModal
          title={modalContent.title}
          paragraphs={modalContent.paragraphs}
          closeLabel={t.infoModals.close}
          onClose={() => setActiveInfo(null)}
        />
      )}
    </div>
  );
};
