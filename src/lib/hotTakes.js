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

// Poster wall layout for /hot-takes. Each row is a set of column spans out of 12, so every row is full.
const WALL_COLUMNS = 12;
const WALL_ROWS = [[7, 5], [4, 4, 4], [5, 7], [4, 4, 4]];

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

/** Column span for each of `count` tiles. A last row that is short of tiles is shared equally. */
function wallSpans(count) {
  const spans = [];
  for (let row = 0; spans.length < count; row += 1) {
    const pattern = WALL_ROWS[row % WALL_ROWS.length];
    const left = count - spans.length;
    if (left >= pattern.length) spans.push(...pattern);
    else spans.push(...Array(left).fill(WALL_COLUMNS / left));
  }
  return spans;
}

/** Type size step for a take: the shorter it is, the bigger it is set. */
function wallTextSize(text) {
  const { length } = text;
  if (length < 32) return 'xl';
  if (length < 55) return 'l';
  if (length < 100) return 'm';
  if (length < 200) return 's';
  return 'xs';
}

/**
 * Adds `span`, `size` and `color` to takes that are already sorted newest first. Colours count from
 * the oldest take, so a take keeps its colour when a new one is added.
 */
function layoutWall(takes) {
  const spans = wallSpans(takes.length);
  return takes.map((take, i) => ({
    ...take,
    span: spans[i],
    size: wallTextSize(take.text),
    color: WALL_COLORS[(takes.length - 1 - i) % WALL_COLORS.length],
  }));
}

export {
  validateHotTakeText,
  parseUkDate,
  sortByDateDesc,
  wallSpans,
  wallTextSize,
  layoutWall,
  MAX_TEXT_LENGTH,
};
