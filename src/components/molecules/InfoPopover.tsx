import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Question } from "@phosphor-icons/react";
import { glassBar } from "../../styles/glass";

const GAP = 12;
const MARGIN = 16;
const WIDTH = 300;
const EASE = [0.22, 1, 0.36, 1] as const;

const Trigger = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: ${({ theme }) => theme.radius.full};
  font-size: 1.125rem;
  color: ${({ theme }) => theme.ink.tertiary};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;

  &::after {
    content: "";
    position: absolute;
    inset: -12px;
  }

  &[aria-expanded="true"] {
    color: ${({ theme }) => theme.accent.ink};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
  }
`;

const Bubble = styled(motion.div)`
  ${glassBar}
  position: fixed;
  z-index: 60;
  padding: 16px 18px;
  border-radius: 20px;
  transform-origin: top left;
`;

interface InfoPopoverProps {
  label: string;
  children: ReactNode;
}

const InfoPopover = ({ label, children }: InfoPopoverProps) => {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number; width: number }>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const id = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(WIDTH, window.innerWidth - MARGIN * 2);
      const centered = r.left + r.width / 2 - width / 2;
      const left = Math.min(
        Math.max(MARGIN, centered),
        window.innerWidth - MARGIN - width,
      );
      setPlace({ top: r.bottom + GAP, left, width });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || bubbleRef.current?.contains(target))
        return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const hiddenState = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -6 };

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        <Question weight={open ? "fill" : "regular"} />
      </Trigger>
      {createPortal(
        <AnimatePresence>
          {open && place && (
            <Bubble
              ref={bubbleRef}
              id={id}
              role="status"
              style={place}
              initial={hiddenState}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={hiddenState}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {children}
            </Bubble>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
};

export default InfoPopover;
