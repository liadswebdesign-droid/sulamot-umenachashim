import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../texts.js';
import { Ball } from '../ui/Art.jsx';
import { useArrive } from '../ui/Bits.jsx';
import { Choices, NumberAnswer, TextAnswer } from '../ui/Answers.jsx';
import { Icon, LevelMark } from '../ui/Icons.jsx';
import { Rich } from '../ui/Rich.jsx';
import { Riddle } from '../ui/Riddle.jsx';

export function Play({ item, cur, play, Figure, onAnswer, onHint, onShow, onDraft, onKey, onTyping, typing, says }) {
  const [value, setText] = useState(cur.draft || ''); // what was typed survives leaving the page
  const setValue = (v) => { setText(v); onDraft(v); };
  const [bad, setBad] = useState(0); // counts misses, so every miss shakes again
  const card = useArrive(cur.id);
  const body = useRef(null);
  const [more, setMore] = useState(false);

  const send = (input) => { const r = onAnswer(input); if (r === 'wrong' || r === 'trap' || r === 'empty') setBad((n) => n + 1); };
  // the card scrolls inside itself when a riddle is long; a hint is always brought into view
  // 'tight' = a long riddle, the host steps back to make room · 'roomy' = a short one, printed larger
  const [fit, setFit] = useState('');
  useLayoutEffect(() => {
    const b = body.current;
    if (b.scrollHeight - b.clientHeight > 2) setFit('tight');
    else if (!item.figure && b.firstElementChild.offsetHeight < b.clientHeight * 0.56) setFit('roomy');
  }, []);
  const measure = () => { const b = body.current; if (b) setMore(b.scrollHeight - b.clientHeight - b.scrollTop > 8); };
  useEffect(() => { const o = new ResizeObserver(measure); o.observe(body.current); measure(); return () => o.disconnect(); }, []);
  useEffect(() => { if (cur.hints) body.current.scrollTo({ top: body.current.scrollHeight, behavior: 'smooth' }); measure(); }, [cur.hints]);

  const solved = cur.done === 'solved';
  const kind = cur.golden ? 'golden' : item.kind;
  const left = item.hints.length - cur.hints;
  const typed = item.answerType !== 'choice';
  return (
    <main class={`play ans-${item.answerType} ${typing ? 'tight' : fit} ${bad ? 'missed' : ''}`}>
      {says}
      <section class={`card kind-${kind} ${bad && !solved ? `shake-${bad % 2}` : ''} ${solved ? 'solved' : ''}`} tabIndex={-1} ref={card}
        aria-label={`${t('round.progress', { i: play.i + 1, total: play.total })}. ${t(`kind.${kind}`)}. ${t('level', { n: item.level })}`}>
        <span key={cur.hints} class={`bring ${cur.hints ? 'peek' : ''}`} aria-hidden="true"><Ball size={46} /></span>
        <div class="card-head" aria-hidden="true"><span class="kind">{t(`kind.${kind}`)}</span><LevelMark level={item.level} label="" /></div>
        <div class={`card-body ${more ? 'more' : ''}`} ref={body} onScroll={measure}>
          <Riddle item={item} Figure={Figure} fill={solved || typed ? value : ''} solved={solved} />
          {cur.hints > 0 && (
            <ul class="hints">
              {item.hints.slice(0, cur.hints).map((h, i) => <li key={i}><Ball size={26} /><span><span class="sr">{t('hint.n', { n: i + 1 })}: </span><Rich text={h} /></span></li>)}
            </ul>
          )}
        </div>
        {more && <button type="button" class="scroll-more" tabIndex={-1} aria-hidden="true" onClick={() => body.current.scrollBy({ top: body.current.clientHeight * 0.7, behavior: 'smooth' })}><Icon id="next" /></button>}
      </section>
      <div class="answers">
        {item.answerType === 'choice' && <Choices item={item} picks={cur.picks} right={solved} onPick={send} Figure={Figure} />}
        {item.answerType === 'number' && <NumberAnswer value={value} onChange={setValue} onCheck={() => send(value)} bad={bad % 2} onKey={onKey} />}
        {item.answerType === 'text' && <TextAnswer value={value} onChange={setValue} onCheck={() => send(value)} bad={bad % 2} onFocus={onTyping} />}
      </div>
      <div class="help">
        <button type="button" class="btn soft" onClick={onHint} disabled={left <= 0}><Icon id="hint" size={22} />{t(cur.hints ? 'hint.more' : 'hint')}{left > 0 && <span class="left" aria-hidden="true">{left}</span>}</button>
        <button type="button" class="btn soft" onClick={onShow}><Icon id="eye" size={22} />{t('show')}</button>
      </div>
    </main>
  );
}
