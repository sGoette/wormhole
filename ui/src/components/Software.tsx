// Software section of the settings: version, updates from GitHub, roll back (update.py).
import { useEffect, useState } from "react";
import { call, get, message } from "../api";
import type { UpdateCheck, UpdateResult, Version } from "../types";

// sessionStorage: the update result, shown again after the reload into the new version.
const NOTE_KEY = "updateNote";

const day = (iso?: string) => (iso ? iso.slice(0, 10) : "");
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function takeNote(): string | null {
  try {
    const note = sessionStorage.getItem(NOTE_KEY);
    sessionStorage.removeItem(NOTE_KEY);
    return note;
  } catch { return null; }  // private mode, blocked storage
}

/** Read once at start-up: App opens the Settings tab when the page comes from an update. */
export const UPDATE_NOTE = takeNote();

type Status = { text: string; cls?: "err" | "good" };

export function Software({ active }: { active: boolean }) {
  const [version, setVersion] = useState<Version | null>(null);
  const [check, setCheck] = useState<UpdateCheck | null>(null);
  const [status, setStatus] = useState<Status>(
    UPDATE_NOTE ? { text: UPDATE_NOTE, cls: "good" } : { text: "not checked yet" });
  const [busy, setBusy] = useState(false);
  const installCmd = `${version?.repo ?? ""}/server/install.sh`;

  const loadVersion = async () => {
    try { setVersion(await get<Version>("/api/update")); } catch { /* offline */ }
  };
  useEffect(() => { if (active) loadVersion(); }, [active]);

  const runCheck = async () => {
    setBusy(true);
    setStatus({ text: "Checking GitHub…" });
    try {
      const c = await call<UpdateCheck>("POST", "/api/update/check");
      setCheck(c);
      setStatus(c.blocked_reason ? { text: `Can't update: ${c.blocked_reason}`, cls: "err" }
        : c.behind ? { text: `${c.behind} new commit(s) on GitHub`, cls: "good" }
        : { text: "Up to date" });
    } catch (e) { setStatus({ text: message(e), cls: "err" }); }
    setBusy(false);
  };

  const run = async (kind: "apply" | "rollback") => {
    setBusy(true);
    const before = version?.commit;
    setStatus({ text: kind === "apply" ? "Updating…" : "Rolling back…" });
    try {
      const r = await call<UpdateResult>("POST", `/api/update/${kind}`);
      let text = `${r.from} → ${r.to}.`;
      if (r.needs_install?.length) {
        text += `\nServer files changed: run ${installCmd} as root in the VM.`;
      }
      setStatus({ text: `${text} Restarting…` });
      try { sessionStorage.setItem(NOTE_KEY, text); } catch { /* private mode */ }
      // Wait until the new process answers with the new commit, then load its page.
      for (let i = 0; i < 60; i++) {
        await sleep(1000);
        try {
          const u = await get<Version>("/api/update");
          if (u.commit && u.commit !== before) { location.reload(); return; }
        } catch { /* restarting */ }
      }
      setStatus({ text: "wormhole did not come back within 60 s; check the VM.", cls: "err" });
    } catch (e) { setStatus({ text: message(e), cls: "err" }); }
    setBusy(false);
  };

  const files = check?.needs_install ?? [];
  return (
    <section className="group">
      <h3>Software</h3>
      <dl className="facts">
        <dt>Version</dt>
        <dd>{!version ? "-" : version.available
          ? `${version.short} (${day(version.date)}): ${version.subject}`
          : version.reason || "unknown"}</dd>
        <dt>Updates</dt>
        <dd className={status.cls ?? ""}>{status.text}</dd>
      </dl>
      {!!check?.commits?.length && (
        <ul className="commits">
          {check.commits.map((x) => (
            <li key={x.short}>{`${x.short} ${day(x.date)} ${x.subject}`}</li>
          ))}
        </ul>
      )}
      {files.length > 0 && (
        <p className="hint err">{`This update changes server files (${files.join(", ")}).`
          + ` After updating, run in the VM console as root:\n${installCmd}`}</p>
      )}
      <div className="row wrap">
        {version?.available !== false && (
          <button disabled={busy} onClick={runCheck}>Check for updates</button>
        )}
        {check?.can_update && (
          <button className="primary" disabled={busy}
                  onClick={() => run("apply")}>{`Update now (${check.behind})`}</button>
        )}
        {version?.previous && (
          <button disabled={busy} onClick={() => run("rollback")}>
            {`Roll back to ${version.previous.short}`}</button>
        )}
      </div>
    </section>
  );
}
