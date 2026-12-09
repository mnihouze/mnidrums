import { MetronomeBlock, MetronomeSettings } from './metronome-settings';
import { en, Translations } from '../i18n/en';

type SummaryTexts = Translations['summary'];

/** Looks up each step's block, skipping steps whose block was deleted. */
export function resolveSteps(blockIds: readonly string[], blocks: readonly MetronomeBlock[]): MetronomeBlock[] {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  return blockIds.map((id) => byId.get(id)).filter((b): b is MetronomeBlock => !!b);
}

/** Whether a block plays until skipped (no bar count). */
export function isUntimed(block: MetronomeBlock): boolean {
  return block.settings.bars <= 0;
}

/** How long a block lasts, in seconds (bars × beats per bar at its tempo). */
export function blockSeconds(settings: MetronomeSettings): number {
  return (settings.bars * settings.beatsPerBar * 60) / settings.bpm;
}

/** Total bars of a sequence, or null when a block has no bar count. */
export function totalBars(blocks: readonly MetronomeBlock[]): number | null {
  if (blocks.some(isUntimed)) return null;
  return blocks.reduce((sum, b) => sum + b.settings.bars, 0);
}

/**
 * Rough length, rounded to 5 seconds (to the minute past 10 minutes):
 * e.g. "50 s", "1 min 5 s", "12 min", "1 h 5 min".
 */
export function formatDuration(seconds: number): string {
  const step = seconds >= 600 ? 60 : 5;
  const s = Math.max(step, Math.round(seconds / step) * step);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return m ? `${h} h ${m} min` : `${h} h`;
  if (m) return sec ? `${m} min ${sec} s` : `${m} min`;
  return `${sec} s`;
}

/** e.g. "24 bars · about 1 min 30 s", or "no fixed length". */
export function formatTotal(blocks: readonly MetronomeBlock[], texts: SummaryTexts = en.summary): string {
  const bars = totalBars(blocks);
  if (bars === null) return texts.noFixedLength;
  const seconds = blocks.reduce((sum, b) => sum + blockSeconds(b.settings), 0);
  return `${texts.bars(bars)} · ${texts.about(formatDuration(seconds))}`;
}

/** e.g. "3 blocks · 24 bars · about 1 min 30 s". */
export function describeSequence(blocks: readonly MetronomeBlock[], texts: SummaryTexts = en.summary): string {
  return `${texts.blocks(blocks.length)} · ${formatTotal(blocks, texts)}`;
}
