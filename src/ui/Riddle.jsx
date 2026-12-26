// The riddle itself, without answers: prompt, lines and figure. Shown while playing and again beside the explanation.
import { answerShown } from '../lib/answers.js';
import { layoutOf } from '../lib/rich.js';
import { t } from '../texts.js';
import { Icon } from './Icons.jsx';
import { Rich } from './Rich.jsx';

const isMissing = (s) => s.trim() === '?';
const Missing = ({ fill }) => (fill ? <bdi dir="auto">{fill}</bdi> : <><span aria-hidden="true">?</span><span class="sr">{t('missing')}</span></>);

export function Lines({ item, fill }) {
  const layout = layoutOf(item);
  if (!layout) return null;
  const dir = item.dir === 'ltr' ? 'ltr' : 'rtl';
  if (layout === 'grid') {
    return (
      <table class="grid3" dir={dir}>
        <tbody>
          {item.lines.map((row, r) => (
            <tr key={r}>{row.trim().split(/\s+/).map((c, i) => <td key={i} class={isMissing(c) ? 'missing' : ''}>{isMissing(c) ? <Missing fill={fill} /> : <bdi>{c}</bdi>}</td>)}</tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (layout === 'chips') {
    const long = Math.max(...item.lines.map((l) => l.length));
    return (
      <div class="chips-wrap" dir={dir}>
        {dir === 'ltr' && <span class="chips-dir" role="img" aria-label={t('series.dir.ltr')}><Icon id="ltr" size={20} /></span>}
        <ol class={`chips ${long > 5 ? 'wide' : ''} ${item.lines.length > 8 ? 'many' : ''}`} dir={dir}>
          {item.lines.map((l, i) => <li key={i} class={isMissing(l) ? 'missing' : ''}>{isMissing(l) ? <Missing fill={fill} /> : <bdi>{l}</bdi>}</li>)}
        </ol>
      </div>
    );
  }
  if (layout === 'sums') {
    return (
      <ul class="sums" dir={dir}>
        {item.lines.map((l, i) => {
          const m = /^(.*[=→]\s*)\?$/.exec(l);
          return <li key={i} dir={dir} class={m ? 'missing-row' : ''}>{m ? <><bdi dir={dir}>{m[1]}</bdi><span class="slot"><Missing fill={fill} /></span></> : l}</li>;
        })}
      </ul>
    );
  }
  if (layout === 'rungs') {
    return (
      <ol class="rungs">
        {item.lines.map((l, i) => {
          const m = /^\?\s*(?:\((.*)\))?\s*$/.exec(l);
          return <li key={i} class={m ? 'open' : ''}>{m ? <><span class="slot"><Missing /></span>{m[1] && <span class="clue"><Rich text={m[1]} /></span>}</> : <b><Rich text={l} /></b>}</li>;
        })}
      </ol>
    );
  }
  if (layout === 'talk') {
    return (
      <ul class="talk">
        {item.lines.map((l, i) => {
          const at = l.indexOf(': ');
          return <li key={i}><b><Rich text={l.slice(0, at)} />:</b> <Rich text={l.slice(at + 2)} /></li>;
        })}
      </ul>
    );
  }
  const only = item.lines.length === 1;
  return <ul class={`list ${only ? 'single' : ''}`}>{item.lines.map((l, i) => <li key={i}><Rich text={l} fill={fill} /></li>)}</ul>;
}

// `solved`: the answer appears inside the drawing.
export function Riddle({ item, Figure, fill, solved = false }) {
  return (
    <div class={`riddle ${!item.lines && !item.figure && item.prompt.length < 75 ? 'brief' : ''}`}>
      <p class="prompt"><Rich text={item.prompt} fill={fill} /></p>
      <Lines item={item} fill={fill} />
      {item.figure && Figure && <div class="figure"><Figure figure={item.figure} reveal={solved ? answerShown(item) : undefined} /></div>}
    </div>
  );
}
