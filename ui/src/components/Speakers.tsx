// Speakers tab: a card per visible speaker with on/off, volume and PIN pairing (Apple TV).
import { useState, type FormEvent } from "react";
import { ApiError, call, message } from "../api";
import { useApp } from "../app-context";
import type { Output } from "../types";
import { Switch, Volume } from "./controls";

/** `outputs`: all speakers, hidden ones included (for the empty message). */
export function Speakers({ outputs }: { outputs: Output[] }) {
  const visible = outputs.filter((o) => !o.hidden);
  if (!visible.length) {
    return (
      <p className="empty">
        {outputs.length ? "All speakers are hidden. Show them again in the settings."
          : "No speakers found. They appear here as soon as OwnTone sees them on the network."}
      </p>
    );
  }
  return (
    <div className="speakers" aria-live="polite">
      {visible.map((o) => <SpeakerCard key={o.id} output={o} />)}
    </div>
  );
}

type PinNote = { text: string; cls: "" | "ask" | "err" };

function SpeakerCard({ output: o }: { output: Output }) {
  const { refresh, flash } = useApp();
  // Set while the speaker waits for its PIN: switching it on made it show one.
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<PinNote>({
    text: "Needs PIN pairing: switch it on, then enter the PIN it shows.", cls: "" });
  const [pin, setPin] = useState("");
  const [pairing, setPairing] = useState(false);
  const needsPin = !!(o.needs_auth_key || o.requires_auth);

  const askPin = (text: string) => {
    setAsking(true);
    setNote({ text, cls: "ask" });
    setPin("");
    flash("");
  };

  // Switching on a PIN device makes it show a PIN: ask for it instead of showing an error.
  const switchTo = async (selected: boolean) => {
    try { await call("PUT", `/api/outputs/${o.id}`, { selected }); flash(""); }
    catch (e) {
      if (e instanceof ApiError && e.needsPin) askPin(e.message);
      else flash(message(e), true);
    }
    refresh();
  };

  // The PIN goes only to the pair endpoint (sends it alone, then switches on: OwnTone #1967).
  const pair = async (event: FormEvent) => {
    event.preventDefault();
    if (!pin.trim()) return;
    setPairing(true);
    setNote({ text: "Pairing…", cls: "" });
    try {
      await call("POST", `/api/outputs/${o.id}/pair`, { pin });
      setAsking(false);
      setNote({ text: "Paired and switched on.", cls: "" });
      setPin("");
      flash("");
    } catch (e) {
      if (e instanceof ApiError && e.needsPin) askPin(e.message);
      else setNote({ text: message(e), cls: "err" });
    }
    setPairing(false);
    refresh();
  };

  const sendVolume = async (volume: number) => {
    try { await call("PUT", `/api/outputs/${o.id}`, { volume }); flash(""); }
    catch (e) { flash(message(e), true); }
    refresh();
  };

  return (
    <article className={o.selected ? "spk" : "spk off"}>
      <div className="spk-head">
        <div className="spk-title">
          <div className="name">{o.name}</div>
          <div className="meta">{[o.type, ...(needsPin ? ["needs PIN"] : [])].join(" · ")}</div>
        </div>
        <Switch checked={o.selected} label={`${o.name} on`} onChange={switchTo} />
      </div>
      <Volume className="spk-volume" label={`${o.name} volume`} value={o.volume}
              send={sendVolume} />
      {(needsPin || asking) && (
        <div className="pin">
          <p className={note.cls ? `note ${note.cls}` : "note"}>{note.text}</p>
          <form className="row" onSubmit={pair}>
            <input type="text" inputMode="numeric" autoComplete="one-time-code"
                   enterKeyHint="go" placeholder="PIN shown on the device" aria-label="PIN"
                   value={pin} autoFocus={asking} onChange={(e) => setPin(e.target.value)} />
            <button className="primary" disabled={pairing || !pin.trim()}>Pair</button>
          </form>
        </div>
      )}
    </article>
  );
}
