import { useId, useState, type ReactNode } from "react";
import styled from "styled-components";
import { CaretDown, PlayCircle } from "@phosphor-icons/react";
import Sheet from "./Sheet";
import { PillButton } from "./uiStyles";
import { typography } from "../../styles/typography";

interface Topic {
  question: string;
  answer: ReactNode;
}

const TOPICS: Topic[] = [
  {
    question: "Como o saldo do mês é calculado?",
    answer: (
      <>
        <p>
          O mês segue o ciclo escolhido em Configurações, então ele pode começar no dia
          em que o salário cai. Dentro desse ciclo, o Bills soma tudo o que entrou e
          tira tudo o que sai.
        </p>
        <p>
          <strong>Falta pagar</strong> mostra só o que ainda está em aberto.{" "}
          <strong>Restante do mês</strong> é só o que sobra em dinheiro. O limite do
          cartão aparece à parte e nunca entra nessa conta: toque no ícone de
          interrogação para ver.
        </p>
      </>
    ),
  },
  {
    question: "Como funciona o cartão de crédito?",
    answer: (
      <>
        <p>
          Nenhum número de cartão, CVV ou senha é pedido. Basta informar o banco, o
          limite e as datas de fechamento e vencimento.
        </p>
        <p>
          Contas, dívidas, gastos e assinaturas no cartão entram na fatura e descontam
          só do limite. As assinaturas entram sozinhas no dia da cobrança. O dinheiro
          só diminui quando você paga a fatura, e o limite volta até o valor que estava
          usado.
        </p>
        <p>
          Pagou com dinheiro emprestado? Escolha <strong>Emprestado</strong> ao pagar:
          em vez de sair do seu dinheiro, o valor vira uma dívida no mês da devolução.
        </p>
      </>
    ),
  },
  {
    question: "Vale separado do dinheiro",
    answer: (
      <p>
        Gastos pagos com vale-alimentação ou refeição usam o saldo do vale. Assim o
        saldo em dinheiro, que paga contas e faturas, fica sempre fiel ao que você tem
        de verdade.
      </p>
    ),
  },
  {
    question: "Contas da casa e rateio",
    answer: (
      <>
        <p>
          Na tela Início, copie o código da casa e envie para quem mora com você. No
          cadastro, a pessoa escolhe entrar em uma casa existente e cola o código.
        </p>
        <p>
          As despesas da casa são divididas de forma proporcional à renda de cada
          pessoa, então cada uma contribui com uma parte justa. Veja em{" "}
          <strong>Rateio</strong> quem paga quem.
        </p>
      </>
    ),
  },
  {
    question: "Dicas rápidas de uso",
    answer: (
      <>
        <p>Deslize um item para a esquerda para editar ou excluir.</p>
        <p>Use o botão central de Menu para ir direto a qualquer seção.</p>
        <p>Toque no olho, ao lado do tema, para ocultar ou mostrar os valores.</p>
        <p>
          Para instalar no celular, abra o Bills no navegador e escolha Adicionar à
          Tela de Início no menu de compartilhar ou nas opções do navegador.
        </p>
      </>
    ),
  },
];

const List = styled.div`
  display: flex;
  flex-direction: column;
  margin-top: -4px;
`;

const Item = styled.div`
  border-top: 1px solid ${({ theme }) => theme.colors.separator};

  &:first-child {
    border-top: none;
  }
`;

const Trigger = styled.button<{ $open: boolean }>`
  width: 100%;
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  text-align: left;
  ${typography.headline}
  font-size: 1rem;
  color: ${({ theme }) => theme.ink.primary};
  -webkit-tap-highlight-color: transparent;

  svg {
    flex-shrink: 0;
    font-size: 1rem;
    color: ${({ theme, $open }) => ($open ? theme.accent.ink : theme.ink.tertiary)};
    transform: rotate(${({ $open }) => ($open ? 180 : 0)}deg);
    transition:
      transform 0.35s ${({ theme }) => theme.motion.spring},
      color 0.2s ease;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
    border-radius: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

const Panel = styled.div<{ $open: boolean }>`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? "1fr" : "0fr")};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transition:
    grid-template-rows 0.35s ${({ theme }) => theme.motion.spring},
    opacity 0.25s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const PanelInner = styled.div`
  overflow: hidden;
  min-height: 0;
`;

const Answer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 28px 18px 0;
  ${typography.subhead}
  line-height: 1.5;
  color: ${({ theme }) => theme.ink.secondary};

  strong {
    font-weight: 600;
    color: ${({ theme }) => theme.ink.primary};
  }
`;

interface HelpSheetProps {
  closing?: boolean;
  onClose: () => void;
  onReplay: () => void;
}

const HelpSheet = ({ closing = false, onClose, onReplay }: HelpSheetProps) => {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <Sheet
      title="Ajuda"
      onClose={onClose}
      closing={closing}
      footer={
        <PillButton type="button" $variant="outline" $full onClick={onReplay}>
          <PlayCircle weight="fill" />
          Rever apresentação inicial
        </PillButton>
      }
    >
      <List>
        {TOPICS.map((topic, i) => {
          const isOpen = open === i;
          const panelId = `${baseId}-panel-${i}`;
          const triggerId = `${baseId}-trigger-${i}`;
          return (
            <Item key={topic.question}>
              <Trigger
                id={triggerId}
                type="button"
                $open={isOpen}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {topic.question}
                <CaretDown weight="bold" />
              </Trigger>
              <Panel
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                $open={isOpen}
                inert={!isOpen}
              >
                <PanelInner>
                  <Answer>{topic.answer}</Answer>
                </PanelInner>
              </Panel>
            </Item>
          );
        })}
      </List>
    </Sheet>
  );
};

export default HelpSheet;
