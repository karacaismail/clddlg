import { useEffect, useMemo, useRef, useState } from 'react';
import { BUFFER_TEXT, ROLE_TEXT, VEC_TEXT, step, type BufferRole, type Candidate, type Layer, type Result, type Role, type Vec } from '../detect.ts';
import { ICONS, type IconName } from './icons.ts';
import { useFxEvents } from './fx/events.ts';
import { ROW, rewards } from './rewards.ts';

/** Süs ikonu. Ekran okuyucu ikonu okumaz. */
function Icon(props: { name: IconName; className?: string }) {
  return (
    <svg className={props.className ?? 'icon'} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={ICONS[props.name]} />
    </svg>
  );
}

const ROLE_ICON: Readonly<Record<Role, IconName>> = {
  Top: 'hand-pointing',
  Dominant: 'crown',
  Sadist: 'lightning',
  'Brat Tamer': 'lasso',
  'Daddy Dom': 'shield-star',
  Bottom: 'hand-palm',
  Submissive: 'hands-praying',
  Obedient: 'seal-check',
  Slave: 'lock-key',
  Brat: 'smiley-wink',
  'little girl': 'balloon',
  'Rope Bunny': 'rabbit',
  Degradee: 'megaphone',
};

const BUFFER_ICON: Readonly<Record<BufferRole, IconName>> = {
  Switch: 'arrows-left-right',
  Masochist: 'fire',
  Rigger: 'link',
  Degrader: 'megaphone',
  'Master / Owner': 'key',
  Caregiver: 'hand-heart',
};

/** Form bu cihaza kaydedildi mi? Kayıt bitince form internetsiz de açılır. */
function useOfflineReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let alive = true;
    void navigator.serviceWorker.ready.then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/**
 * Klavye odağı göstergesi kapalı başlar. Göstergeyi yalnız Tab tuşu açar.
 * Fare ve dokunma göstergeyi kapatır.
 */
function useKeyboardMode(): void {
  useEffect(() => {
    const root = document.documentElement;
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Tab') root.dataset.kbd = 'on';
    };
    const off = () => {
      delete root.dataset.kbd;
    };
    window.addEventListener('keydown', on, true);
    window.addEventListener('pointerdown', off, true);
    window.addEventListener('touchstart', off, { capture: true, passive: true });
    return () => {
      window.removeEventListener('keydown', on, true);
      window.removeEventListener('pointerdown', off, true);
      window.removeEventListener('touchstart', off, true);
    };
  }, []);
}

interface State {
  readonly started: boolean;
  readonly answers: Readonly<Record<string, number>>;
  readonly history: readonly string[];
  /** Soru sırasını karıştıran sayı. Her başlangıçta yenilenir. */
  readonly seed: number;
  /** Tam modda form hiçbir cümleyi atlamaz. */
  readonly full: boolean;
}
const EMPTY: State = { started: false, answers: {}, history: [], seed: 0, full: false };

