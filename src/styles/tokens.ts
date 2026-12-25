export type ThemeName = "light" | "dark";

export const brand = {
  canvas: "#FAF9F1",
  ink: "#292826",
  inkDark: "#F5F4EF",
  pink: "#FF419D",
} as const;

const light = {
  "bg-canvas": "#FAF9F1",
  "bg-grouped": "#FFFEFA",
  "bg-elevated": "#FFFFFF",
  "bg-elevated-2": "#FFFFFF",
  "bg-field": "#F0EFE7",
  "fill-subtle": "rgba(41, 40, 38, 0.05)",
  "fill-strong": "rgba(41, 40, 38, 0.09)",
  separator: "rgba(41, 40, 38, 0.10)",
  "border-strong": "rgba(41, 40, 38, 0.22)",
  "field-border": "rgba(41, 40, 38, 0.08)",
  scrim: "rgba(41, 40, 38, 0.18)",

  "ink-primary": "#292826",
  "ink-secondary": "#6E6C66",
  "ink-muted": "rgba(41, 40, 38, 0.58)",
  "ink-tertiary": "rgba(41, 40, 38, 0.44)",
  "ink-disabled": "rgba(41, 40, 38, 0.22)",
  "ink-on-accent": "#FFFFFF",

  accent: "#FF419D",
  "accent-fill": "#E0157F",
  "accent-fill-top": "#EB2989",
  "accent-ink": "#C8106E",
  "accent-soft": "rgba(255, 65, 157, 0.12)",
  "accent-fill-hover": "#C8106E",
  "accent-line": "#E0157F",
  "accent-tint": "rgba(224, 21, 127, 0.08)",
  "accent-tint-strong": "rgba(224, 21, 127, 0.14)",
  "accent-selected": "rgba(224, 21, 127, 0.07)",
  "accent-shadow": "0 0 0 0 transparent",

  solid: "#292826",
  "solid-hover": "#3D3C39",

  positive: "#187038",
  "positive-fill": "#2BA35C",
  "positive-soft": "rgba(30, 127, 69, 0.10)",
  negative: "#B82C22",
  "negative-soft": "rgba(201, 55, 44, 0.10)",
  warning: "#A15C00",
  "warning-fill": "#F5A524",
  "warning-soft": "rgba(245, 165, 36, 0.14)",
  info: "#2C6BD6",
  "info-soft": "rgba(44, 107, 214, 0.10)",

  "cat-expense": "#2C6BD6",
  "cat-debt": "#C9372C",
  "cat-subscription": "#13879C",
  "cat-supply": "#A15C00",
  "cat-receivable": "#7A4FD1",
  "cat-card": "#3F5B8C",
  indigo: "#5250C9",
  "indigo-soft": "rgba(82, 80, 201, 0.10)",
  "purple-soft": "rgba(122, 79, 209, 0.10)",
  "teal-soft": "rgba(19, 135, 156, 0.10)",
  yellow: "#C99A00",

  "glass-bar": "rgba(252, 251, 246, 0.72)",
  "glass-sheet": "rgba(250, 249, 241, 0.86)",
  "picker-surface": "rgba(250, 249, 241, 0.97)",
  "glass-control": "rgba(255, 255, 255, 0.55)",
  "glass-border": "rgba(41, 40, 38, 0.08)",
  "glass-ring": "inset 0 0 0 0.5px rgba(255, 255, 255, 0.6)",
  "glass-highlight": "rgba(255, 255, 255, 0.9)",
  menu: "rgba(255, 255, 255, 0.96)",
  cell: "rgba(255, 255, 255, 0.55)",
  "cell-weekend": "rgba(255, 255, 255, 0.3)",

  "badge-income": "#2BA35C",
  "badge-expense": "#2C6BD6",
  "badge-debt": "#D93A2F",
  "badge-subscription": "#13879C",
  "badge-supply": "#D07A00",
  "badge-receivable": "#7A4FD1",
  "badge-card": "#3F5B8C",
  "action-edit": "#8A8882",
  "action-delete": "#D93A2F",
  "swipe-edit-bg": "#EAE8DF",
  "swipe-edit-ink": "#292826",
  "swipe-delete-bg": "#FCEAE8",
  "swipe-delete-ink": "#C9372C",
  "danger-soft-hover": "rgba(201, 55, 44, 0.16)",
  "card-border": "rgba(41, 40, 38, 0.08)",
  "card-specular": "rgba(255, 255, 255, 0)",
  "segment-active": "#FFFFFF",
  "segment-shadow": "0 3px 8px rgba(41, 40, 38, 0.10), 0 1px 1px rgba(41, 40, 38, 0.04)",
  "skeleton-base": "rgba(41, 40, 38, 0.06)",
  "skeleton-shine": "rgba(41, 40, 38, 0.11)",
  "scrollbar-thumb": "rgba(41, 40, 38, 0.16)",
  "scrollbar-thumb-hover": "rgba(41, 40, 38, 0.3)",

  "shadow-e1": "0 1px 2px rgba(41, 40, 38, 0.04), 0 4px 16px rgba(41, 40, 38, 0.04)",
  "shadow-e2": "0 2px 6px rgba(41, 40, 38, 0.05), 0 12px 32px rgba(41, 40, 38, 0.08)",
  "shadow-e3": "0 24px 64px rgba(41, 40, 38, 0.14)",
};

type Tokens = Record<keyof typeof light, string>;

