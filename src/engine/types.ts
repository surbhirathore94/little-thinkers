import type { Rng } from './random';

export type Level = 1 | 2 | 3;
export type Lang = 'en' | 'hi';

/**
 * A translatable string: a key into the dictionary plus optional {placeholders}.
 * A var value starting with "$" is itself a dictionary key (e.g. "$color.red").
 */
export interface Text {
  key: string;
  vars?: Record<string, string | number>;
}

/** Base fields every generated question carries. */
export interface BaseQuestion {
  id: string;
  gameId: string;
  level: Level;
  /** Spoken + shown prompt. */
  prompt: Text;
  /** First hint teaches HOW to look, it never gives the answer. */
  hint: Text;
  /** Shown after answering: the "Why?" */
  explain: Text;
  /** Exact-ish identity of the question, used to avoid back-to-back repeats. */
  signature: string;
  /** Kind of question (e.g. "growing"), used to replay a type the child got wrong. */
  family: string;
}

export interface Game<Q extends BaseQuestion = BaseQuestion> {
  id: string;
  emoji: string;
  /** tailwind gradient classes for the home card */
  color: string;
  titleKey: string;
  descKey: string;
  /** thinking skill name shown in the parent dashboard */
  skillKey: string;
  generate(level: Level, rng: Rng): Q;
}
