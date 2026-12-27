import styled from "styled-components";
import { squircle } from "../../styles/squircle";
import { typography } from "../../styles/typography";
import { createOptions } from "./createOptions";
import { IconTile } from "./uiStyles";

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
`;

const Tile = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 0;
  min-height: 84px;
  padding: 0.6rem 0.25rem;
  ${squircle(20)}
  color: ${({ theme }) => theme.ink.primary};
  ${typography.footnote}
  font-weight: 500;
  white-space: nowrap;
  transition:
    background ${({ theme }) => theme.motion.duration.quick} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:active {
    transform: scale(0.96);
    background: ${({ theme }) => theme.colors.fill};
  }
`;

const CreateGrid = ({
  onPick,
  tabbable = true,
}: {
  onPick: (to: string) => void;
  tabbable?: boolean;
}) => (
  <Grid role="menu">
    {createOptions.map(({ to, label, icon: Icon, tone }) => (
      <Tile
        key={to}
        type="button"
        role="menuitem"
        tabIndex={tabbable ? 0 : -1}
        onClick={() => onPick(to)}
      >
        <IconTile $tone={tone} $size={44}>
          <Icon weight="fill" />
        </IconTile>
        {label}
      </Tile>
    ))}
  </Grid>
);

export default CreateGrid;
