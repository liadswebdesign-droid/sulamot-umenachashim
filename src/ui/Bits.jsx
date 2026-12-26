import { useEffect, useRef } from 'preact/hooks';
import { t } from '../texts.js';
import { Icon } from './Icons.jsx';
import { Host } from './Art.jsx';
import { Rich } from './Rich.jsx';

// The host with a speech bubble. Tapping the host switches hosts.
export function HostSays({ who, mood, line, onHost, size = 84, children }) {
  return (
    <div class="says">
      <button type="button" class="host-btn" onClick={onHost} aria-label={t(`host.change.${who}`)}><Host who={who} mood={mood} size={size} /></button>
      <p class="bubble" role="status"><span key={line}><Rich text={line} /></span></p>
      {children}
    </div>
  );
}

export function TopBar({ state, play, today, view, go }) {
  const waiting = !state.daily[today];
  return (
    <header class="top">
      <button type="button" class="tool" onClick={go.nest} aria-label={t('nav.nest')} aria-current={view === 'nest' ? 'page' : undefined}><Icon id="nest" size={28} /></button>
      <button type="button" class="tool" onClick={go.daily} aria-label={t(waiting ? 'nav.daily.new' : 'nav.daily')}><Icon id="today" size={29} />{waiting && <span class="dot" />}</button>
      <div class="top-mid">
        {play && (play.mode === 'round' || play.total > 1 ? <Pips play={play} /> : null)}
        {play && play.mode !== 'round' && play.mode !== 'qa' && <span class="mode">{t(`mode.${play.mode}`)}</span>}
      </div>
      {play && play.mode !== 'round' && !play.over && <button type="button" class="tool" onClick={go.leave} aria-label={t('side.leave')}><Icon id="cross" /></button>}
      <button type="button" class="tool" onClick={go.sound} aria-label={t(state.sound ? 'nav.sound.on' : 'nav.sound.off')} aria-pressed={state.sound}><Icon id={state.sound ? 'sound' : 'mute'} size={28} /></button>
    </header>
  );
}

export function Pips({ play }) {
  const label = t('round.progress', { i: Math.min(play.i + 1, play.total), total: play.total });
  return (
    <span class="pips" role="img" aria-label={label}>
      {Array.from({ length: play.total }, (_, i) => <i key={i} class={play.pips[i] || (i === play.i && !play.over ? 'now' : '')} />)}
    </span>
  );
}

// Moves keyboard and screen-reader focus to the start of a new screen.
export function useArrive(key) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, [key]);
  return ref;
}

// ---- the jar of buttons ---------------------------------------------------------------------------------------------------------
export const JAR = 42;
const PER_ROW = 6;
export function Jar({ marbles, fresh = 0, size = 150 }) {
  const inJar = marbles.length === 0 ? '' : marbles.slice(Math.floor((marbles.length - 1) / JAR) * JAR);
  return (
    <svg class="jar" width={size} height={size * 1.16} viewBox="0 0 120 139" role="img" aria-label={`${t('nest.jar')}: ${t('nest.jar.n', { n: marbles.length })}`}>
      <path d="M26 20h68c0 8 16 12 16 28v72c0 9-6 14-14 14H24c-8 0-14-5-14-14V48c0-16 16-20 16-28Z" fill="var(--glass)" stroke="var(--sky)" stroke-width="3" stroke-linejoin="round" />
      {[...inJar].map((c, i) => {
        const row = Math.floor(i / PER_ROW);
        const x = 21.5 + (i % PER_ROW) * 15.4 + (row % 2 ? 1.6 : -1.2);
        const y = 124 - row * 12.6 - ((i * 7) % 3) * 0.7;
        const isNew = i >= inJar.length - fresh;
        return (
          <g key={i} class={isNew ? 'drop' : ''} style={isNew ? { '--d': `${(i - inJar.length + fresh) * 0.09 + 0.25}s` } : undefined}>
            <circle cx={x} cy={y} r="7.4" fill={`var(--marble-${c})`} />
            <circle cx={x} cy={y} r="5" fill="none" stroke="var(--stitch-dark)" stroke-width="0.9" /><circle cx={x - 1.8} cy={y} r="1.1" fill="var(--ink)" /><circle cx={x + 1.8} cy={y} r="1.1" fill="var(--ink)" />
          </g>
        );
      })}
      <rect x="22" y="6" width="76" height="15" rx="6" fill="var(--jar-lid)" /><path d="M26 13.5h68" stroke="var(--stitch)" stroke-width="1.8" stroke-dasharray="4 3.5" />
      <path d="M20 58v40" stroke="var(--white)" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}
export const MarbleRow = ({ marbles }) => (
  <span class="gain" role="img" aria-label={marbles.length === 1 ? t('res.marble') : t('res.marbles', { n: marbles.length })}>
    {[...marbles].map((c, i) => <i key={i} class="sewn" style={{ '--c': `var(--marble-${c})`, '--d': `${0.5 + i * 0.1}s` }} />)}
  </span>
);
