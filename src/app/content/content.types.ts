import { LocalizedText } from '../i18n/i18n.service';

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
  description: LocalizedText;
  pdfPath: FilePath;
  /** Cover image; without it, the PDF's first page is used. */
  coverPath?: FilePath;
  /** The PDF is only a sample of the book ("Sample" label + "Buy the book"). */
  sample?: boolean;
  buyUrl?: string;
}
