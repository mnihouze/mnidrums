import { mergeById, resolveField, sameJson } from './merge';

const item = (id: string, name = id) => ({ id, name });

describe('mergeById', () => {
  it('keeps the account order and appends items only in this browser', () => {
    const local = [item('c'), item('a'), item('d')];
    const remote = [item('a'), item('b')];
    expect(mergeById(local, remote).map((i) => i.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it("keeps the account's version of an item on both sides", () => {
    const merged = mergeById([item('a', 'local name')], [item('a', 'account name')]);
    expect(merged).toEqual([item('a', 'account name')]);
  });

  it('handles empty lists on either side', () => {
    expect(mergeById([], [item('a')])).toEqual([item('a')]);
    expect(mergeById([item('a')], [])).toEqual([item('a')]);
  });
});

describe('resolveField', () => {
  const combine = (local: string[], remote: string[]) => [...remote, ...local];

  it('keeps the local value when the account has none', () => {
    expect(resolveField(['x'], null, false, combine)).toEqual(['x']);
    expect(resolveField(['x'], null, true, combine)).toEqual(['x']);
  });

  it("uses the account's value on a browser already synced with it", () => {
    expect(resolveField(['x'], ['y'], true, combine)).toEqual(['y']);
  });

  it('combines both on the first sign-in on this browser', () => {
    expect(resolveField(['x'], ['y'], false, combine)).toEqual(['y', 'x']);
  });
});

describe('sameJson', () => {
  it('compares by content', () => {
    expect(sameJson({ a: [1, 2] }, { a: [1, 2] })).toBe(true);
    expect(sameJson({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
    expect(sameJson(null, null)).toBe(true);
  });
});
