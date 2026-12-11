import type { GameEntry } from './types';
import { patternsGame } from './patterns/generator';
import PatternsPlay from './patterns/PatternsPlay';
import { oddOneOutGame } from './oddOneOut/generator';
import OddPlay from './oddOneOut/OddPlay';
import { codeRobotGame } from './codeRobot/generator';
import RobotPlay from './codeRobot/RobotPlay';

/**
 * Every game in the app. To add a new category: create a folder with a generator and a Play
 * component, then add one line here. The engine, stars, stickers and parent dashboard pick it up.
 */
export const GAMES: GameEntry[] = [
  { game: patternsGame, Play: PatternsPlay },
  { game: oddOneOutGame, Play: OddPlay },
  { game: codeRobotGame, Play: RobotPlay },
];

export const getGame = (id: string): GameEntry | undefined => GAMES.find((g) => g.game.id === id);
