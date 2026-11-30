// Small building blocks: switch, volume slider, hint line, modal dialog.
import {
  useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode,
} from "react";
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

const THUMB_PX = 24;  // the knob's width (style.css, input[type=range] thumb)
const TAP_PX = 6;  // moved less than this while pressed: a tap, not a drag

/** Where on the track `clientX` is, as a volume rounded to the nearest 10. The knob's centre
 *  travels from half a knob in from the left to half a knob in from the right. */
function tenthAt(input: HTMLInputElement, clientX: number): number {
  const box = input.getBoundingClientRect();
  const share = (clientX - box.left - THUMB_PX / 2) / Math.max(1, box.width - THUMB_PX);
  return Math.round(Math.min(1, Math.max(0, share)) * 10) * 10;
}

/** Volume row: icon, slider, number. Dragging sets the exact value (sent while dragging and
 *  on release); a tap or click on the slider goes to the nearest 10 % mark. */
export function Volume(props: { value: number | undefined; label: string; disabled?: boolean;
                                className: string; send: (value: number) => Promise<void> }) {
  const v = useVolume(props.value, props.send);
  // Where the press started, the value shown then (the glide starts there) and whether it
  // has moved far enough to be a drag.
  const press = useRef<{ x: number; value: number; dragged: boolean } | null>(null);
  // The filled part of the track (WebKit has no ::-moz-range-progress).
  const fill = { "--fill": `${v.value}%` } as CSSProperties;

  // Computed here rather than left to the browser: iOS Safari doesn't move the knob on a
  // tap on the track at all, desktop browsers jump to the exact spot.
  const move = (e: PointerEvent<HTMLInputElement>) => {
    if (press.current && Math.abs(e.clientX - press.current.x) >= TAP_PX) {
      press.current.dragged = true;
    }
  };
  const up = (e: PointerEvent<HTMLInputElement>) => {
    const p = press.current;
    press.current = null;
    if (p && !p.dragged) v.set(tenthAt(e.currentTarget, e.clientX), p.value);
    else v.release();
  };

  return (
    <div className={props.className}>
      <VolumeIcon />
      <input type="range" min={0} max={100} step={1} aria-label={props.label} value={v.value}
             style={fill} disabled={props.disabled}
             onChange={(e) => {
               // Desktop browsers jump the knob to the pressed spot on mouse-down. Until the
               // press turns into a drag that jump is ignored (React keeps the shown value),
               // so a tap glides from where the knob was instead of jumping there and back.
               if (press.current && !press.current.dragged) return;
               v.change(Number(e.target.value));
             }}
             onPointerDown={(e) => {
               press.current = { x: e.clientX, value: v.value, dragged: false };
             }}
             onPointerMove={move} onPointerUp={up}
             onPointerCancel={() => { press.current = null; v.release(); }}
             onKeyUp={v.release} onBlur={v.release} />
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
