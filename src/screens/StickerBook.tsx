import { motion } from 'framer-motion';
import { useState } from 'react';
import TopBar from '../components/TopBar';
import { STICKERS } from '../engine/stickers';
import { GAMES } from '../games';
import { useI18n } from '../i18n';
import { sfx } from '../i18n/sfx';
import { useStore } from '../store/AppStore';

export default function StickerBook({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  const { profile } = useStore();
  const [wiggle, setWiggle] = useState<string | null>(null);
  if (!profile) return null;

  const sections = [
    ...GAMES.map(({ game }) => ({ id: game.id, title: `${game.emoji} ${t(game.titleKey)}` })),
    { id: 'general', title: `🌟 ${t('home.stars')}` },
  ];

  return (
    <div className="flex flex-col gap-5 pb-10">
      <TopBar
        left={
          <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow">
            ⬅️
          </button>
        }
        title={t('stk.title')}
        right={<span className="w-12" />}
      />

      {sections.map((sec) => {
        const items = STICKERS.filter((s) => (s.gameId ?? 'general') === sec.id);
        if (items.length === 0) return null;
        return (
          <section key={sec.id} className="flex flex-col gap-3">
            <h2 className="text-xl font-extrabold text-violet-800">{sec.title}</h2>
            <div className="grid grid-cols-3 gap-3">
              {items.map((s) => {
                const owned = profile.stickers.includes(s.id);
                return (
                  <motion.button
                    key={s.id}
                    type="button"
                    whileTap={owned ? { scale: 0.9, rotate: 6 } : undefined}
                    animate={wiggle === s.id ? { rotate: [0, -10, 10, -6, 6, 0] } : {}}
                    onClick={() => {
                      sfx.click();
                      setWiggle(s.id);
                      window.setTimeout(() => setWiggle(null), 500);
                    }}
                    className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-3xl p-2 ${
                      owned ? 'bg-white shadow-[0_5px_0_#c4b5fd]' : 'border-4 border-dashed border-violet-200 bg-white/40'
                    }`}
                    aria-label={owned ? t(s.nameKey) : t('stk.locked')}
                  >
                    <span className={`text-5xl ${owned ? '' : 'opacity-30 grayscale'}`}>{owned ? s.emoji : '❓'}</span>
                    <span className="text-sm font-extrabold leading-tight text-violet-800">{owned ? t(s.nameKey) : ''}</span>
                  </motion.button>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="text-center text-base font-bold text-violet-500">{t('stk.locked')}</p>
    </div>
  );
}
