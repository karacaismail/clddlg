/** ZzFX tür bildirimi. Paket kendi türünü taşımaz. */
declare module 'zzfx' {
  export function zzfx(...params: (number | undefined)[]): AudioBufferSourceNode;
  export const ZZFX: { volume: number; audioContext: AudioContext };
}
