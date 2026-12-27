import { useEffect, useRef, useState } from 'preact/hooks';
import { fetchBaby, fetchHost, HostCtx, VISITORS } from './ui/Art.jsx';
import { HostSays, TopBar } from './ui/Bits.jsx';
import { End } from './screens/End.jsx';
import { Hatch } from './screens/Hatch.jsx';
import { Nest } from './screens/Nest.jsx';
import { Pick } from './screens/Pick.jsx';
import { Play } from './screens/Play.jsx';
import { Result } from './screens/Result.jsx';
import { initBack } from './lib/back.js';
import { dateKey } from './lib/daily.js';
import * as G from './lib/game.js';
import { loadLibrary } from './lib/library.js';
import { calm } from './lib/motion.js';
import { partyPower, pickParty } from './lib/party.js';
import { buzz, play as sound, setSound } from './lib/sound.js';
import { load, save } from './lib/storage.js';
import { keepOffline } from './lib/worker.js';
import { hostLine, t } from './texts.js';

const FLASH = 480; // the chosen answer lights up before the board appears
const NAP = 100 * 1000; // no touch for this long: the host dozes off
const TAP_GUARD = 280; // a double tap must not press a button of the next screen

export function App() {
  const [state, setState] = useState(load);
  const [lib, setLib] = useState(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(state.host ? 'play' : 'pick'); // pick | play | result | hatch | end | nest
  const [scene, setScene] = useState(null);
  const [back, setBack] = useState('play');
  const [mood, setMood] = useState('idle');
  const [line, setLine] = useState({ key: 'ask', i: 0 });
  const [typing, setTyping] = useState(false);
  const [today, setToday] = useState(dateKey);
  const timer = useRef(0);
  const latest = useRef(state);
  const said = useRef({});

  const commit = (s) => { latest.current = s; save(s); setState(s); };
  const say = (key, face, vars) => {
    let i = Math.floor(Math.random() * 60);
    if (i % 20 === said.current[key] % 20) i += 1;
    said.current[key] = i;
    setLine({ key, i, vars });
    if (face) setMood(face);
  };

  // ---- opening the box ----
  const open = () => {
    setFailed(false);
    loadLibrary().then((l) => {
      setLib(l);
      if (latest.current.host) resume(latest.current, l);
    }, () => setFailed(true));
  };
  useEffect(open, []);
  useEffect(() => setSound(state.sound), [state.sound]);
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && setToday(dateKey());
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);

  // Coming back after a phone call or another app: the same screen as before, not merely the same round.
  function resume(s, l) {
    const p = G.active(s);
    if (s.scene && p?.cur && l.get(p.cur.id)) {
      setScene({ ...s.scene, played: true });
      if (s.scene.kind === 'trap') setLine({ text: l.get(p.cur.id).trapReply || t('res.trap') });
      else say(s.scene.kind === 'shown' ? 'shown' : 'right');
      setView('result');
    } else if (p?.over) {
      say('end', 'happy');
      setView('end');
    } else enter(s, l);
  }
  function introduce(s, l) {
    const p = G.active(s);
    const item = l.get(p.cur.id);
    const key = s.serial === 1 && !p.cur.tries.length ? 'hello' : p.mode === 'daily' ? 'daily' : p.mode === 'bonus' ? 'bonus' : p.cur.golden ? 'golden'
      : s.missed.some((m) => m.id === p.cur.id) ? 'comeback' : item.level === 3 ? 'askHard' : 'ask';
    say(key, p.cur.golden ? 'wow' : 'idle');
  }
  // Put a riddle on the table and show it.
  function enter(from, l = lib) {
    const s = { ...G.deal(G.settle(from), l), scene: null };
    commit(s);
    setScene(null);
    if (!G.active(s)?.cur) { setFailed(true); return; }
    introduce(s, l);
    setView('play');
  }

  const p = G.active(state);
  const cur = p?.cur;
  const item = lib && cur ? lib.get(cur.id) : null;
  const says = (size) => <HostSays who={state.host} mood={mood} size={size} line={line.text || hostLine(line.key, state.host, line.i, line.vars)} onHost={() => { setBack(view === 'pick' ? back : view); setView('pick'); }} />;

  // ---- playing ----
  function onAnswer(input) {
    const boardBefore = state.board;
    const r = G.answer(state, lib, input);
    if (r.result === 'empty') { if (typeof input === 'string') say('empty', 'think'); return r.result; }
    if (r.result === 'almost') { sound('almost'); say('almost', 'wow'); return r.result; }
    if (r.result === 'wrong') { commit(r.state); sound('wrong'); buzz(60); say('wrong', 'think'); return r.result; }
    document.activeElement?.blur?.();
    setTyping(false);
    if (r.result === 'trap') {
      const next = { kind: 'trap', event: r.event, board: r.state.board };
      commit({ ...r.state, scene: next });
      sound('wrong');
      setMood('laugh');
      timer.current = setTimeout(() => {
        sound('slide');
        buzz([30, 40, 30, 40, 200]);
        setLine({ text: item.trapReply || t('res.trap') });
        setScene(next);
        setView('result');
      }, FLASH);
      return r.result;
    }
    const e = r.event;
    const v = G.visit(r.state, e, VISITORS);
    const party = pickParty(state.lastParty);
    const next = { kind: 'solve', event: e, board: { ...boardBefore, pos: e.to, gold: e.gold ? 'pending' : e.golden ? 'done' : boardBefore.gold } };
    commit({ ...v.state, lastParty: party, scene: next });
    sound(e.level === 3 && e.clean ? 'big' : 'right', e.combo);
    buzz(e.ladder ? [40, 40, 90] : 45);
    setMood('happy');
    timer.current = setTimeout(() => {
      say(e.combo >= 3 && Math.random() < 0.6 ? 'combo' : e.ladder && e.clean ? 'rightHard' : e.clean ? 'right' : 'rightLate', ['happy', 'laugh', 'wow'][Math.floor(Math.random() * 3)], { n: e.combo });
      sound(e.ladder ? 'ladder' : 'hop');
      sound('marbles', e.marbles.length);
      if (e.gold) sound('gold');
      setScene({ ...next, party, power: partyPower(e), visitor: v.visitor });
      if (v.visitor) setTimeout(() => sound('visitor'), 1300);
      setView('result');
    }, FLASH);
    return r.result;
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  function onHint() { commit(G.hint(state, lib)); sound('roll'); sound('hint'); say('hint', 'think'); }
  function onDraft(draft) { const s = structuredClone(state); G.active(s).cur.draft = draft; commit(s); }
  function onShow() {
    if (cur.done) return;
    const next = { kind: 'shown', event: null, board: state.board };
    commit({ ...G.reveal(state), scene: next });
    sound('reveal');
    say('shown', 'idle');
    setScene(next);
    setView('result');
  }
  function onNext() {
    sound('tap');
    if (scene.kind === 'trap') { commit({ ...state, scene: null }); setScene(null); setMood('idle'); say('ask'); setView('play'); return; }
    if (scene.event?.hatch) { setView('hatch'); return; }
    proceed();
  }
  function proceed() {
    const s = { ...G.finish(state), scene: null };
    const q = G.active(s);
    if (!q.over) { enter(s); return; }
    commit(s);
    setScene(null);
    const perfect = q.mode === 'round' && q.pips.every((x) => x === 'solved');
    say(perfect ? 'endPerfect' : 'end', perfect ? 'laugh' : 'happy');
    sound('gold');
    setView('end');
  }

  // ---- places ----
  const visit = (s) => { sound('again'); enter(s); };
  const go = {
    nest: () => { if (view === 'nest') { leaveNest(); return; } sound('tap'); setBack(view); say('nest', 'happy'); setView('nest'); },
    daily: () => {
      const base = G.settle(state);
      if (base.daily[today]) { commit({ ...base, side: { ...G.startDaily(base, lib, today).side, over: true, i: 1, pips: [base.daily[today].solved ? 'solved' : 'shown'] } }); say('end', 'happy'); setScene(null); setView('end'); return; }
      if (p?.mode === 'daily' && !p.over) { setView(scene ? 'result' : 'play'); return; }
      visit(G.startDaily(base, lib, today));
    },
    review: () => visit(G.startReview(G.settle(state), lib)),
    bonus: () => visit(G.startBonus(G.settle(state), lib)),
    leave: () => visit(G.leaveSide(G.settle(state))),
    again: () => visit(state.side ? G.leaveSide(state) : state),
    sound: () => { const on = !state.sound; setSound(on); commit({ ...state, sound: on }); if (on) sound('hop'); },
  };
  function leaveNest() {
    sound('tap');
    if (scene) setScene({ ...scene, played: true });
    if (back === 'play') setMood('idle');
    setView(back === 'nest' || back === 'pick' ? 'play' : back);
  }
  function onPick(who) {
    const s = { ...state, host: who };
    commit(s);
    sound('right');
    buzz(30);
    if (!lib) return;
    if (!state.host) { setMood('happy'); timer.current = setTimeout(() => enter(s), calm() ? 0 : 420); return; }
    if (scene) setScene({ ...scene, played: true });
    setMood('happy');
    setView(back);
  }
  // the first pick came before the riddles were loaded: enter() runs from open()

  // ---- the phone's back button ----
  const onBack = useRef(null);
  onBack.current = () => {
    if (view === 'nest') leaveNest();
    else if (view === 'pick' && state.serial) setView(back);
    else if (view === 'pick' || view === 'hatch') return;
    else if (p && p.mode !== 'round') go.leave();
    else say('bye');
  };
  useEffect(() => initBack(() => onBack.current()), []);

  // ---- pictures that can wait: after the first riddle is on the table ----
  useEffect(() => {
    if (!state.host || view === 'pick') return undefined;
    const id = setTimeout(() => { fetchHost(state.host); fetchBaby(state.board.n); keepOffline(); }, 1800);
    return () => clearTimeout(id);
  }, [state.host, view === 'pick', state.board.n]);

  // ---- a nap ----
  useEffect(() => {
    if (view !== 'play') return undefined;
    let id;
    let asleep = false;
    const wake = () => {
      clearTimeout(id);
      if (asleep) { asleep = false; setMood('idle'); }
      id = setTimeout(() => { asleep = true; say('sleep', 'sleep'); }, NAP);
    };
    wake();
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => { clearTimeout(id); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); };
  }, [view, cur?.id]);

  // ---- double taps ----
  const shownAt = useRef({ view, at: 0 });
  const spot = `${view}:${cur?.id}`;
  if (shownAt.current.spot !== spot) shownAt.current = { spot, at: performance.now() };
  const guard = (e) => { if (e.detail > 0 && performance.now() - shownAt.current.at < TAP_GUARD) { e.stopPropagation(); e.preventDefault(); } };

  // ---- QA only: never in the published build ----
  if (import.meta.env.DEV || import.meta.env.MODE === 'qa') {
    window.__rd = {
      get state() { return latest.current; },
      item, view, lib,
      go: (id, patch = {}) => { const s = { ...latest.current, host: latest.current.host || 'm', ...patch }; enter({ ...G.startOne(s, id) }); },
      set: (patch) => enter({ ...latest.current, ...patch }),
    };
  }
  useEffect(() => {
    if (!(import.meta.env.DEV || import.meta.env.MODE === 'qa') || !lib) return;
    const id = new URLSearchParams(window.location.search).get('riddle');
    if (id && lib.get(id)) window.__rd.go(id);
  }, [lib]);

  const Figure = lib?.Figure;
  const ready = item && cur;
  let screen;
  if (view === 'pick') screen = <Pick current={state.serial ? state.host : null} onPick={onPick} busy={!lib} failed={failed} onRetry={open} />;
  else if (view === 'nest') screen = <Nest state={state} says={says(70)} onBack={leaveNest} go={go} />;
  else if (view === 'end' && p) screen = <End state={state} play={p} today={today} says={says(120)} go={go} />;
  else if (view === 'hatch' && scene) screen = <Hatch n={scene.event.board} onNext={() => { sound('tap'); proceed(); }} />;
  else if (view === 'result' && scene && ready) screen = <Result key={`${cur.id}${scene.kind}`} scene={scene} item={item} last={p.i + 1 >= p.total && p.total > 1} Figure={Figure} onNext={onNext} onGift={() => { commit(G.takeGift(state)); sound('marbles', 1); }} says={says(scene.kind === 'trap' ? 124 : 84)} />;
  else if (ready) screen = <Play key={cur.id} item={item} cur={cur} play={p} Figure={Figure} onAnswer={onAnswer} onHint={onHint} onShow={onShow} onDraft={onDraft} onKey={() => sound('key')} onTyping={setTyping} typing={typing} says={says(90)} />;
  else screen = <Wait failed={failed} onRetry={open} />;

  const bar = lib && view !== 'pick' && view !== 'hatch';
  return (
    <HostCtx.Provider value={state.host || 'm'}>
    <div class={`app view-${view} ${typing ? 'typing' : ''}`} onClickCapture={guard}>
      {(view === 'pick' || view === 'hatch') && <div class="rays-box" aria-hidden="true"><div class={`rays ${view === 'hatch' ? 'spin-slow' : ''}`} /></div>}
      {bar && <TopBar state={state} play={p} today={today} view={view} go={go} />}
      {screen}
    </div>
    </HostCtx.Provider>
  );
}

const Wait = ({ failed, onRetry }) => (
  <main class="wait">
    <p role="status">{t(failed ? 'load.failed' : 'loading')}</p>
    {failed && <button type="button" class="btn main" onClick={onRetry}>{t('load.again')}</button>}
  </main>
);
