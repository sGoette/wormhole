// The UI's icons (24x24, filled with currentColor).

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);

export const VolumeIcon = () => (
  <Svg>
    <path d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05
      A4.47 4.47 0 0 0 16.5 12Z" />
  </Svg>
);

export const PlayIcon = () => (
  <Svg>
    <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8
      5.14Z" />
  </Svg>
);

export const PauseIcon = () => (
  <Svg>
    <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
    <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
  </Svg>
);

export const StopIcon = () => (
  <Svg><rect x="6" y="6" width="12" height="12" rx="2" /></Svg>
);

export const MoreIcon = () => (
  <Svg>
    <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </Svg>
);

export const SpeakerIcon = () => (
  <Svg>
    <path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm5 3
      a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm0 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2.5
      a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />
  </Svg>
);

export const RecordIcon = () => (
  <Svg>
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0
      0-7Zm0 2.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 4.5A7.5 7.5 0 0 0 4.5 12H6a6 6 0 0 1
      6-6V4.5Z" />
  </Svg>
);

export const GearIcon = () => (
  <Svg>
    <path d="M12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Zm7.43-2.53
      c.04-.32.07-.64.07-.97s-.03-.66-.07-.98l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46
      a.5.5 0 0 0-.61-.22l-2.49 1a7.3 7.3 0 0 0-1.69-.98l-.38-2.65
      A.49.49 0 0 0 14 2h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.25-1.17.58-1.69.98
      l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.49.49 0 0 0 .12.64l2.11 1.65
      c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65a.5.5 0 0 0-.12.64l2 3.46
      c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42
      h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.58 1.69-.98l2.49 1
      c.23.09.49 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65Z" />
  </Svg>
);

export const NowPlayingIcon = () => (
  <Svg>
    <rect x="3" y="10" width="3.5" height="10" rx="1.5" />
    <rect x="8.5" y="4" width="3.5" height="16" rx="1.5" />
    <rect x="14" y="7" width="3.5" height="13" rx="1.5" />
    <rect x="19.5" y="12" width="2.5" height="8" rx="1.25" />
  </Svg>
);
