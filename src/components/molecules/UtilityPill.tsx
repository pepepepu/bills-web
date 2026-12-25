import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { Eye, EyeSlash, GearSix, Question } from "@phosphor-icons/react";
import ThemeToggle from "./ThemeToggle";
import HelpSheet from "./HelpSheet";
import Onboarding from "./onboarding/Onboarding";
import { media } from "../../styles/medias";
import { useHideValues } from "../../hooks/useHideValues";
import { SHEET_EXIT_MS, useSheetState } from "../../hooks/useSheetState";

const PAD = 2.5;
const BORDER = 0.5;

const utilityOuter = (size: number) => size + PAD * 2 + BORDER * 2;

const Group = styled.div<{ $size: number }>`
  box-sizing: border-box;
  height: ${({ $size }) => utilityOuter($size)}px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: ${PAD}px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fill};
  border: ${BORDER}px solid var(--glass-border);
  flex-shrink: 0;

  ${media.tabletAndDown} {
    height: 45px;
    padding: 0;
    gap: 0;
  }
`;

const touchSize = css`
  ${media.tabletAndDown} {
    width: clamp(36px, 10.5vw, 44px);
    height: 44px;
  }
`;

const Slot = styled.button<{ $size: number }>`
  position: relative;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 9999px;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  color: ${({ theme }) => theme.ink.secondary};
  background: transparent;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  ${touchSize}

  svg {
    font-size: ${({ $size }) => Math.round($size * 0.5)}px;
    transition: transform 0.6s ${({ theme }) => theme.motion.spring};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.fillStrong};
    color: ${({ theme }) => theme.ink.primary};
  }

  &:active {
    transform: scale(0.9);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 1px;
  }

  &[data-spin]:hover svg {
    transform: rotate(90deg);
  }

  &[aria-current="page"] {
    color: ${({ theme }) => theme.accent.ink};
    background: ${({ theme }) => theme.accent.soft};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background-color 0.2s ease, color 0.2s ease;

    svg {
      transition: none;
    }

    &:active {
      transform: none;
    }

    &[data-spin]:hover svg {
      transform: none;
    }
  }
`;

const Theme = styled(ThemeToggle)<{ $size: number }>`
  && {
    width: ${({ $size }) => $size}px;
    height: ${({ $size }) => $size}px;
    background: transparent;
    font-size: ${({ $size }) => Math.round($size * 0.5)}px;
    ${touchSize}
  }

  &&:hover {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  &&:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 1px;
  }
`;

interface UtilityPillProps {
  size?: number;
  className?: string;
}

const UtilityPill = ({ size = 36, className }: UtilityPillProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [help, setHelp, helpClosing] = useSheetState<true>();
  const [replay, setReplay] = useState(false);
  const { hidden, toggle } = useHideValues();
  const onSettings = pathname.startsWith("/configuracoes");

  const openReplay = () => {
    setHelp(null);
    window.setTimeout(() => setReplay(true), SHEET_EXIT_MS);
  };

  return (
    <>
      <Group $size={size} className={className} role="group" aria-label="Atalhos">
        <Slot
          type="button"
          $size={size}
          aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
          title={hidden ? "Mostrar valores" : "Ocultar valores"}
          aria-pressed={hidden}
          onClick={toggle}
        >
          {hidden ? <EyeSlash weight="fill" /> : <Eye weight="fill" />}
        </Slot>
        <Theme $size={size} />
        <Slot
          type="button"
          $size={size}
          aria-label="Ajuda"
          title="Ajuda"
          aria-haspopup="dialog"
          onClick={() => setHelp(true)}
        >
          <Question weight="fill" />
        </Slot>
        <Slot
          type="button"
          $size={size}
          data-spin
          aria-label="Configurações"
          title="Configurações"
          aria-current={onSettings ? "page" : undefined}
          onClick={() => navigate("/configuracoes")}
        >
          <GearSix weight="fill" />
        </Slot>
      </Group>
      {help && (
        <HelpSheet
          closing={helpClosing}
          onClose={() => setHelp(null)}
          onReplay={openReplay}
        />
      )}
      {replay && <Onboarding mode="replay" onDone={() => setReplay(false)} />}
    </>
  );
};

export default UtilityPill;
