import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { typography } from "../../styles/typography";

export const PICKER_Z = 80;

const EASE = [0.22, 1, 0.36, 1] as const;

const Scrim = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: ${PICKER_Z};
  background: var(--scrim);
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
`;

const Catcher = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${PICKER_Z};
`;

const BottomPanel = styled(motion.div)`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: ${PICKER_Z + 1};
  display: flex;
  flex-direction: column;
  max-height: 70dvh;
  padding-bottom: env(safe-area-inset-bottom);
  background: ${({ theme }) => theme.bg.elevated};
  border-top: 0.5px solid ${({ theme }) => theme.colors.separator};
  border-radius: 24px 24px 0 0;
  outline: none;
  will-change: transform;
`;

const Handle = styled.span`
  flex-shrink: 0;
  align-self: center;
  width: 36px;
  height: 5px;
  margin: 8px 0 4px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fillStrong};
`;

const Title = styled.h2`
  ${typography.headline}
  flex-shrink: 0;
  padding: 10px 20px 12px;
  color: ${({ theme }) => theme.ink.primary};
`;

const Popover = styled(motion.div)`
  position: fixed;
  z-index: ${PICKER_Z + 1};
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: ${({ theme }) => theme.bg.elevated};
  border: 0.5px solid ${({ theme }) => theme.colors.borderLight};
  border-radius: 16px;
  box-shadow: ${({ theme }) => theme.shadows.e2};
  outline: none;
  will-change: transform, opacity;
`;

interface Placement {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  up: boolean;
}

const GAP = 6;
const MARGIN = 12;

const usePlacement = (
  active: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  minWidth: number,
  height: number,
) => {
  const [placement, setPlacement] = useState<Placement | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!active || !anchor) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(Math.max(r.width, minWidth), vw - MARGIN * 2);
      const left = Math.min(Math.max(MARGIN, r.left), vw - MARGIN - width);
      const below = vh - r.bottom - GAP - MARGIN;
      const above = r.top - GAP - MARGIN;
      const up = below < Math.min(height, 280) && above > below;
      const maxHeight = Math.max(160, Math.min(height, up ? above : below));
      setPlacement(
        up
          ? { bottom: vh - r.top + GAP, left, width, maxHeight, up }
          : { top: r.bottom + GAP, left, width, maxHeight, up },
      );
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [active, anchorRef, minWidth, height]);

  return placement;
};

interface PickerLayerProps {
  open: boolean;
  mobile: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  title: string;
  onClose: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  minWidth?: number;
  height?: number;
  focusPanel?: boolean;
  children: ReactNode;
}

const PickerLayer = ({
  open,
  mobile,
  anchorRef,
  title,
  onClose,
  onKeyDown,
  minWidth = 0,
  height = 360,
  focusPanel = false,
  children,
}: PickerLayerProps) => {
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onClose, onKeyDown });
  const placement = usePlacement(open && !mobile, anchorRef, minWidth, height);

  useEffect(() => {
    handlers.current = { onClose, onKeyDown };
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handlers.current.onClose();
        return;
      }
      handlers.current.onKeyDown?.(e);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  useEffect(() => {
    if (open && (mobile || focusPanel)) panelRef.current?.focus({ preventScroll: true });
  }, [open, mobile, focusPanel]);

  const stop = (e: SyntheticEvent) => e.stopPropagation();
  const close = (e: SyntheticEvent) => {
    e.stopPropagation();
    onClose();
  };

  const sheetMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
      };

  const popMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.97, y: placement?.up ? 4 : -4 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.98, y: placement?.up ? 2 : -2 },
      };

  return createPortal(
    <AnimatePresence>
      {open && mobile && (
        <Scrim
          key="scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={close}
          onPointerDown={stop}
        />
      )}
      {open && mobile && (
        <BottomPanel
          key="sheet"
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          {...sheetMotion}
          transition={{ duration: reduce ? 0.15 : 0.34, ease: EASE }}
          onClick={stop}
          onPointerDown={stop}
        >
          <Handle aria-hidden />
          <Title>{title}</Title>
          {children}
        </BottomPanel>
      )}
      {open && !mobile && <Catcher key="catcher" onClick={close} onPointerDown={stop} />}
      {open && !mobile && placement && (
        <Popover
          key="popover"
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-label={title}
          style={{
            top: placement.top,
            bottom: placement.bottom,
            left: placement.left,
            width: placement.width,
            maxHeight: placement.maxHeight,
            transformOrigin: placement.up ? "bottom left" : "top left",
          }}
          {...popMotion}
          transition={{ duration: reduce ? 0.12 : 0.18, ease: EASE }}
          onClick={stop}
          onPointerDown={stop}
        >
          {children}
        </Popover>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default PickerLayer;
