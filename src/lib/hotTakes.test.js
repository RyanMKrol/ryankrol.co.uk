import { validateHotTakeText, wallSpans, wallTextSize, layoutWall, MAX_TEXT_LENGTH } from './hotTakes';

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

describe('wallSpans', () => {
  it('fills every row exactly, however many takes there are', () => {
    for (let count = 1; count <= 40; count += 1) {
      const spans = wallSpans(count);
      expect(spans).toHaveLength(count);
      let used = 0;
      spans.forEach((span) => {
        used += span;
        expect(used).toBeLessThanOrEqual(12);
        if (used === 12) used = 0;
      });
      expect(used).toBe(0);
    }
  });

  it('gives a single take the whole width', () => {
    expect(wallSpans(1)).toEqual([12]);
  });

  it('returns nothing for no takes', () => {
    expect(wallSpans(0)).toEqual([]);
  });
});

describe('wallTextSize', () => {
  it('sets shorter takes bigger', () => {
    expect([12, 40, 80, 150, 400].map((n) => wallTextSize('a'.repeat(n)))).toEqual(['xl', 'l', 'm', 's', 'xs']);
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
});
