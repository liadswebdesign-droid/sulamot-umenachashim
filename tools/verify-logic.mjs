#!/usr/bin/env node
// Proof that every riddle in content/logic.json has exactly one answer.
// Each entry in PROOFS encodes the conditions as the Hebrew text states them, searches the whole
// space, and returns the answer of every solution that survives. Usage: node tools/verify-logic.mjs [-v]
// If a riddle's text changes, its proof here must be changed with it.
import { readFileSync } from 'node:fs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const count = (...xs) => xs.flat().filter(Boolean).length;
const product = (...lists) => lists.reduce((acc, l) => acc.flatMap(a => l.map(x => [...a, x])), [[]]);
const bools = n => product(...Array(n).fill([true, false]));
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
const subsets = a => bools(a.length).map(m => a.filter((_, i) => m[i]));
const sum = a => a.reduce((x, y) => x + y, 0);
const adj = (a, b) => Math.abs(a - b) === 1;
const digits = n => String(n).split('').map(Number);
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
// places(['a','b']) lists every way to give each name a different place 1..n
const places = names => perms(range(1, names.length)).map(p => Object.fromEntries(names.map((n, i) => [n, p[i]])));
const at = (world, place) => Object.keys(world).find(k => world[k] === place);
// cheapest route from start to goal; next(state) gives [state, cost] pairs
function cheapest(start, next, goal) {
  const best = new Map([[JSON.stringify(start), 0]]), done = new Set();
  for (;;) {
    let key = null;
    for (const [k, v] of best) if (!done.has(k) && (key === null || v < best.get(key))) key = k;
    if (key === null) return null;
    const s = JSON.parse(key);
    if (goal(s)) return best.get(key);
    done.add(key);
    for (const [t, c] of next(s)) {
      const k = JSON.stringify(t), v = best.get(key) + c;
      if (!best.has(k) || v < best.get(k)) best.set(k, v);
    }
  }
}
// least number of tests that surely settles the case: tests are functions world -> result
function sureTests(worlds, tests, settled) {
  const can = (ws, d) => settled(ws) || (d > 0 && tests.some(t => {
    const groups = new Map();
    for (const w of ws) { const r = t(w); groups.set(r, [...(groups.get(r) || []), w]); }
    return groups.size > 1 && [...groups.values()].every(g => can(g, d - 1));
  }));
  let d = 0;
  while (!can(worlds, d)) d++;
  return d;
}
const allSame = (ws, f) => new Set(ws.map(f)).size === 1;
// Mastermind reply for a guess: [right place, right digit in a wrong place]
const reply = (guess, code) => {
  const g = String(guess), c = String(code), hit = count([...g].map((x, i) => x === c[i]));
  return [hit, count([...g].map(x => c.includes(x))) - hit].join();
};
const codes3 = range(100, 999).filter(n => new Set(String(n)).size === 3 && !String(n).includes('0'));
// every weighing of equal-sized groups of n items: [left pan, right pan]
const weighings = n => product(...Array(n).fill([0, 1, 2])).map(m => [1, 2].map(s => range(0, n - 1).filter(i => m[i] === s)))
  .filter(([L, R]) => L.length && L.length === R.length);

