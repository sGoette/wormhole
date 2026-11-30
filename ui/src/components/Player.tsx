// Player tab: what plays (the chosen record or the source, "Lossless" badge) with the cover
// as large as the screen allows, play/pause, stop and the master volume.
import { call, message } from "../api";
import { useApp } from "../app-context";
import type { State } from "../types";
import { Volume } from "./controls";
import { PauseIcon, PlayIcon, StopIcon } from "./icons";

export function Player(props: { state: State | null; onChooseRecord: () => void }) {
  const { refresh, flash } = useApp();
  const s = props.state;
  const r = s?.renderer, p = s?.player;
  const streaming = r?.state === "PLAYING";
  const ownState = p?.state ?? "stop";
  const playing = ownState === "play";
  const stopped = !streaming && ownState === "stop";
  const resumable = !!r?.uri;  // the turntable sent a stream once: Play reconnects to it
  const rec = s?.now_playing ?? null;  // chosen in the Records tab

  const title = rec ? rec.title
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
    <div className={stopped && !rec ? "np idle" : "np"}>
      <div className="np-art">
        {/* The same cover, blurred, as a soft glow in its colours behind it. */}
        {rec?.cover_url && <img className="np-glow" src={rec.cover_url} alt="" />}
        <div className="np-cover">
          {rec?.cover_url ? <img src={rec.cover_url} alt="" />
            : <span className="no-cover" aria-hidden="true" />}
        </div>
      </div>

      <div className="np-text">
        <h1 className="np-title">{title}</h1>
        {rec?.artist && <p className="np-artist">{rec.artist}</p>}
        <p className="np-state">
          {status}
          {lossless && <span className="badge">Lossless</span>}
        </p>
        {!rec && (
          <button type="button" className="link-btn np-choose" onClick={props.onChooseRecord}>
            Choose the record on the turntable
          </button>
        )}
      </div>

      <div className="np-controls">
        {/* The turntable keeps streaming after the record ends (until its sleep timer): Stop
            lets the speakers and the Apple TV go. Play, or a new start, resumes. */}
        <button className="np-stop" aria-label="Stop" disabled={stopped}
                onClick={() => send("/api/player/stop")}>
          <StopIcon />
        </button>
        <button className="np-play" aria-label={playing ? "Pause" : "Play"}
                disabled={stopped && !resumable}
                onClick={() => send(playing ? "/api/player/pause" : "/api/player/play")}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      </div>

      <Volume className="np-volume" label="Master volume" value={p?.volume}
              disabled={!!s?.error} send={sendVolume} />
    </div>
  );
}
