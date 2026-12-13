import { LocalizedText } from '../i18n/i18n.service';
import { ContentDoc } from '../account/account.types';
import { localized } from '../content/content.parse';
import { Grade, LoggedExercise, LoggedLesson, Student } from './progress.types';

/* Turns Firestore documents into graduations and students, skipping anything malformed. */

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function parseGrade({ id, data }: ContentDoc): Grade | null {
  const name = localized(data['name']);
  if (!name) return null;
  const achievements = Array.isArray(data['achievements'])
    ? data['achievements'].map(localized).filter((a): a is LocalizedText => !!a)
    : [];
  const order = typeof data['order'] === 'number' ? data['order'] : Number.MAX_SAFE_INTEGER;
  return { id, order, name, achievements };
}

function exercise(v: unknown): LoggedExercise | null {
  if (!isObject(v)) return null;
  const title = localized(v['title']);
  const bpm = v['bpm'];
  if (!title || typeof bpm !== 'number') return null;
  return { lessonId: text(v['lesson']), title, bpm, done: v['done'] === true, note: text(v['note']) };
}

function lesson(v: unknown): LoggedLesson | null {
  if (!isObject(v) || !isDate(v['date']) || !Array.isArray(v['items'])) return null;
  const items = v['items'].map(exercise).filter((e): e is LoggedExercise => !!e);
  return items.length ? { date: v['date'], items } : null;
}

export function parseStudent({ id, data }: ContentDoc): Student | null {
  const name = text(data['name']);
  if (!name) return null;
  return {
    id,
    name,
    gradeId: text(data['grade']),
    since: isDate(data['since']) ? data['since'] : '',
    achieved: Array.isArray(data['achieved'])
      ? [...new Set(data['achieved'].filter((n): n is number => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b)
      : [],
    history: Array.isArray(data['history']) ? data['history'].map(lesson).filter((l): l is LoggedLesson => !!l) : [],
  };
}

/** A localized text as stored in Firestore ({ pt, en } or a plain string). */
export function storedText(t: LocalizedText): string | { pt: string; en: string } {
  return typeof t === 'string' ? t : { pt: t['pt-BR'], en: t.en };
}

/** The history as stored in Firestore. */
export function storedHistory(history: LoggedLesson[]): unknown[] {
  return history.map((l) => ({
    date: l.date,
    items: l.items.map((e) => ({ lesson: e.lessonId, title: storedText(e.title), bpm: e.bpm, done: e.done, note: e.note })),
  }));
}
