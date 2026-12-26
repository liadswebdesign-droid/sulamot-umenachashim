// The nest: who has hatched, the marbles, the board, and the riddles that got away.
import { useState } from 'preact/hooks';
import { SIZE, themeOf } from '../lib/board.js';
import { titleIndex } from '../lib/game.js';
import { play as sound } from '../lib/sound.js';
import { range } from '../lib/util.js';
import { t } from '../texts.js';
import { Baby, Egg, outfitOf } from '../ui/Art.jsx';
import { Board } from '../ui/Board.jsx';
import { Jar, JAR, useArrive } from '../ui/Bits.jsx';
import { Icon } from '../ui/Icons.jsx';

const nameOf = (n) => t(`baby.${outfitOf(n)}`) + (n >= 12 ? ` ${Math.floor(n / 12) + 1}` : '');

export function Nest({ state, says, onBack, go }) {
  const head = useArrive('nest');
  const [say, setSay] = useState(null);
  const { board } = state;
  const left = SIZE - board.pos;
  const full = state.marbles.length ? Math.floor((state.marbles.length - 1) / JAR) : 0;
  return (
    <main class="nest">
      <div class="nest-in">
      <h1 tabIndex={-1} ref={head}>{t('nest.title')}</h1>
      {says}
      <p class="ribbon">{t(`title.${titleIndex(state.solved)}`)}</p>
      <h2>{t('nest.babies')}</h2>
      <ul class="babies">
        {range(board.n).map((n) => (
          <li key={n}><button type="button" class={`baby-btn ${say === n ? 'on' : ''}`} onClick={() => { setSay(n); sound('visitor'); }}><Baby n={n} size={84} mood={say === n ? 'laugh' : 'happy'} /><b>{nameOf(n)}</b></button></li>
        ))}
        <li class="next-egg"><Egg size={62} /><span>{t(left === 1 ? 'nest.egg1' : 'nest.egg', { n: left })}</span></li>
      </ul>
      <p class="baby-say" role="status">{say !== null ? `${nameOf(say)}: ${t(`baby.${outfitOf(say)}.say`)}` : board.n === 0 ? t('nest.empty') : ''}</p>
      <h2>{t('nest.jar')}</h2>
      <div class="shelf">
        <Jar marbles={state.marbles} size={128} />
        <ul class="facts">
          <li>{t('nest.jar.n', { n: state.marbles.length })}</li>
          {full > 0 && <li>{t('nest.jar.full', { n: full })}</li>}
          <li>{t('nest.solved', { n: state.solved })}</li>
          <li>{t('nest.best', { n: state.best })}</li>
        </ul>
      </div>
      {state.missed.length > 0 && <button type="button" class="btn soft wide" onClick={go.review}>{t('end.review.go', { n: state.missed.length })}</button>}
      <h2>{t('nest.board', { theme: t(`theme.${themeOf(board.n)}`), n: board.pos })}</h2>
      <Board n={board.n} pos={board.pos} golden={board.golden} gold={board.gold} />
      </div>
      <div class="go"><button type="button" class="btn main" onClick={onBack}>{t('nav.back')}<Icon id="next" /></button></div>
    </main>
  );
}
