import { useEffect, useLayoutEffect, useRef } from "react";
import styled, { css } from "styled-components";
import { getBank, type BankSlug } from "../config/banks";
import { formatBRL } from "../utils/format";

interface CreditCard3DProps {
  bank: BankSlug;
  limit: number;
  availableLimit: number;
  usedLimit?: number;
  overLimit?: number;
  closingDay?: number | null;
  dueDay?: number | null;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const RADIUS = 20;

const Stage = styled.div<{ $selected: boolean; $clickable: boolean }>`
  container-type: inline-size;
  position: relative;
  width: 100%;
  border-radius: ${RADIUS}px;
  cursor: ${({ $clickable }) => ($clickable ? "pointer" : "default")};
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 260ms ${EASE};

  ${({ $selected, theme }) =>
    $selected &&
    css`
      box-shadow:
        0 0 0 3px ${theme.bg.canvas},
        0 0 0 5px ${theme.accent.base};
    `}

  &:focus-visible {
    outline: none;
    box-shadow:
      0 0 0 3px ${({ theme }) => theme.bg.canvas},
      0 0 0 5px ${({ theme }) => theme.accent.base};
  }
`;

const Surface = styled.div<{ $clickable: boolean }>`
  position: relative;
  width: 100%;
  aspect-ratio: 1.586 / 1;
  border-radius: ${RADIUS}px;
  overflow: hidden;
  isolation: isolate;
  clip-path: inset(0 round ${RADIUS}px);
  transition:
    background-color 260ms ${EASE},
    color 260ms ${EASE},
    transform 160ms ${EASE};

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    border: 1px solid
      ${({ theme }) =>
        theme.mode === "dark" ? "rgba(255, 255, 255, 0.10)" : "rgba(0, 0, 0, 0.08)"};
    pointer-events: none;
  }

  ${({ $clickable }) =>
    $clickable &&
    css`
      &:active {
        transform: scale(0.985);
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:active {
      transform: none;
    }
  }
`;

const Content = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: 6.5cqw 7cqw 6cqw;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
  user-select: none;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3cqw;
`;

const BankName = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 2cqw;
  min-width: 0;
  font-family: ${({ theme }) => theme.fonts.serif};
  font-size: clamp(0.95rem, 6.2cqw, 1.45rem);
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  i {
    width: 2.2cqw;
    height: 2.2cqw;
    min-width: 6px;
    min-height: 6px;
    border-radius: 9999px;
    flex-shrink: 0;
  }
`;

const Middle = styled.div`
  display: flex;
  align-items: center;
  gap: 5cqw;
`;

const Usage = styled.div<{ $muted: string }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.4cqw;
  min-width: 0;

  span {
    font-size: clamp(0.62rem, 3cqw, 0.75rem);
    font-weight: 500;
    color: ${({ $muted }) => $muted};
    white-space: nowrap;
    transition: color 260ms ${EASE};
  }
`;

const Track = styled.div`
  position: relative;
  height: max(3px, 1cqw);
  border-radius: 9999px;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: currentColor;
    opacity: 0.22;
  }
`;

const Fill = styled.div`
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 9999px;
  transition:
    width 600ms ${EASE},
    background-color 260ms ${EASE};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Bottom = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 4cqw;
`;

const Available = styled.div<{ $muted: string }>`
  display: flex;
  flex-direction: column;
  gap: 0.8cqw;
  min-width: 0;

  small,
  em {
    font-size: clamp(0.62rem, 3cqw, 0.78rem);
    font-weight: 500;
    font-style: normal;
    color: ${({ $muted }) => $muted};
    white-space: nowrap;
    transition: color 260ms ${EASE};
  }

  strong {
    font-size: clamp(1.05rem, 7cqw, 1.7rem);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.05;
    white-space: nowrap;
  }
`;

const Days = styled.div<{ $muted: string }>`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.6cqw;
  font-size: clamp(0.62rem, 3.1cqw, 0.8rem);
  font-weight: 500;
  white-space: nowrap;

  span:first-child {
    color: ${({ $muted }) => $muted};
    transition: color 260ms ${EASE};
  }
`;

const Chip = ({ detail }: { detail?: string }) => (
  <svg
    viewBox="0 0 48 36"
    style={{ width: "15cqw", minWidth: 34, flexShrink: 0 }}
    fill="none"
    aria-hidden
  >
    <rect
      x="0.75"
      y="0.75"
      width="46.5"
      height="34.5"
      rx="7"
      fill={detail ?? "currentColor"}
      fillOpacity={detail ? 0.9 : 0.16}
      stroke="currentColor"
      strokeOpacity="0.55"
      strokeWidth="1.5"
    />
    <g stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round">
      <path d="M1 12.5h12.5a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4H1" />
      <path d="M47 12.5H34.5a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4H47" />
      <path d="M17.5 1v11.5M30.5 1v11.5M17.5 23.5V35M30.5 23.5V35" />
    </g>
  </svg>
);

const Contactless = () => (
  <svg
    viewBox="0 0 24 24"
    style={{ width: "7cqw", minWidth: 18, flexShrink: 0 }}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M8.5 9.2a4.5 4.5 0 0 1 0 5.6" />
    <path d="M11.8 7a8 8 0 0 1 0 10" />
    <path d="M15.1 4.8a11.6 11.6 0 0 1 0 14.4" />
  </svg>
);

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CreditCard3D = ({
  bank,
  limit,
  availableLimit,
  usedLimit,
  overLimit = 0,
  closingDay,
  dueDay,
  selected = false,
  onSelect,
  className,
}: CreditCard3DProps) => {
  const info = getBank(bank);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(bank);

  const used = usedLimit ?? Math.max(0, limit - availableLimit);
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : used > 0 ? 100 : 0;
  const alert = overLimit > 0;
  const clickable = !!onSelect;

  useLayoutEffect(() => {
    const el = surfaceRef.current;
    if (!el || reducedMotion() || !el.animate) return undefined;
    const animation = el.animate(
      [
        { opacity: 0, transform: "translateY(8px) scale(0.985)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      { duration: 420, easing: EASE },
    );
    return () => animation.cancel();
  }, []);

  useEffect(() => {
    if (previous.current === bank) return undefined;
    previous.current = bank;
    const el = surfaceRef.current;
    const name = nameRef.current;
    if (!el || !name || reducedMotion() || !el.animate) return undefined;
    const pulse = el.animate(
      [{ transform: "scale(0.975)" }, { transform: "scale(1)" }],
      { duration: 320, easing: EASE },
    );
    const slide = name.animate(
      [
        { opacity: 0, transform: "translateY(35%)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 260, easing: EASE },
    );
    return () => {
      pulse.cancel();
      slide.cancel();
    };
  }, [bank]);

  return (
    <Stage
      className={className}
      $selected={selected}
      $clickable={clickable}
      role={clickable ? "button" : "img"}
      tabIndex={clickable ? 0 : undefined}
      aria-pressed={clickable ? selected : undefined}
      aria-label={`Cartão ${info.name}, limite disponível ${formatBRL(availableLimit)} de ${formatBRL(limit)}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (!onSelect) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <Surface
        ref={surfaceRef}
        $clickable={clickable}
        style={{ backgroundColor: info.background, color: info.foreground }}
      >
        <Content>
          <Top>
            <BankName ref={nameRef}>
              {info.detailColor && <i style={{ background: info.detailColor }} />}
              {info.name}
            </BankName>
            <Contactless />
          </Top>
          <Middle>
            <Chip detail={info.detailColor} />
            <Usage $muted={info.mutedForeground}>
              <Track>
                <Fill
                  style={{
                    width: `${pct}%`,
                    backgroundColor: info.detailColor ?? "currentColor",
                  }}
                />
              </Track>
              <span>
                {alert
                  ? `${formatBRL(overLimit)} acima do limite`
                  : `${Math.round(pct)}% do limite usado`}
              </span>
            </Usage>
          </Middle>
          <Bottom>
            <Available $muted={info.mutedForeground}>
              <small>Limite disponível</small>
              <strong>{formatBRL(availableLimit)}</strong>
              <em>de {formatBRL(limit)}</em>
            </Available>
            <Days $muted={info.mutedForeground}>
              <span>Fecha dia {closingDay || "–"}</span>
              <span>Vence dia {dueDay || "–"}</span>
            </Days>
          </Bottom>
        </Content>
      </Surface>
    </Stage>
  );
};

export default CreditCard3D;
