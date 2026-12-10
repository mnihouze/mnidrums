import { InjectionToken } from '@angular/core';

import { LocalizedText } from '../../i18n/i18n.service';

/**
 * Who can see a lesson:
 * - `everyone`: listed for all visitors; its files live in public/assets.
 * - `teacher`: listed only for teachers; its files live in Firebase Storage
 *   (folder `teachers/`), where the Storage rules only serve them to teachers.
 *
 * Note: titles and texts written here ship with the site's code, so anyone who
 * digs into it can read them. Only the files in Storage are truly protected:
 * keep anything sensitive inside those files.
 */
export type LessonAccess = 'everyone' | 'teacher';

export interface LessonFile {
  kind: 'pdf' | 'image';
  /** `assets/...` for everyone; a Storage path such as `teachers/plan-1.pdf` for teachers. */
  path: string;
  /** Image shown on the page for a PDF (e.g. its first page). Same rule for the path. */
  previewPath?: string;
  /** Marks the file as a book excerpt ("Excerpt" label). */
  excerpt?: boolean;
}

export interface LessonBook {
  title: string;
  author: string;
  publisher?: string;
  /** Cover image under assets/. */
  coverPath?: string;
  buyUrl: string;
}

export interface Lesson {
  /** Used in the address: /lessons/<id>. */
  id: string;
  access: LessonAccess;
  title: LocalizedText;
  description: LocalizedText;
  /** "How to play it", one short step per item. */
  steps?: LocalizedText[];
  /** Tempo offered by the "Set metronome to …" button. */
  suggestedBpm?: number;
  file?: LessonFile;
  /** Shown only to teachers. `planPath` is a file in Firebase Storage. */
  teacherNotes?: { text: LocalizedText; planPath?: string };
  /** When the material is an excerpt of a book on sale. */
  book?: LessonBook;
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basic-rock-beat',
    access: 'everyone',
    title: { en: 'Lesson 1 — Basic Rock Beat', 'pt-BR': 'Aula 1 — Levada básica de rock' },
    description: {
      en: 'Hands and feet coordination exercise. Hi-hat on every eighth, snare on 2 and 4, bass drum on 1 and 3.',
      'pt-BR': 'Exercício de coordenação de mãos e pés. Chimbal em todas as colcheias, caixa no 2 e no 4, bumbo no 1 e no 3.',
    },
    // Draft steps: edit them to match the handout.
    steps: [
      { en: 'Play steady eighth notes on the hi-hat.', 'pt-BR': 'Toque colcheias constantes no chimbal.' },
      { en: 'Add the bass drum on 1 and 3.', 'pt-BR': 'Acrescente o bumbo no 1 e no 3.' },
      { en: 'Add the snare on 2 and 4, keeping the hi-hat even.', 'pt-BR': 'Acrescente a caixa no 2 e no 4, sem perder a regularidade do chimbal.' },
    ],
    suggestedBpm: 70,
    file: { kind: 'pdf', path: 'assets/lessons/lesson-1.pdf', previewPath: 'assets/lessons/lesson-1.png' },
  },
  {
    id: 'paradiddles',
    access: 'everyone',
    title: { en: 'Lesson 2 — Paradiddles', 'pt-BR': 'Aula 2 — Paradiddles' },
    description: {
      en: 'Sticking pattern warm-up: R L R R, L R L L. Accent the first note of each group.',
      'pt-BR': 'Aquecimento de manulação: D E D D, E D E E. Acentue a primeira nota de cada grupo.',
    },
    steps: [
      {
        en: 'Play R L R R, L R L L with alternating hands, one stroke at a time.',
        'pt-BR': 'Toque D E D D, E D E E alternando as mãos, uma batida por vez.',
      },
      {
        en: 'Accent the first note of each group and keep the others soft.',
        'pt-BR': 'Acentue a primeira nota de cada grupo e deixe as outras suaves.',
      },
      {
        en: 'Raise the tempo only when every note sounds even.',
        'pt-BR': 'Só aumente o andamento quando todas as notas soarem iguais.',
      },
    ],
    suggestedBpm: 60,
    file: { kind: 'pdf', path: 'assets/lessons/lesson-2.pdf', previewPath: 'assets/lessons/lesson-2.png' },
    // Example from the design: replace the text and upload the plan to Storage.
    teacherNotes: {
      text: {
        en: 'Check that the accent stays on the first note and both hands sound even. About 10 minutes in class.',
        'pt-BR': 'Confira se o acento fica na primeira nota e se as duas mãos soam iguais. Cerca de 10 minutos em aula.',
      },
      planPath: 'teachers/class-plan-2.pdf',
    },
  },
  {
    id: 'groove-variations',
    access: 'everyone',
    title: { en: 'Lesson 3 — Groove Variations', 'pt-BR': 'Aula 3 — Variações de groove' },
    description: {
      en: 'Combining hi-hat patterns with fills at the end of the bar.',
      'pt-BR': 'Combinando padrões de chimbal com viradas no fim do compasso.',
    },
    // Draft steps: edit them to match the handout.
    steps: [
      { en: 'Play three bars of the groove with the hi-hat pattern.', 'pt-BR': 'Toque três compassos do groove com o padrão de chimbal.' },
      { en: 'Play the fill in the fourth bar.', 'pt-BR': 'Faça a virada no quarto compasso.' },
      { en: 'Come back to the groove on beat 1 without slowing down.', 'pt-BR': 'Volte ao groove no tempo 1 sem atrasar.' },
    ],
    suggestedBpm: 80,
    file: { kind: 'pdf', path: 'assets/lessons/lesson-3.pdf', previewPath: 'assets/lessons/lesson-3.png' },
  },

  // --- Class materials (teachers only). Examples from the design: upload the
  // files with these names to Firebase Storage → teachers/, or change the paths.
  {
    id: 'class-plan-1',
    access: 'teacher',
    title: { en: 'Class plan 1 — Basic Rock Beat', 'pt-BR': 'Plano de aula 1 — Levada básica de rock' },
    description: {
      en: 'Lesson plan, timing and teaching notes for lesson 1.',
      'pt-BR': 'Plano de aula, tempo e anotações para a aula 1.',
    },
    file: { kind: 'pdf', path: 'teachers/class-plan-1.pdf' },
  },
  {
    id: 'class-plan-2',
    access: 'teacher',
    title: { en: 'Class plan 2 — Paradiddles', 'pt-BR': 'Plano de aula 2 — Paradiddles' },
    description: {
      en: 'Lesson plan, timing and teaching notes for lesson 2.',
      'pt-BR': 'Plano de aula, tempo e anotações para a aula 2.',
    },
    file: { kind: 'pdf', path: 'teachers/class-plan-2.pdf' },
  },
  {
    id: 'class-plan-3',
    access: 'teacher',
    title: { en: 'Class plan 3 — Groove Variations', 'pt-BR': 'Plano de aula 3 — Variações de groove' },
    description: {
      en: 'Lesson plan, timing and teaching notes for lesson 3.',
      'pt-BR': 'Plano de aula, tempo e anotações para a aula 3.',
    },
    file: { kind: 'image', path: 'teachers/class-plan-3.png' },
  },
];

/** The lessons shown on the site; tests provide their own list. */
export const LESSON_CATALOG = new InjectionToken<readonly Lesson[]>('LESSON_CATALOG', {
  providedIn: 'root',
  factory: () => LESSONS,
});
