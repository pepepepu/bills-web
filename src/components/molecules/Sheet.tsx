import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import styled, { css } from "styled-components";
import { X } from "@phosphor-icons/react";
import { media } from "../../styles/medias";
import {
  fadeIn,
  fadeOut,
  modalIn,
  modalOut,
  sheetIn,
  sheetOut,
} from "../../styles/animations";
import { IconButton } from "./ui";
import { squircle } from "../../styles/squircle";
import { glassSheet } from "../../styles/glass";
import { typography } from "../../styles/typography";

const Backdrop = styled.div<{ $closing: boolean }>`
  position: fixed;
  inset: 0;
  background: var(--scrim);
  backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 60;
  animation: ${({ $closing, theme }) =>
      $closing
        ? css`
            ${fadeOut} ${theme.motion.duration.exit} ${theme.motion.exit} both
          `
        : css`
            ${fadeIn} ${theme.motion.duration.spring} ${theme.motion.quick} both
          `};

  ${media.tabletAndUp} {
    align-items: center;
  }
`;

const Panel = styled.div<{ $closing: boolean }>`
  position: relative;
  width: 100%;
  max-width: 520px;
  max-height: 92dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  ${glassSheet}
  border-bottom: none;
  border-radius: ${({ theme }) => theme.radius.xl} ${({ theme }) => theme.radius.xl} 0 0;
  padding: 20px 20px calc(20px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 1rem;

  ${({ $closing, theme }) =>
    $closing
      ? css`
          animation: ${sheetOut} ${theme.motion.duration.exit} ${theme.motion.exit} both;
        `
      : css`
          animation: ${sheetIn} ${theme.motion.duration.spring} ${theme.motion.spring} both;
        `}

  ${media.tabletAndUp} {
    ${squircle(32)}
    border-bottom: 0.5px solid var(--glass-border);
    padding: 24px;
    ${({ $closing, theme }) =>
      $closing
        ? css`
            animation: ${modalOut} ${theme.motion.duration.exit} ${theme.motion.exit} both;
          `
        : css`
            animation: ${modalIn} ${theme.motion.duration.spring} ${theme.motion.spring} both;
          `}
  }
`;

const Grabber = styled.div`
  width: 36px;
  height: 5px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fillStrong};
  position: absolute;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);

  ${media.tabletAndUp} {
    display: none;
  }
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 32px;
  margin-bottom: 4px;

  h2 {
    ${typography.title2}
    font-size: 1.375rem;
    line-height: 1.2;
  }
`;

const Close = styled(IconButton)`
  width: 32px;
  height: 32px;

  svg {
    font-size: 1rem;
  }
`;

interface SheetProps {
  title: string;
  onClose: () => void;
  closing?: boolean;
  children: React.ReactNode;
}

/** Bottom sheet no celular, modal centralizado no desktop. */
const Sheet = ({ title, onClose, closing = false, children }: SheetProps) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <Backdrop $closing={closing} onClick={onClose}>
      <Panel
        $closing={closing}
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <Grabber />
        <Head>
          <h2>{title}</h2>
          <Close type="button" onClick={onClose} aria-label="Fechar">
            <X weight="bold" />
          </Close>
        </Head>
        {children}
      </Panel>
    </Backdrop>,
    document.body,
  );
};

export default Sheet;
