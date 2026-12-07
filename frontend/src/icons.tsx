import type { ReactNode } from "react";

/** 20 px line icons in the Phosphor style. Directional ones carry `flip` so they mirror in RTL. */
function Icon({ children, flip = false, size = 20 }: { children: ReactNode; flip?: boolean; size?: number }) {
  return (
    <svg
      className={flip ? "icon icon-flip" : "icon"}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconMenu = () => (
  <Icon>
    <line x1="40" y1="80" x2="216" y2="80" />
    <line x1="40" y1="128" x2="216" y2="128" />
    <line x1="40" y1="176" x2="216" y2="176" />
  </Icon>
);

export const IconClose = () => (
  <Icon>
    <line x1="200" y1="56" x2="56" y2="200" />
    <line x1="200" y1="200" x2="56" y2="56" />
  </Icon>
);

export const IconGlobe = () => (
  <Icon>
    <circle cx="128" cy="128" r="96" />
    <line x1="32" y1="128" x2="224" y2="128" />
    <ellipse cx="128" cy="128" rx="40" ry="96" />
  </Icon>
);

export const IconMic = () => (
  <Icon>
    <rect x="88" y="24" width="80" height="136" rx="40" />
    <line x1="128" y1="200" x2="128" y2="232" />
    <path d="M200,128a72,72,0,0,1-144,0" />
  </Icon>
);

export const IconSearch = () => (
  <Icon>
    <circle cx="112" cy="112" r="80" />
    <line x1="168.57" y1="168.57" x2="224" y2="224" />
  </Icon>
);

export const IconSend = () => (
  <Icon flip>
    <line x1="40" y1="128" x2="216" y2="128" />
    <polyline points="144 56 216 128 144 200" />
  </Icon>
);

export const IconArrow = () => (
  <Icon flip>
    <line x1="40" y1="128" x2="216" y2="128" />
    <polyline points="144 56 216 128 144 200" />
  </Icon>
);

export const IconBack = () => (
  <Icon flip>
    <polyline points="160 208 80 128 160 48" />
  </Icon>
);

export const IconForward = () => (
  <Icon flip>
    <polyline points="96 48 176 128 96 208" />
  </Icon>
);

export const IconSkipBack = () => (
  <Icon flip>
    <polyline points="200 208 120 128 200 48" />
    <line x1="72" y1="48" x2="72" y2="208" />
  </Icon>
);

export const IconSkipForward = () => (
  <Icon flip>
    <polyline points="56 48 136 128 56 208" />
    <line x1="184" y1="48" x2="184" y2="208" />
  </Icon>
);

export const IconPause = () => (
  <Icon>
    <rect x="64" y="40" width="40" height="176" rx="8" />
    <rect x="152" y="40" width="40" height="176" rx="8" />
  </Icon>
);

export const IconPlay = () => (
  <Icon flip>
    <path d="M72,39.88V216.12a8,8,0,0,0,12.15,6.69l144.08-88.12a7.82,7.82,0,0,0,0-13.38L84.15,33.19A8,8,0,0,0,72,39.88Z" />
  </Icon>
);

/** The assistant mark: a speech bubble with a source tick. */
export const IconAssistant = () => (
  <Icon>
    <path d="M45.4,177A95.9,95.9,0,1,1,79,210.6h0L45.8,221.7a8,8,0,0,1-10.1-10.1L46.8,178.4" />
    <line x1="92" y1="116" x2="164" y2="116" />
    <line x1="92" y1="148" x2="140" y2="148" />
  </Icon>
);

export const IconWarning = () => (
  <Icon>
    <path d="M142.41,40.22l87.46,151.87C236,202.79,228.08,216,215.46,216H40.54C27.92,216,20,202.79,26.13,192.09L113.59,40.22C119.89,29.26,136.11,29.26,142.41,40.22Z" />
    <line x1="128" y1="136" x2="128" y2="104" />
    <circle cx="128" cy="176" r="4" />
  </Icon>
);

export const IconRefresh = () => (
  <Icon>
    <polyline points="176 104 224 104 224 56" />
    <path d="M190.2,190.2a88,88,0,1,1,0-124.4L224,104" />
  </Icon>
);

export const IconChevron = () => (
  <Icon>
    <polyline points="208 96 128 176 48 96" />
  </Icon>
);

export const IconShieldCheck = () => (
  <Icon>
    <path d="M40,114.79V56a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8v58.77c0,84.18-71.31,112.07-85.54,116.8a7.54,7.54,0,0,1-4.92,0C111.31,226.86,40,199,40,114.79Z" />
    <polyline points="88 136 112 160 168 104" />
  </Icon>
);
