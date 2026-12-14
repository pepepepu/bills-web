import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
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
  overflow: hidden;
  ${glassSheet}
  border-bottom: none;
  border-radius: ${({ theme }) => theme.radius.xl} ${({ theme }) => theme.radius.xl} 0 0;
  --sheet-pad: 20px;
  --sheet-safe: env(safe-area-inset-bottom);
  display: flex;
  flex-direction: column;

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
    --sheet-pad: 24px;
    --sheet-safe: 0px;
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
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 32px;
  box-sizing: content-box;
  padding: var(--sheet-pad) var(--sheet-pad) 16px;

  h2 {
    ${typography.title2}
    font-size: 1.375rem;
    line-height: 1.2;
  }
`;

const Body = styled.div<{ $footer: boolean }>`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 4px var(--sheet-pad)
    ${({ $footer }) => ($footer ? "var(--sheet-pad)" : "calc(var(--sheet-pad) + var(--sheet-safe))")};
`;

const Footer = styled.div<{ $divided: boolean }>`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 16px var(--sheet-pad) calc(var(--sheet-pad) + var(--sheet-safe));
  border-top: 1px solid
    ${({ $divided, theme }) => ($divided ? theme.colors.separator : "transparent")};
  transition: border-color 0.2s ease;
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
  /** Ações fixas na base (Salvar, Excluir...). */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Bottom sheet no celular, modal centralizado no desktop: título e ações fixos, corpo rolável. */
const Sheet = ({ title, onClose, closing = false, footer, children }: SheetProps) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const measure = () => setOverflowing(body.scrollHeight > body.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    Array.from(body.children).forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  });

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
        <Body ref={bodyRef} $footer={!!footer}>
          {children}
        </Body>
        {footer && <Footer $divided={overflowing}>{footer}</Footer>}
      </Panel>
    </Backdrop>,
    document.body,
  );
};

export default Sheet;
