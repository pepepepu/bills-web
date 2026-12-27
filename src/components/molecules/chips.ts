import styled from "styled-components";
import { media } from "../../styles/medias";
import { Segmented } from "./ui";

export const Chips = styled(Segmented)`
  ${media.tabletAndUp} {
    width: fit-content;
    max-width: 100%;
    align-self: flex-start;
  }
`;
