// Polling /api/state and the volume slider behaviour shared by the player and the speakers.
import { useCallback, useEffect, useRef, useState } from "react";
import { get } from "./api";
import type { State } from "./types";

const POLL_MS = 1500;
const GLIDE_MS = 240;  // a tap on a volume slider: how long the knob takes to get there
const HOLD_MS = 3000;  // longest a slider waits for the server to report its new value

export type Connection = { state: State | null; unreachable: boolean };

/** Polls /api/state while the page is visible (not in the background: Home Screen app,
 *  locked phone) and catches up when it is shown again. */
export function usePolledState(): Connection & { refresh: () => void } {
  const [conn, setConn] = useState<Connection>({ state: null, unreachable: false });
  const busy = useRef(false);
  const again = useRef(false);  // asked for while a poll ran: poll once more afterwards

  // A refresh during a running poll must not be dropped: that poll may have started before
  // the change it is meant to show (e.g. a new volume), so it would bring the old state.
  const refresh = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    try {
      do {
        again.current = false;
        try {
          setConn({ state: await get<State>("/api/state"), unreachable: false });
        } catch {
          setConn((c) => ({ ...c, unreachable: true }));
        }
      } while (again.current);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const schedule = () => {
      clearInterval(timer);
      timer = undefined;
      if (document.visibilityState === "visible") {
        refresh();
        timer = window.setInterval(refresh, POLL_MS);
      }
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [refresh]);

  return { ...conn, refresh };
}

/** A volume slider: shows the server's value, except while the user moves it and until the
 *  server reports the value that was sent (or HOLD_MS have passed): handing back earlier
 *  shows the old value for a moment, and the next glide would start from there. Dragging
 *  sends while moving (debounced) and once more on release; a tap glides (see `set`). */
export function useVolume(server: number | undefined, send: (value: number) => Promise<void>) {
  const [local, setLocal] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);  // debounce while dragging
  const frame = useRef(0);  // glide animation
  const hold = useRef<number | undefined>(undefined);  // gives up waiting for the server
  const latest = useRef(0);
  const dragging = useRef(false);
  const pending = useRef<number | null>(null);  // sent, not yet reported back by the server

  const handBack = () => {
    pending.current = null;
    clearTimeout(hold.current);
    setLocal(null);
  };
  // Send and keep showing `value` until the server has it.
  const commit = (value: number) => {
    pending.current = value;
    clearTimeout(hold.current);
    hold.current = window.setTimeout(handBack, HOLD_MS);
    send(value);
  };
  useEffect(() => {
    if (pending.current !== null && server === pending.current) handBack();
  }, [server]);

  const change = (value: number) => {
    cancelAnimationFrame(frame.current);  // a drag takes over from a glide still running
    pending.current = null;
    clearTimeout(hold.current);
    dragging.current = true;
    latest.current = value;
    setLocal(value);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => send(value), 200);
  };
  const release = () => {
    if (!dragging.current) return;
    dragging.current = false;
    clearTimeout(timer.current);
    commit(latest.current);
  };
  /** A tap or click (no drag): the knob glides from `from` to `value`, then `value` is sent
   *  (once, without the debounce). The browser can't animate a range input's knob itself. */
  const set = (value: number, from: number) => {
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    dragging.current = false;
    latest.current = value;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, (now - start) / GLIDE_MS);
      const eased = 1 - (1 - t) ** 3;  // ease-out: fast start, gentle arrival
      setLocal(Math.round(from + (value - from) * eased));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else commit(value);
    };
    frame.current = requestAnimationFrame(step);
  };
  useEffect(() => () => {
    clearTimeout(timer.current);
    clearTimeout(hold.current);
    cancelAnimationFrame(frame.current);
  }, []);

  return { value: local ?? server ?? 0, change, release, set };
}
