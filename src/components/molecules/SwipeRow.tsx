import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import styled, { useTheme } from "styled-components";
import { ArrowCounterClockwise, PencilSimple, Trash } from "@phosphor-icons/react";
import { appear } from "../../styles/animations";
import SwipeRowCore, { type SwipeAction } from "./SwipeRowCore";

const OPEN_EVENT = "bills:swipe-open";
const PAD_Y = 12.8;

const Li = styled.li<{ $done?: boolean }>`
  position: relative;
  transition: opacity 0.3s ease;
  opacity: ${({ $done }) => ($done ? 0.55 : 1)};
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

  .swipe-row__clip {
    clip-path: inset(0 round var(--sr-r));
  }

  .swipe-row__surface {
    padding: 0;
    gap: 0;
  }

  .swipe-row[data-phase="idle"]:not([data-open]):not([data-dragging]) .swipe-row__rail {
    opacity: 0;
    transition: opacity 0s linear 0.4s;
  }
`;

const Content = styled.div<{ $static?: boolean }>`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  ${({ $static }) => ($static ? `padding: ${PAD_Y}px 0;` : "")}
`;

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
  const theme = useTheme();
  const content = useRef<HTMLDivElement>(null);
  const openAtDown = useRef(false);
  const [height, setHeight] = useState(64);
  const [open, setOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return undefined;
    const measure = () => setHeight(Math.ceil(el.offsetHeight + PAD_Y * 2));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [resetKey]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) setOpen(false);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [id]);

  const enabled = !disabled && (!!onEdit || !!onDelete);

  if (!enabled) {
    return (
      <Li $done={done}>
        <Content $static>{children}</Content>
      </Li>
    );
  }

  const settleAfter = async (task: () => unknown) => {
    try {
      await task();
    } finally {
      setOpen(false);
      setResetKey((k) => k + 1);
    }
  };

  const actions: SwipeAction[] = [];
  if (onDelete) {
    actions.push({
      id: "delete",
      label: deleteLabel,
      icon:
        deleteLabel === "Excluir" ? (
          <Trash size={20} weight="bold" />
        ) : (
          <ArrowCounterClockwise size={20} weight="bold" />
        ),
      onSelect: () => void settleAfter(onDelete),
    });
  }
  if (onEdit) {
    actions.push({
      id: "edit",
      label: "Editar",
      icon: <PencilSimple size={20} weight="bold" />,
      onSelect: onDelete ? onEdit : () => void settleAfter(onEdit),
    });
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
  };

  return (
    <Li
      $done={done}
      onPointerDownCapture={() => {
        openAtDown.current = open;
      }}
      onClickCapture={(e) => {
        const wasOpen = openAtDown.current;
        openAtDown.current = false;
        if (!wasOpen || !content.current?.contains(e.target as Node)) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <SwipeRowCore
        key={resetKey}
        actions={actions}
        open={open}
        onOpenChange={handleOpenChange}
        height={height}
        radius={14}
        actionWidth={74}
        rowColor={theme.bg.grouped}
        textColor={theme.ink.primary}
        drawerColor="var(--action-edit)"
        actionColor={theme.semantic.negative}
        label="Item da lista"
      >
        <Content ref={content}>{children}</Content>
      </SwipeRowCore>
    </Li>
  );
};

export default SwipeRow;
