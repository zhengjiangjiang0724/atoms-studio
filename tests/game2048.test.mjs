import assert from 'node:assert/strict';
import test from 'node:test';
import { canMove, newGame, play, slide, undo } from '../src/game2048/game.js';

const pad = (tiles) => [...tiles, ...Array(16 - tiles.length).fill(0)];

test('相同方块在一次移动中只合并一次，得分等于合并值总和', () => {
  assert.deepEqual(slide(pad([2, 2, 4, 4]), 'left'), { board: pad([4, 8]), points: 12, changed: true });
  assert.deepEqual(slide(pad([2, 2, 2, 2]), 'right'), { board: pad([0, 0, 4, 4]), points: 8, changed: true });
});

test('纵向合并沿所选方向进行', () => {
  const board = pad([2, 0, 0, 0, 2]);
  assert.deepEqual(slide(board, 'up').board, pad([4]));
  assert.equal(slide(board, 'down').board[12], 4);
});

test('有效移动生成新块，撤销还原棋盘和分数，重开保留最高分', () => {
  const board = pad([2, 2]);
  const state = { board, score: 0, best: 0, previous: null };
  const moved = play(state, 'left', () => 0);
  assert.deepEqual(moved.board, pad([4, 2]));
  assert.equal(moved.score, 4);
  assert.deepEqual(undo(moved), { ...state, best: 4 });
  const fresh = newGame(moved.best, () => 0);
  assert.equal(fresh.score, 0);
  assert.equal(fresh.best, 4);
  assert.equal(fresh.board.filter(Boolean).length, 2);
  assert.equal(play({ ...state, board: pad([2, 4]) }, 'left', () => { throw new Error('无效移动不应生成新块'); }).score, 0);
  assert.equal(canMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]), false);
});
