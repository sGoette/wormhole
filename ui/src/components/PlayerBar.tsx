// Player bar: what plays (the chosen record or the source, "Lossless" badge), play/pause,
// stop and master volume.
import { call, message } from "../api";
import { useApp } from "../app-context";
import type { State } from "../types";
import { Volume } from "./controls";
import { PauseIcon, PlayIcon, StopIcon } from "./icons";

export function PlayerBar({ state: s }: { state: State | null }) {
  const { refresh, flash } = useApp();
  const r = s?.renderer, p = s?.player;
  const streaming = r?.state === "PLAYING";
  const ownState = p?.state ?? "stop";
  const playing = ownState === "play";
  const stopped = !streaming && ownState === "stop";
  const resumable = !!r?.uri;  // the turntable sent a stream once: Play reconnects to it
  const rec = s?.now_playing ?? null;  // chosen in the Records tab

  const source = rec ? rec.title
    : streaming || (stopped && resumable) ? r?.source || "Turntable"
    : ownState !== "stop" ? "OwnTone" : "Nothing playing";
  const status = stopped
    ? resumable ? "Stopped" : "Start a record in the turntable app"
    : playing ? "Playing" : ownState === "pause" ? "Paused" : "Starting…";
  // From what ffmpeg actually decodes, not from what the turntable announces.
  const lossless = streaming && !!s?.input?.lossless;

  const send = async (path: string) => {
    try { await call("POST", path); flash(""); } catch (e) { flash(message(e), true); }
    refresh();
  };
  const sendVolume = async (volume: number) => {
    try { await call("PUT", "/api/player/volume", { volume }); flash(""); }
    catch (e) { flash(message(e), true); }
    refresh();
  };

  return (
    <div className="player-card">
      <div className="player-top">
        {rec?.cover_url && <img className="pl-cover" src={rec.cover_url} alt="" />}
        <div className="player-info">
          <div className="player-source">
            <span className="source-name">{source}</span>
            {lossless && <span className="badge">Lossless</span>}
          </div>
          <div className="player-state">{rec?.artist ? `${rec.artist} · ${status}` : status}</div>
        </div>
        {/* The turntable keeps streaming after the record ends (until its sleep timer): Stop
            lets the speakers and the Apple TV go. Play, or a new start, resumes. */}
        <button className="stop-btn" aria-label="Stop" disabled={stopped}
                onClick={() => send("/api/player/stop")}>
          <StopIcon />
        </button>
        <button className="play-btn" aria-label={playing ? "Pause" : "Play"}
                disabled={stopped && !resumable}
                onClick={() => send(playing ? "/api/player/pause" : "/api/player/play")}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      </div>
      <Volume className="player-volume" label="Master volume" value={p?.volume}
              disabled={!!s?.error} send={sendVolume} />
    </div>
  );
}
