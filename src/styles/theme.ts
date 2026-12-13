import { radii, space, tokens, v, type ThemeName } from "./tokens";

const serif = "'Young Serif', Georgia, 'Times New Roman', serif";
const display =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
const text =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif";

const build = (mode: ThemeName) => ({
  mode,

  raw: {
    canvas: tokens[mode]["bg-canvas"],
  },

  bg: {
    canvas: v("bg-canvas"),
    grouped: v("bg-grouped"),
    elevated: v("bg-elevated"),
    elevated2: v("bg-elevated-2"),
  },

  ink: {
    primary: v("ink-primary"),
    secondary: v("ink-secondary"),
    muted: v("ink-muted"),
    tertiary: v("ink-tertiary"),
    disabled: v("ink-disabled"),
    onAccent: v("ink-on-accent"),
  },

  accent: {
    base: v("accent"),
    fill: v("accent-fill"),
    ink: v("accent-ink"),
    soft: v("accent-soft"),
    gradient: `linear-gradient(180deg, ${v("accent-fill-top")} 0%, ${v("accent-fill")} 60%)`,
  },

  semantic: {
    positive: v("positive"),
    positiveFill: v("positive-fill"),
    positiveSoft: v("positive-soft"),
    negative: v("negative"),
    negativeSoft: v("negative-soft"),
    warning: v("warning"),
    warningFill: v("warning-fill"),
    warningSoft: v("warning-soft"),
    info: v("info"),
    infoSoft: v("info-soft"),
  },

  category: {
    expense: v("cat-expense"),
    debt: v("cat-debt"),
    subscription: v("cat-subscription"),
    supply: v("cat-supply"),
    receivable: v("cat-receivable"),
  },

  colors: {
    background: v("bg-canvas"),
    surface: v("bg-elevated"),
    surfaceLight: v("bg-grouped"),
    surfaceHighlight: v("fill-strong"),
    glass: v("glass-bar"),
    glassBorder: v("glass-border"),
    glassCard: v("glass-control"),
    glassStrong: v("glass-bar"),
    glassSheet: v("glass-sheet"),
    glassEdge: v("glass-border"),
    glassHighlight: v("glass-highlight"),
    menu: v("menu"),
    toast: v("glass-sheet"),
    cell: v("cell"),
    cellWeekend: v("cell-weekend"),
    field: v("fill-subtle"),
    fieldBorder: v("field-border"),
    fill: v("fill-subtle"),
    fillStrong: v("fill-strong"),

    border: v("separator"),
    borderLight: v("border-strong"),
    separator: v("separator"),

    primary: v("accent"),
    primaryHover: v("accent-ink"),
    primaryLight: v("accent-soft"),
    primaryGradient: `linear-gradient(180deg, ${v("accent-fill-top")} 0%, ${v("accent-fill")} 60%)`,

    secondary: v("solid"),
    secondaryHover: v("solid-hover"),

    danger: v("negative"),
    dangerLight: v("negative-soft"),

    warning: v("warning-fill"),
    warningLight: v("warning-soft"),

    success: v("positive-fill"),
    successText: v("positive"),
    successLight: v("positive-soft"),

    info: v("info"),
    infoLight: v("info-soft"),

    indigo: v("indigo"),
    indigoLight: v("indigo-soft"),
    purple: v("cat-debt"),
    purpleLight: v("purple-soft"),
    teal: v("cat-subscription"),
    tealLight: v("teal-soft"),
    mint: v("cat-subscription"),
    orange: v("warning-fill"),
    yellow: v("yellow"),

    text: {
      title: v("ink-primary"),
      body: v("ink-primary"),
      secondary: v("ink-secondary"),
      muted: v("ink-muted"),
      light: v("ink-on-accent"),
    },
  },

  fonts: {
    serif,
    display,
    text,
    title: display,
    body: text,
  },

  fontSizes: {
    xs: "0.75rem",
    sm: "0.875rem",
    md: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
    "4xl": "2.25rem",
  },

  fontWeights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },

  space,

  radii,

  radius: {
    xs: `${radii.xs}px`,
    sm: `${radii.sm}px`,
    md: `${radii.md}px`,
    lg: `${radii.lg}px`,
    xl: `${radii.xl}px`,
    full: "9999px",
  },

  shadows: {
    e1: v("shadow-e1"),
    e2: v("shadow-e2"),
    e3: v("shadow-e3"),
    card: v("shadow-e1"),
    glass: `${v("glass-ring")}, inset 0 1px 0 ${v("glass-highlight")}, ${v("shadow-e1")}`,
    float: v("shadow-e2"),
    button: v("accent-shadow"),
  },

  backdrop: "none",

  blur: {
    card: "blur(20px) saturate(160%)",
    bar: "blur(24px) saturate(180%)",
    sheet: "blur(40px) saturate(175%)",
    backdrop: "blur(6px) saturate(140%)",
  },

  motion: {
    spring: "var(--ease-spring)",
    tap: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    quick: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    exit: "cubic-bezier(0.4, 0, 1, 1)",
    bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    ease: "cubic-bezier(0.25, 0.1, 0.25, 1)",
    duration: {
      tap: "120ms",
      quick: "220ms",
      spring: "480ms",
      exit: "200ms",
    },
  },
});

export const lightTheme = build("light");
export const darkTheme: AppTheme = build("dark");
export const theme = lightTheme;

export type AppTheme = ReturnType<typeof build>;
