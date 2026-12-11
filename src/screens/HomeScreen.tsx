import { motion } from 'framer-motion';
import Mascot from '../components/Mascot';
import TopBar, { LangToggle, SoundToggle } from '../components/TopBar';
import { startLevelForAge } from '../engine/difficulty';
import { currentStreak } from '../engine/storage';
import { GAMES } from '../games';
import { useI18n } from '../i18n';
import { sfx } from '../i18n/sfx';
import { useStore } from '../store/AppStore';

export default function HomeScreen({
  onPlay,
  onStickers,
  onParent,
  onSwitch,
}: {
  onPlay: (gameId: string) => void;
  onStickers: () => void;
  onParent: () => void;
  onSwitch: () => void;
}) {
  const { t } = useI18n();
  const { profile } = useStore();
  if (!profile) return null;

  const totalStars = Object.values(profile.stats).reduce((s, g) => s + g.totalStars, 0);
  const streak = currentStreak(profile.playDays);

  return (
    <div className="flex flex-col gap-5 pb-10">
      <TopBar
        left={
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onSwitch();
            }}
            aria-label={t('profile.switch')}
            className="flex h-12 items-center gap-2 rounded-full bg-white/80 px-3 text-3xl shadow"
          >
            {profile.avatar}
          </button>
        }
        right={
          <>
            <SoundToggle />
            <LangToggle />
          </>
        }
      />

      <Mascot text={`${t('home.hello', { name: profile.name })} ${t('home.choose')}`} />

      <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-extrabold">
        <span className="rounded-full bg-white px-4 py-2 text-amber-600 shadow">
          ⭐ {totalStars} <span className="text-sm font-bold text-violet-500">{t('home.stars')}</span>
        </span>
        {streak > 0 && <span className="rounded-full bg-white px-4 py-2 text-orange-600 shadow">🔥 {t('home.streak', { n: streak })}</span>}
      </div>

      <div className="flex flex-col gap-4">
        {GAMES.map(({ game }, i) => {
          const stats = profile.stats[game.id];
          const level = stats?.skill.level ?? startLevelForAge(profile.age);
          return (
            <motion.button
              key={game.id}
              type="button"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * i }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                sfx.click();
                onPlay(game.id);
              }}
              className={`flex items-center gap-4 rounded-3xl bg-gradient-to-br ${game.color} p-5 text-left text-white shadow-[0_8px_0_rgba(0,0,0,0.18)]`}
            >
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/30 text-6xl" aria-hidden="true">
                {game.emoji}
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-2xl font-extrabold leading-tight">{t(game.titleKey)}</span>
                <span className="text-lg font-bold opacity-95">{t(game.descKey)}</span>
                <span className="mt-1 flex gap-2 text-sm font-extrabold">
                  <span className="rounded-full bg-white/30 px-3 py-0.5">{t('home.level', { n: level })}</span>
                  {stats && stats.totalStars > 0 && <span className="rounded-full bg-white/30 px-3 py-0.5">⭐ {stats.totalStars}</span>}
                </span>
              </span>
              <span className="text-4xl" aria-hidden="true">
                ▶️
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onStickers();
          }}
          className="flex min-h-[64px] items-center justify-center gap-2 rounded-2xl bg-white text-xl font-extrabold text-violet-700 shadow-[0_5px_0_#c4b5fd]"
        >
          📒 {t('home.stickers')}
          <span className="rounded-full bg-violet-100 px-2 text-base">{profile.stickers.length}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onParent();
          }}
          className="flex min-h-[64px] items-center justify-center gap-2 rounded-2xl bg-white/70 text-xl font-extrabold text-violet-700 shadow-[0_5px_0_#ddd6fe]"
        >
          🔒 {t('home.parent')}
        </button>
      </div>
    </div>
  );
}
