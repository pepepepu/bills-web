import { css } from "styled-components";

const glassSurface = (background: string, blur: string, shadow: string) => css`
  background: ${background};
  backdrop-filter: ${blur};
  -webkit-backdrop-filter: ${blur};
  border: 0.5px solid var(--glass-border);
  box-shadow:
    var(--glass-ring),
    inset 0 1px 0 var(--glass-highlight),
    ${shadow};

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    background: var(--bg-elevated);
  }
`;

export const glassBar = css`
  ${({ theme }) => glassSurface("var(--glass-bar)", theme.blur.bar, "var(--shadow-e2)")}
`;

export const glassSheet = css`
  ${({ theme }) => glassSurface("var(--glass-sheet)", theme.blur.sheet, "var(--shadow-e3)")}
`;

export const glassControl = css`
  ${({ theme }) => glassSurface("var(--glass-control)", theme.blur.card, "var(--shadow-e1)")}
`;

export const glass = glassControl;

export const glassStrong = glassBar;
