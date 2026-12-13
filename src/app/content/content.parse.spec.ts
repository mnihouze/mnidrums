import { byOrder, localized, parseBook, parseLesson, parseTeacherNotes } from './content.parse';

describe('content parsing', () => {
  it('reads texts typed as { pt, en } maps, single strings, or one language only', () => {
    expect(localized({ pt: 'Olá', en: 'Hello' })).toEqual({ 'pt-BR': 'Olá', en: 'Hello' });
    expect(localized('Stick Control')).toBe('Stick Control');
    expect(localized({ pt: 'Só português' })).toEqual({ 'pt-BR': 'Só português', en: 'Só português' });
    expect(localized({ pt: '  ' })).toBeUndefined();
    expect(localized(42)).toBeUndefined();
  });

  it('reads a lesson document', () => {
    const lesson = parseLesson({
      id: 'a',
      data: {
        order: 5,
        access: 'teacher',
        title: { pt: 'Aula', en: 'Lesson' },
        steps: [{ pt: 'Um', en: 'One' }, 7, { pt: 'Dois' }],
        suggestedBpm: 72,
        file: { kind: 'image', path: 'teachers/a.png' },
        level: 'Intermediate',
        category: 'classplans',
        home: true,
        tip: 'Slowly',
        minutes: 50,
        goal: { pt: 'Objetivo', en: 'Goal' },
        uses: ['b', 3, ''],
      },
    });
    expect(lesson).toEqual({
      id: 'a',
      order: 5,
      access: 'teacher',
      title: { 'pt-BR': 'Aula', en: 'Lesson' },
      description: '',
      steps: [{ 'pt-BR': 'Um', en: 'One' }, { 'pt-BR': 'Dois', en: 'Dois' }],
      suggestedBpm: 72,
      file: { kind: 'image', path: 'teachers/a.png', previewPath: undefined, excerpt: undefined },
      book: undefined,
      level: 'intermediate',
      category: 'classPlans',
      home: true,
      tip: 'Slowly',
      minutes: 50,
      goal: { 'pt-BR': 'Objetivo', en: 'Goal' },
      uses: ['b'],
    });
    expect(parseLesson({ id: 'c', data: { access: 'everyone', title: 'C', category: 'classPlans' } })?.category).toBeUndefined();
    expect(parseLesson({ id: 'b', data: { access: 'everyone', title: 'B', level: 'expert', category: 'x', home: 'yes' } })).toMatchObject({
      level: undefined,
      category: undefined,
      home: undefined,
    });
  });

  it('skips documents without the required fields, and sends items without order to the end', () => {
    expect(parseLesson({ id: 'x', data: { title: 'No access' } })).toBeNull();
    expect(parseLesson({ id: 'x', data: { access: 'all', title: 'Bad access' } })).toBeNull();
    expect(parseBook({ id: 'x', data: { access: 'everyone', title: 'No PDF' } })).toBeNull();

    const items = [
      { id: 'b', order: Number.MAX_SAFE_INTEGER },
      { id: 'c', order: 2 },
      { id: 'a', order: 2 },
    ];
    expect(items.sort(byOrder).map((i) => i.id)).toEqual(['a', 'c', 'b']);
    expect(parseBook({ id: 'x', data: { access: 'everyone', title: 'T', pdf: 'public/t.pdf' } })?.order).toBe(
      Number.MAX_SAFE_INTEGER,
    );
  });

  it('reads teacher notes', () => {
    expect(parseTeacherNotes({ id: 'a', data: { text: 'Notes', plan: 'teachers/p.pdf' } })).toEqual({
      text: 'Notes',
      planPath: 'teachers/p.pdf',
    });
    expect(parseTeacherNotes({ id: 'a', data: {} })).toBeNull();
  });
});
