// The first screen, and the only choice before the first riddle: who hosts. Also reached by tapping the host.
import { useMemo, useState } from 'preact/hooks';
import { t } from '../texts.js';
import { Host } from '../ui/Art.jsx';
import { useArrive } from '../ui/Bits.jsx';

// The name as a picture: the first word climbs its squares like a ladder, the second one slithers.
function Climbing() {
  const [up, ...rest] = t('name').split(' ');
  return (
    <span aria-hidden="true">
      <span class="logo-up">{[...up].map((c, i) => <i key={i} class={`c${1 + (i % 4)}`} style={{ '--i': i }}>{c}</i>)}</span>
      <span class="logo-down">{[...rest.join(' ')].map((c, i) => <i key={i} style={{ '--y': `${Math.round(Math.sin(i * 1.25) * 7)}px`, '--r': `${Math.round(Math.cos(i * 1.25) * 7)}deg` }}>{c}</i>)}</span>
    </span>
  );
}

export function Pick({ current, onPick, busy, failed, onRetry }) {
  const order = useMemo(() => (Math.random() < 0.5 ? ['m', 'f'] : ['f', 'm']), []);
  const [chosen, setChosen] = useState(null);
  const head = useArrive('pick');
  const pick = (who) => { setChosen(who); onPick(who); };
  return (
    <main class="pick">
      <h1 class="logo" tabIndex={-1} ref={head} aria-label={t('name')}><Climbing /></h1>
      {!current && <p class="tagline">{t('tagline')}</p>}
      <h2>{t(current ? 'pick.change' : 'pick.title')}</h2>
      <div class="hosts">
        {order.map((who) => (
          <button type="button" key={who} class={`host-card is-${who} ${chosen === who ? 'chosen' : ''}`} onClick={() => pick(who)} aria-label={`${t(`pick.${who}.start`)}. ${t(`pick.${who}.about`)}`}>
            <Host who={who} mood={chosen === who ? 'laugh' : current === who ? 'happy' : 'idle'} size={168} />
            <b>{t(`pick.${who}`)}</b>
            <span>{t(`pick.${who}.about`)}</span>
          </button>
        ))}
      </div>
      <p class="note" role="status">{failed ? t('load.failed') : busy && chosen ? t('loading') : t('pick.note')}</p>
      {failed && <button type="button" class="btn main" onClick={onRetry}>{t('load.again')}</button>}
    </main>
  );
}
