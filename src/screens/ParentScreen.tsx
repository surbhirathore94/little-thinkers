import { useMemo, useRef, useState } from 'react';
import BigButton from '../components/BigButton';
import TopBar, { LangToggle } from '../components/TopBar';
import { exportJson, importJson, type Profile } from '../engine/storage';
import { GAMES } from '../games';
import { useI18n } from '../i18n';
import { hasVoice } from '../i18n/speech';
import { useStore } from '../store/AppStore';

/* ---------- PIN pad ---------- */

function PinPad({ title, error, onComplete }: { title: string; error?: string | null; onComplete: (pin: string) => void }) {
  const [value, setValue] = useState('');
  const press = (d: string) => {
    const next = (value + d).slice(0, 4);
    setValue(next);
    if (next.length === 4) {
      window.setTimeout(() => {
        onComplete(next);
        setValue('');
      }, 150);
    }
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-center text-xl font-extrabold text-violet-900">{title}</p>
      <div className="flex gap-3" aria-label={`${value.length}/4`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-5 w-5 rounded-full ${i < value.length ? 'bg-violet-600' : 'bg-violet-200'}`} />
        ))}
      </div>
      {error && (
        <p className="text-lg font-bold text-rose-600" role="alert">
          {error}
        </p>
      )}
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((d, i) =>
          d === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => (d === '⌫' ? setValue((v) => v.slice(0, -1)) : press(d))}
              className="h-16 w-16 rounded-2xl bg-white text-3xl font-extrabold text-violet-800 shadow-[0_4px_0_#c4b5fd] active:translate-y-1"
            >
              {d}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useI18n();
  const { data, setPin } = useStore();
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const [answer, setAnswer] = useState('');
  const sum = useMemo(() => {
    const a = 20 + Math.floor(Math.random() * 40);
    const b = 20 + Math.floor(Math.random() * 40);
    return { a, b };
  }, []);

  if (forgot) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-xl font-extrabold text-violet-900">{t('par.sum', sum)}</p>
        <input
          inputMode="numeric"
          value={answer}
          onChange={(e) => setAnswer(e.target.value.replace(/\D/g, '').slice(0, 3))}
          className="min-h-[60px] w-32 rounded-2xl border-4 border-violet-200 bg-white text-center text-3xl font-extrabold"
        />
        <BigButton
          disabled={Number(answer) !== sum.a + sum.b}
          onClick={() => {
            setPin(null);
            setForgot(false);
          }}
        >
          {t('common.ok')}
        </BigButton>
      </div>
    );
  }

  if (data.parentPin === null) {
    return (
      <PinPad
        title={first === null ? t('par.setPin') : t('par.confirmPin')}
        error={error}
        onComplete={(pin) => {
          if (first === null) {
            setFirst(pin);
            setError(null);
          } else if (pin === first) {
            setPin(pin);
            onUnlock();
          } else {
            setFirst(null);
            setError(t('par.pinMismatch'));
          }
        }}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <PinPad
        title={t('par.enterPin')}
        error={error}
        onComplete={(pin) => {
          if (pin === data.parentPin) onUnlock();
          else setError(t('par.wrongPin'));
        }}
      />
      <button type="button" onClick={() => setForgot(true)} className="min-h-[48px] px-4 text-base font-bold text-violet-600 underline">
        {t('par.forgot')}
      </button>
    </div>
  );
}

/* ---------- dashboard ---------- */

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-white px-4 text-lg font-bold text-violet-900 shadow"
    >
      <span>{label}</span>
      <span className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}>
        <span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`} />
      </span>
    </button>
  );
}

