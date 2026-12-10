import { ContentCollection } from '../account/account.types';

/**
 * The content the site had before it moved to Firestore, in the format of the
 * Firestore documents. Used once, by an admin, with "Import" on /admin; after
 * that, everything is edited in the Firebase console. Only loaded on /admin.
 *
 * Document format (what to type in the console):
 *
 * lessons/{id}           id = address of the page: /lessons/{id}
 *   order        number   position in the list (smaller first)
 *   access       string   "everyone" or "teacher"
 *   title        map      { pt: "...", en: "..." }  (or one string for both languages)
 *   description  map      { pt, en }
 *   steps        array    of maps { pt, en }  ("How to play it")
 *   suggestedBpm number   optional
 *   file         map      { kind: "pdf" | "image", path: "public/x.pdf", preview: "public/x.png" }
 *
 * teacherNotes/{lessonId}  (teachers only)
 *   text  map     { pt, en }
 *   plan  string  optional, file path, e.g. "teachers/plan.pdf"
 *
 * books/{id}
 *   order        number
 *   access       string   "everyone" or "teacher"
 *   title        string
 *   description  map      { pt, en }
 *   pdf          string   file path, e.g. "teachers/book.pdf" or "public/book.pdf"
 *   cover        string   optional image path; without it the PDF's first page is used
 *   sample       boolean  optional, the PDF is only a sample (shows "Buy the book")
 *   buyUrl       string   optional
 */
export const SEED: Record<ContentCollection, { id: string; data: Record<string, unknown> }[]> = {
  lessons: [
    {
      id: 'basic-rock-beat',
      data: {
        order: 10,
        access: 'everyone',
        title: { pt: 'Aula 1 — Levada básica de rock', en: 'Lesson 1 — Basic Rock Beat' },
        description: {
          pt: 'Exercício de coordenação de mãos e pés. Chimbal em todas as colcheias, caixa no 2 e no 4, bumbo no 1 e no 3.',
          en: 'Hands and feet coordination exercise. Hi-hat on every eighth, snare on 2 and 4, bass drum on 1 and 3.',
        },
        steps: [
          { pt: 'Toque colcheias constantes no chimbal.', en: 'Play steady eighth notes on the hi-hat.' },
          { pt: 'Acrescente o bumbo no 1 e no 3.', en: 'Add the bass drum on 1 and 3.' },
          {
            pt: 'Acrescente a caixa no 2 e no 4, sem perder a regularidade do chimbal.',
            en: 'Add the snare on 2 and 4, keeping the hi-hat even.',
          },
        ],
        suggestedBpm: 70,
        file: { kind: 'pdf', path: 'assets/lessons/lesson-1.pdf', preview: 'assets/lessons/lesson-1.png' },
      },
    },
    {
      id: 'paradiddles',
      data: {
        order: 20,
        access: 'everyone',
        title: { pt: 'Aula 2 — Paradiddles', en: 'Lesson 2 — Paradiddles' },
        description: {
          pt: 'Aquecimento de manulação: D E D D, E D E E. Acentue a primeira nota de cada grupo.',
          en: 'Sticking pattern warm-up: R L R R, L R L L. Accent the first note of each group.',
        },
        steps: [
          {
            pt: 'Toque D E D D, E D E E alternando as mãos, uma batida por vez.',
            en: 'Play R L R R, L R L L with alternating hands, one stroke at a time.',
          },
          {
            pt: 'Acentue a primeira nota de cada grupo e deixe as outras suaves.',
            en: 'Accent the first note of each group and keep the others soft.',
          },
          {
            pt: 'Só aumente o andamento quando todas as notas soarem iguais.',
            en: 'Raise the tempo only when every note sounds even.',
          },
        ],
        suggestedBpm: 60,
        file: { kind: 'pdf', path: 'assets/lessons/lesson-2.pdf', preview: 'assets/lessons/lesson-2.png' },
      },
    },
    {
      id: 'groove-variations',
      data: {
        order: 30,
        access: 'everyone',
        title: { pt: 'Aula 3 — Variações de groove', en: 'Lesson 3 — Groove Variations' },
        description: {
          pt: 'Combinando padrões de chimbal com viradas no fim do compasso.',
          en: 'Combining hi-hat patterns with fills at the end of the bar.',
        },
        steps: [
          { pt: 'Toque três compassos do groove com o padrão de chimbal.', en: 'Play three bars of the groove with the hi-hat pattern.' },
          { pt: 'Faça a virada no quarto compasso.', en: 'Play the fill in the fourth bar.' },
          { pt: 'Volte ao groove no tempo 1 sem atrasar.', en: 'Come back to the groove on beat 1 without slowing down.' },
        ],
        suggestedBpm: 80,
        file: { kind: 'pdf', path: 'assets/lessons/lesson-3.pdf', preview: 'assets/lessons/lesson-3.png' },
      },
    },
    {
      id: 'class-plan-1',
      data: {
        order: 110,
        access: 'teacher',
        title: { pt: 'Plano de aula 1 — Levada básica de rock', en: 'Class plan 1 — Basic Rock Beat' },
        description: { pt: 'Plano de aula, tempo e anotações para a aula 1.', en: 'Lesson plan, timing and teaching notes for lesson 1.' },
        file: { kind: 'pdf', path: 'teachers/class-plan-1.pdf' },
      },
    },
    {
      id: 'class-plan-2',
      data: {
        order: 120,
        access: 'teacher',
        title: { pt: 'Plano de aula 2 — Paradiddles', en: 'Class plan 2 — Paradiddles' },
        description: { pt: 'Plano de aula, tempo e anotações para a aula 2.', en: 'Lesson plan, timing and teaching notes for lesson 2.' },
        file: { kind: 'pdf', path: 'teachers/class-plan-2.pdf' },
      },
    },
    {
      id: 'class-plan-3',
      data: {
        order: 130,
        access: 'teacher',
        title: { pt: 'Plano de aula 3 — Variações de groove', en: 'Class plan 3 — Groove Variations' },
        description: { pt: 'Plano de aula, tempo e anotações para a aula 3.', en: 'Lesson plan, timing and teaching notes for lesson 3.' },
        file: { kind: 'image', path: 'teachers/class-plan-3.png' },
      },
    },
  ],
  teacherNotes: [
    {
      id: 'paradiddles',
      data: {
        text: {
          pt: 'Confira se o acento fica na primeira nota e se as duas mãos soam iguais. Cerca de 10 minutos em aula.',
          en: 'Check that the accent stays on the first note and both hands sound even. About 10 minutes in class.',
        },
        plan: 'teachers/class-plan-2.pdf',
      },
    },
  ],
  books: [
    {
      id: 'stick-control',
      data: {
        order: 10,
        access: 'teacher',
        title: 'Stick Control',
        description: {
          pt: 'For the Snare Drummer — George Lawrence Stone. Livro clássico de técnica.',
          en: 'For the Snare Drummer — George Lawrence Stone. Classic technique book.',
        },
        pdf: 'teachers/Stick Control_ For the Snare Drummer - George Lawrence Stone.pdf',
      },
    },
  ],
};
