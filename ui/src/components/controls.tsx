// Small building blocks: switch, volume slider, hint line, modal dialog.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useVolume } from "../hooks";
import { VolumeIcon } from "./icons";

/** iOS-style switch (style.css .switch): the one place with colour. */
export function Switch(props: { checked: boolean; label: string;
                                onChange: (checked: boolean) => void }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" aria-label={props.label} checked={props.checked}
             onChange={(e) => props.onChange(e.target.checked)} />
      <span aria-hidden="true" />
    </span>
  );
}

/** Volume row: icon, slider, number. `send` is called while dragging and on release. */
export function Volume(props: { value: number | undefined; label: string; disabled?: boolean;
                                className: string; send: (value: number) => Promise<void> }) {
  const v = useVolume(props.value, props.send);
  // The filled part of the track (WebKit has no ::-moz-range-progress).
  const fill = { "--fill": `${v.value}%` } as CSSProperties;
  return (
    <div className={props.className}>
      <VolumeIcon />
      <input type="range" min={0} max={100} step={1} aria-label={props.label} value={v.value}
             style={fill} disabled={props.disabled}
             onChange={(e) => v.change(Number(e.target.value))}
             onPointerUp={v.release} onKeyUp={v.release} onBlur={v.release} />
      <span className="vol">{props.value === undefined ? "" : v.value}</span>
    </div>
  );
}

export type Note = { text: string; cls?: "err" | "good" };

/** A hint line under a form, hidden while empty. */
export function Hint({ note }: { note: Note | null }) {
  if (!note || !note.text) return null;
  return <p className={note.cls ? `hint ${note.cls}` : "hint"}>{note.text}</p>;
}

/** <dialog> as a bottom sheet (phones) or a centred panel; Esc also closes it. */
export function Sheet(props: { open: boolean; title: string; onClose: () => void;
                               children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);
  const id = `sheet-${props.title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={props.onClose}>
      <div className="sheet">
        <header className="sheet-head">
          <h2 id={id}>{props.title}</h2>
          <button type="button" className="text-btn" onClick={props.onClose}>Done</button>
        </header>
        {props.children}
      </div>
    </dialog>
  );
}
