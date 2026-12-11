import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import BigButton from '../components/BigButton';
import Confetti from '../components/Confetti';
import Mascot from '../components/Mascot';
import { updateSkill, startLevelForAge, type SkillState } from '../engine/difficulty';
import { createRng } from '../engine/random';
import { nextQuestion, QUESTIONS_PER_ROUND } from '../engine/session';
import { emptyStats } from '../engine/storage';
import type { BaseQuestion, Level } from '../engine/types';
import type { GameEntry } from '../games/types';
import { useI18n } from '../i18n';
import { sfx } from '../i18n/sfx';
import { speak, stopSpeaking } from '../i18n/speech';
import { useStore, type RoundSummary } from '../store/AppStore';

const PRAISE = ['fb.great', 'fb.yay', 'fb.smart', 'fb.awesome'];

export default function GameScreen({
  entry,
  onExit,
  onFinish,
}: {
  entry: GameEntry;
  onExit: () => void;
  onFinish: (summary: RoundSummary) => void;
}) {
  const { game, Play } = entry;
  const { t, tx, lang } = useI18n();
  const { data, profile } = useStore();

  const stats = profile?.stats[game.id] ?? emptyStats(startLevelForAge(profile?.age ?? 6));
  const rng = useMemo(() => createRng(), []);
  const recent = useRef<string[]>([]);
  const startedAt = useRef(Date.now());

  const [skill, setSkill] = useState<SkillState>(stats.skill);
  const [peak, setPeak] = useState<Level>(stats.skill.level);
  const [missed, setMissed] = useState<string[]>(stats.missedFamilies);
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<BaseQuestion>(() => {
    const q = nextQuestion(game, stats.skill.level, rng, [], stats.missedFamilies.length && rng.chance(0.3) ? stats.missedFamilies : []);
    recent.current = [q.signature];
    return q;
  });
  const [attempts, setAttempts] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [solved, setSolved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [burst, setBurst] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  const promptText = tx(question.prompt);

  // Read each new question aloud (the app is usable without this: pictures carry the meaning).
  useEffect(() => {
    if (data.voice) speak(promptText, lang);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, lang]);

  const onAttempt = (correct: boolean, messageKey?: string) => {
    if (solved) return;
    if (correct) {
      const firstTry = attempts === 0 && !hintShown;
      sfx.correct();
      setSolved(true);
      setBurst((b) => b + 1);
      setMessage(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
      const nextSkill = updateSkill(skill, firstTry);
      setSkill(nextSkill);
      setPeak((p) => (nextSkill.level > p ? nextSkill.level : p));
      if (firstTry) setFirstTryCount((c) => c + 1);
      setResults((r) => [...r, firstTry]);
      setMissed((m) => {
        const without = m.filter((f) => f !== question.family);
        return firstTry ? without : [...without, question.family].slice(-4);
      });
    } else {
      sfx.wrong();
      setAttempts((a) => a + 1);
      setMessage(messageKey ?? 'fb.tryAgain');
      if (attempts + 1 >= 2) setHintShown(true); // after two misses the hint opens by itself
    }
  };

  const next = () => {
    if (index + 1 >= QUESTIONS_PER_ROUND) {
      onFinish({
        gameId: game.id,
        answered: QUESTIONS_PER_ROUND,
        firstTry: firstTryCount,
        skill,
        peakLevel: peak,
        missedFamilies: missed,
        minutes: (Date.now() - startedAt.current) / 60000,
      });
      return;
    }
    const prefer = missed.length > 0 && rng.chance(0.3) ? missed : [];
    const q = nextQuestion(game, skill.level, rng, recent.current, prefer);
    recent.current = [q.signature, ...recent.current].slice(0, 4);
    setQuestion(q);
    setIndex((i) => i + 1);
    setAttempts(0);
    setHintShown(false);
    setSolved(false);
    setMessage(null);
  };

  const listenButton = (text: string) => (
    <button
      type="button"
      aria-label={t('fb.listen')}
      onClick={() => speak(text, lang)}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-100 text-2xl"
    >
      🔊
    </button>
  );

  const isPositive = solved;
  const bannerClass = isPositive ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900';

  return (
    <div className="flex flex-col gap-4 pb-10">
      <Confetti burstKey={burst} pieces={burst > 0 ? 34 : 0} />

      {/* top: home + progress */}
      <div className="flex items-center gap-3 py-3" style={{ paddingTop: 'max(0.75rem, var(--safe-top))' }}>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onExit();
          }}
          aria-label={t('play.home')}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow"
        >
          🏠
        </button>
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={QUESTIONS_PER_ROUND} aria-valuenow={results.length}>
            {Array.from({ length: QUESTIONS_PER_ROUND }, (_, i) => {
              const done = i < results.length;
              const current = i === index;
              return (
                <span
                  key={i}
                  className={`h-3 flex-1 rounded-full ${
                    done ? (results[i] ? 'bg-emerald-500' : 'bg-amber-400') : current ? 'bg-violet-500' : 'bg-white/70'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex justify-between text-sm font-bold text-violet-700">
            <span>{t('play.question', { n: index + 1, total: QUESTIONS_PER_ROUND })}</span>
            <span>{t('home.level', { n: skill.level })}</span>
          </div>
        </div>
      </div>

      <Mascot text={promptText} mood={solved ? 'cheer' : attempts > 0 ? 'think' : 'happy'} action={listenButton(promptText)} />

      <motion.div key={question.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="py-2">
        <Play question={question} locked={solved} onAttempt={onAttempt} />
      </motion.div>

      <AnimatePresence mode="popLayout">
        {message && (
          <motion.div
            key={message + attempts + String(solved)}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={`rounded-2xl px-4 py-3 text-center text-xl font-extrabold ${bannerClass}`}
            role="status"
          >
            {t(message)}
          </motion.div>
        )}
      </AnimatePresence>

      {!solved && (
        <div className="flex flex-col items-center gap-3">
          {!hintShown ? (
            <BigButton variant="warning" onClick={() => setHintShown(true)}>
              💡 {t('fb.hint')}
            </BigButton>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex w-full items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-lg font-bold text-amber-900"
            >
              <span aria-hidden="true">💡</span>
              <span className="flex-1">{tx(question.hint)}</span>
              {listenButton(tx(question.hint))}
            </motion.div>
          )}
        </div>
      )}

      {solved && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
          <div className="rounded-3xl bg-white px-5 py-4 shadow-md">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-lg font-extrabold text-violet-600">🤔 {t('fb.why')}</span>
              {listenButton(tx(question.explain))}
            </div>
            <p className="text-xl font-bold leading-snug text-violet-950">{tx(question.explain)}</p>
          </div>
          <BigButton variant="success" onClick={next} className="self-center px-10">
            {index + 1 >= QUESTIONS_PER_ROUND ? t('fb.finish') : t('fb.next')} ➜
          </BigButton>
        </motion.div>
      )}
    </div>
  );
}