function ProgressCard({ profile }: { profile: Profile }) {
  const { t } = useI18n();

  const rows = GAMES.map(({ game }) => {
    const s = profile.stats[game.id];
    const accuracy = s && s.answered > 0 ? s.firstTry / s.answered : null;
    return { game, s, accuracy };
  });
  const rated = rows.filter((r) => r.s && r.s.answered >= 10 && r.accuracy !== null);
  const strongest = rated.length >= 2 ? [...rated].sort((a, b) => b.accuracy! - a.accuracy!)[0] : null;
  const weakest = rated.length >= 2 ? [...rated].sort((a, b) => a.accuracy! - b.accuracy!)[0] : null;
  const showInsights = strongest && weakest && strongest.game.id !== weakest.game.id;

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white/80 p-4 shadow">
      <h2 className="text-xl font-extrabold text-violet-900">{t('par.overview', { name: profile.name })}</h2>
      <p className="text-base font-bold text-violet-600">{t('par.time', { n: Math.round(profile.minutesPlayed) })}</p>

      {rows.map(({ game, s, accuracy }) => (
        <div key={game.id} className="flex flex-col gap-1 rounded-2xl bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-extrabold text-violet-900">
              {game.emoji} {t(game.skillKey)}
            </span>
            {s && <span className="text-sm font-bold text-violet-500">{t('home.level', { n: s.skill.level })}</span>}
          </div>
          {s && accuracy !== null ? (
            <>
              <div className="h-4 overflow-hidden rounded-full bg-violet-100" role="img" aria-label={`${Math.round(accuracy * 100)}%`}>
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round(accuracy * 100)}%` }} />
              </div>
              <div className="flex justify-between text-sm font-bold text-violet-600">
                <span>
                  {t('par.accuracy')}: {Math.round(accuracy * 100)}%
                </span>
                <span>
                  {t('par.rounds')}: {s.rounds} · ⭐ {s.totalStars}
                </span>
              </div>
            </>
          ) : (
            <span className="text-sm font-bold text-violet-400">{t('par.notStarted')}</span>
          )}
        </div>
      ))}

      <div className="rounded-2xl bg-violet-50 p-3 text-base font-bold text-violet-800">
        {showInsights ? (
          <>
            <p>💪 {t('par.insight.strong', { skill: t(strongest.game.skillKey) })}</p>
            <p>🌱 {t('par.insight.practice', { skill: t(weakest.game.skillKey) })}</p>
          </>
        ) : (
          <p>{t('par.insight.none')}</p>
        )}
      </div>
      <p className="text-base font-bold text-violet-700">💬 {t('par.tip')}</p>
    </section>
  );
}

function Dashboard({ onLock, onAddPlayer }: { onLock: () => void; onAddPlayer: () => void }) {
  const { t, lang } = useI18n();
  const { data, profile, setSetting, setPin, deleteProfile, replaceData } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const voiceOk = hasVoice(lang);

  const download = () => {
    const blob = new Blob([exportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `little-thinkers-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const parsed = importJson(await file.text());
    if (parsed) {
      replaceData(parsed);
      setImportMsg(t('par.importOk'));
    } else {
      setImportMsg(t('par.importFail'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {profile && <ProgressCard profile={profile} />}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold text-violet-900">{t('par.settings')}</h2>
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-2 shadow">
          <span className="text-lg font-bold text-violet-900">{t('par.language')}</span>
          <LangToggle />
        </div>
        <Toggle label={t('par.sound')} on={data.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle label={t('par.voice')} on={data.voice} onChange={(v) => setSetting('voice', v)} />
        <Toggle label={t('par.motion')} on={data.reducedMotion} onChange={(v) => setSetting('reducedMotion', v)} />
        {data.voice && voiceOk === false && (
          <p className="rounded-2xl bg-amber-100 px-4 py-3 text-base font-bold text-amber-900" role="note">
            {t('par.voiceMissing', { lang: t(`lang.${lang}`) })}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold text-violet-900">{t('par.data')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <BigButton variant="secondary" onClick={download} className="text-base">
            ⬇️ {t('par.export')}
          </BigButton>
          <BigButton variant="secondary" onClick={() => fileRef.current?.click()} className="text-base">
            ⬆️ {t('par.import')}
          </BigButton>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        {importMsg && (
          <p className="text-center text-base font-bold text-violet-700" role="status">
            {importMsg}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold text-violet-900">{t('par.players')}</h2>
        <BigButton variant="secondary" onClick={onAddPlayer} className="text-base">
          ➕ {t('par.addPlayer')}
        </BigButton>
        <BigButton
          variant="secondary"
          className="text-base"
          onClick={() => {
            setPin(null);
            onLock();
          }}
        >
          🔑 {t('par.changePin')}
        </BigButton>
        {profile && (
          <BigButton
            variant="ghost"
            className="text-base !text-rose-700"
            onClick={() => {
              if (window.confirm(t('par.deleteConfirm', { name: profile.name }))) deleteProfile(profile.id);
            }}
          >
            🗑️ {t('par.deleteProfile')}
          </BigButton>
        )}
      </section>
    </div>
  );
}

export default function ParentScreen({ onBack, onAddPlayer }: { onBack: () => void; onAddPlayer: () => void }) {
  const { t } = useI18n();
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div className="flex flex-col gap-5 pb-10">
      <TopBar
        left={
          <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow">
            ⬅️
          </button>
        }
        title={`🔒 ${t('par.title')}`}
        right={<span className="w-12" />}
      />
      {unlocked ? <Dashboard onLock={() => setUnlocked(false)} onAddPlayer={onAddPlayer} /> : <PinGate onUnlock={() => setUnlocked(true)} />}
    </div>
  );
}
