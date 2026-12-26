import { useEffect, useState } from 'preact/hooks';
import { themeOf } from '../lib/board.js';
import { calm } from '../lib/motion.js';
import { buzz, play } from '../lib/sound.js';
import { t } from '../texts.js';
import { Baby, Egg, outfitOf } from '../ui/Art.jsx';
import { useArrive } from '../ui/Bits.jsx';
import { Party } from '../ui/Party.jsx';

// Three knocks open the egg; it also opens by itself, a little slower.
export function Hatch({ n, onNext }) {
  const [cracks, setCracks] = useState(calm() ? 3 : 0);
  const open = cracks >= 3;
  const head = useArrive(open ? 'open' : 'egg');
  const knock = () => setCracks((c) => Math.min(3, c + 1));
  useEffect(() => {
    if (open) { play('hatch'); buzz([40, 60, 40, 60, 160]); return undefined; }
    if (cracks) { play('crack'); buzz(30); }
    const id = setTimeout(knock, cracks ? 1100 : 1900);
    return () => clearTimeout(id);
  }, [cracks]);
  const id = outfitOf(n);
  return (
    <main class="hatch" data-theme={themeOf(n)}>
      {!open ? (
        <>
          <h1 tabIndex={-1} ref={head}>{t('hatch.title')}</h1>
          <button type="button" class={`big-egg k${cracks}`} onClick={knock} aria-label={t('hatch.crack')}><Egg size={210} cracks={cracks} /></button>
          <p class="note">{t('hatch.tap')}</p>
        </>
      ) : (
        <>
          <h1 tabIndex={-1} ref={head}>{t('hatch.hello', { name: t(`baby.${id}`) })}</h1>
          <div class="born"><Baby n={n} size={230} mood="happy" /></div>
          <p class="born-say">{t(`baby.${id}.say`)}</p>
          <button type="button" class="btn main" onClick={onNext}>{t('hatch.next', { theme: t(`theme.${themeOf(n + 1)}`) })}</button>
          {!calm() && <Party name="confetti" power={3} />}
        </>
      )}
    </main>
  );
}
