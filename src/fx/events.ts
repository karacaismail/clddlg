/**
 * Form ile efekt dosyası arasındaki sözleşme.
 * Form yalnız ilerleme olayını gönderir. Cevabın değeri olaya girmez.
 * Efekt dosyası yüklenmediyse olayı kimse dinlemez ve hiçbir şey olmaz.
 */
import { useEffect, useRef } from 'react';

export interface FxEvent {
  readonly kind: 'star' | 'level' | 'world' | 'stage' | 'finish' | 'back';
  readonly text: string;
  readonly streak: number;
  /** Dünya geçişinde alt yazı. Örneğin "TUR 2 / 3". */
  readonly sub?: string;
}

export const FX_EVENT = 'clddlg:fx';

/** Sorunun ait olduğu dünya. Konu cümleleri üç turda sorulur. */
export function world(id: string | null): { name: string; sub: string } | null {
  if (id === null) return null;
  if (id.startsWith('gate:')) return { name: 'Giriş kapısı', sub: 'ISINMA' };
  const round = /^[a-zA-Z]+([123])$/.exec(id)?.[1];
  if (round) return { name: `${round}. tur başladı`, sub: `TUR ${round} / 3` };
  if (id.startsWith('joint:')) return { name: 'Birleşim soruları', sub: 'ÖZEL GÖREV' };
  return { name: 'Son sorular', sub: 'FİNAL' };
}

interface Snapshot {
  readonly started: boolean;
  readonly count: number;
  readonly level: number;
  readonly levelName: string;
  readonly questionId: string | null;
  readonly finished: boolean;
}

/**
 * Ekran değişince bir efekt olayı gönderir. Olay, ekran çizildikten sonra gider.
 * Seri sayısı yalnız bu oturumda tutulur. "Önceki soruya dön" seriyi sıfırlar.
 */
export function useFxEvents(now: Snapshot): void {
  const prev = useRef<Snapshot | null>(null);
  const streak = useRef(0);
  useEffect(() => {
    const was = prev.current;
    prev.current = now;
    if (!was) return;
    const send = (kind: FxEvent['kind'], text = '', sub?: string): void => {
      document.dispatchEvent(new CustomEvent<FxEvent>(FX_EVENT, { detail: { kind, text, sub, streak: streak.current } }));
    };
    if (now.count < was.count) {
      streak.current = 0;
      return send('back');
    }
    if (now.count > was.count) streak.current += 1;
    if (now.finished && !was.finished) return send('finish', 'Görevler bitti');
    if (now.started && !was.started) return send('stage', 'Oyun başladı', 'YENİ OYUN');
    if (now.count <= was.count) return;
    if (now.level > was.level) return send('level', now.levelName);
    const from = world(was.questionId);
    const to = world(now.questionId);
    if (from && to && from.sub !== to.sub) return send('world', to.name, to.sub);
    send('star');
  }, [now.started, now.count, now.finished, now.questionId]);
}
