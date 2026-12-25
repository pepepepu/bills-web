import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import styled, { css } from "styled-components";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { ArrowCounterClockwise, PencilSimple, Trash } from "@phosphor-icons/react";
import { appear } from "../../styles/animations";

const OPEN_EVENT = "bills:swipe-open";
const ACTION_W = 68;
const ACTION_GAP = 6;
const LEAD = 12;
const ELASTIC = 0.18;
const FLICK = 380;
const SPRING = { type: "spring" as const, stiffness: 520, damping: 44, mass: 0.9 };
const QUICK = { duration: 0.16, ease: [0.2, 0.8, 0.2, 1] as const };

type Kind = "edit" | "delete";

interface Action {
  kind: Kind;
  label: string;
  icon: React.ReactNode;
  run: () => void;
}

const Li = styled.li<{ $done?: boolean }>`
  position: relative;
  overflow: hidden;
  transition: color 0.3s ease;
  color: ${({ theme, $done }) => ($done ? theme.ink.secondary : "inherit")};
  ${appear}

  ${Array.from(
    { length: 12 },
    (_, i) => `&:nth-child(${i + 1}) { animation-delay: ${i * 35}ms; }`,
  ).join("\n")}

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    z-index: 2;
    left: 2.6rem;
    right: 0;
    bottom: 0;
    height: 0.5px;
    background: ${({ theme }) => theme.colors.separator};
    pointer-events: none;
  }
`;

const Rail = styled.div<{ $width: number }>`
  position: absolute;
  inset-block: 0;
  right: 0;
  width: ${({ $width }) => $width}px;
  display: flex;
  align-items: stretch;
  gap: ${ACTION_GAP}px;
  padding-left: ${LEAD}px;
`;

const actionTone = {
  edit: css`
    background: var(--swipe-edit-bg);
    color: var(--swipe-edit-ink);
  `,
  delete: css`
    background: var(--swipe-delete-bg);
    color: var(--swipe-delete-ink);
  `,
};

const ActionButton = styled(motion.button)<{ $kind: Kind }>`
  flex: 0 0 ${ACTION_W}px;
  margin-block: 6px;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 4px;
  border: 0;
  border-radius: 14px;
  font: inherit;
  font-size: 0.6875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.01em;
  line-height: 1;
  cursor: pointer;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  will-change: transform, opacity;
  transition: filter ${({ theme }) => theme.motion.duration.quick} ease;
  ${({ $kind }) => actionTone[$kind]}

  svg {
    font-size: 1.25rem;
  }

  &:focus-visible {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.accent.base};
  }

  &:active {
    filter: brightness(0.94);
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      filter: brightness(0.97);
    }
  }
`;

const Surface = styled(motion.div)`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 12.8px 0;
  background: ${({ theme }) => theme.bg.grouped};
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
  will-change: transform;

  @media (max-width: 359px) {
    gap: 0.5rem;
  }

  @media (hover: hover) and (pointer: fine) {
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }
`;

const Static = styled.div`
  display: flex;
  align-items: center;
  gap: 0.8rem;
  min-width: 0;
  padding: 12.8px 0;

  @media (max-width: 359px) {
    gap: 0.5rem;
  }
`;

const Toggle = styled.button`
  position: absolute;
  top: 50%;
  right: 12px;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
  background: transparent;
  color: ${({ theme }) => theme.ink.primary};
  font: inherit;
  outline: none;

  &:focus-visible {
    width: auto;
    height: 24px;
    padding: 0 10px;
    border-radius: 12px;
    overflow: visible;
    clip-path: none;
    background: ${({ theme }) => theme.colors.fill};
    font-size: 12px;
    white-space: nowrap;
    transform: translateY(-50%);
  }
`;

interface RevealProps {
  action: Action;
  x: MotionValue<number>;
  start: number;
  end: number;
  reduce: boolean;
  open: boolean;
}

const Reveal = ({ action, x, start, end, reduce, open }: RevealProps) => {
  const scale = useTransform(x, [-start, -end], reduce ? [1, 1] : [0.82, 1], { clamp: true });
  const opacity = useTransform(x, [-start, -end], [0, 1], { clamp: true });

  return (
    <ActionButton
      type="button"
      $kind={action.kind}
      style={{ scale, opacity }}
      tabIndex={open ? 0 : -1}
      aria-hidden={!open}
      onClick={action.run}
    >
      {action.icon}
      <span>{action.label}</span>
    </ActionButton>
  );
};

