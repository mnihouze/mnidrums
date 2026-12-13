import { LocalizedText } from '../i18n/i18n.service';
import { ContentDoc } from '../account/account.types';
import {
  Access,
  Book,
  LESSON_CATEGORIES,
  LESSON_LEVELS,
  Lesson,
  LessonBook,
  LessonCategory,
  LessonFile,
  LessonLevel,
  TEACHER_CATEGORIES,
  TeacherCategory,
  TeacherNotes,
} from './content.types';

/*
 * Turns Firestore documents (typed by hand in the console) into content.
 * Anything malformed is skipped or left out instead of breaking the page.
 *
 * Texts in two languages are maps { pt: '...', en: '...' }; a plain string
 * is used for both languages, and a missing language falls back to the other.
 */

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export function localized(v: unknown): LocalizedText | undefined {
  const plain = text(v);
  if (plain) return plain;
  if (!isObject(v)) return undefined;
  const pt = text(v['pt']) ?? text(v['pt-BR']);
  const en = text(v['en']);
  if (!pt && !en) return undefined;
  return { en: en ?? pt!, 'pt-BR': pt ?? en! };
}

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | undefined => {
  const value = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return list.find((x) => x.toLowerCase() === value);
};

const access = (v: unknown): Access | undefined => (v === 'everyone' || v === 'teacher' ? v : undefined);

function file(v: unknown): LessonFile | undefined {
  if (!isObject(v)) return undefined;
  const path = text(v['path']);
  const kind = v['kind'] === 'image' ? 'image' : v['kind'] === 'pdf' || v['kind'] === undefined ? 'pdf' : undefined;
  if (!path || !kind) return undefined;
  return { kind, path, previewPath: text(v['preview']), excerpt: v['excerpt'] === true || undefined };
}

function book(v: unknown): LessonBook | undefined {
  if (!isObject(v)) return undefined;
  const title = text(v['title']);
  const author = text(v['author']);
  const buyUrl = text(v['buyUrl']);
  if (!title || !author || !buyUrl) return undefined;
  return { title, author, buyUrl, publisher: text(v['publisher']), coverPath: text(v['cover']) };
}

export function parseLesson({ id, data }: ContentDoc): Lesson | null {
  const title = localized(data['title']);
  const kind = access(data['access']);
  if (!title || !kind) return null;
  const steps = Array.isArray(data['steps'])
    ? data['steps'].map(localized).filter((s): s is LocalizedText => !!s)
    : [];
  return {
    id,
    order: num(data['order']) ?? Number.MAX_SAFE_INTEGER,
    access: kind,
    title,
    description: localized(data['description']) ?? '',
    steps: steps.length ? steps : undefined,
    suggestedBpm: num(data['suggestedBpm']),
    file: file(data['file']),
    book: book(data['book']),
    level: oneOf<LessonLevel>(LESSON_LEVELS, data['level']),
    category:
      kind === 'teacher'
        ? oneOf<TeacherCategory>(TEACHER_CATEGORIES, data['category'])
        : oneOf<LessonCategory>(LESSON_CATEGORIES, data['category']),
    home: data['home'] === true || undefined,
    tip: localized(data['tip']),
    minutes: num(data['minutes']),
    goal: localized(data['goal']),
    uses: Array.isArray(data['uses']) ? data['uses'].filter((u): u is string => !!text(u)) : undefined,
  };
}

export function parseBook({ id, data }: ContentDoc): Book | null {
  const title = text(data['title']);
  const kind = access(data['access']);
  const pdfPath = text(data['pdf']);
  if (!title || !kind || !pdfPath) return null;
  return {
    id,
    order: num(data['order']) ?? Number.MAX_SAFE_INTEGER,
    access: kind,
    title,
    author: text(data['author']),
    description: localized(data['description']) ?? '',
    pdfPath,
    coverPath: text(data['cover']),
    sample: data['sample'] === true || undefined,
    buyUrl: text(data['buyUrl']),
  };
}

export function parseTeacherNotes({ data }: ContentDoc): TeacherNotes | null {
  const notes = localized(data['text']);
  return notes ? { text: notes, planPath: text(data['plan']) } : null;
}

/** Sorts by `order`, then by id, so items without an order go last in a stable way. */
export function byOrder<T extends { order: number; id: string }>(a: T, b: T): number {
  return a.order - b.order || a.id.localeCompare(b.id);
}
