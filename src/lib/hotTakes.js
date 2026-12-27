const MAX_TEXT_LENGTH = 500;

function validateHotTakeText(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.length > MAX_TEXT_LENGTH) return false;
  return true;
}

function parseUkDate(dateString) {
  if (!dateString) return null;
  const [day, month, year] = dateString.split('-').map(Number);
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
}

function sortByDateDesc(items) {
  return [...items].sort((a, b) => (parseUkDate(b.date) ?? 0) - (parseUkDate(a.date) ?? 0));
}

// Poster wall layout for /hot-takes. Tiles sit in rows of two and three, and every row adds up to 12
// columns. Type is sized so that each take fills its tile, which needs an estimate of how it will wrap.
const WALL_COLUMNS = 12;
const WALL_WIDTH = 1320; // widest the wall gets, in px
const WALL_GAP = 14;
const TILE_PADDING = 52; // left plus right
const PHONE_TEXT_WIDTH = 302; // text width of a tile on a 390px phone
const CHAR_WIDTH = 0.52; // average letter width of the display font, in ems
const MIN_FONT = 22;
const MIN_FONT_PHONE = 19;
const MAX_FONT = 168;
const LONG_TAKE = 200;

// Seven different colours used in order. Tiles that touch on the wall are at most four apart, so a
// cycle this long never puts the same colour next to itself.
const WALL_COLORS = [
  { background: 'var(--accent-hot-takes)', ink: '#FFFFFF' },
  { background: 'var(--accent-albums)', ink: '#1A1714' },
  { background: 'var(--accent-tv)', ink: '#FFFFFF' },
  { background: 'var(--accent-vinyl)', ink: '#1A1714' },
  { background: 'var(--accent-workouts)', ink: '#FFFFFF' },
  { background: 'var(--accent-movies)', ink: '#1A1714' },
  { background: 'var(--accent-books)', ink: '#1A1714' },
];

/** The words a reader sees, without Markdown marks or link addresses. */
function plainText(text) {
  return text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_~`]/g, '').trim();
}

/** How many lines `text` takes when a line holds `perLine` characters. */
function countLines(text, perLine) {
  return text.split(/\n+/).reduce((total, paragraph) => {
    let lines = 1;
    let used = 0;
    paragraph.split(/\s+/).filter(Boolean).forEach((word) => {
      if (used > 0 && used + 1 + word.length > perLine) { lines += 1; used = 0; }
      used += (used > 0 ? 1 : 0) + word.length;
      while (used > perLine) { lines += 1; used -= perLine; }
    });
    return total + lines;
  }, 0);
}

function lineHeightFor(font) {
  if (font >= 44) return 1;
  return font >= 28 ? 1.1 : 1.25;
}

function textHeight(text, font, width) {
  return countLines(text, Math.floor(width / (font * CHAR_WIDTH))) * font * lineHeightFor(font);
}

/** Largest font size (px) that fits `text` in the box without splitting a word, never below `min`. */
function fitFont(text, width, height, min) {
  const longestWord = Math.max(...text.split(/\s+/).map((word) => word.length));
  const widest = Math.floor(width / (longestWord * CHAR_WIDTH));
  for (let font = Math.min(MAX_FONT, widest); font > min; font -= 1) {
    if (textHeight(text, font, width) <= height) return font;
  }
  return min;
}

/** Column spans for one row, given the length of each take in it. The longest take gets the most room. */
function rowSpans(lengths, rowIndex) {
  if (lengths.length === 1) return [WALL_COLUMNS];
  const longest = Math.max(...lengths);
  const at = lengths.indexOf(longest);
  if (lengths.length === 3) return lengths.map((_, i) => (longest < LONG_TAKE ? 4 : i === at ? 6 : 3));
  const [a, b] = lengths;
  if (longest >= LONG_TAKE && longest > 2 * Math.min(a, b)) return at === 0 ? [8, 4] : [4, 8];
  // Close in length: alternate which side is wider, so the wall doesn't line up into columns.
  const similar = longest < 1.3 * Math.min(a, b);
  const firstIsWider = similar ? rowIndex % 4 === 0 : at === 0;
  return firstIsWider ? [7, 5] : [5, 7];
}

/** Number of tiles in each row: two, three, two, three, with whatever is left on the last row. */
function rowSizes(count) {
  const sizes = [];
  for (let left = count; left > 0; left -= sizes[sizes.length - 1]) {
    sizes.push(Math.min(left, sizes.length % 2 === 0 ? 2 : 3));
  }
  return sizes;
}

function tileTextWidth(span) {
  const column = (WALL_WIDTH + WALL_GAP) / WALL_COLUMNS;
  return column * span - WALL_GAP - TILE_PADDING;
}

function typeFor(font, width) {
  return { size: Number(((font / width) * 100).toFixed(2)), lineHeight: lineHeightFor(font) };
}

/**
 * Lays out takes that are already sorted newest first. Adds to each one:
 *   span         columns out of 12
 *   type, phone  { size, lineHeight }, where size is a percentage of the tile's text width (cqi)
 *   color        counted from the oldest take, so a take keeps its colour when a new one is added
 */
function layoutWall(takes) {
  const tiles = [];
  rowSizes(takes.length).forEach((size, rowIndex) => {
    const row = takes.slice(tiles.length, tiles.length + size);
    const texts = row.map((take) => plainText(take.text));
    const spans = rowSpans(texts.map((text) => text.length), rowIndex);
    const widths = spans.map(tileTextWidth);
    // Every take in a row aims for the same height, set by the longest one if it needs more room.
    const target = Math.max(size === 1 ? 260 : 210, ...texts.map((text, i) => textHeight(text, MIN_FONT, widths[i])));
    row.forEach((take, i) => {
      tiles.push({
        ...take,
        span: spans[i],
        type: typeFor(fitFont(texts[i], widths[i], target, MIN_FONT), widths[i]),
        phone: typeFor(fitFont(texts[i], PHONE_TEXT_WIDTH, 170, MIN_FONT_PHONE), PHONE_TEXT_WIDTH),
        color: WALL_COLORS[(takes.length - 1 - tiles.length) % WALL_COLORS.length],
      });
    });
  });
  return tiles;
}

export {
  validateHotTakeText,
  parseUkDate,
  sortByDateDesc,
  layoutWall,
  MAX_TEXT_LENGTH,
};