const PROOFS = {
  // truth-teller
  'l-001': ()=>bools(2).filter(([a,b])=>a===(!a&&!b)).map(([a,b])=>a&&b?'שניהם דוברי אמת':!a&&!b?'שניהם שקרנים':`הוותיק ${a?'דובר אמת':'שקרן'} והחדש ${b?'דובר אמת':'שקרן'}`),
  // who-lied
  'l-002': ()=>['הדוד','הסבתא','השכנה'].filter(c=>count(c!=='הדוד',c==='הדוד',c!=='השכנה')===1),
  // ages-times-calendar
  'l-003': ()=>{const M=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];const first=(y,m)=>new Date(Date.UTC(y,m,1)).getUTCDay();return product(range(1900,2100),range(0,11)).filter(([y,m])=>DAYS[first(y,m)]==='שני'&&DAYS[first(y,m+1)]==='שני').map(([,m])=>M[m])},
  // seating-matching
  'l-004': ()=>perms(['הפוך','תה','לימונדה']).map(([n,s,y])=>({'נועם':n,'שקד':s,'ים':y})).filter(w=>w['נועם']!=='לימונדה'&&w['שקד']!=='לימונדה'&&w['שקד']!=='תה').map(w=>at(w,'תה')),
  // weigh-cross-pour
  'l-005': ()=>[sureTests([0,1,2],weighings(3).map(([L,Rr])=>w=>Math.sign(count(L.map(x=>x===w))-count(Rr.map(x=>x===w)))),ws=>ws.length===1)],
  // codes-safes
  'l-006': ()=>codes3.filter(c=>reply(516,c)==='1,0'&&reply(542,c)==='0,2'&&reply(576,c)==='0,0'),
  // truth-teller
  'l-007': ()=>bools(2).filter(([a,b])=>a===(!a||!b)).map(([a,b])=>a&&b?'שתיהן דוברות אמת':!a&&!b?'שתיהן שקרניות':`רינה ${a?'דוברת אמת':'שקרנית'} והשכנה ${b?'דוברת אמת':'שקרנית'}`),
  // who-lied
  'l-008': ()=>range(1,4).filter(c=>{const s3=c===4;return count(!(c%2===0),!(c!==2),!s3,!(!s3))===1}).map(c=>'הדייר מקומה '+c),
  // ages-times-calendar
  'l-009': ()=>product(range(5,120),range(5,120)).filter(([m,d])=>m+d===40&&m-5===5*(d-5)&&d>5).map(([,d])=>d),
  // seating-matching
  'l-010': ()=>places(['סבתא','החייל','השליח','הסטודנטית']).filter(w=>w['סבתא']<w['החייל']&&w['השליח']===w['סבתא']+1&&w['החייל']!==4).map(w=>at(w,3)),
  // weigh-cross-pour
  'l-011': ()=>[sureTests(product([0,1,2,3],[1,-1]),weighings(4).map(([L,Rr])=>([c,s])=>s*(count(L.map(x=>x===c))-count(Rr.map(x=>x===c)))),ws=>allSame(ws,w=>w[0]))],
  // codes-safes
  'l-012': ()=>range(100,999).filter(n=>{const [a,b,c]=digits(n);return a===2*c&&b===c+3&&a+b+c===11}),
  // truth-teller
  'l-013': ()=>bools(2).filter(([a,b])=>a===(a===b)&&b===(a!==b)).map(([a,b])=>a&&b?'שניהם דוברי אמת':!a&&!b?'שניהם שקרנים':`אורן ${a?'דובר אמת':'שקרן'} וגדי ${b?'דובר אמת':'שקרן'}`),
  // who-lied
  'l-014': ()=>['אמא','אבא','נועה','סבא'].filter(c=>count(c==='אבא'||c==='סבא',c==='סבא'||c==='נועה',c==='אמא'||c==='אבא',c!=='אמא')===2),
  // ages-times-calendar
  'l-015': ()=>{const T=product(range(1,72),range(1,72),range(1,72)).filter(([a,b,c])=>a<=b&&b<=c&&a*b*c===72);return T.filter(t=>T.filter(u=>sum(u)===sum(t)).length>1&&t[0]<t[1]).map(t=>t.join(', '))},
  // seating-matching
  'l-016': ()=>places(['הדודה','סבא','הצלם','השכנה','הבוס']).filter(w=>{const nb=(a,b)=>[1,4].includes((w[a]-w[b]+5)%5);return !nb('הדודה','סבא')&&!nb('הדודה','הבוס')&&!nb('הבוס','הצלם')}).map(w=>{const nb=x=>[1,4].includes((w[x]-w['סבא']+5)%5);return 'ליד '+['הדודה','הצלם','השכנה','הבוס'].filter(nb).join(' ו')}),
  // weigh-cross-pour
  'l-017': ()=>[sureTests(perms([1,2,3,4]),[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(([i,j])=>w=>w[i]>w[j]),ws=>allSame(ws,w=>w.indexOf(4)+','+w.indexOf(1)))],
  // codes-safes
  'l-018': ()=>range(0,9999).map(n=>String(n).padStart(4,'0')).filter(s=>{const d=[...s].map(Number);return d[0]>d[1]&&d[1]>d[2]&&d[2]>d[3]&&sum(d)===7}).map(Number),
  // truth-teller
  'l-019': ()=>{const W=bools(3).filter(([a,b,c])=>a===!b&&b===(a===c));const O={'ג׳ שקרן':([a,b,c])=>!c,'ג׳ דובר אמת':([a,b,c])=>c,'א׳ וג׳ מאותו סוג':([a,b,c])=>a===c,'א׳ דובר אמת':([a])=>a};return Object.keys(O).filter(k=>W.length&&W.every(O[k]))},
  // who-lied
  'l-020': ()=>range(0,6).filter(d=>{const lies=x=>[1,2,3].includes((x+7)%7);const s1=lies(d-1),s2=!lies(d+3);return lies(d)?!s1&&!s2:s1&&s2}).map(d=>DAYS[d]),
  // ages-times-calendar
  'l-021': ()=>product([28,29,30,31],range(0,6)).filter(([n,f])=>{const c=Array(7).fill(0);range(0,n-1).forEach(i=>c[(f+i)%7]++);return c.join()==='5,4,4,4,4,4,5'}).map(([,f])=>DAYS[(f+12)%7]),
  // seating-matching
  'l-022': ()=>places(['המתופף','המורה','הרופאה','הטייס','הסבתא']).filter(w=>w['המתופף']===w['המורה']+1&&w['הסבתא']>w['המתופף']&&w['הסבתא']<w['הטייס']&&Math.abs(w['המורה']-w['הרופאה'])-1===2).map(w=>at(w,3)),
  // weigh-cross-pour
  'l-023': ()=>{const can=new Set(product([1,0,-1],[1,0,-1],[1,0,-1]).map(([a,b,c])=>2*a+3*b+7*c));return [6,8,11,12].filter(x=>!can.has(x)).map(x=>x+' ק״ג')},
  // codes-safes
  'l-024': ()=>range(100,999).filter(n=>{const [a,b,c]=digits(n);return a+b+c===14&&b===2*a&&(100*c+10*b+a)-n===198}),
  // truth-teller
  'l-025': ()=>product([true,false],[true,false],[true,false],[true,false]).filter(([a,b,c,saidLiar])=>a===(saidLiar===!a)&&b===saidLiar&&c===!b).map(([a,b,c])=>b&&!c?'השני דובר אמת והשלישי שקרן':!b&&c?'השני שקרן והשלישי דובר אמת':'השני והשלישי שקרנים'),
  // who-lied
  'l-026': ()=>bools(5).filter(t=>t.every((x,i)=>x===(count(t.map(y=>!y))===i+1))).map(t=>count(t.map(y=>!y))),
  // ages-times-calendar
  'l-027': ()=>range(0,719).filter(t=>t*55===330*60).map(t=>hhmm(720+t)),
  // seating-matching
  'l-028': ()=>places(['הלבנה','האדומה','הכחולה','הצהובה']).filter(w=>![1,4].includes(w['האדומה'])&&w['הכחולה']>w['האדומה']&&!adj(w['הכחולה'],w['האדומה'])&&adj(w['הצהובה'],w['הכחולה'])).map(w=>at(w,1)),
  // weigh-cross-pour
  'l-029': ()=>product(range(1,60),range(1,60),range(1,12)).filter(([w,m,o])=>w===m+2*o&&2*m===w+o).map(([w,m,o])=>w/o),
  // codes-safes
  'l-030': ()=>{const key={S:p=>p[0]+p[1],P:p=>p[0]*p[1]};const says=(W,who,knows)=>W.filter(p=>(W.filter(q=>key[who](q)===key[who](p)).length===1)===knows);let W=product(range(1,9),range(1,9)).filter(([a,b])=>a<=b);W=says(W,'S',false);W=says(W,'P',false);W=says(W,'S',false);W=says(W,'P',true);return W.map(([a,b])=>10*a+b)},
  // truth-teller
  'l-031': ()=>perms(['truth','liar','mixed']).filter(([a,b,c])=>{const ok=(t,s)=>t==='mixed'||(t==='truth')===s;const sa=a==='mixed';return ok(a,sa)&&ok(b,sa)&&ok(c,c!=='mixed')}).map(p=>['אביגיל','ברכה','גאולה'][p.indexOf('truth')]),
  // who-lied
  'l-032': ()=>bools(4).filter(t=>t.every((x,i)=>x===(count(t.map(y=>!y))>=i+1))).map(t=>count(t.map(y=>!y))),
  // ages-times-calendar
  'l-033': ()=>{const D=[[12,'מאי'],[18,'מאי'],[20,'מאי'],[23,'מאי'],[15,'יוני'],[18,'יוני'],[20,'יוני'],[12,'יולי'],[15,'יולי']];const day=(S,d)=>S.filter(e=>e[0]===d[0]),mon=(S,d)=>S.filter(e=>e[1]===d[1]);
    const s1=D.filter(d=>mon(D,d).length>1&&mon(D,d).every(e=>day(D,e).length>1));const s2=s1.filter(d=>day(D,d).length>1&&day(s1,d).length===1);return s2.filter(d=>mon(s2,d).length===1).map(([d,m])=>d+' ב'+m)},
  // truth-teller
  'l-034': ()=>bools(2).filter(([r,l])=>count(r&&!l,r!==l)===1).map(([r,l])=>r&&l?'שתיהן':r?'רק הימנית':l?'רק השמאלית':'אף אחת'),
  // seating-matching
  'l-035': ()=>product(places(['אמא','סבא','הדודה','בן הדוד']),places(['תמונה','הקלטה','סרטון','מדבקה'])).filter(([w,t])=>t['הקלטה']===w['סבא']+1&&w['הדודה']===1&&t['תמונה']!==1&&t['מדבקה']===4&&w['אמא']!==4).map(([w,t])=>at(w,t['הקלטה'])),
  // weigh-cross-pour
  'l-036': ()=>[cheapest([2,2,0],([a,k,s])=>[[1,0],[0,1],[0,2]].map(([x,y])=>s?[a+x,k+y,0]:[a-x,k-y,1]).filter(([x,y])=>x>=0&&y>=0&&x<=2&&y<=2).map(t=>[t,1]),([a,k,s])=>!a&&!k)],
  // codes-safes
  'l-037': ()=>range(10,99).filter(n=>{const [a,b]=digits(n);return count(n%2===0,n%7===0,a+b===11,b===a+4)===3}),
  // who-lied
  'l-038': ()=>['האופה','הקונדיטורית','השליח','הקופאית'].filter(c=>{const s={'האופה':c==='הקונדיטורית'||c==='הקופאית','הקונדיטורית':c!=='השליח','השליח':c!=='הקופאית','הקופאית':c!=='השליח'&&c!=='הקונדיטורית'};return Object.keys(s).every(k=>s[k]===(k!==c))}),
  // ages-times-calendar
  'l-039': ()=>product(range(1,120),range(1,120)).filter(([b,t])=>b>t&&t-(b-t)===10&&b+(b-t)===40).map(([b])=>b),
  // truth-teller
  'l-040': ()=>bools(5).filter(t=>t.every((x,i)=>x===(!t[(i+1)%5]&&!t[(i+4)%5]))).map(t=>count(t.map(x=>!x))),
  // seating-matching
  'l-041': ()=>product(places(['השופטת','הגננת','המאמן','הרופא']),places(['גבינה','שוקולד','תפוחים','שמרים'])).filter(([w,c])=>w['השופטת']===1&&c['שוקולד']===1&&w['הגננת']===w['המאמן']+2&&c['גבינה']===c['שמרים']+1&&w['הגננת']!==c['גבינה']).map(([w,c])=>at(w,c['גבינה'])),
  // weigh-cross-pour
  'l-042': ()=>[cheapest([0,0,0,0],s=>{/* me, dog, cat, schnitzel */const me=s[0];return [0,1,2,3].filter(i=>s[i]===me).map(i=>{const t=[...s];t[0]=1-me;if(i)t[i]=1-me;return t}).filter(t=>!(t[1]!==t[0]&&(t[1]===t[3]||t[1]===t[2]))).map(t=>[t,1])},s=>s.every(x=>x===1))],
  // codes-safes
  'l-043': ()=>range(100,999).filter(n=>{const d=digits(n);return [3,4,8].every(k=>d.includes(k))&&new Set(d).size===3&&n%2===1&&d[0]>d[1]}),
  // truth-teller
  'l-044': ()=>{const W=bools(2).map(([a,b])=>({a,b,ans:(a||b)===a}));return W.filter(w=>W.filter(v=>v.ans===w.ans).length===1).map(({a,b})=>a&&b?'שניהם דוברי אמת':!a&&!b?'שניהם שקרנים':a?'הגבוה דובר אמת והשני שקרן':'הגבוה שקרן והשני דובר אמת')},
  // who-lied
  'l-045': ()=>['המונית','המשאית','האופנוע'].filter(c=>count(c!=='המונית',c==='המשאית')===1&&count(c!=='המשאית',c==='המונית')===1&&count(c!=='האופנוע',c!=='המונית')===1),
  // ages-times-calendar
  'l-046': ()=>[range(1,100).find(d=>d%4===0&&d%6===0)].map(d=>DAYS[d%7]),
  // seating-matching
  'l-047': ()=>product(places(['הכנרת','הטבח','הסטודנטית','הבלש']),places(['ספר','תרמוס','כריך','תשבץ'])).filter(([w,t])=>w['הבלש']===t['תשבץ']+1&&t['ספר']===t['תרמוס']+2&&w['הטבח']<w['הסטודנטית']&&w['הכנרת']===4&&t['ספר']!==4).map(([w,t])=>at(w,t['כריך'])),
  // weigh-cross-pour
  'l-048': ()=>{const T=[2,3,5,8];return [cheapest([0,0,0,0,0],s=>{const f=s[4];const here=[0,1,2,3].filter(i=>s[i]===f);return subsets(here).filter(g=>g.length===1||g.length===2).map(g=>{const t=[...s];g.forEach(i=>t[i]=1-f);t[4]=1-f;return [t,Math.max(...g.map(i=>T[i]))]})},s=>s.slice(0,4).every(x=>x===1))]},
  // codes-safes
  'l-049': ()=>product(range(0,9),range(0,9),range(0,9)).filter(([t,s,c])=>new Set([t,s,c]).size===3&&t+t===s&&s+t===c&&t+s+c===12).map(([t,s,c])=>100*t+10*s+c),
  // truth-teller
  'l-050': ()=>{const types={'רק דובר אמת':[true],'רק שקרן':[false],'רק מתחלף':[true,false]};const can=Object.keys(types).filter(k=>types[k].includes(k==='רק שקרן'));return can.length?can:['אף אחד מהם']},
  // who-lied
  'l-051': ()=>places(['קובה','סביח','שניצל','לזניה']).filter(w=>count(w['קובה']===1,w['סביח']===2)===1&&count(w['קובה']===2,w['שניצל']===3)===1&&count(w['לזניה']===2,w['שניצל']===4)===1).map(w=>at(w,4)),
  // ages-times-calendar
  'l-052': ()=>[range(1961,2024).filter(y=>new Date(Date.UTC(y,1,29)).getUTCMonth()===1).length],
  // seating-matching
  'l-053': ()=>product(places(['אלה','רותם','גיא']),places(['תוכי','צב','חתול'])).filter(([w,t])=>t['צב']===2&&w['גיא']===3&&t['חתול']!==w['גיא']&&t['צב']!==w['רותם']).map(([w,t])=>at(w,t['חתול'])),
  // weigh-cross-pour
  'l-054': ()=>[cheapest([0,0,0],s=>subsets([0,1,2]).filter(g=>g.length&&g.length<=2&&g.every(i=>s[i]<2)).map(g=>{const t=[...s];g.forEach(i=>t[i]++);return [t,4]}),s=>s.every(x=>x===2))],
  // codes-safes
  'l-055': ()=>range(100,999).filter(n=>{const [a,b,c]=digits(n);return a<b&&b<c&&a*b*c===36&&a+b+c===11}),
  // truth-teller
  'l-056': ()=>bools(2).filter(([a,right])=>a===(right||!a)).map(([a,right])=>`הים ${right?'מימין':'משמאל'}, וא׳ ${a?'צודקת':'טועה'}`),
  // who-lied
  'l-057': ()=>range(1,4).filter(c=>{const s=[c===3,c!==2,c!==3&&c!==1,!(c===3)];return count(s)===3}).map(c=>'נוסע '+c),
  // ages-times-calendar
  'l-058': ()=>range(0,46).map(i=>i*30).filter(s=>{const e=s+60;return s>=540&&e<=720&&s>=630&&(e<=600||s>=660)}).map(hhmm),
  // truth-teller
  'l-059': ()=>range(1,5).filter(f=>{const s=[range(1,f-1).filter(x=>f>1&&x%2===0).length===1,f!==5];return s.every(x=>x===(f%2===1))}),
  // seating-matching
  'l-060': ()=>places(['האדום','הירוק','הצהוב','הכחול','השחור']).filter(w=>w['האדום']<w['הירוק']&&w['הצהוב']>w['הירוק']&&w['הכחול']<w['השחור']&&w['השחור']<w['האדום']).map(w=>at(w,2)),
  // weigh-cross-pour
  'l-061': ()=>[cheapest([0,0],([a,b])=>{const p=Math.min(a,2-b),q=Math.min(b,5-a);return [[5,b],[a,2],[0,b],[a,0],[a-p,b+p],[a+q,b-q]].map(t=>[t,1])},([a,b])=>a===1||b===1)],
  // codes-safes
  'l-062': ()=>{const out=[];const go=(d,left)=>{if(d.length===10){if(left===0&&d.every((x,k)=>x===d.filter(y=>y===k).length))out.push(d.join(''));return}for(let x=0;x<=Math.min(9,left);x++)go([...d,x],left-x)};go([],10);/* the digits count all ten digits, so they add up to 10 */return out.length===1?[Number(out[0].slice(0,4))]:out},
  // who-lied
  'l-063': ()=>range(0,500).filter(n=>count(n>=10,n<10,n>=1)===1),
  // ages-times-calendar
  'l-064': ()=>{const pal=m=>{const s=hhmm(m).replace(':','');return s===[...s].reverse().join('')};return pal(350)?[range(1,1440).find(d=>pal((350+d)%1440))]:[]},
  // truth-teller
  'l-065': ()=>bools(5).filter(t=>t.some(x=>x)&&range(0,4).every(i=>range(0,4).every(j=>i===j||!t[i]||!t[j]))).map(t=>count(t)),
  // seating-matching
  'l-066': ()=>{const N=['תמר','אורי','גל','ניר'];return perms(N).filter(p=>{const to=x=>p[N.indexOf(x)];return N.every(x=>to(x)!==x&&to(to(x))!==x)&&to('תמר')==='אורי'&&to('אורי')!=='ניר'}).map(p=>N[p.indexOf('תמר')])},
  // weigh-cross-pour
  'l-067': ()=>[cheapest([10,0,0],s=>{const cap=[10,7,4];return product([0,1,2],[0,1,2]).filter(([i,j])=>i!==j&&s[i]>0&&s[j]<cap[j]).map(([i,j])=>{const p=Math.min(s[i],cap[j]-s[j]),t=[...s];t[i]-=p;t[j]+=p;return [t,1]})},s=>s[0]===5&&s[1]===5)],
  // codes-safes
  'l-068': ()=>codes3.filter(c=>[231,416,398,197].every(g=>reply(g,c)==='1,0')),
  // who-lied
  'l-069': ()=>['יעל','עומר','תמר','איתי','רוני'].filter(c=>{const y=c==='עומר'||c==='איתי',o=c!=='עומר'&&c!=='רוני',t=!y&&!o,i=y!==o,r=!i;return count(y,o,t,i,r)===3}),
  // ages-times-calendar
  'l-070': ()=>[Math.max(...range(0,1439).filter(t=>[10,40].includes(t%60)&&t+50+10<=840-180))].map(hhmm),
  // truth-teller
  'l-071': ()=>bools(5).filter(t=>{const real=count(t.map(x=>!x))>=2;return count(t.map(x=>x?real:!real))===3}).map(t=>count(t.map(x=>!x))),
  // seating-matching
  'l-072': ()=>{/* 0 Ido, 1 Maya, 2 and 3 the other couple */const E=[[0,2],[0,3],[1,2],[1,3]];return subsets(E).filter(S=>new Set([1,2,3].map(p=>S.filter(e=>e.includes(p)).length)).size===3).map(S=>S.filter(e=>e.includes(1)).length)},
  // weigh-cross-pour
  'l-073': ()=>{/* minute by minute; top = sand left in the upper half */let s=4,b=7,t=0,flips=0,big=false;for(;;){t++;s=Math.max(0,s-1);b=Math.max(0,b-1);if(b===0&&!big){big=true;s=4-s;continue}if(s===0){if(big)return [t];s=4;flips++}}},
  // codes-safes
  'l-074': ()=>codes3.filter(c=>reply(938,c)==='0,1'&&reply(845,c)==='0,1'&&reply(972,c)==='0,0'&&reply(165,c)==='0,2'&&reply(489,c)==='1,0'),
  // who-lied
  'l-075': ()=>['אבא','הדודה','סבא','הנכדה'].filter(c=>count(c==='סבא'||c==='הנכדה',c==='אבא'||c==='סבא',c!=='אבא'&&c!=='הדודה',c==='סבא')===0),
  // ages-times-calendar
  'l-076': ()=>product(range(3,120),range(3,120)).filter(([r,b])=>r-2===3*(b-2)&&r+2===2*(b+2)).map(([r])=>r),
  // truth-teller
  'l-077': ()=>product([true,false],['ימינה','שמאלה']).filter(([askedTruth,way])=>{const opp=w=>w==='ימינה'?'שמאלה':'ימינה';const otherSays=askedTruth?opp(way):way;const answer=askedTruth?otherSays:opp(otherSays);return answer==='שמאלה'}).map(([,way])=>way),
  // seating-matching
  'l-078': ()=>{const G=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];/* 0 Ruti, 1 Avi, 2 Shosh, 3 Moshe */return bools(6).map(b=>range(0,3).map(p=>count(G.map((g,i)=>g[b[i]?0:1]===p)))).filter(w=>w[0]===3&&w[1]===w[2]).map(w=>w[3])},
  // weigh-cross-pour
  'l-079': ()=>{/* many random uneven coils, in ticks of a quarter minute; both ends burn at once */let seed=5;const rnd=n=>(seed=(seed*48271)%2147483647)%n;const coil=()=>{const c=[];let left=240;while(left){const x=Math.min(left,1+rnd(40));c.push(x);left-=x}return c};
    const burn=c=>{while(c.length&&c[0]===0)c.shift();if(c.length)c[0]--;while(c.length&&c[0]===0)c.shift()};
    return range(1,300).map(()=>{const A=coil(),B=coil();let t=0;while(B.length){const both=A.length===0;if(!both){burn(A);A.reverse();burn(A);A.reverse()}burn(B);if(both){B.reverse();burn(B);B.reverse()}t++}return t/4})},
  // codes-safes
  'l-080': ()=>range(10,99).filter(n=>{const [a,b]=digits(n);return a+b===11&&n-(10*b+a)===45}),
  // truth-teller
  'l-081': ()=>{const say=(truth,fact)=>truth?fact:!fact;const Q={'אילו שאלתי אותך אם יש חניה, היית עונה כן?':(t,p)=>say(t,p),'יש חניה?':(t,p)=>p,'אתה דובר אמת?':t=>t,'נכון שיש חניה וגם שאתה דובר אמת?':(t,p)=>p&&t};
    return Object.keys(Q).filter(k=>{const by=p=>new Set([true,false].map(t=>say(t,Q[k](t,p))));const y=by(true),n=by(false);return ![...y].some(x=>n.has(x))})},
  // who-lied
  'l-082': ()=>{const L=['טופי','מנטה','מעורב'],W=perms(L).filter(p=>p.every((x,i)=>x!==L[i]));const draws=x=>x==='מעורב'?['טופי','מנטה']:[x];
    const good=L.filter((_,i)=>['טופי','מנטה'].every(c=>W.filter(p=>draws(p[i]).includes(c)).length<=1));return good.length?good.map(x=>'מזו שכתוב עליה ״'+x+'״'):['מאף אחת, ממתק אחד לא מספיק']},
  // ages-times-calendar
  'l-083': ()=>{/* ages are counted by calendar date; every birthday and every speaking date over four years */const out=[];const D=(y,m,d)=>Date.UTC(y,m,d),day=864e5;const M=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
    for(const by of range(1990,1997))for(let b=D(by,0,1);b<D(by+1,0,1);b+=day){const B=new Date(b),m=B.getUTCMonth(),d=B.getUTCDate();const age=t=>{const T=new Date(t);const before=T.getUTCMonth()<m||(T.getUTCMonth()===m&&T.getUTCDate()<d);return T.getUTCFullYear()-by-(before?1:0)};
    for(const y of range(by+28,by+32))if(y+1-by===32)for(let t=D(y,0,1);t<D(y+1,0,1);t+=day)if(age(t-2*day)===29)out.push(d+' ב'+M[m])}return out},
  // seating-matching
  'l-084': ()=>product(places(['בר','טל','ליאור','עדי']),places(['תה','קפה','מים','מיץ'])).filter(([w,d])=>{const opp=(a,b)=>Math.abs(a-b)===2,side=(a,b)=>Math.abs(a-b)%2===1;return opp(d['תה'],w['בר'])&&d['מים']===w['טל']&&side(w['טל'],w['בר'])&&opp(d['קפה'],d['מים'])}).map(([w,d])=>at(d,w['בר'])),
  // weigh-cross-pour
  'l-085': ()=>{const W=[40,60,90];return [cheapest([0,0,0,0],s=>subsets([0,1,2].filter(i=>s[i]===s[3])).filter(g=>g.length&&sum(g.map(i=>W[i]))<=100).map(g=>{const t=[...s];g.forEach(i=>t[i]=1-s[3]);t[3]=1-s[3];return [t,1]}),s=>s.every(x=>x===1))]},
  // codes-safes
  'l-086': ()=>range(10,99).filter(n=>[2,3,4,5].every(k=>n%k===1)),
  // truth-teller
  'l-087': ()=>bools(3).filter(([a,b,c])=>a===(b&&c)&&b===!a&&c===!b).map(t=>{const n=['א׳','ב׳','ג׳'].filter((_,i)=>t[i]);return n.length===1?'רק '+n[0]:n.join(' ו').replace('וב׳','וב׳')}),
  // who-lied
  'l-088': ()=>range(1,4).filter(k=>count(k%2===0,k!==2,adj(k,3),k===1||k===2)===1).map(k=>'מגירה '+k),
  // ages-times-calendar
  'l-089': ()=>[range(1,1000).find(h=>(60*h+3*h)-(60*h-2*h)===60)],
  // truth-teller
  'l-090': ()=>product([1,2,3],[true,false],[true,false],[true,false]).filter(([x,a,b,c])=>a===(x===2)&&b===(x!==2)&&c===(c===a)).map(([x])=>'בשער '+x),
  // seating-matching
  'l-091': ()=>product(places(['פסנתר','גיטרה','חליל','תופים']),places(['כלב','חתול','תוכי','דג'])).filter(([m,a])=>a['כלב']===m['תופים']&&![1,4].includes(a['כלב'])&&m['גיטרה']===a['תוכי']+1&&adj(m['פסנתר'],m['גיטרה'])&&a['חתול']===4&&!adj(a['חתול'],a['כלב'])).map(([m,a])=>at(m,a['דג'])),
  // weigh-cross-pour
  'l-092': ()=>[cheapest([8],s=>{/* pool q of loose flour is split x : q-x; known piles A and B may stand on the pans, or x alone balances and the rest stays out */const out=[];for(const role of product(...s.map(()=>['q','A','B','o']))){const of=r=>s.filter((_,i)=>role[i]===r),q=sum(of('q')),A=sum(of('A')),B=sum(of('B')),rest=s.filter((_,i)=>role[i]!=='q');if(!q)continue;for(const x of [(q+B-A)/2,B-A])if(x>0&&x<q)out.push([[...rest,x,q-x].sort((a,b)=>a-b),1])}return out},s=>subsets(s).some(g=>sum(g)===3))],
  // codes-safes
  'l-093': ()=>{/* need[n] = questions that surely settle n possibilities, over every way to split them by yes/no */const need=[0,0];for(let n=2;n<=31;n++)need[n]=1+Math.min(...range(1,n-1).map(k=>Math.max(need[k],need[n-k])));return [need[31]]},
  // who-lied
  'l-094': ()=>bools(5).filter(t=>t[0]===t.slice(1).every(x=>!x)&&range(1,4).every(i=>t[i]===!t[i-1])).map(t=>count(t.map(x=>!x))),
  // ages-times-calendar
  'l-095': ()=>[count(range(1,60).map(d=>d%3!==0&&d%4!==0&&d%5!==0))],
  // truth-teller
  'l-096': ()=>{const W=product(range(0,5),range(0,5)).filter(([n,b])=>b<=n&&!(b===n));const O={'יש לו לפחות עציץ אחד שלא פורח':([n,b])=>n-b>=1,'אף עציץ שלו לא פורח':([n,b])=>b===0,'אין לו עציצים במרפסת':([n])=>n===0,'יש לו לפחות עציץ אחד שפורח':([n,b])=>b>=1};return Object.keys(O).filter(k=>W.every(O[k]))},
  // seating-matching
  'l-097': ()=>[sureTests(perms([0,1,2,3]),product([0,1,2,3],[0,1,2,3]).map(([k,s])=>w=>w[k]===s),ws=>ws.length===1)],
  // weigh-cross-pour
  'l-098': ()=>range(1,4).filter(b=>sum(range(1,4).map(k=>k*(k===b?9:10)))===97).map(b=>['א׳','ב׳','ג׳','ד׳'][b-1]),
  // codes-safes
  'l-099': ()=>{const W=[0,1,2];const works=L=>{const opens=g=>L.every(k=>k.some(x=>g.includes(x)));return W.every(x=>!opens([x]))&&subsets(W).filter(g=>g.length>=2).every(opens)};return [range(1,5).find(n=>product(...Array(n).fill(subsets(W))).some(works))]},
  // who-lied
  'l-100': ()=>range(0,200).filter(n=>[61,64,71,72].map(g=>Math.abs(g-n)).sort().join()==='3,4,5,6'),
  // ages-times-calendar
  'l-101': ()=>[28,29,30,31].flatMap(n=>range(1,n).filter(s=>sum([0,1,2].map(i=>s+i>n?s+i-n:s+i))===62)),
  // truth-teller
  'l-102': ()=>product([true,false],[true,false]).filter(([r,sweet])=>r===sweet&&(!r)===false).map(([r,sweet])=>`האבטיח ${sweet?'מתוק':'לא מתוק'}, והימני ${r?'דובר אמת':'שקרן'}`),
  // seating-matching
  'l-103': ()=>places(['יובל','דפנה','הדס','גיל']).filter(w=>{/* 1 front window, 2 front aisle, 3 back window, 4 back aisle */return w['יובל']===w['דפנה']+2&&w['הדס']>2&&[1,3].includes(w['גיל'])}).map(w=>['מלפנים, ליד החלון','מלפנים, ליד המעבר','מאחור, ליד החלון','מאחור, ליד המעבר'][w['הדס']-1]),
  // weigh-cross-pour
  'l-104': ()=>[cheapest([5,0],([n,s])=>[1,2].filter(k=>k<=(s?5-n:n)).map(k=>[[s?n+k:n-k,1-s],1]),([n])=>n===0)],
  // codes-safes
  'l-105': ()=>range(10,99).filter(n=>{const [a,b]=digits(n);return n===4*(a+b)&&b===a+3}),
  // who-lied
  'l-106': ()=>['אלון','איתן'].flatMap(blue=>{const green=blue==='אלון'?'איתן':'אלון',lies=count(blue!=='אלון',green!=='איתן');return lies>=1?[blue+' בכחול, '+(lies===2?'ושניהם משקרים':'ורק אחד משקר')]:[]}),
  // ages-times-calendar
  'l-107': ()=>range(1,1440).filter(m=>12*m+m===65*12),
  // truth-teller
  'l-108': ()=>{const W=bools(3).filter(([a,b,c])=>a===(b===c)).map(([a,b,c])=>c===(a===b));return [allSame(W,x=>x)?(W[0]?'כן, בכל מקרה':'לא, בכל מקרה'):'תלוי']},
  // seating-matching
  'l-109': ()=>places(['אסף','ברק','גלית','דור','הילה']).filter(w=>w['ברק']-w['אסף']===3&&adj(w['גלית'],w['ברק'])&&w['גלית']!==3&&!adj(w['דור'],w['הילה'])&&w['דור']<w['הילה']).map(w=>at(w,1)),
  // weigh-cross-pour
  'l-110': ()=>{const ok=(r,b)=>r===0||r>=b;return [cheapest([2,2,0],([r,b,s])=>[[1,0],[0,1],[1,1],[2,0],[0,2]].map(([x,y])=>s?[r+x,b+y,0]:[r-x,b-y,1]).filter(([x,y])=>x>=0&&y>=0&&x<=2&&y<=2&&ok(x,y)&&ok(2-x,2-y)).map(t=>[t,1]),([r,b])=>!r&&!b)]},
  // codes-safes
  'l-111': ()=>{const found=sunset=>range(sunset*60,1439).map(m=>hhmm(m).replace(':','')).filter(s=>[1,2,3].every(i=>Number(s[i])===Number(s[i-1])+1)).map(Number);/* the same answer for any sunset hour from 16:00 to 20:00 */return range(16,20).flatMap(found)},
  // who-lied
  'l-112': ()=>bools(4).filter(t=>t.every((x,i)=>x===!t[(i+1)%4])).map(t=>count(t.map(x=>!x))),
  // ages-times-calendar
  'l-113': ()=>{const ring=t=>t%60===30?1:((t/60+11)%12)+1;return range(0,47).map(i=>i*30).filter(t=>(t<360||t>=1200)&&[t,t-30,t-60].every(x=>ring((x+1440)%1440)===1)).map(hhmm)},
  // truth-teller
  'l-114': ()=>product(['תמר','דקל'],['תמר','דקל']).filter(([here,home])=>{const truthful=home==='תמר',lives=here===home;return (truthful?lives:!lives)===true}).map(([here])=>'במושב '+here),
  // seating-matching
  'l-115': ()=>product(...Array(6).fill(['אלמוג','שי','עומר'])).filter(([git,cook,run,photo,chess,gard])=>{const all=[git,cook,run,photo,chess,gard];const diff=(...x)=>new Set(x).size===x.length;return ['אלמוג','שי','עומר'].every(n=>all.filter(x=>x===n).length===2)&&diff('אלמוג',run,cook)&&gard!=='שי'&&gard!==run&&diff('עומר',chess,git)&&photo!==chess&&photo!==run&&photo!==cook}).map(a=>{const H=['גיטרה','בישול','ריצה','צילום','שחמט','גינון'];const o=['ריצה','בישול','צילום','גיטרה','שחמט','גינון'];return o.filter(h=>a[H.indexOf(h)]==='שי').join(' ו')}),
  // weigh-cross-pour
  'l-116': ()=>product(range(1,16),range(1,16),range(1,16),range(1,16)).filter(([a,b,c,d])=>new Set([a,b,c,d]).size===4&&a+b===c+d&&a+d>b+c&&b>a+c).map(w=>['א׳','ב׳','ג׳','ד׳'][w.indexOf(Math.max(...w))]),
  // codes-safes
  'l-117': ()=>[cheapest([0,0,0,0,0],s=>range(0,4).map(i=>{const t=[...s];[i,(i+1)%5,(i+4)%5].forEach(j=>t[j]=1-t[j]);return [t,1]}),s=>s.every(x=>x===1))],
  // who-lied
  'l-118': ()=>{const N=['דנה','עומר','תמר','יואב','מיכל'];return subsets(N).filter(P=>P.length===2).filter(P=>{const p=x=>P.includes(x);const s={'דנה':count(p('יואב'),p('מיכל'))===1,'עומר':!p('דנה')&&!p('מיכל'),'תמר':!p('דנה'),'יואב':!p('תמר'),'מיכל':!p('עומר')};return N.every(k=>s[k]===!p(k))}).map(P=>P[0]+' ו'+P[1])},
  // ages-times-calendar
  'l-119': ()=>product([28,29],range(0,6)).filter(([f,start])=>DAYS[start]==='שלישי'&&DAYS[(start+365-28+f-1)%7]==='רביעי').map(([f])=>f),
  // truth-teller
  'l-120': ()=>bools(3).filter(([a,b,c])=>a===(!a&&!b&&!c)&&b===(count(a,b,c)===1)).map(([a,b,c])=>b&&!c?'רק השני דובר אמת':!b&&c?'רק השלישי דובר אמת':'השני והשלישי דוברי אמת'),
};

