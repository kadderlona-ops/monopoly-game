import React, { useEffect } from 'react';
import { Music, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { AudioSettings } from '../utils/audio';

interface AudioSettingsModalProps {
  t: TranslationBundle['game'];
  closeLabel: string;
  settings: AudioSettings;
  onUpdate: (next: Partial<AudioSettings>) => void;
  onClose: () => void;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  t,
  closeLabel,
  settings,
  onUpdate,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/84"
      role="dialog"
      aria-modal="true"
      aria-label={t.soundSettings}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FFF8EA] dark:bg-[#10172A] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {settings.muted ? (
              <VolumeX className="w-5 h-5 text-[#FF786F]" />
            ) : (
              <Volume2 className="w-5 h-5 text-[#F4C76B]" />
            )}
            <h3 className="text-lg font-bold text-[#10172A] dark:text-[#FFF8EA]">
              {t.soundSettings}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between gap-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <span>{t.muteAll}</span>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => onUpdate({ muted: e.target.checked })}
              className="w-4 h-4 accent-[#24D6C5]"
            />
          </label>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{t.masterVol}</span>
              <span className="tabular-nums">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onUpdate({ masterVolume: Number(e.target.value) })}
              className="w-full accent-[#24D6C5]"
            />
          </div>

          <div className="pt-2 border-t border-[#DCE3F0] dark:border-[#27355A] space-y-3">
            <label className="flex items-center justify-between gap-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#6941C6] dark:text-[#3987FF]" />
                {t.enableMusic}
              </span>
              <input
                type="checkbox"
                checked={settings.musicEnabled}
                onChange={(e) => onUpdate({ musicEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#6941C6]"
              />
            </label>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-300">
                <span>{t.musicVol}</span>
                <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdate({ musicVolume: Number(e.target.value) })}
                className="w-full accent-[#6941C6]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#DCE3F0] dark:border-[#27355A] space-y-3">
            <label className="flex items-center justify-between gap-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <span>{t.enableSfx}</span>
              <input
                type="checkbox"
                checked={settings.sfxEnabled}
                onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#17B890]"
              />
            </label>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-300">
                <span>{t.sfxVol}</span>
                <span className="tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#17B890]"
              />
            </div>
          </div>

          {/* Reduced Motion Toggle for Lower-Powered Mobile Devices */}
          <div className="pt-2 border-t border-[#DCE3F0] dark:border-[#27355A]">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#F4C76B]" />
                  <span>{t.reducedMotion}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.reducedMotionDesc}
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => onUpdate({ reducedMotion: e.target.checked })}
                className="w-4 h-4 mt-1 accent-[#F4C76B]"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 text-white text-sm font-semibold cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
