import type { ComponentType } from 'react';
import type { Game } from '../engine/types';

export interface PlayProps<Q> {
  question: Q;
  /** true once the question has been answered correctly (input is frozen, answer revealed) */
  locked: boolean;
  /**
   * Report an answer. `messageKey` optionally replaces the default "Try again" message
   * (e.g. the robot explains that it missed the star).
   */
  onAttempt: (correct: boolean, messageKey?: string) => void;
}

export interface GameEntry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  game: Game<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Play: ComponentType<PlayProps<any>>;
}
