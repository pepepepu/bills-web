import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import gsap from "gsap";
import { getBank, type BankSlug, type ChipTone } from "../config/banks";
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

const layerIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const Stage = styled.div`
  container-type: inline-size;
  width: 100%;
  perspective: 1100px;
  -webkit-tap-highlight-color: transparent;
`;

const Tilt = styled.div<{ $selected: boolean; $clickable: boolean }>`
  position: relative;
  width: 100%;
  aspect-ratio: 1.586 / 1;
  border-radius: 20px;
  transform-style: preserve-3d;
  will-change: transform;
  cursor: ${({ $clickable }) => ($clickable ? "pointer" : "default")};
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.12),
    0 12px 24px -8px rgba(0, 0, 0, 0.28),
    0 28px 48px -20px rgba(0, 0, 0, 0.35);
  transition: box-shadow 0.3s ease;

  ${({ $selected, theme }) =>
    $selected &&
    css`
      box-shadow:
        0 0 0 3px ${theme.bg.canvas},
        0 0 0 5px ${theme.accent.base},
        0 12px 24px -8px rgba(0, 0, 0, 0.28),
        0 28px 48px -20px rgba(0, 0, 0, 0.35);
    `}

  &:focus-visible {
    outline: none;
    box-shadow:
      0 0 0 3px ${({ theme }) => theme.bg.canvas},
      0 0 0 5px ${({ theme }) => theme.accent.base};
  }
`;

const Face = styled.div`
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  isolation: isolate;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
  transform: translateZ(0);
`;

const Layer = styled.div<{ $animate: boolean }>`
  position: absolute;
  inset: 0;
  z-index: -2;
  ${({ $animate }) =>
    $animate &&
    css`
      animation: ${layerIn} 600ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Texture = styled.div`
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    radial-gradient(120% 90% at 100% 0%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 55%),
    radial-gradient(90% 80% at 0% 100%, rgba(0, 0, 0, 0.22) 0%, rgba(0, 0, 0, 0) 60%);
  pointer-events: none;
`;

const Sheen = styled.div`
  --sx: 50;
  --sy: 30;
  --so: 0.35;
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background: radial-gradient(
    60% 70% at calc(var(--sx) * 1%) calc(var(--sy) * 1%),
    rgba(255, 255, 255, 0.55) 0%,
    rgba(255, 255, 255, 0.12) 35%,
    rgba(255, 255, 255, 0) 70%
  );
  mix-blend-mode: soft-light;
  opacity: var(--so);
`;

const Content = styled.div<{ $ink: string }>`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: 6.5cqw 7cqw 6cqw;
  color: ${({ $ink }) => $ink};
  transition: color 450ms ease;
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

const Usage = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.4cqw;
  min-width: 0;

  span {
    font-size: clamp(0.62rem, 3cqw, 0.75rem);
    font-weight: 500;
    opacity: 0.82;
    white-space: nowrap;
  }
`;

const TrackBase = styled.div`
  position: absolute;
  inset: 0;
  border-radius: inherit;
  opacity: 0.25;
  background: currentColor;
`;

const TrackWrap = styled.div`
  position: relative;
  height: max(3px, 1cqw);
`;

const TrackFill = styled.div<{ $alert: boolean }>`
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 9999px;
  background: ${({ $alert }) => ($alert ? "#FF6B5E" : "currentColor")};
  transition: width 600ms cubic-bezier(0.2, 0.8, 0.2, 1);
`;

const Bottom = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 4cqw;
`;

const Available = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.8cqw;
  min-width: 0;

  small {
    font-size: clamp(0.62rem, 3cqw, 0.78rem);
    font-weight: 500;
    opacity: 0.82;
  }

  strong {
    font-size: clamp(1.05rem, 7cqw, 1.7rem);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.05;
    white-space: nowrap;
  }

  em {
    font-style: normal;
    font-size: clamp(0.62rem, 3cqw, 0.78rem);
    opacity: 0.72;
    white-space: nowrap;
  }
`;

const Days = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.6cqw;
  font-size: clamp(0.62rem, 3.1cqw, 0.8rem);
  font-weight: 500;
  white-space: nowrap;

  span:first-child {
    opacity: 0.78;
  }
`;

const chipColors: Record<ChipTone, [string, string, string]> = {
  gold: ["#F6E3A1", "#D4AE5A", "#A8823A"],
  silver: ["#F2F2F2", "#C9CBCF", "#8E9196"],
  graphite: ["#8A8A8E", "#5C5C60", "#36363A"],
};

const Chip = ({ tone }: { tone: ChipTone }) => {
  const [a, b, c] = chipColors[tone];
  const id = `chip-${tone}`;
  return (
    <svg
      viewBox="0 0 48 36"
      style={{ width: "15cqw", minWidth: 34, flexShrink: 0 }}
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={a} />
          <stop offset="55%" stopColor={b} />
          <stop offset="100%" stopColor={c} />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="47" height="35" rx="7" fill={`url(#${id})`} />
      <g fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="1">
        <path d="M0.5 12.5h13a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4h-13" />
        <path d="M47.5 12.5h-13a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4h13" />
        <path d="M17.5 0.5v12M30.5 0.5v12M17.5 23.5v12M30.5 23.5v12" />
      </g>
      <rect x="0.5" y="0.5" width="47" height="35" rx="7" fill="none" stroke="rgba(255,255,255,0.35)" />
    </svg>
  );
};

