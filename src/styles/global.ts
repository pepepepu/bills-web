import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
  :root {
    color-scheme: ${({ theme }) => theme.mode};
  }

  html, body, #root {
    height: 100dvh;
    overflow: hidden;
  }

  body {
    background-color: ${({ theme }) => theme.colors.background};
    /* manchas de cor suaves atrás do vidro (o blur precisa de algo atrás) */
    background-image: ${({ theme }) => theme.backdrop};
    background-attachment: fixed;
    color: ${({ theme }) => theme.colors.text.body};
    font-family: ${({ theme }) => theme.fonts.body};
    font-size: ${({ theme }) => theme.fontSizes.md};
    letter-spacing: -0.01em;
    -webkit-tap-highlight-color: transparent;
    -webkit-font-smoothing: antialiased;
  }

  /* Telas públicas (Hero, Login, Cadastro) rolam dentro do #root */
  #root {
    overflow-y: auto;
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

  /* Ícones nunca encolhem dentro de flex */
  svg {
    flex-shrink: 0;
  }

  button {
    -webkit-tap-highlight-color: transparent;
  }

  ::selection {
    background: ${({ theme }) => theme.colors.primaryLight};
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
