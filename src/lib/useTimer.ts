import { useCallback, useEffect, useEffectEvent, useState } from 'react';

/**
 * Compte à rebours fiable : on garde l'heure de fin plutôt que de décompter des secondes,
 * pour ne pas dériver si l'appli est ralentie ou passe en arrière-plan.
 */
export function useTimer(initialSec: number, onEnd?: () => void) {
  const [total, setTotalState] = useState(initialSec * 1000);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [pausedLeft, setPausedLeft] = useState(initialSec * 1000);
  const [now, setNow] = useState(() => Date.now());
  // Toujours la dernière version du rappel de fin, sans relancer l'intervalle.
  const fireEnd = useEffectEvent(() => onEnd?.());

  const running = endAt !== null;
  const left = running ? Math.max(0, endAt - now) : pausedLeft;

  // Un tic toutes les 250 ms ; la fin est détectée dans le tic lui-même.
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endAt) {
        clearInterval(id);
        setEndAt(null);
        setPausedLeft(0);
        fireEnd();
      }
    }, 250);
    return () => clearInterval(id);
  }, [endAt]);

  const start = useCallback(() => {
    const base = pausedLeft > 0 ? pausedLeft : total;
    setNow(Date.now());
    setEndAt(Date.now() + base);
  }, [pausedLeft, total]);
  const pause = useCallback(() => {
    if (endAt === null) return;
    setPausedLeft(Math.max(0, endAt - Date.now()));
    setEndAt(null);
  }, [endAt]);
  const reset = useCallback((sec?: number) => {
    const ms = (sec ?? total / 1000) * 1000;
    setTotalState(ms);
    setPausedLeft(ms);
    setEndAt(null);
  }, [total]);
  const add = useCallback((sec: number) => {
    setTotalState((t) => t + sec * 1000);
    if (endAt !== null) setEndAt(endAt + sec * 1000);
    else setPausedLeft((l) => l + sec * 1000);
  }, [endAt]);
  const startWith = useCallback((sec: number) => {
    setTotalState(sec * 1000);
    setPausedLeft(sec * 1000);
    setNow(Date.now());
    setEndAt(Date.now() + sec * 1000);
  }, []);

  return { left, total, running, progress: total ? left / total : 0, start, pause, reset, add, startWith };
}

export const fmtClock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
