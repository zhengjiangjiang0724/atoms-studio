export const SIZE = 4;

export const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
};

export function slide(board, direction) {
  const result = Array(SIZE * SIZE).fill(0);
  let points = 0;
  for (let line = 0; line < SIZE; line++) {
    const indices = Array.from({ length: SIZE }, (_, step) => {
      if (direction === 'right') return line * SIZE + SIZE - 1 - step;
      if (direction === 'up') return step * SIZE + line;
      if (direction === 'down') return (SIZE - 1 - step) * SIZE + line;
      return line * SIZE + step;
    });
    const tiles = indices.map(index => board[index]).filter(Boolean);
    const merged = [];
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] === tiles[i + 1]) {
        const value = tiles[i++] * 2;
        merged.push(value);
        points += value;
      } else {
        merged.push(tiles[i]);
      }
    }
    indices.forEach((index, i) => { result[index] = merged[i] ?? 0; });
  }
  return { board: result, points, changed: result.some((tile, i) => tile !== board[i]) };
}

export function spawn(board, random = Math.random) {
  const empty = board.flatMap((tile, index) => tile ? [] : [index]);
  if (!empty.length) return board;
  const next = [...board];
  next[empty[Math.floor(random() * empty.length)]] = random() < 0.9 ? 2 : 4;
  return next;
}

export function newGame(best = 0, random = Math.random) {
  return { board: spawn(spawn(Array(SIZE * SIZE).fill(0), random), random), score: 0, best, previous: null };
}

export function play(state, direction, random = Math.random) {
  const result = slide(state.board, direction);
  if (!result.changed) return state;
  const score = state.score + result.points;
  return { board: spawn(result.board, random), score, best: Math.max(score, state.best), previous: { board: state.board, score: state.score } };
}

export function undo(state) {
  return state.previous ? { ...state, ...state.previous, previous: null } : state;
}

export function canMove(board) {
  return Object.values(KEYS).some(direction => slide(board, direction).changed);
}
