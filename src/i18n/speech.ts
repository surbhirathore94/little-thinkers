import type { Lang } from '../engine/types';

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN' };

function findVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const want = LOCALE[lang].toLowerCase();
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();
  return voices.find((v) => norm(v) === want) ?? voices.find((v) => norm(v).startsWith(lang));
}

/**
 * Is a voice for this language installed? Returns null while the browser has not loaded
 * its voice list yet (it loads asynchronously), and false if speech is unsupported.
 */
export function hasVoice(lang: Lang): boolean | null {
  if (!supported()) return false;
  if (window.speechSynthesis.getVoices().length === 0) return null;
  return findVoice(lang) !== undefined;
}

/** Remove emoji so the voice does not read out "red circle" etc. */
function clean(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}️‍]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speak(text: string, lang: Lang): void {
  if (!supported()) return;
  const spoken = clean(text);
  if (!spoken) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(spoken);
  u.lang = LOCALE[lang];
  const voice = findVoice(lang);
  if (voice) u.voice = voice;
  u.rate = 0.9;
  u.pitch = 1.1;
  synth.speak(u);
}

export function stopSpeaking(): void {
  if (supported()) window.speechSynthesis.cancel();
}
