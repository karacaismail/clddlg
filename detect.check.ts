/**
 * detect.check.ts
 * Kabul testleri ve simülasyon. Çalıştırma komutu: node detect.check.ts
 */
import { rewards } from './src/rewards.ts';
import { DetectEngine, ITEM_IDS, step, type Answers, type Result, type Role } from './detect.ts';

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) failed++;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok || !detail ? '' : `  -> ${detail}`}`);
}

/** Verilen cevaplarla formu bitirir. Listede olmayan soruya `rest` cevabı verilir. */
function run(given: Record<string, number>, rest = 0, seed = 1, full = false): Result {
  const e = new DetectEngine(undefined, seed, full);
  let s = e.current();
  let guard = 0;
  while (s.type === 'question') {
    if (++guard > 200) throw new Error('Form bitmiyor.');
    const id = s.question.id;
    const v = given[id] ?? (id.startsWith('pick:') ? s.question.options[0]!.value : id.startsWith('plane:') || id.startsWith('joint:') ? 1 : rest);
    s = e.answer(id, v);
  }
  return s.result;
}
const yes = (...vecs: string[]): Record<string, number> =>
  Object.fromEntries(vecs.flatMap((v) => [1, 2, 3].map((n) => [`${v}${n}`, ITEM_IDS.reverse.has(`${v}${n}`) ? 0 : 1])));
const names = (r: Result) => r.candidates.map((c) => c.role).sort().join(',');
const AUTH = { me: 0, boss: 1, none: 2 } as const;
const ACT = { give: 0, rec: 1, both: 2 } as const;

// 1. Hiçbir istek yok. Sistem varsayılan rol atamaz.
{
  const r = run({ 'gate:auth': AUTH.none, 'gate:act': ACT.both }, 0);
  check('1. hepsi hayır: rol çıkmaz', r.primary === null && r.candidates.length === 0, `${r.primary} ${names(r)}`);
}
// 2. İki yetki yönü de güçlü. Switch görünür.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.give, ...yes('giveAuth', 'recAuth') });
  check('2. iki yetki yönü: Switch', r.buffers.some((b) => b.role === 'Switch') && names(r).includes('Dominant') && names(r).includes('Submissive'), names(r));
}
// 3. Kararı bırakır, işi kendisi uygular. Submissive ve Top birlikte çıkar.
{
  const r = run({ 'gate:auth': AUTH.boss, 'gate:act': ACT.give, ...yes('recAuth', 'giveAct') });
  check('3. Submissive + Top', names(r) === 'Submissive,Top', names(r));
}
// 4. Ortak karar, işi alan taraf, kısıtlanma. Bottom ve Rope Bunny çıkar. Submissive çıkmaz.
{
  const r = run({ 'gate:auth': AUTH.none, 'gate:act': ACT.rec, ...yes('recAct', 'bondageRec') });
  check('4. Bottom + Rope Bunny', names(r) === 'Bottom,Rope Bunny' && r.primary === 'Rope Bunny', `${r.primary} ${names(r)}`);
}
// 5. Kararı bırakmaz ama karşı gelir. Brat çıkmaz.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.give, ...yes('giveAuth', 'giveAct', 'defiance') });
  check('5. yetki bırakmadan Brat çıkmaz', !r.candidates.some((c) => c.role === 'Brat'), names(r));
}
// 6. Yönetir ama itirazdan keyif almaz. Brat Tamer çıkmaz.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.give, ...yes('giveAuth') });
  check('6. Brat Tamer çıkmaz', names(r) === 'Dominant', names(r));
}
// 7. Kollama ve sert eleştiri birlikte. Daddy Dom silinmez.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.give, ...yes('giveAuth', 'careGive', 'paternal', 'humGive') });
  check('7. Daddy Dom + Degrader birlikte', names(r).includes('Daddy Dom') && r.buffers.some((b) => b.role === 'Degrader'), names(r));
}
// 8. Kollanmak ister, çocuksu rol istemez. little girl çıkmaz.
{
  const r = run({ 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'careRec') });
  check('8. bakım tek başına little girl yapmaz', !names(r).includes('little girl'), names(r));
}
// 9. Kollar ama koruyucu büyük rolünü istemez. Daddy Dom çıkmaz, Caregiver çıkar.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.give, ...yes('giveAuth', 'careGive') });
  check('9. Caregiver, Daddy Dom değil', !names(r).includes('Daddy Dom') && r.buffers.some((b) => b.role === 'Caregiver'), names(r));
}
// 10. Emir almayı da karşı gelmeyi de sever. İkisi de aday kalır. Kişi seçer.
{
  const r = run({ 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'instruction', 'defiance') });
  check('10. Obedient ve Brat birlikte', names(r).includes('Obedient') && names(r).includes('Brat') && r.decidedByChoice, names(r));
}
// 11. Zorlanmayı sever. Listede karşılığı yoktur. Masochist notu çıkar, Degradee çıkmaz.
{
  const r = run({ 'gate:auth': AUTH.none, 'gate:act': ACT.rec, ...yes('recAct', 'painRec') });
  check('11. Masochist tamponu', r.buffers.some((b) => b.role === 'Masochist') && names(r) === 'Bottom', names(r));
}
// 12. Yalnız hayal eder. Rol gösterilir ama not düşülür.
{
  const r = run({ 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'belonging'), 'plane:Slave': 0 });
  const c = r.candidates.find((x) => x.role === 'Slave');
  check('12. yalnız hayal notu', c?.plane === 'fantasy', String(c?.plane));
}
// 13. Bütün sorulara evet. Sonuç güvenilmez sayılır.
{
  const r = run({ 'gate:auth': AUTH.me, 'gate:act': ACT.both }, 1);
  check('13. hep aynı cevap: güvenilmez', r.straightLine && !r.reliable);
}

// 14. Güdü sorusu rolü değiştirmez. Ana rol yoksa sorulmaz.
{
  const base = { 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'instruction') };
  const r0 = run({ ...base, motive: 0 });
  const r2 = run({ ...base, motive: 2 });
  const none = run({ 'gate:auth': AUTH.none, 'gate:act': ACT.both }, 0);
  check('14. güdü rolü değiştirmez', r0.primary === 'Obedient' && r2.primary === 'Obedient' && r0.motive?.key === 'power' && r2.motive?.key === 'relief' && none.motive === null, `${r0.primary} ${r0.motive?.key} ${r2.motive?.key}`);
}

// 15. Kişi birleşimi istemez. Slave aday olmaz, Submissive kalır.
{
  const r = run({ 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'belonging'), 'joint:Slave': 0 });
  check('15. birleşim onayı yoksa Slave çıkmaz', names(r) === 'Submissive', names(r));
}
// 16. Kararı bırakmaz ama kollanmak ve küçük olmak ister. little girl çıkar.
{
  const r = run({ 'gate:auth': AUTH.none, 'gate:act': ACT.rec, ...yes('recAct', 'careRec', 'ageRole') });
  check('16. little girl karar bırakmadan çıkabilir', names(r) === 'Bottom,little girl', names(r));
}
// 17. Tam mod bütün cümleleri sorar. Sonuç kısa yolla aynıdır.
{
  const given = { 'gate:auth': AUTH.boss, 'gate:act': ACT.rec, ...yes('recAuth', 'instruction') };
  const short = run(given), long = run(given, 0, 1, true);
  check('17. tam mod 53 cümleyi sorar', long.answeredCount >= 2 + ITEM_IDS.all.length && names(short) === names(long) && short.primary === long.primary, `${long.answeredCount} ${names(long)}`);
}

// 18. Ödül yalnız cevap sayısına bakar. Ödül rolü değiştirmez.
{
  const r0 = rewards(0), r1 = rewards(1), r10 = rewards(10), r11 = rewards(11), end = rewards(12, true);
  check('18. ödül kuralı', r0.stars === 0 && r0.praise === null && r0.badges.length === 0
    && r1.newBadge?.name === 'İlk yıldız' && r10.rowFilled === 10 && r10.newBadge?.name === 'Uslu başlangıç'
    && r11.rowFilled === 1 && r11.newBadge === null && r11.badges.length === 2
    && end.badges.at(-1)?.name === 'Bitiş kurdelesi'
    && r0.level.n === 1 && r10.level.n === 2 && r10.level.name === 'Uslu' && rewards(500).level.n === 6
    && r11.next?.name === 'Söz dinleyen' && r11.next.remaining === 9 && rewards(45).next === null);
}

// --- Simülasyon: kısa yol ile tam form aynı sonucu vermeli ---
let seed = 42;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const N = 100_000;
const count = new Map<string, number>();
let min = 999, max = 0, sum = 0, mismatch = 0, none = 0, unreliable = 0;
for (let i = 0; i < N; i++) {
  const memo: Record<string, number> = {};
  const p = rnd();
  const pick = (id: string, n: number) =>
    (memo[id] ??= id.startsWith('gate:') || id.startsWith('pick:') || id === 'motive' ? Math.floor(rnd() * n) : rnd() < p ? 1 : 0);
  const sd = Math.floor(rnd() * 1e9);
  const e = new DetectEngine(undefined, sd);
  let s = e.current();
  while (s.type === 'question') s = e.answer(s.question.id, pick(s.question.id, s.question.options.length));
  const r = s.result;
  min = Math.min(min, r.answeredCount); max = Math.max(max, r.answeredCount); sum += r.answeredCount;
  if (r.primary === null) none++;
  if (!r.reliable) unreliable++;
  count.set(r.primary ?? '(yok)', (count.get(r.primary ?? '(yok)') ?? 0) + 1);

  // Tam form: atlanan bütün cümleler de cevaplanır.
  const full: Record<string, number> = { ...e.snapshot() };
  for (const id of ITEM_IDS.all) full[id] ??= pick(id, 2);
  let f = step(full as Answers, sd + 7);
  while (f.type === 'question') { full[f.question.id] = pick(f.question.id, f.question.options.length); f = step(full as Answers, sd + 7); }
  const sig = (x: Result) => `${x.primary}|${names(x)}|${x.buffers.map((b) => b.role).sort().join(',')}`;
  if (sig(f.result) !== sig(r)) mismatch++;

  const again = step(e.snapshot(), sd);
  if (again.type !== 'result' || sig(again.result) !== sig(r)) throw new Error('Aynı cevap farklı sonuç verdi.');
}
const ALL: Role[] = ['Top', 'Dominant', 'Sadist', 'Brat Tamer', 'Daddy Dom', 'Bottom', 'Submissive', 'Obedient', 'Slave', 'Brat', 'little girl', 'Rope Bunny', 'Degradee'];
check('sim: kısa yol = tam form', mismatch === 0, `fark ${mismatch}`);
check('sim: 13 rolün hepsi çıkabiliyor', ALL.every((r) => count.has(r)), ALL.filter((r) => !count.has(r)).join(','));
console.log({ N, min, max, avg: +(sum / N).toFixed(2), mismatch, none, unreliable });
console.log([...count].sort((a, b) => b[1] - a[1]).map(([r, c]) => `${r}:${c}`).join('  '));
if (failed > 0) { console.log(`${failed} test başarısız.`); process.exit(1); }
