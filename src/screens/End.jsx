// The end of a round or of a visit. The big button always starts the next thing at once.
import { useState } from 'preact/hooks';
import { titleIndex, toNextTitle } from '../lib/game.js';
import { dayNumber } from '../lib/daily.js';
import { share, shareText } from '../lib/share.js';
import { t } from '../texts.js';
import { Jar, Pips, useArrive } from '../ui/Bits.jsx';
import { Icon } from '../ui/Icons.jsx';

export function End({ state, play, today, says, go }) {
  const head = useArrive('end');
  const next = toNextTitle(state.solved);
  const title = titleIndex(state.solved);
  const daily = play.mode === 'daily';
  const solved = play.pips.filter((p) => p === 'solved').length;
  const roundOpen = state.round && !state.round.over;
  return (
    <main class="end">
      {says}
      <section class="card end-card">
        <h1 tabIndex={-1} ref={head}>{daily ? t(state.daily[play.date]?.solved ? 'daily.done' : 'daily.shown') : t(`end.${play.mode}`)}</h1>
        {daily ? <Daily rec={state.daily[play.date]} date={play.date} /> : (
          <>
            <div class="end-jar">
              <Jar marbles={state.marbles} fresh={state.marbles.length - play.jar} size={128} />
              <div>
                {play.total > 1 && <><Pips play={play} /><p>{t('end.solved', { n: solved, total: play.total })}</p></>}
                <p class="title-now">{t(`title.${title}`)}</p>
                {next !== null && <p class="fine">{next === 1 ? t('end.next1', { t: t(`title.${title + 1}`) }) : t('end.next', { n: next, t: t(`title.${title + 1}`) })}</p>}
              </div>
            </div>
          </>
        )}
      </section>
      <div class="go">
        <button type="button" class="btn main big" onClick={go.again}><Icon id={roundOpen ? 'next' : 'again'} />{t(roundOpen ? 'resume' : 'again')}</button>
        {play.mode === 'round' && play.bonus && <button type="button" class="btn soft gift" onClick={go.bonus}><Icon id="gift" size={22} />{t('end.bonus.go')}</button>}
        {!daily && !state.daily[today] && <button type="button" class="btn soft" onClick={go.daily}>{t('end.daily.go')}</button>}
        {state.missed.length > 0 && play.mode !== 'review' && <button type="button" class="btn soft" onClick={go.review}>{t('end.review.go', { n: state.missed.length })}</button>}
      </div>
    </main>
  );
}

function Daily({ rec, date }) {
  const [done, setDone] = useState(null);
  const text = shareText(rec, date, window.location.origin + window.location.pathname);
  return (
    <div class="daily-end">
      <p class="fine">{t('daily.title', { n: dayNumber(date) })}</p>
      <p class="trail" aria-hidden="true">{text.split('\n')[1]}</p>
      <button type="button" class="btn share" onClick={async () => setDone(await share(text))}><Icon id="share" size={22} />{t('share')}</button>
      <p role="status" class="fine">{done === 'copied' ? t('share.copied') : done === 'manual' ? t('share.manual') : t('daily.tomorrow')}</p>
      {done === 'manual' && <textarea class="manual" readOnly rows={5} value={text} onFocus={(e) => e.currentTarget.select()} aria-label={t('share.manual')} />}
    </div>
  );
}