const file = new URL('../content/logic.json', import.meta.url);
const items = JSON.parse(readFileSync(file, 'utf8'));
const verbose = process.argv.includes('-v');
const bad = [];
const ids = new Set();
for (const it of items) {
  const fail = why => bad.push(`${it.id}: ${why}`);
  if (ids.has(it.id)) fail('duplicate id');
  ids.add(it.id);
  if (!PROOFS[it.id]) { fail('no proof'); continue; }
  const found = PROOFS[it.id]();
  const answers = [...new Set(found)];
  const stored = it.answerType === 'choice' ? it.options[it.answer] : it.answer;
  if (answers.length === 0) fail('no solution');
  else if (answers.length > 1) fail(`several answers: ${answers.join(' | ')}`);
  else if (answers[0] !== stored) fail(`proof gives "${answers[0]}", file says "${stored}"`);
  if (it.answerType === 'choice' && new Set(it.options).size !== it.options.length) fail('repeated option');
  if (verbose) console.log(it.id, it.type, '=>', answers.join(' | '), `(${found.length} surviving)`);
}
for (const id of Object.keys(PROOFS)) if (!ids.has(id)) bad.push(`${id}: proof without a riddle`);
if (bad.length) { console.error(bad.join('\n')); console.error(`FAILED: ${bad.length} problem(s)`); process.exit(1); }
console.log(`OK: ${items.length} riddles, each with exactly one proven answer equal to the stored one`);
