import React, { useEffect, useRef, useState } from 'react';
import { canMove, KEYS, newGame, play, undo } from './game.js';

const CONTROLS = [['↑', '上', 'up'], ['←', '左', 'left'], ['↓', '下', 'down'], ['→', '右', 'right']];

export default function Game() {
  const [state, setState] = useState(() => newGame());
  const current = useRef(state);
  const update = (next) => {
    if (next === current.current) return;
    current.current = next;
    setState(next);
  };

  useEffect(() => {
    const onKey = (event) => {
      const direction = KEYS[event.key];
      if (typeof direction !== 'string' || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      update(play(current.current, direction));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const message = !canMove(state.board) ? '没有可移动的方块了，试试撤销或重新开局。'
    : state.board.some(tile => tile >= 2048) ? '你已合成 2048！可以继续挑战。' : '';

  return (
    <main className="game">
      <header>
        <div><h1>{document.title}</h1><p>使用方向键或下方按钮合并相同数字。</p></div>
        <div className="scores"><div>得分 <strong id="score">{state.score}</strong></div><div>最高分 <strong>{state.best}</strong></div></div>
      </header>
      <div className="actions">
        <button type="button" disabled={!state.previous} onClick={() => update(undo(current.current))}>撤销一步</button>
        <button type="button" onClick={() => update(newGame(current.current.best))}>重新开局</button>
      </div>
      <section className="board" aria-label="2048 棋盘" tabIndex={0}>
        {state.board.map((tile, index) => <div className="cell" data-tile={tile} key={index}><span key={tile}>{tile || ''}</span></div>)}
      </section>
      {message && <p role="status">{message}</p>}
      <div className="direction-controls">
        {CONTROLS.map(([icon, name, direction]) => <button type="button" aria-label={`向${name}移动`} key={direction} onClick={() => update(play(current.current, direction))}>{icon}</button>)}
      </div>
    </main>
  );
}
