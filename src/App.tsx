import { MotionConfig } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { getGame } from './games';
import { I18nProvider } from './i18n';
import { sfx } from './i18n/sfx';
import GameScreen from './screens/GameScreen';
import HomeScreen from './screens/HomeScreen';
import ParentScreen from './screens/ParentScreen';
import ProfileScreen from './screens/ProfileScreen';
import ResultsScreen, { BREAK_AFTER_ROUNDS } from './screens/ResultsScreen';
import StickerBook from './screens/StickerBook';
import { AppStoreProvider, useStore, type RoundOutcome, type RoundSummary } from './store/AppStore';

type Screen =
  | { name: 'profile' }
  | { name: 'home' }
  | { name: 'play'; gameId: string; round: number }
  | { name: 'results'; gameId: string; outcome: RoundOutcome; firstTry: number }
  | { name: 'stickers' }
  | { name: 'parent' };

/** A gap this long between rounds counts as a real break, so the sitting starts over. */
const SITTING_GAP_MS = 10 * 60 * 1000;

function Shell() {
  const { data, profile, completeRound } = useStore();
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [roundsThisSitting, setRoundsThisSitting] = useState(0);
  const lastRoundAt = useRef(0);

  useEffect(() => {
    sfx.setEnabled(data.sound);
  }, [data.sound]);

  useEffect(() => {
    document.documentElement.dataset.reduced = String(data.reducedMotion);
    document.documentElement.lang = data.lang;
  }, [data.reducedMotion, data.lang]);

  // No active player (first launch, or the active one was deleted): pick or create one.
  if (!profile) {
    return <ProfileScreen onDone={() => setScreen({ name: 'home' })} />;
  }

  const finishRound = (summary: RoundSummary) => {
    const outcome = completeRound(summary);
    // Switching games does not reset the count: only a real pause or taking the break does.
    const now = Date.now();
    const fresh = now - lastRoundAt.current > SITTING_GAP_MS;
    lastRoundAt.current = now;
    setRoundsThisSitting((n) => (fresh ? 1 : n + 1));
    setScreen({ name: 'results', gameId: summary.gameId, outcome, firstTry: summary.firstTry });
  };

  switch (screen.name) {
    case 'profile':
      return <ProfileScreen onDone={() => setScreen({ name: 'home' })} onCancel={() => setScreen({ name: 'home' })} />;

    case 'play': {
      const entry = getGame(screen.gameId);
      if (!entry) return null;
      return <GameScreen key={screen.round} entry={entry} onExit={() => setScreen({ name: 'home' })} onFinish={finishRound} />;
    }

    case 'results':
      return (
        <ResultsScreen
          outcome={screen.outcome}
          firstTry={screen.firstTry}
          roundsThisSitting={roundsThisSitting}
          onAgain={() => setScreen({ name: 'play', gameId: screen.gameId, round: Date.now() })}
          onHome={() => {
            // Heading home from the break screen counts as taking the break.
            if (roundsThisSitting >= BREAK_AFTER_ROUNDS) setRoundsThisSitting(0);
            setScreen({ name: 'home' });
          }}
        />
      );

    case 'stickers':
      return <StickerBook onBack={() => setScreen({ name: 'home' })} />;

    case 'parent':
      return <ParentScreen onBack={() => setScreen({ name: 'home' })} onAddPlayer={() => setScreen({ name: 'profile' })} />;

    case 'home':
    default:
      return (
        <HomeScreen
          onPlay={(gameId) => setScreen({ name: 'play', gameId, round: Date.now() })}
          onStickers={() => setScreen({ name: 'stickers' })}
          onParent={() => setScreen({ name: 'parent' })}
          onSwitch={() => setScreen({ name: 'profile' })}
        />
      );
  }
}

function Frame() {
  const { data } = useStore();
  return (
    <I18nProvider lang={data.lang}>
      <MotionConfig reducedMotion={data.reducedMotion ? 'always' : 'user'}>
        <main className="mx-auto min-h-screen w-full max-w-2xl px-4" style={{ paddingBottom: 'var(--safe-bottom)' }}>
          <Shell />
        </main>
      </MotionConfig>
    </I18nProvider>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <Frame />
    </AppStoreProvider>
  );
}
