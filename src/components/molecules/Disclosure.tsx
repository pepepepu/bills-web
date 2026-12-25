import { useId, useState, type ReactNode } from "react";
import styled from "styled-components";
import { CaretDown } from "@phosphor-icons/react";

const Trigger = styled.button<{ $open: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: 48px;
  padding: 0.35rem 0;
  text-align: left;
  color: ${({ theme }) => theme.ink.primary};
  -webkit-tap-highlight-color: transparent;

  > :first-child {
    flex: 1;
    min-width: 0;
  }

  > svg {
    flex-shrink: 0;
    font-size: 0.95rem;
    color: ${({ theme }) => theme.ink.secondary};
    transform: rotate(${({ $open }) => ($open ? 180 : 0)}deg);
    transition: transform 0.3s ${({ theme }) => theme.motion.spring};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
    border-radius: 8px;
  }
`;

const Panel = styled.div<{ $open: boolean }>`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? "1fr" : "0fr")};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transition:
    grid-template-rows 0.3s ${({ theme }) => theme.motion.spring},
    opacity 0.2s ease;

  > div {
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
`;

interface DisclosureProps {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}

const Disclosure = ({ title, children, className }: DisclosureProps) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={className}>
      <Trigger
        type="button"
        $open={open}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>{title}</span>
        <CaretDown weight="bold" aria-hidden />
      </Trigger>
      <Panel id={id} $open={open} inert={!open}>
        <div>{children}</div>
      </Panel>
    </div>
  );
};

export default Disclosure;
