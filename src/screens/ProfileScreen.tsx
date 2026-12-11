import { motion } from 'framer-motion';
import { useState } from 'react';
import BigButton from '../components/BigButton';
import Mascot from '../components/Mascot';
import TopBar, { LangToggle } from '../components/TopBar';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

const AVATARS = ['🦁', '🐼', '🦊', '🐯', '🐸', '🐵', '🦄', '🐙'];
const AGES = [5, 6, 7, 8];

export default function ProfileScreen({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const { data, selectProfile, addProfile } = useStore();
  const [creating, setCreating] = useState(data.profiles.length === 0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [age, setAge] = useState(6);

  if (!creating) {
    return (
      <div className="flex flex-col gap-6 pb-10">
        <TopBar
          left={
            onCancel && (
              <button type="button" onClick={onCancel} aria-label={t('common.back')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow">
                ⬅️
              </button>
            )
          }
          right={<LangToggle />}
        />
        <Mascot text={t('profile.welcome')} />
        <div className="grid grid-cols-2 gap-4">
          {data.profiles.map((p) => (
            <motion.button
              key={p.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                selectProfile(p.id);
                onDone();
              }}
              className="flex flex-col items-center gap-2 rounded-3xl bg-white p-5 shadow-[0_6px_0_#c4b5fd]"
            >
              <span className="text-6xl">{p.avatar}</span>
              <span className="text-2xl font-extrabold text-violet-900">{p.name}</span>
            </motion.button>
          ))}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setCreating(true)}
            className="flex flex-col items-center justify-center gap-2 rounded-3xl border-4 border-dashed border-violet-300 bg-white/50 p-5"
          >
            <span className="text-6xl">➕</span>
            <span className="text-xl font-extrabold text-violet-700">{t('profile.new')}</span>
          </motion.button>
        </div>
      </div>
    );
  }

  const canStart = name.trim().length > 0;
  return (
    <div className="flex flex-col gap-6 pb-10">
      <TopBar
        left={
          data.profiles.length > 0 && (
            <button type="button" onClick={() => setCreating(false)} aria-label={t('common.back')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow">
              ⬅️
            </button>
          )
        }
        right={<LangToggle />}
      />
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-violet-900">{t('app.title')}</h1>
        <p className="text-lg font-bold text-violet-600">{t('app.tagline')}</p>
      </div>
      <Mascot text={t('profile.welcome')} />

      <label className="flex flex-col gap-2">
        <span className="text-lg font-extrabold text-violet-800">{t('profile.name')}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 12))}
          placeholder={t('profile.namePlaceholder')}
          className="min-h-[60px] rounded-2xl border-4 border-violet-200 bg-white px-4 text-2xl font-bold text-violet-950 placeholder:text-violet-300"
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-lg font-extrabold text-violet-800">{t('profile.avatar')}</span>
        <div className="grid grid-cols-4 gap-3">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={avatar === a}
              onClick={() => setAvatar(a)}
              className={`aspect-square rounded-2xl text-5xl ${avatar === a ? 'bg-violet-200 ring-4 ring-violet-500' : 'bg-white shadow'}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-lg font-extrabold text-violet-800">{t('profile.age')}</span>
        <div className="grid grid-cols-4 gap-3">
          {AGES.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={age === a}
              onClick={() => setAge(a)}
              className={`min-h-[64px] rounded-2xl text-3xl font-extrabold ${age === a ? 'bg-violet-600 text-white' : 'bg-white text-violet-700 shadow'}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <BigButton
        disabled={!canStart}
        onClick={() => {
          addProfile({ name: name.trim(), avatar, age });
          onDone();
        }}
      >
        {t('profile.start')} 🚀
      </BigButton>
    </div>
  );
}
