// Records tab: the record library. Tapping a record makes it "now playing" (title, artist and
// cover on the speakers and the Apple TV); tapping it again goes back to "Turntable".
import { useCallback, useEffect, useState } from "react";
import { call, message } from "../api";
import { useApp } from "../app-context";
import type { CoverSource, Record, Records as RecordList } from "../types";
import { type Note } from "./controls";
import { MoreIcon } from "./icons";
import { AddRecord, EditRecord } from "./RecordDialogs";

/** `active`: the tab is shown (the library loads then); `playingId`: from the polled state,
 *  so a record chosen on another phone shows up here too. */
export function Records({ active, playingId }: { active: boolean; playingId: number | null }) {
  const { refresh, flash } = useApp();
  const [records, setRecords] = useState<Record[] | null>(null);
  const [sources, setSources] = useState<CoverSource[]>([]);
  const [current, setCurrent] = useState<number | null>(playingId);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ record: Record; note?: Note } | null>(null);

  useEffect(() => setCurrent(playingId), [playingId]);

  const load = useCallback(async () => {
    try {
      const data = await call<RecordList>("GET", "/api/records");
      setRecords(data.records);
      setCurrent(data.current);
      setSources(data.sources);
    } catch (e) {
      setRecords([]);
      flash(message(e), true);
    }
  }, [flash]);

  useEffect(() => { if (active) load(); }, [active, load]);

  const choose = async (id: number | null) => {
    try {
      const data = await call<{ now_playing: Record | null }>("PUT", "/api/now-playing",
                                                             { record: id });
      setCurrent(data.now_playing ? data.now_playing.id : null);
      flash("");
    } catch (e) { flash(message(e), true); }
    refresh();
  };

  // After a change in a dialog: the grid and the player bar (the record may be playing).
  const changed = () => { load(); refresh(); };

  const count = records?.length ?? 0;
  return (
    <>
      <div className="panel-head">
        <p className="panel-note">
          {records === null ? "" : count
            ? `${count} record${count === 1 ? "" : "s"} · tap the one playing` : ""}
        </p>
        <button className="primary pill" onClick={() => setAdding(true)}>Add record</button>
      </div>
      {records === null ? <p className="empty">Loading records…</p>
        : !records.length ? (
          <p className="empty">No records yet. Add the ones you play, then tap the one on the
            turntable: its cover shows on the Apple TV.</p>
        ) : (
          <div className="records">
            {records.map((r) => (
              <RecordTile key={r.id} record={r} current={r.id === current}
                          onPick={() => choose(r.id === current ? null : r.id)}
                          onEdit={() => setEditing({ record: r })} />
            ))}
          </div>
        )}
      <AddRecord open={adding} sources={sources} onClose={() => setAdding(false)}
                 onAdded={load}
                 onAddedByHand={async (r) => {
                   setAdding(false);
                   await load();
                   setEditing({ record: r, note: {
                     text: "Added. Now take or choose a photo of the sleeve.", cls: "good" } });
                 }} />
      <EditRecord editing={editing} onClose={() => setEditing(null)} onChanged={changed} />
    </>
  );
}

function RecordTile(props: { record: Record; current: boolean; onPick: () => void;
                             onEdit: () => void }) {
  const r = props.record;
  return (
    <article className={props.current ? "rec current" : "rec"}>
      <button className="rec-pick" aria-pressed={props.current} onClick={props.onPick}
              aria-label={`${r.title}${r.artist ? ` by ${r.artist}` : ""}`}>
        <span className="rec-art">
          <Cover url={r.cover_url} lazy />
          {props.current && <span className="rec-badge badge">On the turntable</span>}
        </span>
      </button>
      <button className="rec-edit icon-btn" aria-label={`Edit ${r.title}`} onClick={props.onEdit}>
        <MoreIcon />
      </button>
      <div className="rec-text">
        <div className="rec-title">{r.title}</div>
        <div className="rec-artist">{r.artist}</div>
      </div>
    </article>
  );
}

/** The cover, or a plain record (disc with a label hole) when there is none. */
export function Cover({ url, lazy }: { url: string; lazy?: boolean }) {
  return url ? <img src={url} alt="" loading={lazy ? "lazy" : undefined} />
    : <span className="no-cover" aria-hidden="true" />;
}
