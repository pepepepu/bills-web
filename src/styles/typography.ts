import { css } from "styled-components";

export const numeric = css`
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
`;

const serif = css`
  font-family: ${({ theme }) => theme.fonts.serif};
  font-weight: 400;
  font-synthesis: none;
`;

export const typography = {
  display: css`
    ${serif}
    font-size: clamp(1.75rem, 1rem + 6vw, 2.75rem);
    line-height: 1.05;
    letter-spacing: -0.02em;
    white-space: nowrap;
  `,
  title1: css`
    ${serif}
    font-size: clamp(1.75rem, 1.4rem + 1.6vw, 2rem);
    line-height: 1.12;
    letter-spacing: -0.015em;
  `,
  title2: css`
    ${serif}
    font-size: 1.5rem;
    line-height: 1.17;
    letter-spacing: -0.01em;
  `,
  headline: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 1.0625rem;
    line-height: 1.3;
    font-weight: 600;
    letter-spacing: -0.01em;
  `,
  body: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 1.0625rem;
    line-height: 1.3;
    font-weight: 400;
    letter-spacing: -0.01em;
  `,
  callout: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 1rem;
    line-height: 1.31;
    font-weight: 500;
    letter-spacing: -0.005em;
  `,
  subhead: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 0.9375rem;
    line-height: 1.33;
    font-weight: 400;
  `,
  footnote: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 0.8125rem;
    line-height: 1.38;
    font-weight: 400;
  `,
  caption: css`
    font-family: ${({ theme }) => theme.fonts.text};
    font-size: 0.75rem;
    line-height: 1.33;
    font-weight: 500;
    letter-spacing: 0.01em;
  `,
};