const Contactless = () => (
  <svg
    viewBox="0 0 24 24"
    style={{ width: "7cqw", minWidth: 18, flexShrink: 0, opacity: 0.9 }}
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

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const hasFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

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
  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(bank);
  const baseInfo = getBank(base);

  const used = usedLimit ?? Math.max(0, limit - availableLimit);
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : used > 0 ? 100 : 0;
  const alert = overLimit > 0;

  useLayoutEffect(() => {
    const el = tiltRef.current;
    if (!el || prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 18, rotateX: 14, scale: 0.97 },
      {
        opacity: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        duration: 0.8,
        ease: "expo.out",
        clearProps: "opacity",
      },
    );
    return () => {
      tween.kill();
    };
  }, []);

  useEffect(() => {
    if (bank === base) return undefined;
    const el = tiltRef.current;
    if (el && !prefersReducedMotion()) {
      gsap
        .timeline()
        .to(el, { rotateY: -14, scale: 0.985, duration: 0.22, ease: "power2.out" })
        .to(el, { rotateY: 0, scale: 1, duration: 0.7, ease: "elastic.out(1, 0.55)" });
    }
    const timer = window.setTimeout(() => setBase(bank), 620);
    return () => window.clearTimeout(timer);
  }, [bank, base]);

  useEffect(() => {
    const el = tiltRef.current;
    const sheen = sheenRef.current;
    if (!el || !sheen || prefersReducedMotion()) return undefined;

    if (hasFinePointer()) {
      const rotX = gsap.quickTo(el, "rotateX", { duration: 0.6, ease: "power3.out" });
      const rotY = gsap.quickTo(el, "rotateY", { duration: 0.6, ease: "power3.out" });
      const sx = gsap.quickTo(sheen, "--sx", { duration: 0.5, ease: "power3.out" });
      const sy = gsap.quickTo(sheen, "--sy", { duration: 0.5, ease: "power3.out" });
      const so = gsap.quickTo(sheen, "--so", { duration: 0.4, ease: "power2.out" });

      const onMove = (e: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        rotY((x - 0.5) * 16);
        rotX((0.5 - y) * 12);
        sx(x * 100);
        sy(y * 100);
        so(0.85);
      };
      const onLeave = () => {
        rotX(0);
        rotY(0);
        sx(50);
        sy(30);
        so(0.35);
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      };
    }

    const onDown = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      gsap.to(el, {
        rotateY: (x - 0.5) * 10,
        rotateX: (0.5 - y) * 8,
        scale: 0.97,
        duration: 0.25,
        ease: "power2.out",
      });
      gsap.to(sheen, {
        "--sx": x * 100,
        "--sy": y * 100,
        "--so": 0.9,
        duration: 0.25,
      });
    };
    const onUp = () => {
      gsap.to(el, {
        rotateY: 0,
        rotateX: 0,
        scale: 1,
        duration: 0.9,
        ease: "elastic.out(1, 0.5)",
      });
      gsap.to(sheen, { "--sx": 50, "--sy": 30, "--so": 0.35, duration: 0.6 });
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerleave", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onUp);
    };
  }, []);

  const clickable = !!onSelect;

  return (
    <Stage className={className}>
      <Tilt
        ref={tiltRef}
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
        <Face>
          <Layer $animate={false} style={{ background: baseInfo.gradient }} />
          {base !== bank && (
            <Layer key={bank} $animate style={{ background: info.gradient }} />
          )}
          <Texture />
          <Sheen ref={sheenRef} />
          <Content $ink={info.textColor}>
            <Top>
              <BankName>
                {info.detailColor && <i style={{ background: info.detailColor }} />}
                {info.name}
              </BankName>
              <Contactless />
            </Top>
            <Middle>
              <Chip tone={info.chipTone} />
              <Usage>
                <TrackWrap>
                  <TrackBase />
                  <TrackFill $alert={alert} style={{ width: `${pct}%` }} />
                </TrackWrap>
                <span>
                  {alert
                    ? `${formatBRL(overLimit)} acima do limite`
                    : `${Math.round(pct)}% do limite usado`}
                </span>
              </Usage>
            </Middle>
            <Bottom>
              <Available>
                <small>Limite disponível</small>
                <strong>{formatBRL(availableLimit)}</strong>
                <em>de {formatBRL(limit)}</em>
              </Available>
              <Days>
                <span>Fecha dia {closingDay || "–"}</span>
                <span>Vence dia {dueDay || "–"}</span>
              </Days>
            </Bottom>
          </Content>
        </Face>
      </Tilt>
    </Stage>
  );
};

export default CreditCard3D;