const dark: Tokens = {
  "bg-canvas": "#121211",
  "bg-grouped": "#1C1C1A",
  "bg-elevated": "#262624",
  "bg-elevated-2": "#302F2C",
  "bg-field": "#222220",
  "fill-subtle": "rgba(245, 244, 239, 0.07)",
  "fill-strong": "rgba(245, 244, 239, 0.12)",
  separator: "rgba(245, 244, 239, 0.10)",
  "border-strong": "rgba(245, 244, 239, 0.24)",
  "field-border": "rgba(245, 244, 239, 0.08)",
  scrim: "rgba(0, 0, 0, 0.5)",

  "ink-primary": "#F5F4EF",
  "ink-secondary": "#A8A69F",
  "ink-muted": "rgba(245, 244, 239, 0.55)",
  "ink-tertiary": "rgba(245, 244, 239, 0.42)",
  "ink-disabled": "rgba(245, 244, 239, 0.22)",
  "ink-on-accent": "#FFFFFF",

  accent: "#FF5AAB",
  "accent-fill": "#E0157F",
  "accent-fill-top": "#EB2989",
  "accent-ink": "#FF6FB5",
  "accent-soft": "rgba(255, 90, 171, 0.18)",
  "accent-fill-hover": "#C8106E",
  "accent-line": "#FF5AAB",
  "accent-tint": "rgba(255, 90, 171, 0.10)",
  "accent-tint-strong": "rgba(255, 90, 171, 0.16)",
  "accent-selected": "rgba(255, 90, 171, 0.10)",
  "accent-shadow": "0 0 0 0 transparent",

  solid: "#3A3936",
  "solid-hover": "#474643",

  positive: "#3DD17A",
  "positive-fill": "#2FB866",
  "positive-soft": "rgba(61, 209, 122, 0.16)",
  negative: "#FF6B5E",
  "negative-soft": "rgba(255, 107, 94, 0.16)",
  warning: "#FFB340",
  "warning-fill": "#FFB340",
  "warning-soft": "rgba(255, 179, 64, 0.16)",
  info: "#6AA6FF",
  "info-soft": "rgba(106, 166, 255, 0.18)",

  "cat-expense": "#6AA6FF",
  "cat-debt": "#FF6B5E",
  "cat-subscription": "#5FD0E3",
  "cat-supply": "#FFB340",
  "cat-receivable": "#B596FF",
  "cat-card": "#8FB0E8",
  indigo: "#8E8CFF",
  "indigo-soft": "rgba(142, 140, 255, 0.18)",
  "purple-soft": "rgba(181, 150, 255, 0.18)",
  "teal-soft": "rgba(95, 208, 227, 0.16)",
  yellow: "#FFD60A",

  "glass-bar": "rgba(30, 30, 28, 0.66)",
  "glass-sheet": "rgba(38, 38, 36, 0.84)",
  "picker-surface": "rgba(38, 38, 36, 0.97)",
  "glass-control": "rgba(255, 255, 255, 0.08)",
  "glass-border": "rgba(255, 255, 255, 0.12)",
  "glass-ring": "inset 0 0 0 0 transparent",
  "glass-highlight": "rgba(255, 255, 255, 0.12)",
  menu: "rgba(48, 47, 44, 0.97)",
  cell: "rgba(245, 244, 239, 0.05)",
  "cell-weekend": "rgba(245, 244, 239, 0.025)",

  "badge-income": "#2BA35C",
  "badge-expense": "#2C6BD6",
  "badge-debt": "#D93A2F",
  "badge-subscription": "#13879C",
  "badge-supply": "#D07A00",
  "badge-receivable": "#7A4FD1",
  "badge-card": "#4A6AA3",
  "action-edit": "#5C5B57",
  "action-delete": "#E5483C",
  "swipe-edit-bg": "#2A2926",
  "swipe-edit-ink": "#F5F4EF",
  "swipe-delete-bg": "#3A1E1C",
  "swipe-delete-ink": "#FF7B72",
  "danger-soft-hover": "rgba(255, 107, 94, 0.24)",
  "card-border": "rgba(255, 255, 255, 0.07)",
  "card-specular": "rgba(255, 255, 255, 0.07)",
  "segment-active": "#4A4945",
  "segment-shadow": "0 3px 8px rgba(0, 0, 0, 0.3)",
  "skeleton-base": "rgba(245, 244, 239, 0.06)",
  "skeleton-shine": "rgba(245, 244, 239, 0.12)",
  "scrollbar-thumb": "rgba(245, 244, 239, 0.18)",
  "scrollbar-thumb-hover": "rgba(245, 244, 239, 0.32)",

  "shadow-e1": "0 0 0 rgba(0, 0, 0, 0)",
  "shadow-e2": "0 12px 32px rgba(0, 0, 0, 0.45)",
  "shadow-e3": "0 24px 64px rgba(0, 0, 0, 0.6)",
};

export type TokenName = keyof typeof light;

export const tokens: Record<ThemeName, Tokens> = { light, dark };

export const v = (name: TokenName) => `var(--${name})`;

export const cssVariables = (name: ThemeName) =>
  Object.entries(tokens[name])
    .map(([key, value]) => `--${key}: ${value};`)
    .join("\n");

export const space = {
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  8: "32px",
  10: "40px",
  14: "56px",
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 32,
} as const;

export const springEasing =
  "linear(0, 0.087, 0.268, 0.464, 0.636, 0.771, 0.869, 0.933, 0.973, 0.996, 1.007, 1.011, 1.011, 1.009, 1.007, 1.005, 1.003, 1.002, 1.001, 1.001, 1)";
