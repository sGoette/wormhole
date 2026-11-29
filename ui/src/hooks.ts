// Polling /api/state and the volume slider behaviour shared by the player and the speakers.
import { useCallback, useEffect, useRef, useState } from "react";
import { get } from "./api";
import type { State } from "./types";

const POLL_MS = 1500;

export type Connection = { state: State | null; unreachable: boolean };

/** Polls /api/state while the page is visible (not in the background: Home Screen app,
 *  locked phone) and catches up when it is shown again. */
export function usePolledState(): Connection & { refresh: () => void } {
  const [conn, setConn] = useState<Connection>({ state: null, unreachable: false });
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setConn({ state: await get<State>("/api/state"), unreachable: false });
    } catch {
      setConn((c) => ({ ...c, unreachable: true }));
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

/** A volume slider: shows the server's value, except while the user drags it. The value is
 *  sent while dragging (debounced) and once more on release. */
export function useVolume(server: number | undefined, send: (value: number) => Promise<void>) {
  const [local, setLocal] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(0);

  const change = (value: number) => {
    latest.current = value;
    setLocal(value);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => send(value), 200);
  };
  const release = () => {
    if (local === null) return;
    clearTimeout(timer.current);
    send(latest.current).finally(() => setLocal(null));
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return { value: local ?? server ?? 0, change, release };
}
