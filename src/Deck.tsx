import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { step, type Question } from '../detect.ts';
import { ICONS, type IconName } from './icons.ts';

type Answers = Readonly<Record<string, number>>;
const YES = 1;
const NO = 0;
/** Kart bu kadar piksel sürüklenince cevap verilir. */
const THROW = 110;

/** Seçenek sırası. Giriş soruları dışındaki çoktan seçmeli sorular bazen ters sırada gelir. */
export function order(q: Question, seed: number) {
  return q.kind === 'choice' && !q.id.startsWith('gate:') && (seed + q.id.length) % 2 === 1 ? [...q.options].reverse() : q.options;
}

/** Kartın yüzü. Ön kart ve arka kart aynı yüzü kullanır. */
function Face(props: { q: Question; seed: number; live: boolean; titleRef?: RefObject<HTMLHeadingElement | null>; onAnswer?: (v: number) => void }) {
  const { q, live } = props;
  return (
    <>
      {q.kind === 'scale' && (
        <p className="swipe-hint" aria-hidden="true">
          Kartı sağa atarsanız “Evet”, sola atarsanız “Hayır” olur.
        </p>
      )}
      <div className="q-text">
        <h1 className="title" id={live ? 'q-title' : undefined} ref={live ? props.titleRef : undefined} tabIndex={live ? -1 : undefined}>
          {q.text}
        </h1>
        <p className="hint">{q.hint}</p>
      </div>
      <div className={q.kind === 'scale' ? 'options options-pair' : 'options'} role={live ? 'group' : undefined} aria-labelledby={live ? 'q-title' : undefined}>
        {order(q, props.seed).map((o) => (
          <button type="button" className="opt" key={o.value} tabIndex={live ? undefined : -1} onClick={live ? () => props.onAnswer?.(o.value) : undefined}>
            {o.label}
          </button>
        ))}
      </div>
    </>
  );
}

/** Arka kart. Sıradaki soruyu bulanık gösterir. Ekran okuyucu ve klavye ona ulaşmaz. */
function Ghost(props: { answers: Answers; seed: number; full: boolean; side?: 'yes' | 'no' }) {
  const next = step(props.answers, props.seed, { full: props.full });
  return (
    <section className="card card-next" data-side={props.side} aria-hidden="true" inert>
      {next.type === 'question' ? (
        <Face q={next.question} seed={props.seed} live={false} />
      ) : (
        <div className="q-text">
          <p className="title">Sonucunuz hazır.</p>
          <p className="hint">Karakter kartınız açılmayı bekliyor.</p>
        </div>
      )}
    </section>
  );
}

/**
 * Soru destesi. Arkada sıradaki kart hazır bekler.
 * Ön kart sürüklendikçe arka kart netleşir. Sağa "Evet", sola "Hayır" sonrası görünür.
 * Evet ve Hayır sorusunda kart sağa ya da sola atılarak da cevaplanır.
 */
export function Deck(props: {
  q: Question;
  answers: Answers;
  seed: number;
  full: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  onAnswer: (value: number) => void;
}) {
  const { q, answers, seed, full } = props;
  const deck = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x0: number; x: number } | null>(null);
  const swipe = q.kind === 'scale';

  const lean = (x: number) => {
    const v = String(Math.max(-1, Math.min(1, x / THROW)));
    deck.current?.style.setProperty('--lean', v);
    if (card.current) card.current.style.transform = x ? `translateX(${x}px) rotate(${x / 18}deg)` : '';
  };
  // Yeni soru gelince deste düz durur. Arka kart yeniden bulanıklaşır.
  useLayoutEffect(() => {
    deck.current?.style.setProperty('--lean', '0');
  }, [q.id]);
  const end = () => {
    const d = drag.current;
    drag.current = null;
    card.current?.classList.remove('is-dragging');
    if (!d) return;
    if (Math.abs(d.x) < THROW) return lean(0);
    lean(Math.sign(d.x) * window.innerWidth);
    window.setTimeout(() => props.onAnswer(d.x > 0 ? YES : NO), 180);
  };

  // Seçeneklere göre sonraki sorular. Hepsi aynıysa tek arka kart görünür.
  const after = (v: number) => ({ ...answers, [q.id]: v });
  const nextId = (v: number) => {
    const s = step(after(v), seed, { full });
    return s.type === 'question' ? s.question.id : 'result';
  };
  const values = q.options.map((o) => o.value);
  const same = values.every((v) => nextId(v) === nextId(values[0]!));

  return (
    <div className="deck" ref={deck}>
      {swipe && !same ? (
        <>
          <Ghost answers={after(YES)} seed={seed} full={full} side="yes" />
          <Ghost answers={after(NO)} seed={seed} full={full} side="no" />
        </>
      ) : (
        <Ghost answers={after(swipe ? YES : values[0]!)} seed={seed} full={full} />
      )}
      <section
        className="card card-front"
        key={q.id}
        ref={card}
        onPointerDown={
          swipe
            ? (e) => {
                if ((e.target as Element).closest('button')) return;
                drag.current = { id: e.pointerId, x0: e.clientX, x: 0 };
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.classList.add('is-dragging');
              }
            : undefined
        }
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          d.x = e.clientX - d.x0;
          lean(d.x);
        }}
        onPointerUp={end}
        onPointerCancel={() => {
          drag.current = { id: -1, x0: 0, x: 0 };
          end();
        }}
      >
        <Face q={q} seed={seed} live titleRef={props.titleRef} onAnswer={props.onAnswer} />
      </section>
    </div>
  );
}

const STICKERS: IconName[] = ['balloon', 'rabbit', 'star-fill', 'heart-fill'];
const Svg = (props: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">
    <path d={ICONS[props.name]} />
  </svg>
);

/**
 * Küçük Uzay oyun konsolu. Oyun ekranı bu oyuncağın içinde durur.
 * Işık, ızgara ve çıkartmalar süstür. Bunlar düğme değildir.
 */
export function Toy(props: { children: ReactNode }) {
  return (
    <div className="toy">
      <div className="toy-top">
        <span className="toy-led" aria-hidden="true" />
        <p className="toy-name">Küçük Uzay</p>
        <span className="toy-grill" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <Svg key={i} name="heart-fill" />
          ))}
        </span>
      </div>
      <div className="toy-screen">{props.children}</div>
      {STICKERS.map((name) => (
        <span className="toy-sticker" aria-hidden="true" key={name}>
          <Svg name={name} />
        </span>
      ))}
    </div>
  );
}
