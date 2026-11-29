// The page: tabs (Speakers, Records, Settings) under a floating player bar. The state is
// polled from /api/state and handed to the parts; there is no refresh button.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppContext, type AppActions } from "./app-context";
import { usePolledState } from "./hooks";
import { GearIcon, RecordIcon, SpeakerIcon } from "./components/icons";
import { PlayerBar } from "./components/PlayerBar";
import { Records } from "./components/Records";
import { Settings } from "./components/Settings";
import { Speakers } from "./components/Speakers";
import { UPDATE_NOTE } from "./components/Software";

const TABS = [
  { id: "speakers", label: "Speakers", icon: <SpeakerIcon /> },
  { id: "records", label: "Records", icon: <RecordIcon /> },
  { id: "settings", label: "Settings", icon: <GearIcon /> },
] as const;
type Tab = (typeof TABS)[number]["id"];
const TAB_KEY = "wormhole.tab";
const isTab = (v: unknown): v is Tab => TABS.some((t) => t.id === v);

// The tab survives a reload: #records in the address, and the browser's storage for the
// Home Screen app, which always opens at /. Right after an update: the Settings tab.
function rememberedTab(): Tab {
  if (UPDATE_NOTE) return "settings";
  const hash = location.hash.slice(1);
  if (isTab(hash)) return hash;
  try {
    const saved = localStorage.getItem(TAB_KEY);
    if (isTab(saved)) return saved;
  } catch { /* private mode, blocked storage: start at the speakers */ }
  return "speakers";
}

type Flash = { text: string; isErr: boolean };

export function App() {
  const { state, unreachable, refresh } = usePolledState();
  const [tab, setTab] = useState<Tab>(rememberedTab);
  const [msg, setMsg] = useState<Flash>({ text: "", isErr: false });

  const flash = useCallback((text: string, isErr = false) => setMsg({ text, isErr }), []);
  const actions = useMemo<AppActions>(() => ({ refresh, flash }), [refresh, flash]);

  useEffect(() => {
    history.replaceState(null, "", tab === "speakers" ? location.pathname : `#${tab}`);
    try { localStorage.setItem(TAB_KEY, tab); } catch { /* see rememberedTab() */ }
  }, [tab]);

  const conn = unreachable ? "Wormhole is not reachable. Is the server running?"
    : state?.error ? `OwnTone: ${state.error}` : "";
  const rec = state?.now_playing ?? null;
  const idle = !rec && state?.renderer?.state !== "PLAYING" && (state?.player?.state ?? "stop")
    === "stop";

  return (
    <AppContext.Provider value={actions}>
      <main>
        {conn && <p className="banner err">{conn}</p>}
        {msg.text && <p className={msg.isErr ? "banner err" : "banner"}>{msg.text}</p>}
        <Panel id="speakers" active={tab === "speakers"}>
          {state === null ? <p className="empty">Loading speakers…</p>
            : !state.error && <Speakers outputs={state.outputs} />}
        </Panel>
        <Panel id="records" active={tab === "records"}>
          <Records active={tab === "records"} playingId={rec ? rec.id : null} />
        </Panel>
        <Panel id="settings" active={tab === "settings"} className="settings">
          <Settings state={state} active={tab === "settings"} />
        </Panel>
      </main>

      {/* Player bar and tabs, floating above the bottom edge like an iOS tab bar. */}
      <footer className={idle ? "player idle" : "player"} aria-label="Now playing">
        <PlayerBar state={state} />
        <nav className="tabs" role="tablist" aria-label="Views">
          {TABS.map((t) => (
            <button key={t.id} id={`tabbtn-${t.id}`} role="tab" data-tab={t.id}
                    className={tab === t.id ? "tab active" : "tab"}
                    aria-controls={`tab-${t.id}`} aria-selected={tab === t.id}
                    onClick={() => { setTab(t.id); window.scrollTo(0, 0); }}>
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </footer>
    </AppContext.Provider>
  );
}

// The panels stay mounted while hidden, so a half-typed form survives switching tabs.
function Panel(props: { id: Tab; active: boolean; className?: string; children: ReactNode }) {
  return (
    <section id={`tab-${props.id}`} role="tabpanel" aria-labelledby={`tabbtn-${props.id}`}
             className={props.className ? `panel ${props.className}` : "panel"}
             hidden={!props.active}>
      {props.children}
    </section>
  );
}
