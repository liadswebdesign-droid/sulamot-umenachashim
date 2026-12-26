// After a riddle: the pawn moves, the explanation shows, one button goes on. Also the snake's visit after a trap answer.
import { useState } from 'preact/hooks';
import { answerShown } from '../lib/answers.js';
import { hurry } from '../lib/motion.js';
import { t } from '../texts.js';
import { Visitor } from '../ui/Art.jsx';
import { Board } from '../ui/Board.jsx';
import { MarbleRow, useArrive } from '../ui/Bits.jsx';
import { Icon } from '../ui/Icons.jsx';
import { Party } from '../ui/Party.jsx';
import { Rich } from '../ui/Rich.jsx';
import { Riddle } from '../ui/Riddle.jsx';

// scene = { kind: 'solve' | 'trap' | 'shown', event, board, party, power, visitor, played }
export function Result({ scene, item, last, Figure, onNext, onGift, says }) {
  const { kind, event, board } = scene;
  const [peek, setPeek] = useState(kind === 'shown');
  const [gift, setGift] = useState(false);
  const head = useArrive(item.id + kind);
  const shown = answerShown(item);
  const move = event && !scene.played ? { from: event.from, to: event.to, kind: kind === 'trap' ? 'snake' : event.ladder ? 'ladder' : 'hop' } : null;
  const notes = event && kind === 'solve' ? [
    event.gold && ['gold', t('res.gold')],
    event.title !== null && ['title', t('res.title', { t: t(`title.${event.title}`) })],
  ].filter(Boolean) : [];
  return (
    <main class={`result is-${kind}`}>
      <div class={`stage ${peek ? 'peek' : ''}`} onClick={() => hurry()}>
        {peek ? (
          <section class={`card kind-${item.kind}`}><div class="card-body"><Riddle item={item} Figure={Figure} fill={kind === 'trap' || typeof shown === 'object' ? '' : String(shown)} solved={kind !== 'trap'} /></div></section>
        ) : <Board n={board.n} pos={board.pos} golden={board.golden} gold={board.gold} move={move} party={!scene.played && (scene.party === 'wave' || scene.party === 'disco') ? scene.party : null} />}
        {scene.visitor && !peek && !gift && (
          <button type="button" class="visitor" onClick={(e) => { e.stopPropagation(); setGift(true); onGift(); }} aria-label={`${t(`visit.${scene.visitor}`)}: ${t(`visit.${scene.visitor}.say`)} ${t('visit.take')}`}>
            <span class="visitor-say">{t(`visit.${scene.visitor}.say`)}</span><Visitor id={scene.visitor} />
          </button>
        )}
      </div>
      <section class="panel">
        {says}
        <div class="panel-body">
          <h2 tabIndex={-1} ref={head} class={`verdict v-${kind}`}>
            {kind === 'solve' && <Icon id="check" size={26} />}{kind === 'solve' && event.ladder ? <><span class="sr">{t('res.right')} </span>{t('res.ladder', { n: event.to - event.from })}</> : t({ solve: 'res.right', trap: 'res.trap', shown: 'res.shown' }[kind])}
            {event?.marbles && <MarbleRow marbles={event.marbles} />}
            {kind === 'solve' && event.combo >= 3 && !event.ladder && <span class="combo">{t('combo', { n: event.combo })}</span>}
          </h2>
          {kind === 'trap' ? <p class="fine">{t(`res.slid.${event.from - event.to}`)}</p> : (
            <>
              {notes.map(([k, s]) => <p key={k} class={`event e-${k}`}>{s}</p>)}
              <p class="answer"><span>{t('res.answer')}</span> {typeof shown === 'object' ? <span class="answer-fig"><Figure figure={shown} /></span> : <b><Rich text={String(shown)} /></b>}</p>
              <p class="explain"><Rich text={item.explain} /></p>
            </>
          )}
        </div>
        <div class="go">
          <button type="button" class="btn main" onClick={onNext}>{t(kind === 'trap' ? 'retry' : event?.hatch ? 'next.hatch' : last ? 'next.last' : 'next')}<Icon id="next" /></button>
          {kind !== 'trap' && event && <button type="button" class="btn soft peek-btn" onClick={() => setPeek(!peek)}><Icon id="eye" size={22} />{t(peek ? 'res.board' : 'res.riddle')}</button>}
        </div>
      </section>
      {!scene.played && kind === 'solve' && <Party name={scene.party} power={scene.power} />}
    </main>
  );
}
