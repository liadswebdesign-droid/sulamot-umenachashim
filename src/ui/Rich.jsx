import { rich } from '../lib/rich.js';
import { t } from '../texts.js';

// `fill`: what the player has typed so far, shown inside the blanks.
export function Rich({ text, fill }) {
  return rich(text).map((p, i) => {
    if (p.t === 'num') return <bdi key={i} dir="ltr" class="num">{p.s}</bdi>;
    if (p.t === 'mark') return <mark key={i}>{p.s}</mark>;
    if (p.t === 'blank') return <Blank key={i} fill={fill} />;
    return p.s;
  });
}
export const Blank = ({ fill }) => (
  <span class={`blank ${fill ? 'full' : ''}`}>
    <span class="sr">{t('missing')}</span>
    <bdi aria-hidden="true">{fill || '\u00a0'}</bdi>
  </span>
);
