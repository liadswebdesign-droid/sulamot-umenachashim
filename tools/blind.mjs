// Blind solve: a second model gets every riddle WITHOUT answer, hints or explanation.
//   node tools/blind.mjs words-a      -> docs-local/blind/<file>.json + a list of disagreements
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const file = process.argv[2], SIZE = +(process.argv[3] || 20);
const items = JSON.parse(fs.readFileSync(`content/${file}.json`, 'utf8'));
const out = path.resolve('docs-local/blind'); fs.mkdirSync(out, { recursive: true });
const cli = os.homedir() + '/.claude/plugins/cache/openai-codex/codex/1.0.6/scripts/codex-companion.mjs';
const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'blind-')); // no project files in sight
const strip = ({ id, prompt, lines, answerType, options }) => ({ id, prompt, lines, answerType, options });
const run = (batch) => new Promise((ok) => {
  const spec = `You are a sharp adult native Hebrew speaker solving riddles. Do not read files or run commands; think. For EACH riddle below give your best answer. For answerType "choice" answer with the exact option text; for "number" digits only; for "text" the shortest Hebrew word or phrase. Blanks are ___. "?" marks a missing term.
Also judge it: "others" = every OTHER answer a reasonable person could defend (empty array when none), "note" = one short English sentence only if the wording is ambiguous, wrong, ungrammatical, factually false or unfair, otherwise "".
Return ONLY a JSON array: [{"id","answer","sure":0-100,"others":[],"note":""}]
${JSON.stringify(batch.map(strip))}`;
  const p = spawn('node', [cli, 'task', '--model', 'gpt-6-luna', '--effort', 'high', spec], { cwd: empty }); let s = '';
  p.stdout.on('data', (d) => (s += d)); p.on('close', () => { try { ok(JSON.parse(s.slice(s.search(/\[\s*\{\s*"id"/), s.lastIndexOf(']') + 1))); } catch { fs.writeFileSync(`${out}/${file}-${batch[0].id}.err`, s); ok([]); } });
});
const chunks = []; for (let i = 0; i < items.length; i += SIZE) chunks.push(items.slice(i, i + SIZE));
const got = (await Promise.all(chunks.map(run))).flat();
fs.writeFileSync(`${out}/${file}.json`, JSON.stringify(got, null, 1));
const n = (v) => String(v ?? '').replace(/[\u0591-\u05C7]/g, '').replace(/[״"׳'.,!?־\-\s]/g, '');
let bad = 0; const by = new Map(got.map((g) => [g.id, g]));
for (const it of items) {
  const g = by.get(it.id); const right = it.answerType === 'choice' && typeof it.answer === 'number' ? it.options[it.answer] : it.answer;
  const hit = g && [right, ...(it.accept || [])].some((a) => n(a) === n(g.answer));
  if (!hit || g.others?.length || g.note) { bad++; console.log(`${hit ? 'ok  ' : g ? 'MISS' : 'NONE'} ${it.id} [${right}] got: ${g?.answer} (${g?.sure}) others: ${(g?.others || []).join(' / ')} ${g?.note || ''}`); }
}
console.log(`${file}: ${items.length} riddles, ${got.length} solved, ${bad} to look at`);
