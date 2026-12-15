import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import styled, { css } from "styled-components";
import { CaretDown, CaretUpDown, Check, MagnifyingGlass } from "@phosphor-icons/react";
import { fieldFocus, fieldPadding, fieldSurface } from "../../styles/field";
import { typography, numeric } from "../../styles/typography";
import { useDevice } from "../../hooks/useDevice";
import PickerLayer from "./PickerLayer";
import FieldFrame from "./FieldFrame";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  leading?: ReactNode;
  dotColor?: string;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  label?: string;
  placeholder?: string;
  value: T | "";
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  disabled?: boolean;
  error?: string;
  helperText?: ReactNode;
  icon?: ReactNode;
  searchable?: boolean;
  variant?: "field" | "inline";
  title?: string;
  "aria-label"?: string;
}

const tap = css`
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
`;

const Trigger = styled.button<{ $open: boolean; $error: boolean }>`
  ${fieldSurface}
  ${tap}
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: ${fieldPadding};
  text-align: left;
  cursor: pointer;
  outline: none;

  &:focus-visible {
    ${fieldFocus}
  }

  ${({ $open }) =>
    $open &&
    css`
      ${fieldFocus}
    `}

  ${({ $error, theme }) =>
    $error &&
    css`
      border-color: ${theme.semantic.negative};
    `}

  > svg:last-child {
    flex-shrink: 0;
    font-size: 1rem;
    color: ${({ theme }) => theme.ink.muted};
    transform: rotate(${({ $open }) => ($open ? 180 : 0)}deg);
    transition: transform ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick};
  }

  @media (prefers-reduced-motion: reduce) {
    > svg:last-child {
      transition: none;
    }
  }
`;

const InlineTrigger = styled.button<{ $open: boolean }>`
  ${tap}
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 44px;
  margin-right: -0.25rem;
  padding: 0 0.25rem;
  font: inherit;
  color: ${({ theme }) => theme.ink.secondary};
  cursor: pointer;
  outline: none;
  border-radius: 8px;

  &:focus-visible {
    box-shadow: 0 0 0 3px ${({ theme }) => theme.accent.soft};
  }

  svg {
    font-size: 0.9rem;
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const Value = styled.span<{ $placeholder: boolean }>`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  ${numeric}
  color: ${({ theme, $placeholder }) => ($placeholder ? theme.ink.muted : theme.ink.primary)};
  -webkit-text-fill-color: currentColor;
`;

const Lead = styled.span`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.ink.secondary};
  font-size: 1.15rem;
`;

const Dot = styled.span`
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  box-shadow: inset 0 0 0 0.5px ${({ theme }) => theme.colors.borderLight};
`;

const Search = styled.div`
  ${fieldSurface}
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: auto;
  min-height: 44px;
  margin: 0 20px 10px;
  padding: 0 0.85rem;

  &:first-child {
    margin: 10px 10px 6px;
  }

  &:focus-within {
    ${fieldFocus}
  }

  svg {
    flex-shrink: 0;
    font-size: 1.05rem;
    color: ${({ theme }) => theme.ink.muted};
  }

  input {
    flex: 1;
    min-width: 0;
    height: 42px;
    border: 0;
    outline: none;
    background: transparent;
    font: inherit;
    font-size: 1rem;
    color: ${({ theme }) => theme.ink.primary};
    -webkit-appearance: none;
    appearance: none;

    &::-webkit-search-cancel-button,
    &::-webkit-search-decoration {
      -webkit-appearance: none;
      appearance: none;
    }
  }
`;

const List = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 4px 12px 16px;
`;

const PopList = styled(List)`
  padding: 6px;
`;

const Option = styled.div<{ $active: boolean; $selected: boolean }>`
  ${tap}
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 48px;
  padding: 8px 12px;
  border-radius: 12px;
  cursor: pointer;
  user-select: none;
  background: ${({ theme, $active, $selected }) =>
    $selected ? theme.accent.selected : $active ? theme.colors.fill : "transparent"};
  transition: background-color ${({ theme }) => theme.motion.duration.tap} ease;

  &:active {
    background: ${({ theme, $selected }) =>
      $selected ? theme.accent.tintStrong : theme.colors.fillStrong};
  }

  &[aria-disabled="true"] {
    opacity: 0.4;
    cursor: not-allowed;
  }

  > svg {
    flex-shrink: 0;
    margin-left: auto;
    font-size: 1.15rem;
    color: ${({ theme }) => theme.accent.fill};
  }
`;

