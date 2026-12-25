import { useCallback, useState } from 'react';
import { useClipboard } from '../../hooks/useClipboard';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') return sharedAudioContext;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  sharedAudioContext = Ctor ? new Ctor() : null;
  return sharedAudioContext;
}

export type ToneKind = 'success' | 'error' | 'start';

/** Short confirmation tones. One AudioContext is reused for the whole page. */
export function useAcousticFeedback(enabled: boolean) {
  return useCallback(
    (type: ToneKind) => {
      if (!enabled) return;
      try {
        const ctx = getAudioContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') void ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        const t = ctx.currentTime;
        if (type === 'success') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, t);
          osc.frequency.exponentialRampToValueAtTime(880, t + 0.12);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.start(t);
          osc.stop(t + 0.18);
        } else if (type === 'error') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(280, t);
          osc.frequency.linearRampToValueAtTime(180, t + 0.15);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.start(t);
          osc.stop(t + 0.2);
        } else {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, t);
          gain.gain.setValueAtTime(0.05, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          osc.start(t);
          osc.stop(t + 0.08);
        }
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      } catch {
        // Autoplay policy or no audio device: tones are optional.
      }
    },
    [enabled]
  );
}

/** Clipboard copy with per-button "Copied" feedback, keyed by any string. */
export function useCopyFeedback() {
  const { copy, copied } = useClipboard();
  const [lastKey, setLastKey] = useState<string | null>(null);
  const copyWithKey = useCallback(
    async (text: string, key: string) => {
      setLastKey(key);
      return copy(text);
    },
    [copy]
  );
  return { copy: copyWithKey, copiedKey: copied ? lastKey : null };
}
