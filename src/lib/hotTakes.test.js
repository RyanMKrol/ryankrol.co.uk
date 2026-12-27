import { validateHotTakeText, layoutWall, MAX_TEXT_LENGTH } from './hotTakes';

describe('validateHotTakeText', () => {
  it('accepts a normal short sentence', () => {
    expect(validateHotTakeText('Pineapple belongs on pizza.')).toBe(true);
  });

  it('rejects an empty string', () => {
    expect(validateHotTakeText('')).toBe(false);
  });

  it('rejects a whitespace-only string', () => {
    expect(validateHotTakeText('   ')).toBe(false);
  });

  it('rejects non-string values', () => {
    expect(validateHotTakeText(null)).toBe(false);
    expect(validateHotTakeText(undefined)).toBe(false);
    expect(validateHotTakeText(123)).toBe(false);
    expect(validateHotTakeText({})).toBe(false);
  });

  it('rejects a string over the max length', () => {
    expect(validateHotTakeText('a'.repeat(MAX_TEXT_LENGTH + 1))).toBe(false);
  });

  it('accepts a string exactly at the max length', () => {
    expect(validateHotTakeText('a'.repeat(MAX_TEXT_LENGTH))).toBe(true);
  });
});

describe('layoutWall', () => {
  const makeTakes = (count) => Array.from({ length: count }, (_, i) => ({ id: `t${count - i}`, text: 'take' }));

  it('never puts the same colour on two tiles that touch', () => {
    const placed = [];
    let column = 0;
    let row = 0;
    layoutWall(makeTakes(40)).forEach((tile) => {
      placed.push({ row, start: column, end: column + tile.span, bg: tile.color.background });
      column += tile.span;
      if (column === 12) { column = 0; row += 1; }
    });
    placed.forEach((a) => placed.forEach((b) => {
      if (a === b) return;
      const beside = a.row === b.row && a.end === b.start;
      const below = b.row === a.row + 1 && a.start < b.end && b.start < a.end;
      if (beside || below) expect(a.bg).not.toBe(b.bg);
    }));
  });

  it('keeps the colour of older takes when a new one is added', () => {
    const colorsById = (takes) => Object.fromEntries(takes.map((t) => [t.id, t.color]));
    const before = colorsById(layoutWall(makeTakes(5)));
    expect(colorsById(layoutWall(makeTakes(6)))).toMatchObject(before);
  });

  const lay = (...texts) => layoutWall(texts.map((text, i) => ({ id: `${i}`, text })));
  const words = (length) => 'word '.repeat(Math.ceil(length / 5)).slice(0, length);

  it('fills every row exactly, however many takes there are and however long they are', () => {
    const lengths = [4, 480, 40, 116, 12, 250, 90];
    for (let count = 1; count <= 30; count += 1) {
      const tiles = lay(...Array.from({ length: count }, (_, i) => words(lengths[(i * count) % lengths.length])));
      expect(tiles).toHaveLength(count);
      let used = 0;
      tiles.forEach(({ span }) => {
        used += span;
        expect(used).toBeLessThanOrEqual(12);
        if (used === 12) used = 0;
      });
      expect(used).toBe(0);
    }
  });

  it('returns nothing for no takes', () => {
    expect(layoutWall([])).toEqual([]);
  });

  it('sets a shorter take bigger', () => {
    const sizes = [12, 60, 116, 250, 480].map((length) => lay(words(length))[0].type.size);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it('sizes a mid-length take to fill a full-width tile', () => {
    const [tile] = lay("If your job can be replaced by AI, it's probably not a job humans should be doing - software engineering included!");
    expect(tile.span).toBe(12);
    expect((tile.type.size / 100) * 1268).toBeGreaterThan(55);
  });

  it('gives the longer take in a pair the wider tile', () => {
    expect(lay(words(116), words(20)).map((t) => t.span)).toEqual([7, 5]);
    expect(lay(words(20), words(116)).map((t) => t.span)).toEqual([5, 7]);
    expect(lay(words(20), words(480)).map((t) => t.span)).toEqual([4, 8]);
  });

  it('ignores Markdown marks, link addresses and stray spaces when sizing', () => {
    const [plain] = lay('Bold claims need good links');
    const [marked] = lay(' **Bold** claims need [good links](https://example.com/a/long/address)');
    expect(marked.type).toEqual(plain.type);
    expect(marked.phone).toEqual(plain.phone);
  });
});
