import { useEffect, useRef } from 'preact/hooks';
import { trapIndex } from '../lib/answers.js';
import { t } from '../texts.js';
import { Icon } from './Icons.jsx';
import { Rich } from './Rich.jsx';

// `picks` = options already tried (by index, so option "0" or index 0 is never mistaken for "nothing").
export function Choices({ item, picks, right, onPick, Figure }) {
  const drawn = item.options.some((o) => typeof o === 'object');
  const longest = drawn ? 0 : Math.max(...item.options.map((o) => String(o).length));
  const shape = drawn ? `drawn ${item.optionLayout === '2x2' ? 'two' : ''}` : longest > 16 ? 'stack' : 'pairs';
  return (
    <div class={`choices ${shape} ${longest <= 6 ? 'short' : ''}`} role="group" aria-label={t('ans.choices')}>
      {item.options.map((o, i) => {
        const isRight = right && i === item.answer;
        const missed = !isRight && picks.includes(i);
        const state = isRight ? 'right' : missed ? (i === trapIndex(item) ? 'wrong bitten' : 'wrong') : '';
        return (
          <button type="button" key={i} class={`choice ${state}`} aria-disabled={missed || right ? 'true' : undefined} data-i={i} onClick={() => !missed && !right && onPick(i)}>
            {typeof o === 'object' ? <><span class="sr">{t('ans.option', { n: i + 1 })}</span><Figure figure={o} /></> : <span class="choice-text"><Rich text={o} /></span>}
            {isRight && <span class="tag"><Icon id="check" size={22} /><span class="sr">{t('ans.right')}</span></span>}
            {missed && <span class="tag"><Icon id="cross" size={20} /><span class="sr">{t('ans.wrong')}</span></span>}
          </button>
        );
      })}
    </div>
  );
}

const MAX_DIGITS = 14;
const cleanNumber = (s) => s.replace(/[^\d.,]/g, '').slice(0, MAX_DIGITS);

// Own keypad, so the riddle never hides behind the phone's keyboard; a real keyboard works too.
export function NumberAnswer({ value, onChange, onCheck, bad, onKey }) {
  const box = useRef(null);
  useEffect(() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) box.current?.focus({ preventScroll: true }); }, []);
  const press = (k) => { onKey(); onChange(k === 'del' ? value.slice(0, -1) : k === '.' && (value.includes('.') || !value) ? value : cleanNumber(value === '0' && k !== '.' ? k : value + k)); };
  const key = (k) => <button type="button" class="key" key={k} onClick={() => press(k)} aria-label={k === '.' ? t('key.point') : undefined}>{k}</button>;
  return (
    <form class="typed" onSubmit={(e) => { e.preventDefault(); onCheck(); }}>
      <div class="typed-row">
        <input ref={box} class={`field digits ${bad ? 'bad' : ''}`} dir="ltr" inputMode="none" autocomplete="off" aria-label={t('ans.number')} placeholder="?" value={value} onInput={(e) => onChange(cleanNumber(e.currentTarget.value))} />
        <button type="submit" class="btn main check">{t('ans.check')}</button>
      </div>
      <div class="pad" dir="ltr">
        {['1', '2', '3', '4', '5'].map(key)}
        <button type="button" class="key del" onClick={() => press('del')} aria-label={t('key.delete')}><Icon id="delete" /></button>
        {['6', '7', '8', '9', '0', '.'].map(key)}
      </div>
    </form>
  );
}

export function TextAnswer({ value, onChange, onCheck, bad, onFocus }) {
  return (
    <form class="typed" onSubmit={(e) => { e.preventDefault(); onCheck(); }}>
      <div class="typed-row">
        <input class={`field ${bad ? 'bad' : ''}`} dir="auto" type="text" lang="he" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck={false} enterkeyhint="done" maxLength={40}
          aria-label={t('ans.text')} placeholder={t('ans.text.hint')} value={value} onInput={(e) => onChange(e.currentTarget.value)} onFocus={() => onFocus(true)} onBlur={() => onFocus(false)} />
        {/* the field keeps the keyboard while the button is pressed */}
        <button type="submit" class="btn main check" onMouseDown={(e) => e.preventDefault()}>{t('ans.check')}</button>
      </div>
    </form>
  );
}
