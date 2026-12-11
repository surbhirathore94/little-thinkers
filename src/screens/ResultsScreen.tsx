import { motion } from 'framer-motion';
import { useEffect } from 'react';
import BigButton from '../components/BigButton';
import Confetti from '../components/Confetti';
import Mascot from '../components/Mascot';
import Stars from '../components/Stars';
import { QUESTIONS_PER_ROUND } from '../engine/session';
import { STICKERS } from '../engine/stickers';
import { useI18n } from '../i18n';
import { sfx } from '../i18n/sfx';
import type { RoundOutcome } from '../store/AppStore';

/** After this many rounds in one sitting we gently steer towards a break. */
export const BREAK_AFTER_ROUNDS = 3;

export default function ResultsScreen({
  outcome,
  firstTry,
  roundsThisSitting,
  onAgain,
  onHome,
}: {
  outcome: RoundOutcome;
  firstTry: number;
  roundsThisSitting: number;
  onAgain: () => void;
  onHome: () => void;
}) {
  const { t } = useI18n();
  const stickers = STICKERS.filter((s) => outcome.newStickers.includes(s.id));
  const takeBreak = roundsThisSitting >= BREAK_AFTER_ROUNDS;

  useEffect(() => {
    sfx.win();
  }, []);

  return (
    <div className="flex flex-col items-center gap-6 pb-10 pt-8">
      {outcome.stars >= 2 && <Confetti burstKey="results" pieces={60} />}
      <h1 className="text-center text-4xl font-extrabold text-violet-900">{t('res.title')}</h1>

      <Stars earned={outcome.stars} animate />

      <div className="text-center">
        <p className="text-2xl font-extrabold text-amber-600">{t('res.stars', { n: outcome.stars })}</p>
        <p className="text-lg font-bold text-violet-600">{t('res.firstTry', { n: firstTry, total: QUESTIONS_PER_ROUND })}</p>
      </div>

      <div className="w-full">
        <Mascot mood={outcome.stars >= 2 ? 'cheer' : 'happy'} text={t(`res.msg${outcome.stars}`)} />
      </div>

      {stickers.length > 0 && (
        <div className="flex w-full flex-col items-center gap-3 rounded-3xl bg-white p-5 shadow-md">
          <p className="text-xl font-extrabold text-violet-700">🎉 {t('res.newSticker')}</p>
          <div className="flex flex-wrap justify-center gap-4">
            {stickers.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.9 + i * 0.3, type: 'spring', stiffness: 220, damping: 10 }}
                className="flex flex-col items-center"
              >
                <span className="text-7xl">{s.emoji}</span>
                <span className="text-lg font-extrabold text-violet-800">{t(s.nameKey)}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {takeBreak ? (
        <div className="flex w-full flex-col items-center gap-4 rounded-3xl bg-sky-100 p-5 text-center shadow-md">
          <p className="text-3xl">🧘</p>
          <p className="text-2xl font-extrabold text-sky-900">{t('res.breakTitle')}</p>
          <p className="text-lg font-bold text-sky-800">{t('res.breakText')}</p>
          <BigButton variant="success" onClick={onHome} className="w-full">
            🏠 {t('res.home')}
          </BigButton>
          <button type="button" onClick={onAgain} className="min-h-[48px] px-4 text-base font-bold text-sky-700 underline">
            {t('res.keepPlaying')}
          </button>
        </div>
      ) : (
        <div className="flex w-full flex-col gap-3">
          <BigButton variant="success" onClick={onAgain}>
            🔁 {t('res.again')}
          </BigButton>
          <BigButton variant="secondary" onClick={onHome}>
            🏠 {t('res.home')}
          </BigButton>
        </div>
      )}
    </div>
  );
}
