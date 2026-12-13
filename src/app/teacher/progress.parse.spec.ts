import { parseGrade, parseStudent, storedHistory } from './progress.parse';

describe('student progress parsing', () => {
  it('reads a graduation', () => {
    expect(parseGrade({ id: 'g1', data: { order: 1, name: { pt: 'Graduação 1', en: 'Grade 1' }, achievements: ['A', 3, { en: 'B' }] } })).toEqual({
      id: 'g1',
      order: 1,
      name: { 'pt-BR': 'Graduação 1', en: 'Grade 1' },
      achievements: ['A', { 'pt-BR': 'B', en: 'B' }],
    });
    expect(parseGrade({ id: 'x', data: {} })).toBeNull();
  });

  it('reads a student, skipping malformed lessons and exercises', () => {
    const student = parseStudent({
      id: 's',
      data: {
        name: ' Maria ',
        grade: 'g1',
        since: 'March',
        achieved: [2, 0, 2, -1, 'x'],
        history: [
          { date: '2026-12-06', items: [{ lesson: 'p', title: 'P', bpm: 76, done: true, note: 'ok' }, { title: 'No BPM' }] },
          { date: 'bad', items: [{ lesson: 'p', title: 'P', bpm: 70 }] },
          { date: '2026-12-01', items: [] },
        ],
      },
    })!;
    expect(student).toEqual({
      id: 's',
      name: 'Maria',
      gradeId: 'g1',
      since: '',
      achieved: [0, 2],
      history: [{ date: '2026-12-06', items: [{ lessonId: 'p', title: 'P', bpm: 76, done: true, note: 'ok' }] }],
    });
    expect(storedHistory(student.history)).toEqual([
      { date: '2026-12-06', items: [{ lesson: 'p', title: 'P', bpm: 76, done: true, note: 'ok' }] },
    ]);
    expect(parseStudent({ id: 'x', data: { name: '' } })).toBeNull();
  });
});
