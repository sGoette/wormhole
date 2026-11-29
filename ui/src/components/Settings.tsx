// Settings tab: renderer name and status, which speakers are shown, software updates.
import { useEffect, useState, type FormEvent } from "react";
import { call, message } from "../api";
import { useApp } from "../app-context";
import type { Input, State } from "../types";
import { Hint, Switch, type Note } from "./controls";
import { Software } from "./Software";

export function Settings({ state: s, active }: { state: State | null; active: boolean }) {
  return (
    <>
      <RendererGroup state={s} active={active} />
      <section className="group">
        <h3>Speakers</h3>
        <SpeakerVisibility state={s} />
        <p className="hint">Hidden speakers don't appear in the Speakers tab (hiding one switches
          it off). Useful for devices that can't play the turntable, such as a Mac.</p>
      </section>
      <Software active={active} />
    </>
  );
}

function RendererGroup({ state: s, active }: { state: State | null; active: boolean }) {
  const saved = s?.renderer?.name ?? "";  // the renderer name as the server has it
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);  // don't overwrite what the user types
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => { if (!editing) setName(saved); }, [saved, editing]);
  useEffect(() => { if (active) setNote(null); }, [active]);  // opened: no old message

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setNote({ text: "Saving…" });
    try {
      const r = await call<{ name: string }>("PUT", "/api/renderer", { name: name.trim() });
      setName(r.name);
      setEditing(false);
      (document.activeElement as HTMLElement | null)?.blur();
      setNote({ text: `Saved. The turntable app now shows "${r.name}".`, cls: "good" });
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
    setSaving(false);
  };

  const r = s?.renderer, p = s?.player;
  const rState = !s ? "-" : !r ? "off: enter a name to start it"
    : r.state === "PLAYING" ? `playing${r.controller ? ` (controlled from ${r.controller})` : ""}`
    : r.state === "PAUSED_PLAYBACK" ? "paused" : "idle";
  const pState = !s ? "-" : s.error ? "not reachable"
    : p ? `${p.state}, master volume ${p.volume}` : "-";

  return (
    <section className="group">
      <h3>Renderer</h3>
      <form className="row" onSubmit={save}>
        <input type="text" maxLength={64} autoComplete="off" autoCapitalize="words"
               enterKeyHint="done" aria-label="Renderer name"
               placeholder="Name in the turntable app" required value={name}
               onChange={(e) => { setName(e.target.value); setEditing(true); setNote(null); }} />
        <button className="primary"
                disabled={saving || !name.trim() || name.trim() === saved}>Save</button>
      </form>
      <p className="hint">The speaker name the turntable app (UPnP) shows. After renaming, the
        app lists it as a new device: select it there once more.</p>
      <Hint note={note} />
      <dl className="facts">
        <dt>State</dt>
        <dd className={r?.state === "PLAYING" ? "good" : ""}>{rState}</dd>
        <dt>OwnTone</dt>
        <dd className={s?.error ? "err" : p?.state === "play" ? "good" : ""}>{pState}</dd>
        <dt>Stream</dt>
        <dd>{describeInput(s?.input)}</dd>
      </dl>
    </section>
  );
}

function SpeakerVisibility({ state: s }: { state: State | null }) {
  const { refresh, flash } = useApp();
  if (!s) return <p className="hint">Loading…</p>;
  if (s.error) return null;
  if (!s.outputs.length) return <p className="hint">No speakers found.</p>;

  const setShown = async (id: string, shown: boolean) => {
    try { await call("PUT", `/api/outputs/${id}/hidden`, { hidden: !shown }); flash(""); }
    catch (e) { flash(message(e), true); }
    refresh();
  };
  return (
    <div className="visibility">
      {s.outputs.map((o) => (
        <label key={o.id} className={o.hidden ? "vis-row hidden-spk" : "vis-row"}>
          <span className="vis-name">{o.name}</span>
          <Switch checked={!o.hidden} label={`Show ${o.name}`}
                  onChange={(shown) => setShown(o.id, shown)} />
        </label>
      ))}
    </div>
  );
}

// "FLAC · 24 bit · 48 kHz · lossless", from the codec ffmpeg decodes (feed.py).
function describeInput(i: Input | null | undefined): string {
  if (!i) return "-";
  const codec = i.codec.startsWith("pcm_") ? "PCM" : i.codec.toUpperCase();
  return [codec, i.bits ? `${i.bits} bit` : "", `${i.rate / 1000} kHz`,
          i.lossless ? "lossless" : "lossy"].filter(Boolean).join(" · ");
}