export function DetectForm() {
  useKeyboardMode();
  const [state, setState] = useState<State>(EMPTY);
  const current = useMemo(() => step(state.answers, state.seed, { full: state.full }), [state.answers, state.seed, state.full]);
  const offlineReady = useOfflineReady();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reward = rewards(state.history.length, state.started && current.type === 'result');
  const screenKey = !state.started ? 'start' : current.type === 'question' ? current.question.id : 'result';
  useFxEvents({
    started: state.started,
    count: state.history.length,
    level: reward.level.n,
    levelName: reward.level.name,
    questionId: state.started && current.type === 'question' ? current.question.id : null,
    finished: state.started && current.type === 'result',
  });

  // Ekran değişince odak başlığa gider. Ekran okuyucu yeni başlığı okur.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    titleRef.current?.focus();
  }, [screenKey]);

  const answer = (id: string, value: number) =>
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: value }, history: [...s.history, id] }));

  const back = () =>
    setState((s) => {
      const last = s.history.at(-1);
      if (last === undefined) return { ...s, started: false };
      const { [last]: _removed, ...rest } = s.answers;
      return { ...s, answers: rest, history: s.history.slice(0, -1) };
    });

  return (
    <main className="form">
      <div className="screen" key={screenKey}>
        {!state.started ? (
          <>
            <div className="hero">
              <Icon name="heart-fill" className="icon icon-hero" />
            </div>
            <h1 className="title" ref={titleRef} tabIndex={-1}>
              Rol formu
            </h1>
            <p>Bu form yetişkinler içindir.</p>
            <p>Kısa form size en az 7, en çok 69 soru sorar. Çoğu kişi yaklaşık 30 soru görür.</p>
            <p>Tam form hiçbir cümleyi atlamaz ve en az 55 soru sorar. Tam form araştırma içindir.</p>
            <p>Soruların doğru ya da yanlış cevabı yoktur. İlk aklınıza gelen cevabı seçin.</p>
            <p>Bu form bir rol oyunudur. Sorular iş diliyle yazılmıştır.</p>
            <p>Form, yakın ilişkide hangi rolü tercih ettiğinizi ölçer. Form iş performansını ölçmez.</p>
            <p>Formu çalışan doldurur. Sonucu yönetici inceler.</p>
            <p>Her cevap size bir yıldız kazandırır. Yıldız, verdiğiniz cevaba bağlı değildir.</p>
            <p>Cevaplarınız bu cihazda kalır. Form cevapları hiçbir yere göndermez.</p>
            {offlineReady && (
              <p className="chip">
                <Icon name="cloud-check" /> Form bu cihaza kaydedildi. Form internet olmadan da açılır.
              </p>
            )}
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => setState({ ...EMPTY, started: true, seed: Math.floor(Math.random() * 2 ** 31) + 1 })}>
                Kısa forma başla
              </button>
              <button type="button" className="btn" onClick={() => setState({ ...EMPTY, started: true, full: true, seed: Math.floor(Math.random() * 2 ** 31) + 1 })}>
                Tam forma başla
              </button>
            </div>
          </>
        ) : current.type === 'question' ? (
          <>
            <p className="meta" aria-live="polite">
              {current.answeredCount + 1}. soru. En çok {current.remainingMax} soru kaldı.
            </p>
            <div
              className="bar"
              role="progressbar"
              aria-label="Formun ilerlemesi"
              aria-valuemin={0}
              aria-valuemax={current.answeredCount + current.remainingMax}
              aria-valuenow={current.answeredCount}
            >
              <div
                className="bar-fill"
                style={{ inlineSize: `${(current.answeredCount / (current.answeredCount + current.remainingMax)) * 100}%` }}
              />
            </div>
            <div className="reward">
              <p className="stars" aria-hidden="true">
                {Array.from({ length: ROW }, (_, i) => (
                  <Icon key={i} name={i < reward.rowFilled ? 'star-fill' : 'star'} className={i < reward.rowFilled ? 'icon' : 'icon stars-empty'} />
                ))}
              </p>
              <p className="meta reward-level">
                Seviye {reward.level.n}: {reward.level.name}. {reward.stars} yıldızınız var.{reward.praise ? ` ${reward.praise}` : ''}
              </p>
              <p className="meta reward-next">
                {reward.next ? `“${reward.next.name}” rozetine ${reward.next.remaining} soru kaldı.` : 'Bütün rozetleri kazandınız.'}
              </p>
              {reward.newBadge && (
                <p className="badge badge-new" key={reward.newBadge.name}>
                  <Icon name={reward.newBadge.icon} /> Yeni rozet: {reward.newBadge.name}
                </p>
              )}
            </div>
            <div className="q-text">
              <h1 className="title" id="q-title" ref={titleRef} tabIndex={-1}>
                {current.question.text}
              </h1>
              <p className="hint">{current.question.hint}</p>
            </div>
            <div className={current.question.kind === 'scale' ? 'options options-pair' : 'options'} role="group" aria-labelledby="q-title">
              {(current.question.kind === 'choice' && !current.question.id.startsWith('gate:') && (state.seed + current.question.id.length) % 2 === 1
                ? [...current.question.options].reverse()
                : current.question.options
              ).map((o) => (
                <button
                  type="button"
                  className="opt"
                  key={o.value}
                  onClick={() => answer(current.question.id, o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="actions">
              <button type="button" className="btn" onClick={back}>
                Önceki soruya dön
              </button>
            </div>
          </>
        ) : (
          <ResultView result={current.result} reward={reward} titleRef={titleRef} onBack={back} onRestart={() => setState(EMPTY)} />
        )}
      </div>
    </main>
  );
}

const LAYER_TITLE: Readonly<Record<Layer, string>> = {
  base: 'Taban rolleriniz',
  style: 'Tarz rolleriniz',
  activity: 'Etkinlik rolleriniz',
};
const LAYER_NOTE: Readonly<Record<Layer, string>> = {
  base: 'Taban rol, kararı ve işi kimin üstlendiğini gösterir.',
  style: 'Tarz rolü, ilişkiyi nasıl yaşamak istediğinizi gösterir.',
  activity: 'Etkinlik rolü, hangi işi sevdiğinizi gösterir.',
};
const LAYERS: readonly Layer[] = ['base', 'style', 'activity'];

type Verdict = 'own' | 'pref' | 'no';
const VERDICTS: readonly { value: Verdict; label: string }[] = [
  { value: 'own', label: 'Bu adı kendim için seçiyorum.' },
  { value: 'pref', label: 'Tercih bana uyuyor. Adı kullanmıyorum.' },
  { value: 'no', label: 'Bu ad bana uymuyor.' },
];

function CandidateCard(props: { c: Candidate; verdict: Verdict | undefined; onVerdict: (v: Verdict) => void }) {
  const { c } = props;
  const [open, setOpen] = useState(false);
  const panelId = `ev-${c.role.replace(/\s+/g, '-')}`;
  return (
    <article className="cand">
      <h3>
        <Icon name={ROLE_ICON[c.role]} /> {c.role}
      </h3>
      <p>{ROLE_TEXT[c.role]}</p>
      {c.plane === 'fantasy' && <p className="note">Bunu yalnız hayal ettiğinizi söylediniz.</p>}
      {c.plane === 'real' && <p className="note">Bunu gerçek hayatta da istediğinizi söylediniz.</p>}
      <p className="meta">Bu aday şu konulardan çıktı: {c.axes.map((v) => VEC_TEXT[v]).join(', ')}.</p>
      <button type="button" className="btn" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
        {open ? 'Cevapları gizle' : 'Bu adayı çıkaran cevapları göster'}
      </button>
      {open && (
        <ul className="list evidence" id={panelId}>
          {c.evidence.map((e) => (
            <li key={e.id}>
              {e.text} <strong>{e.answer}</strong>
            </li>
          ))}
        </ul>
      )}
      <p className="ask" id={`${panelId}-q`}>
        Bu ad size uyuyor mu?
      </p>
      <div className="options" role="group" aria-labelledby={`${panelId}-q`}>
        {VERDICTS.map((v) => (
          <button type="button" className="opt" key={v.value} aria-pressed={props.verdict === v.value} onClick={() => props.onVerdict(v.value)}>
            {v.label}
          </button>
        ))}
      </div>
    </article>
  );
}

function ResultView(props: {
  result: Result;
  reward: ReturnType<typeof rewards>;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onRestart: () => void;
}) {
  const { result } = props;
  const [verdicts, setVerdicts] = useState<Partial<Record<Role, Verdict>>>({});
  const owned = result.candidates.filter((c) => verdicts[c.role] === 'own');
  const vecs = Object.keys(result.axes) as Vec[];
  const status = (v: Vec) => {
    const r = result.axes[v];
    if (r.status === 'skipped') return 'Sorulmadı';
    if (r.status === 'yes' && r.asked > r.yes) return `Belirgin. ${r.asked} cümleden ${r.yes} evet. Cevaplarınız ayrıştı.`;
    return r.status === 'yes' ? `Belirgin. ${r.asked} cümleden ${r.yes} evet.` : `Belirgin değil. ${r.asked} cümleden ${r.yes} evet.`;
  };
  return (
    <>
      <section className="block finish" aria-labelledby="finish-title">
        <span className="finish-trophy" aria-hidden="true">
          <Icon name="crown" />
        </span>
        <h2 className="finish-title" id="finish-title">
          Görevler bitti!
        </h2>
        <p className="meta">
          Seviye {props.reward.level.n}: {props.reward.level.name}
        </p>
        <ul className="finish-stats">
          {[
            [props.reward.level.n, 'seviye'],
            [props.reward.stars, 'yıldız'],
            [props.reward.badges.length, 'rozet'],
          ].map(([value, label]) => (
            <li className="finish-tile" key={label}>
              <span className="finish-value" data-count={value}>
                {value}
              </span>
              <span className="finish-label">{label}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="hero">
        <Icon name={result.primary ? ROLE_ICON[result.primary] : 'sparkle'} className="icon icon-hero" />
      </div>
      <p className="meta">Sonucunuz</p>
      <h1 className="title title-role" ref={props.titleRef} tabIndex={-1}>
        {result.primary ?? 'Belirgin bir rol çıkmadı'}
      </h1>
      {result.primary ? (
        <>
          <p className="lead">{ROLE_TEXT[result.primary]}</p>
          {result.decidedByChoice && <p>Cevaplarınız birden çok role uydu. Ana rolü siz seçtiniz.</p>}
        </>
      ) : (
        <p>Hiçbir konuda en az 2 kez evet demediniz. Form bu durumda rol atamaz.</p>
      )}

      {result.motive && (
        <section className="block">
          <h2>Sizi çeken yön</h2>
          <p>{result.motive.label}</p>
          <p className="meta">Bu cevap rolünüzü değiştirmez. Cevap, rolü neden istediğinizi gösterir.</p>
        </section>
      )}

      <section className="block">
        <h2>Ödül kartınız</h2>
        <p>
          <Icon name="star-fill" className="icon icon-accent" /> Seviye {props.reward.level.n}: {props.reward.level.name}. {props.reward.stars} yıldız kazandınız.
        </p>
        <ul className="badges">
          {props.reward.badges.map((b) => (
            <li className="badge" key={b.name}>
              <Icon name={b.icon} className="icon icon-accent" /> <strong>{b.name}.</strong> {b.text}
            </li>
          ))}
        </ul>
        <p className="meta">Yıldız ve rozet yalnız cevap sayısına bağlıdır. Ödül rolünüzü değiştirmez.</p>
      </section>

      {!result.reliable && (
        <section className="block">
          <h2>Bu sonuca güvenmeyin</h2>
          <p>Bütün cümlelere aynı cevabı verdiniz.</p>
          <p>Formu baştan başlatın ve soruları yeniden cevaplayın.</p>
        </section>
      )}

      {LAYERS.filter((l) => result.candidates.some((c) => c.layer === l)).map((layer) => (
        <section className="block" key={layer}>
          <h2>{LAYER_TITLE[layer]}</h2>
          <p className="meta">{LAYER_NOTE[layer]}</p>
          {result.candidates
            .filter((c) => c.layer === layer)
            .map((c) => (
              <CandidateCard key={c.role} c={c} verdict={verdicts[c.role]} onVerdict={(v) => setVerdicts((s) => ({ ...s, [c.role]: v }))} />
            ))}
        </section>
      ))}

      {result.buffers.length > 0 && (
        <section className="block">
          <h2>Listede olmayan yakın adlar</h2>
          <p className="meta">Bu adlar 13 rolün dışındadır. Form bu adları sizi yanlış role koymamak için gösterir.</p>
          <ul className="list">
            {result.buffers.map((b) => (
              <li key={b.role}>
                <Icon name={BUFFER_ICON[b.role]} /> <strong>{b.role}.</strong> {BUFFER_TEXT[b.role]}
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.candidates.length > 0 && (
        <section className="block">
          <h2>Kendiniz için seçtiğiniz adlar</h2>
          {owned.length > 0 ? <p>{owned.map((c) => c.role).join(', ')}</p> : <p>Henüz bir ad seçmediniz.</p>}
        </section>
      )}

      <section className="block">
        <h2>Bütün konular</h2>
        <p className="meta">Bir konu en az 2 evet ile belirgin sayılır. Ön şartı düşen konu sorulmaz.</p>
        <dl className="scores">
          {vecs.map((v) => (
            <div className="score" key={v}>
              <dt>{VEC_TEXT[v]}</dt>
              <dd>{status(v)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="actions">
        <button type="button" className="btn" onClick={props.onBack}>
          Son soruya dön
        </button>
        <button type="button" className="btn btn-primary" onClick={props.onRestart}>
          <Icon name="arrow-counter-clockwise" /> Formu baştan başlat
        </button>
      </div>
    </>
  );
}
