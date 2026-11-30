// Back and forward through what the Obelisk panel showed: a list of places ({ view, shown }) and where you are in it.
// Going somewhere new drops what was ahead, as in a browser. Pure functions, tested in test/history.test.mjs.

const MAX = 50;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const start = (place) => ({ places: [place], index: 0 });

export const current = (history) => history.places[history.index];

export function push(history, place) {
  if (same(current(history), place)) return history;
  const places = [...history.places.slice(0, history.index + 1), place].slice(-MAX);
  return { places, index: places.length - 1 };
}

export const back = (history) => (history.index > 0 ? { ...history, index: history.index - 1 } : history);

export const forward = (history) => (history.index < history.places.length - 1 ? { ...history, index: history.index + 1 } : history);