interface SwipeRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void | Promise<unknown>;
  disabled?: boolean;
  done?: boolean;
  deleteLabel?: string;
}

const SwipeRow = ({
  children,
  onEdit,
  onDelete,
  disabled = false,
  done,
  deleteLabel = "Excluir",
}: SwipeRowProps) => {
  const id = useId();
  const reduce = !!useReducedMotion();
  const rowRef = useRef<HTMLLIElement>(null);
  const dragged = useRef(false);
  const openAtDown = useRef(false);
  const [open, setOpen] = useState(false);
  const x = useMotionValue(0);

  const actions: Action[] = [];
  if (onEdit) {
    actions.push({
      kind: "edit",
      label: "Editar",
      icon: <PencilSimple weight="bold" />,
      run: () => {
        close();
        onEdit();
      },
    });
  }
  if (onDelete) {
    actions.push({
      kind: "delete",
      label: deleteLabel,
      icon:
        deleteLabel === "Excluir" ? (
          <Trash weight="bold" />
        ) : (
          <ArrowCounterClockwise weight="bold" />
        ),
      run: () => {
        close();
        void onDelete();
      },
    });
  }

  const count = actions.length;
  const width = LEAD + count * ACTION_W + Math.max(0, count - 1) * ACTION_GAP;
  const enabled = !disabled && count > 0;

  const settle = useCallback(
    (target: number, velocity = 0) => {
      animate(x, target, reduce ? QUICK : { ...SPRING, velocity });
    },
    [x, reduce],
  );

  const close = useCallback(() => {
    setOpen(false);
    settle(0);
  }, [settle]);

  const openRow = useCallback(
    (velocity = 0) => {
      setOpen(true);
      settle(-width, velocity);
      window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
    },
    [settle, width, id],
  );

  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) close();
    };
    window.addEventListener(OPEN_EVENT, onOther);
    return () => window.removeEventListener(OPEN_EVENT, onOther);
  }, [id, close]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      if (!rowRef.current?.contains(e.target as Node)) close();
    };
    const onScroll = () => close();
    document.addEventListener("pointerdown", onOutside, true);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerdown", onOutside, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, close]);

  if (!enabled) {
    return (
      <Li $done={done}>
        <Static>{children}</Static>
      </Li>
    );
  }

  const onDragStart = () => {
    dragged.current = true;
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
  };

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const velocity = info.velocity.x;
    const shouldOpen =
      velocity < -FLICK ? true : velocity > FLICK ? false : x.get() < -width / 2;
    if (shouldOpen) openRow(velocity);
    else {
      setOpen(false);
      settle(0, velocity);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowLeft" || ((e.key === "Enter" || e.key === " ") && !open)) {
      e.preventDefault();
      openRow();
    } else if (e.key === "ArrowRight" || e.key === "Escape" || ((e.key === "Enter" || e.key === " ") && open)) {
      e.preventDefault();
      close();
    }
  };

  const step = count > 1 ? width * 0.28 : 0;

  return (
    <Li
      ref={rowRef}
      $done={done}
      onPointerDownCapture={() => {
        openAtDown.current = open;
        dragged.current = false;
      }}
      onClickCapture={(e) => {
        const inRail = (e.target as HTMLElement).closest("[data-swipe-rail]");
        if (inRail) return;
        if (dragged.current || openAtDown.current) {
          e.preventDefault();
          e.stopPropagation();
          if (!dragged.current) close();
        }
        dragged.current = false;
        openAtDown.current = false;
      }}
    >
      <Rail $width={width} data-swipe-rail="" inert={!open || undefined}>
        {actions.map((action, i) => {
          const fromRight = count - 1 - i;
          const start = fromRight * step;
          const end = Math.min(width, start + width * 0.72);
          return (
            <Reveal
              key={action.kind}
              action={action}
              x={x}
              start={start}
              end={end}
              reduce={reduce}
              open={open}
            />
          );
        })}
      </Rail>
      <Surface
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={ELASTIC}
        dragMomentum={false}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        {children}
        <Toggle
          type="button"
          aria-expanded={open}
          aria-keyshortcuts="ArrowLeft"
          onKeyDown={onKey}
        >
          {count} {count === 1 ? "ação" : "ações"}
        </Toggle>
      </Surface>
    </Li>
  );
};

export default SwipeRow;
