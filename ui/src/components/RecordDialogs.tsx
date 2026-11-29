// The Records tab's dialogs: adding a record (search a cover source on the server, or add it
// by hand) and editing one (text, a new cover from a photo, removing it).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { call, message } from "../api";
import type { CoverSource, Record, SearchResult } from "../types";
import { Hint, Sheet, type Note } from "./controls";
import { Cover } from "./Records";

const COVER_MAX = 700000;  // bytes; what the server takes (records.py / pipemeta.py)
const COVER_PX = 1200;

export function AddRecord(props: { open: boolean; sources: CoverSource[]; onClose: () => void;
                                   onAdded: () => void;
                                   onAddedByHand: (r: Record) => void }) {
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [source, setSource] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const artistRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!props.open) return;
    setNote(null);
    artistRef.current?.focus();
  }, [props.open]);
  const chosen = source || props.sources[0]?.id || "";

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const a = album.trim(), ar = artist.trim();
    if (!a && !ar) { setNote({ text: "Enter an album or an artist.", cls: "err" }); return; }
    const query = new URLSearchParams({ album: a, artist: ar, source: chosen });
    setSearching(true);
    setNote({ text: "Searching…" });
    setResults([]);
    try {
      const data = await call<{ results: SearchResult[] }>(
        "GET", "/api/records/search?" + query.toString());
      setResults(data.results);
      setNote(data.results.length ? null
        : { text: "Nothing found. Try fewer words, or the other source." });
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
    setSearching(false);
    (document.activeElement as HTMLElement | null)?.blur();  // iPhone keyboard away
  };

  const addByHand = async () => {
    const title = album.trim();
    if (!title) {
      setNote({ text: "Enter the album first.", cls: "err" });
      albumRef.current?.focus();
      return;
    }
    try {
      props.onAddedByHand(await call<Record>("POST", "/api/records",
                                             { title, artist: artist.trim() }));
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
  };

  return (
    <Sheet open={props.open} title="Add record" onClose={props.onClose}>
      <form className="group search" onSubmit={search}>
        <input ref={artistRef} type="text" maxLength={200} autoComplete="off"
               enterKeyHint="search" aria-label="Artist" placeholder="Artist" value={artist}
               onChange={(e) => setArtist(e.target.value)} />
        <input ref={albumRef} type="text" maxLength={200} autoComplete="off"
               enterKeyHint="search" aria-label="Album" placeholder="Album" value={album}
               onChange={(e) => setAlbum(e.target.value)} />
        <div className="row">
          {props.sources.length > 1 && (
            <select aria-label="Search at" value={chosen}
                    onChange={(e) => setSource(e.target.value)}>
              {props.sources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          )}
          <button className="primary" disabled={searching}>Search</button>
        </div>
        <Hint note={note} />
      </form>
      <ul className="results">
        {results.map((a) => (
          <ResultRow key={`${a.source}:${a.ref}`} result={a} onNote={setNote}
                     onAdded={props.onAdded} />
        ))}
      </ul>
      <p className="hint">Not found, or the cover isn't right? <button type="button"
        className="link-btn" onClick={addByHand}>Add it by hand</button> with the artist and
        album above, then add a photo of the sleeve.</p>
    </Sheet>
  );
}

function ResultRow(props: { result: SearchResult; onNote: (n: Note) => void;
                            onAdded: () => void }) {
  const a = props.result;
  const [state, setState] = useState<"add" | "adding" | "added">(a.in_library ? "added" : "add");
  const [broken, setBroken] = useState(!a.thumb);

  const add = async () => {
    setState("adding");
    try {
      const r = await call<Record & { warning?: string }>("POST", "/api/records", {
        source: a.source, ref: a.ref, title: a.title, artist: a.artist, year: a.year });
      setState("added");
      props.onNote(r.warning ? { text: r.warning, cls: "err" }
        : { text: `Added ${r.title}.`, cls: "good" });
      props.onAdded();
    } catch (e) {
      setState("add");
      props.onNote({ text: message(e), cls: "err" });
    }
  };

  return (
    <li className="result">
      <span className={broken ? "result-art no-cover" : "result-art"}>
        {!broken && <img src={a.thumb} alt="" loading="lazy" onError={() => setBroken(true)} />}
      </span>
      <div className="result-text">
        <div className="result-title">{a.title}</div>
        <div className="result-meta">{[a.artist, a.year, a.kind].filter(Boolean).join(" · ")}</div>
      </div>
      <button className="primary result-add" aria-label={`Add ${a.title}`}
              disabled={state !== "add"} onClick={add}>
        {state === "add" ? "Add" : state === "adding" ? "Adding…" : "Added"}
      </button>
    </li>
  );
}

export function EditRecord(props: { editing: { record: Record; note?: Note } | null;
                                    onClose: () => void; onChanged: () => void }) {
  const [record, setRecord] = useState<Record | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [year, setYear] = useState("");
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    const e = props.editing;
    if (!e) return;
    setRecord(e.record);
    setTitle(e.record.title);
    setArtist(e.record.artist);
    setYear(e.record.year);
    setNote(e.note ?? null);
  }, [props.editing]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!record) return;
    try {
      setRecord(await call<Record>("PUT", `/api/records/${record.id}`, { title, artist, year }));
      setNote({ text: "Saved.", cls: "good" });
      props.onChanged();
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
  };

  const upload = async (file: File | undefined) => {
    if (!file || !record) return;
    setNote({ text: "Uploading…" });
    try {
      setRecord(await call<Record>("PUT", `/api/records/${record.id}/cover`,
                                   await coverFrom(file)));
      setNote({ text: "New cover saved.", cls: "good" });
      props.onChanged();
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
  };

  const remove = async () => {
    if (!record || !confirm(`Remove "${record.title}" from the library?`)) return;
    try {
      await call("DELETE", `/api/records/${record.id}`);
      props.onClose();
      props.onChanged();
    } catch (e) { setNote({ text: message(e), cls: "err" }); }
  };

  return (
    <Sheet open={!!props.editing} title="Record" onClose={props.onClose}>
      <div className="edit-cover"><Cover url={record?.cover_url ?? ""} /></div>
      <form className="group search" onSubmit={save}>
        <input type="text" maxLength={200} autoComplete="off" aria-label="Album"
               placeholder="Album" required value={title}
               onChange={(e) => setTitle(e.target.value)} />
        <input type="text" maxLength={200} autoComplete="off" aria-label="Artist"
               placeholder="Artist" value={artist} onChange={(e) => setArtist(e.target.value)} />
        <input type="text" inputMode="numeric" maxLength={10} autoComplete="off"
               aria-label="Year" placeholder="Year" value={year}
               onChange={(e) => setYear(e.target.value)} />
        <div className="row wrap">
          <button className="primary">Save</button>
          <label className="file-btn">
            <input type="file" accept="image/*" onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }} />
            <span>New cover from a photo</span>
          </label>
        </div>
        <Hint note={note} />
      </form>
      <div className="row danger-row">
        <button className="danger" onClick={remove}>Remove from library</button>
      </div>
    </Sheet>
  );
}

// A phone photo is several MB: cut to a square, scale to 1200 px and send as JPEG.
async function coverFrom(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw new Error("This picture can't be read."); }
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const size = Math.min(COVER_PX, side);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d")?.drawImage(img, (img.naturalWidth - side) / 2,
                                       (img.naturalHeight - side) / 2, side, side,
                                       0, 0, size, size);
    for (const quality of [0.88, 0.8, 0.7, 0.6, 0.5]) {
      const blob = await new Promise<Blob | null>(
        (done) => canvas.toBlob(done, "image/jpeg", quality));
      if (blob && blob.size <= COVER_MAX) return blob;
    }
    throw new Error("The photo couldn't be made small enough.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
