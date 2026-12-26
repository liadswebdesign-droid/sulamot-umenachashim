// What goes to the friends: how it went, never the riddle, the answer or anything about the player.
import { dayNumber } from './daily.js';
import { t } from '../texts.js';

export function shareText(rec, date, url) {
  const [y, m, d] = date.split('-').map(Number);
  const trail = [
    ...rec.tries.map((x) => ({ wrong: '🟧', trap: '🐍', right: '🟩' }[x])),
    ...(rec.solved ? [] : ['👀']),
  ].join('');
  const hints = rec.hints ? ` ${t('share.hints', { n: rec.hints })}` : '';
  const how = !rec.solved ? 'share.shown' : rec.tries.includes('trap') ? 'share.trap' : rec.tries.length === 1 ? 'share.first' : 'share.later';
  return [
    `${t('name')}, ${t('share.daily', { n: dayNumber(date) })} (${d}.${m}.${y})`,
    `${trail}${hints}`,
    t(how),
    url,
  ].join('\n');
}

// → 'shared' | 'copied' | 'manual' (the caller then shows the text to copy by hand)
export async function share(text) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'shared'; // closed the sheet: nothing to report
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'manual';
  }
}
