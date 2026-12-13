import styled, { css } from "styled-components";
import { Moon, Sun } from "@phosphor-icons/react";
import { useSaveTheme } from "../../hooks/useSaveTheme";
import { useThemeMode } from "../../hooks/useThemeMode";

const Button = styled.button<{ $dark: boolean }>`
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  overflow: hidden;
  font-size: 1.1rem;
  color: ${({ theme }) => theme.colors.text.secondary};
  background: ${({ theme }) => theme.colors.fill};
  transition:
    background 0.25s ease,
    transform 0.3s ${({ theme }) => theme.motion.spring};

  &:hover {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  &:active {
    transform: scale(0.88);
  }

  svg {
    grid-area: 1 / 1;
    transition:
      transform 0.6s ${({ theme }) => theme.motion.bounce},
      opacity 0.3s ease;
  }

  /* sol e lua trocam de lugar girando */
  .sun {
    color: ${({ theme }) => theme.semantic.warningFill};
    ${({ $dark }) =>
      $dark
        ? css`
            opacity: 0;
            transform: rotate(90deg) scale(0.3);
          `
        : css`
            opacity: 1;
            transform: none;
          `}
  }

  .moon {
    color: ${({ theme }) => theme.colors.indigo};
    ${({ $dark }) =>
      $dark
        ? css`
            opacity: 1;
            transform: none;
          `
        : css`
            opacity: 0;
            transform: rotate(-90deg) scale(0.3);
          `}
  }
`;

/** Atalho claro/escuro (o tema escolhido fica salvo no perfil). */
const ThemeToggle = ({ className }: { className?: string }) => {
  const { mode } = useThemeMode();
  const save = useSaveTheme();
  const dark = mode === "dark";

  return (
    <Button
      type="button"
      className={className}
      $dark={dark}
      aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
      title={dark ? "Tema claro" : "Tema escuro"}
      onClick={(e) =>
        save(dark ? "light" : "dark", { x: e.clientX, y: e.clientY })
      }
    >
      <Sun weight="fill" className="sun" />
      <Moon weight="fill" className="moon" />
    </Button>
  );
};

export default ThemeToggle;
