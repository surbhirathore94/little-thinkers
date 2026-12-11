import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';
import { sfx } from '../i18n/sfx';

/** English / Hindi switch, one tap. */
export function LangToggle() {
  const { lang, t } = useI18n();
  const { setLang } = useStore();
  return (
    <div className="flex overflow-hidden rounded-full bg-white/80 text-base font-extrabold shadow" role="group">
      {(['en', 'hi'] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => {
            sfx.click();
            setLang(l);
          }}
          className={`min-h-[44px] min-w-[56px] px-3 ${lang === l ? 'bg-violet-600 text-white' : 'text-violet-700'}`}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}

export function SoundToggle() {
  const { data, setSetting } = useStore();
  return (
    <button
      type="button"
      aria-label="sound"
      aria-pressed={data.sound}
      onClick={() => setSetting('sound', !data.sound)}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-2xl shadow"
    >
      {data.sound ? '🔊' : '🔇'}
    </button>
  );
}

export default function TopBar({ left, title, right }: { left?: ReactNode; title?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 py-3" style={{ paddingTop: 'max(0.75rem, var(--safe-top))' }}>
      <div className="flex min-w-[48px] items-center gap-2">{left}</div>
      {title && <h1 className="flex-1 text-center text-2xl font-extrabold text-violet-900">{title}</h1>}
      <div className="flex items-center justify-end gap-2">{right}</div>
    </header>
  );
}
