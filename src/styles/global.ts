import { createGlobalStyle } from "styled-components";
import { media } from "./medias";
import { cssVariables, springEasing } from "./tokens";

export const GlobalStyle = createGlobalStyle`
  :root,
  :root[data-theme="light"] {
    ${cssVariables("light")}
    color-scheme: light;
  }

  :root[data-theme="dark"] {
    ${cssVariables("dark")}
    color-scheme: dark;
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme]) {
      ${cssVariables("dark")}
      color-scheme: dark;
    }
  }

  :root {
    --ease-spring: cubic-bezier(0.32, 0.72, 0, 1);
    --content-max-width: 560px;

    ${media.tabletAndUp} {
      --content-max-width: 1120px;
    }
  }

  @supports (transition-timing-function: linear(0, 1)) {
    :root {
      --ease-spring: ${springEasing};
    }
  }

  html, body, #root {
    height: 100dvh;
    overflow: hidden;
  }

  body {
    background-color: ${({ theme }) => theme.bg.canvas};
    color: ${({ theme }) => theme.colors.text.body};
    font-family: ${({ theme }) => theme.fonts.body};
    font-size: ${({ theme }) => theme.fontSizes.md};
    letter-spacing: -0.01em;
    font-variant-numeric: tabular-nums;
    -webkit-tap-highlight-color: transparent;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }

  /* Autofill do Chrome/Safari/Edge: sem o fundo branco/amarelo forçado. */
  input:-webkit-autofill,
  input:-webkit-autofill:hover,
  input:-webkit-autofill:focus,
  input:-webkit-autofill:active {
    -webkit-box-shadow: 0 0 0 1000px transparent inset;
    -webkit-text-fill-color: ${({ theme }) => theme.colors.text.body};
    caret-color: ${({ theme }) => theme.colors.text.body};
    transition: background-color 99999s ease-in-out 0s;
  }

  /* Telas públicas (Hero, Login, Cadastro) rolam dentro do #root */
  #root {
    overflow-y: auto;
  }

  ${media.desktop} {
    #root:has(main) {
      overflow: hidden;
    }
  }

  h1, h2, h3, h4, h5, h6 {
    color: ${({ theme }) => theme.colors.text.title};
    font-family: ${({ theme }) => theme.fonts.title};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    letter-spacing: -0.02em;
  }

  button, input, textarea, select {
    font-family: ${({ theme }) => theme.fonts.body};
  }

  /* Texto sempre legível nos campos, inclusive com autofill e modo escuro do SO */
  input, textarea, select {
    color: ${({ theme }) => theme.colors.text.body};
    -webkit-text-fill-color: ${({ theme }) => theme.colors.text.body};
    caret-color: ${({ theme }) => theme.colors.primary};
  }

  input::placeholder, textarea::placeholder {
    color: ${({ theme }) => theme.colors.text.muted};
    -webkit-text-fill-color: ${({ theme }) => theme.colors.text.muted};
  }

  input:-webkit-autofill {
    -webkit-box-shadow: 0 0 0 1000px ${({ theme }) => theme.colors.surface} inset;
  }

  @supports not selector(::-webkit-scrollbar) {
    * {
      scrollbar-width: thin;
      scrollbar-color: var(--scrollbar-thumb) transparent;
    }
  }

  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
    background: transparent;
  }

  ::-webkit-scrollbar-track,
  ::-webkit-scrollbar-corner {
    background: transparent;
  }

  ::-webkit-scrollbar-button {
    display: none;
  }

  ::-webkit-scrollbar-thumb {
    background-color: var(--scrollbar-thumb);
    background-clip: content-box;
    border: 1px solid transparent;
    border-radius: 9999px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background-color: var(--scrollbar-thumb-hover);
  }

  /* Ícones nunca encolhem dentro de flex */
  svg {
    flex-shrink: 0;
  }

  button {
    -webkit-tap-highlight-color: transparent;
  }

  ::selection {
    background: ${({ theme }) => theme.accent.soft};
  }

  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.base};
    outline-offset: 2px;
  }

  /* Troca de tema sem View Transitions: cores mudam suavemente */
  html.theme-fade *,
  html.theme-fade *::before,
  html.theme-fade *::after {
    transition:
      background-color 0.45s ease,
      border-color 0.45s ease,
      color 0.45s ease,
      fill 0.45s ease,
      box-shadow 0.45s ease !important;
  }

  /* Troca de tema com View Transitions: círculo que cresce do clique */
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;
