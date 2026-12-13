import { LocalizedText } from '../i18n/i18n.service';

/**
 * Lessons and books are typed by hand in the Firebase console (Firestore),
 * and their files are uploaded to Firebase Storage. Nothing here needs a new
 * version of the site.
 *
 * Firestore document format:
 *
 * lessons/{id}           id = address of the page: /lessons/{id}
 *   order        number   position in the list (smaller first)
 *   access       string   "everyone" or "teacher"
 *   title        map      { pt: "...", en: "..." }  (or one string for both languages)
 *   description  map      { pt, en }
 *   steps        array    of maps { pt, en }  ("How to play it"), optional
 *   suggestedBpm number   optional
 *   level        string   optional: "beginner", "intermediate" or "advanced"
 *   category     string   optional: "rudiments", "reading", "grooves",
 *                         "coordination", "fills" or "technique"
 *   home         boolean  optional: can be practiced at home ("Practice at home")
 *   tip          map      { pt, en }  optional short "Try this" hint
 *   minutes      number   optional: minutes a day at home, or class time for teacher material
 *
 *   Teacher material (access "teacher") uses instead:
 *   category     string   "classPlans", "assessments", "repertoire" or "teachingNotes"
 *   goal         map      { pt, en }  optional: goal of the class
 *   uses         array    optional: ids of student lessons to use in the class
 *   file         map      { kind: "pdf" | "image", path: "public/x.pdf", preview: "public/x.png" }
 *
 * teacherNotes/{lessonId}  (teachers only; same id as the lesson)
 *   text  map     { pt, en }
 *   plan  string  optional file path, e.g. "teachers/plan.pdf"
 *
 * books/{id}
 *   order        number
 *   access       string   "everyone" or "teacher"
 *   title        string
 *   author       string   optional
 *   description  map      { pt, en }
 *   pdf          string   file path, e.g. "teachers/book.pdf" or "public/book.pdf"
 *   cover        string   optional image path; without it the PDF's first page is used
 *   sample       boolean  optional: the PDF is only a sample (shows "Buy the book")
 *   buyUrl       string   optional: link to buy the book (printed or complete)
 *
 * A book with a sample for everyone and the full edition for teachers is two
 * documents: one with access "everyone" and sample true (PDF in "public/"),
 * and one with access "teacher" (PDF in "teachers/"), listed in the Teacher library.
 *
 * Storage folders: "public/" for files everyone may open, "teachers/" for
 * teacher files (the Storage rules only serve them to teachers).
 */

/**
 * Who can see an item:
 * - `everyone`: listed for all visitors.
 * - `teacher`: listed only for teachers (the Firestore rules hide it from
 *   everyone else, texts included).
 */
export type Access = 'everyone' | 'teacher';

/**
 * Where a file lives: a Firebase Storage path (`public/...` for everyone,
 * `teachers/...` for teachers), or a file bundled with the site (`assets/...`).
 */
export type FilePath = string;

export const LESSON_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type LessonLevel = (typeof LESSON_LEVELS)[number];

export const LESSON_CATEGORIES = ['rudiments', 'reading', 'grooves', 'coordination', 'fills', 'technique'] as const;
export type LessonCategory = (typeof LESSON_CATEGORIES)[number];

/** Types of material only teachers see (Teacher area → Library). */
export const TEACHER_CATEGORIES = ['classPlans', 'assessments', 'repertoire', 'teachingNotes'] as const;
export type TeacherCategory = (typeof TEACHER_CATEGORIES)[number];

export interface LessonFile {
  kind: 'pdf' | 'image';
  path: FilePath;
  /** Image shown on the page for a PDF (e.g. its first page). */
  previewPath?: FilePath;
  /** Marks the file as a book excerpt ("Excerpt" label). */
  excerpt?: boolean;
}

export interface LessonBook {
  title: string;
  author: string;
  publisher?: string;
  coverPath?: FilePath;
  buyUrl: string;
}

export interface Lesson {
  /** The document id, used in the address: /lessons/<id>. */
  id: string;
  /** Position in the list (smaller first). */
  order: number;
  access: Access;
  title: LocalizedText;
  description: LocalizedText;
  /** "How to play it", one short step per item. */
  steps?: LocalizedText[];
  /** Tempo offered by the "Set metronome to …" button. */
  suggestedBpm?: number;
  file?: LessonFile;
  /** When the material is an excerpt of a book on sale. */
  book?: LessonBook;
  level?: LessonLevel;
  /** A study category, or a teacher category for teacher material. */
  category?: LessonCategory | TeacherCategory;
  /** The student can practice it alone at home ("Practice at home"). */
  home?: boolean;
  /** Short "Try this" hint for practicing at home. */
  tip?: LocalizedText;
  /** Minutes a day at home, or class time for teacher material. */
  minutes?: number;
  /** Teacher material: goal of the class. */
  goal?: LocalizedText;
  /** Teacher material: ids of student lessons to use in the class. */
  uses?: string[];
}

/** Notes on a lesson, shown only to teachers (collection `teacherNotes`, same id as the lesson). */
export interface TeacherNotes {
  text: LocalizedText;
  planPath?: FilePath;
}

export interface Book {
  id: string;
  order: number;
  access: Access;
  title: string;
  author?: string;
  description: LocalizedText;
  pdfPath: FilePath;
  /** Cover image; without it, the PDF's first page is used. */
  coverPath?: FilePath;
  /** The PDF is only a sample of the book ("Sample" label + "Buy the book"). */
  sample?: boolean;
  buyUrl?: string;
}
