// Shapes of wormhole's JSON API (src/wormhole/web.py), as far as the UI uses them.

export interface Output {
  id: string;
  name: string;
  type: string;
  selected: boolean;
  volume: number;
  hidden: boolean;
  needs_auth_key?: boolean;
  requires_auth?: boolean;
}

export interface Player {
  state: "play" | "pause" | "stop" | string;
  volume: number;
}

export interface Renderer {
  name: string;
  state: "PLAYING" | "PAUSED_PLAYBACK" | "STOPPED" | string;
  uri?: string;
  source?: string;
  controller?: string;
}

export interface Input {
  codec: string;
  bits?: number;
  rate: number;
  lossless: boolean;
}

export interface Record {
  id: number;
  title: string;
  artist: string;
  year: string;
  cover_url: string;
}

/** GET /api/state, polled. `error` is set when OwnTone is not reachable. */
export interface State {
  error?: string;
  outputs: Output[];
  player?: Player;
  renderer: Renderer | null;
  input?: Input | null;
  now_playing: Record | null;
}

export interface CoverSource {
  id: string;
  label: string;
}

export interface Records {
  records: Record[];
  current: number | null;
  sources: CoverSource[];
}

export interface SearchResult {
  source: string;
  ref: string;
  title: string;
  artist: string;
  year: string;
  kind?: string;
  thumb?: string;
  in_library?: boolean;
}

export interface Commit {
  commit?: string;
  short: string;
  date: string;
  subject: string;
}

/** GET /api/update */
export interface Version extends Partial<Commit> {
  available: boolean;
  reason?: string;
  repo?: string;
  previous?: Commit | null;
}

/** POST /api/update/check */
export interface UpdateCheck {
  behind: number;
  can_update: boolean;
  blocked_reason?: string;
  commits?: Commit[];
  needs_install?: string[];
}

/** POST /api/update/apply and /rollback */
export interface UpdateResult {
  from: string;
  to: string;
  needs_install?: string[];
}