const OptionText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;

  strong {
    ${typography.callout}
    color: ${({ theme }) => theme.ink.primary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    ${typography.footnote}
    ${numeric}
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const Empty = styled.p`
  ${typography.subhead}
  padding: 20px 12px;
  text-align: center;
  color: ${({ theme }) => theme.ink.muted};
`;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

function Select<T extends string>({
  label,
  placeholder = "Selecione",
  value,
  onChange,
  options,
  disabled,
  error,
  helperText,
  icon,
  searchable = false,
  variant = "field",
  title,
  "aria-label": ariaLabel,
}: SelectProps<T>) {
  const uid = useId();
  const ids = {
    trigger: `${uid}-trigger`,
    label: `${uid}-label`,
    value: `${uid}-value`,
    list: `${uid}-list`,
    help: `${uid}-help`,
    option: (i: number) => `${uid}-opt-${i}`,
  };
  const { isMobile } = useDevice();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return options;
    return options.filter((o) => normalize(`${o.label} ${o.description ?? ""}`).includes(q));
  }, [options, query]);

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < filtered.length; i += dir) {
      if (!filtered[i].disabled) return i;
    }
    return from;
  };
  const first = () => step(-1, 1);
  const last = () => step(filtered.length, -1);

  const show = () => {
    if (disabled) return;
    setQuery("");
    const current = options.findIndex((o) => o.value === value);
    setActive(current >= 0 ? current : step(-1, 1));
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus && !isMobile) triggerRef.current?.focus({ preventScroll: true });
  };

  const pick = (option: SelectOption<T>) => {
    if (option.disabled) return;
    if (option.value !== value) onChange(option.value);
    close();
  };

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  useEffect(() => {
    if (open && searchable && !isMobile) searchRef.current?.focus({ preventScroll: true });
  }, [open, searchable, isMobile]);

  const onLayerKey = (e: KeyboardEvent) => {
    const typing = e.target instanceof HTMLInputElement;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => step(i, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => step(i, -1));
    } else if (e.key === "Home" && !typing) {
      e.preventDefault();
      setActive(first());
    } else if (e.key === "End" && !typing) {
      e.preventDefault();
      setActive(last());
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = filtered[active];
      if (option) pick(option);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  const onTriggerKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (open) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      show();
    }
  };

  const describedBy = error || helperText ? ids.help : undefined;
  const activeId = open && active >= 0 && filtered[active] ? ids.option(active) : undefined;
  const leading = selected?.leading ? (
    <Lead aria-hidden>{selected.leading}</Lead>
  ) : selected?.dotColor ? (
    <Dot aria-hidden style={{ background: selected.dotColor }} />
  ) : icon ? (
    <Lead aria-hidden>{icon}</Lead>
  ) : null;

  const triggerProps = {
    ref: triggerRef,
    id: ids.trigger,
    type: "button" as const,
    role: "combobox",
    disabled,
    "aria-haspopup": "listbox" as const,
    "aria-expanded": open,
    "aria-controls": open ? ids.list : undefined,
    "aria-activedescendant": searchable ? undefined : activeId,
    "aria-labelledby": label ? `${ids.label} ${ids.value}` : undefined,
    "aria-label": label ? undefined : ariaLabel,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
    onClick: () => (open ? close() : show()),
    onKeyDown: onTriggerKey,
  };

  const ListBox = isMobile ? List : PopList;

  return (
    <FieldFrame
      label={label}
      labelId={ids.label}
      htmlFor={ids.trigger}
      helpId={ids.help}
      helperText={helperText}
      error={error}
    >
      {variant === "inline" ? (
        <InlineTrigger {...triggerProps} $open={open}>
          <Value id={ids.value} $placeholder={!selected}>
            {selected?.label ?? placeholder}
          </Value>
          <CaretUpDown weight="bold" aria-hidden />
        </InlineTrigger>
      ) : (
        <Trigger {...triggerProps} $open={open} $error={!!error}>
          {leading}
          <Value id={ids.value} $placeholder={!selected}>
            {selected?.label ?? placeholder}
          </Value>
          <CaretDown weight="bold" aria-hidden />
        </Trigger>
      )}
      <PickerLayer
        open={open}
        mobile={isMobile}
        anchorRef={triggerRef}
        title={title ?? label ?? ariaLabel ?? placeholder}
        onClose={() => close()}
        onKeyDown={onLayerKey}
        minWidth={variant === "inline" ? 220 : 0}
        height={searchable ? 380 : 320}
      >
        {searchable && (
          <Search>
            <MagnifyingGlass weight="bold" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder="Buscar"
              aria-label="Buscar"
              aria-controls={ids.list}
              aria-activedescendant={activeId}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
            />
          </Search>
        )}
        <ListBox
          ref={listRef}
          id={ids.list}
          role="listbox"
          aria-labelledby={label ? ids.label : undefined}
          aria-label={label ? undefined : (ariaLabel ?? title)}
        >
          {filtered.length === 0 && <Empty>Nada encontrado</Empty>}
          {filtered.map((o, i) => {
            const isSelected = o.value === value;
            return (
              <Option
                key={o.value || "__empty"}
                id={ids.option(i)}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                aria-disabled={o.disabled || undefined}
                $active={i === active}
                $selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => !o.disabled && setActive(i)}
                onClick={() => pick(o)}
              >
                {o.leading ? (
                  <Lead aria-hidden>{o.leading}</Lead>
                ) : o.dotColor ? (
                  <Dot aria-hidden style={{ background: o.dotColor }} />
                ) : null}
                <OptionText>
                  <strong>{o.label}</strong>
                  {o.description && <small>{o.description}</small>}
                </OptionText>
                {isSelected && <Check weight="bold" aria-hidden />}
              </Option>
            );
          })}
        </ListBox>
      </PickerLayer>
    </FieldFrame>
  );
}

export default Select;
