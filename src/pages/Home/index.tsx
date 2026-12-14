import { Link, useNavigate } from "react-router-dom";
import styled from "styled-components";
import {
  ArrowCircleDown,
  CaretRight,
  Confetti,
  Copy,
  CreditCard,
  HandArrowDown,
  HandCoins,
  Receipt,
  Repeat,
  ShoppingCart,
} from "@phosphor-icons/react";
import type { Tone } from "../../components";
import {
  AppLayout,
  Amount,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  ListSkeleton,
  GroupLabel,
  GroupedList,
  HeroMetric,
  IconTile,
  ListItem,
  Loading,
  PayCreditCardSheet,
  Metric,
  MetricRow,
  SectionTitle,
  TodayCard,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useDevice } from "../../hooks/useDevice";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import type { PayableCard } from "../../interfaces/creditCard";
import { entryPath, openAmount, type AgendaEntry } from "../Agenda";
import { loadMonthFlow } from "../../services/monthFlow";
import { media } from "../../styles/medias";
import { typography } from "../../styles/typography";
import {
  formatBRL,
  formatDate,
  todayISODate,
  toNumber,
} from "../../utils/format";
import ForecastCard from "./ForecastCard";
import MonthsChart from "./MonthsChart";
import { loadOverview } from "./overview";

/** Linha do "A pagar": nome em cima, data e selos embaixo. */
const DueRow = styled.button`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-align: left;
  color: inherit;

  > svg {
    flex-shrink: 0;
    color: ${({ theme }) => theme.ink.tertiary};
  }
`;

const DueDot = styled.span<{ $kind: string }>`
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  flex-shrink: 0;
  background: ${({ $kind }) => `var(--cat-${$kind})`};
`;

const DueInfo = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const DueTitle = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`;

const DueMeta = styled.span`
  ${typography.footnote}
  display: flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
  color: ${({ theme }) => theme.ink.secondary};
  font-variant-numeric: tabular-nums;
`;

/** Tablet/desktop: duas colunas de cards. */
const Dashboard = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 1.75rem;
  align-items: start;

  ${media.desktop} {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
`;

const DashColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  min-width: 0;
`;

const Summary = styled.section`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 0.25rem 0.25rem 0;

  ${media.tabletAndUp} {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 2rem;

    > :last-child {
      flex: 0 1 30rem;
    }
  }
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const AgendaLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
  text-transform: none;
  letter-spacing: 0;
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.accent.ink};
`;

const Shortcuts = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem 0.25rem;

  ${media.tabletAndUp} {
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 1rem 0.5rem;
  }
`;

const PayButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  ${typography.footnote}
  font-weight: 600;
  color: ${({ theme }) => theme.accent.ink};
  background: ${({ theme }) => theme.accent.soft};
  transition: transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  &:active {
    transform: scale(0.96);
  }
`;

const CardsRow = styled(Link)`
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  grid-template-rows: auto auto auto;
  align-items: center;
  column-gap: 12px;
  row-gap: 2px;
  width: 100%;
  padding: 16px;
  color: ${({ theme }) => theme.ink.primary};
  text-align: left;
`;

const CardsIcon = styled(IconTile)`
  grid-row: 1 / 4;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  margin: 0;
`;

const CardsTitle = styled.span`
  grid-column: 2;
  min-width: 0;
  font-weight: 500;
  white-space: nowrap;
  text-align: left;
`;

const CardsMeta = styled.small`
  grid-column: 2;
  min-width: 0;
  ${typography.footnote}
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.ink.secondary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CardsValue = styled.span`
  grid-column: 2;
  min-width: 0;
  ${typography.headline}
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const CardsChevron = styled(CaretRight)`
  grid-column: 3;
  grid-row: 1 / 4;
  flex-shrink: 0;
  color: ${({ theme }) => theme.ink.tertiary};
`;

const Shortcut = styled(Link)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
  padding: 0.25rem 0;
  color: ${({ theme }) => theme.ink.primary};
  ${typography.footnote}
  font-weight: 500;
  transition: transform ${({ theme }) => theme.motion.duration.tap}
    ${({ theme }) => theme.motion.tap};

  &:active {
    transform: scale(0.94);
  }
`;

const InviteRow = styled.button`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  min-height: 56px;
  padding: 12px var(--card-pad);
  text-align: left;
  color: ${({ theme }) => theme.ink.primary};

  > svg {
    font-size: 1.25rem;
    margin-top: 1px;
    color: ${({ theme }) => theme.accent.base};
  }

  span {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    font-weight: 500;
    line-height: 22px;
  }

  small {
    ${typography.footnote}
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const shortcuts: { to: string; label: string; icon: React.ReactNode; tone: Tone }[] = [
  { to: "/entradas", label: "Entradas", icon: <ArrowCircleDown weight="fill" />, tone: "success" },
  { to: "/contas", label: "Contas", icon: <Receipt weight="fill" />, tone: "info" },
  { to: "/dividas", label: "Dívidas", icon: <HandCoins weight="fill" />, tone: "danger" },
  { to: "/compras", label: "Compras", icon: <ShoppingCart weight="fill" />, tone: "warning" },
  { to: "/assinaturas", label: "Assinaturas", icon: <Repeat weight="fill" />, tone: "teal" },
  { to: "/cartoes", label: "Cartões", icon: <CreditCard weight="fill" />, tone: "indigo" },
  { to: "/receber", label: "A receber", icon: <HandArrowDown weight="fill" />, tone: "purple" },
];


const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { month } = useMonth();
  const { isMobile, isDesktop } = useDevice();

  // Só entradas pessoais; saídas incluem compras em dinheiro.
  const summary = useAsync(() => loadMonthFlow(month), [month], "home-summary");

  // Gráfico e previsões só no tablet/desktop (no celular não busca nada a mais).
  const overview = useAsync(
    () =>
      isMobile
        ? Promise.resolve(null)
        : loadOverview(2, 5, toNumber(user?.monthlyIncome)),
    [isMobile, user?.monthlyIncome],
    "overview",
  );

  const [paying, setPaying, payClosing] = useSheetState<PayableCard>();
  const cards = summary.data?.cards ?? null;
  const payableOf = (e: AgendaEntry) =>
    e.kind === "card"
      ? (cards?.cardsSummary.find((c) => c.id === e.creditCardId) ?? null)
      : null;
  const startPay = (e: AgendaEntry) => {
    const card = payableOf(e);
    if (card) setPaying(card);
  };

  const agenda = summary.data?.agenda ?? [];
  const incomes = summary.data?.incomes ?? {
    gross: 0,
    net: 0,
    received: 0,
    extra: 0,
  };
  const outflow = summary.data?.outflow ?? 0;
  const toPay = summary.data?.toPay ?? 0;
  const remaining = summary.data?.remaining ?? 0;
  const today = todayISODate();
  const upcoming = agenda
    .filter((e) => !e.paid)
    .sort((a, b) => (a.day ?? "9999").localeCompare(b.day ?? "9999"))
    .slice(0, 5);
  const dueToday = agenda
    .filter((e) => !e.paid && e.day === today)
    .map((e) => ({
      id: e.id,
      kind: e.kind,
      title: e.title,
      amount: openAmount(e),
      onOpen: () => navigate(entryPath(e)),
      ...(e.kind === "card" && payableOf(e)
        ? { onPay: () => startPay(e), payLabel: "Pagar" }
        : {}),
    }));

  const statsBlock =
    summary.loading && !summary.data ? (
      <TotalsSkeleton count={4} />
    ) : (
      <Summary>
        <HeroMetric
          label="Restante do mês"
          amount={remaining}
          tone={remaining < 0 ? "negative" : undefined}
        />
        <MetricRow>
          <Metric label="Entradas" value={formatBRL(incomes.net)} tone="success" />
          <Metric label="Saídas" value={formatBRL(outflow)} />
          <Metric
            label="Falta pagar"
            value={formatBRL(toPay)}
            tone={toPay > 0 ? "warning" : undefined}
          />
        </MetricRow>
      </Summary>
    );

  const shortcutsBlock = (
    <Section>
      <GroupLabel>Atalhos</GroupLabel>
      <Shortcuts>
        {shortcuts.map((s) => (
          <Shortcut key={s.to} to={s.to}>
            <IconTile $tone={s.tone} $size={48}>
              {s.icon}
            </IconTile>
            {s.label}
          </Shortcut>
        ))}
      </Shortcuts>
    </Section>
  );

  const duesBlock = (
    <Section>
      <GroupLabel>
        A pagar
        <AgendaLink to="/agenda">
          Agenda <CaretRight weight="bold" />
        </AgendaLink>
      </GroupLabel>
      {summary.loading && !summary.data ? (
        <Card>
          <ListSkeleton rows={3} />
        </Card>
      ) : upcoming.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Confetti />}
            title="Tudo pago neste mês"
          >
            Nenhuma conta, dívida ou assinatura pendente. Os próximos
            vencimentos aparecem aqui.
          </EmptyState>
        </Card>
      ) : (
        <GroupedList>
          {upcoming.map((e) => (
            <ListItem key={e.id}>
              <DueRow type="button" onClick={() => navigate(entryPath(e))}>
                <DueDot $kind={e.kind} aria-hidden />
                <DueInfo>
                  <DueTitle>{e.title}</DueTitle>
                  <DueMeta>
                    {[e.day ? formatDate(e.day) : "Sem data", e.postponed && "Adiado"]
                      .filter(Boolean)
                      .join(" · ")}
                    {e.day && e.day < today && <Badge $tone="danger">Atrasado</Badge>}
                  </DueMeta>
                </DueInfo>
                <Amount>{formatBRL(openAmount(e))}</Amount>
                {!(e.kind === "card" && payableOf(e)) && <CaretRight weight="bold" />}
              </DueRow>
              {e.kind === "card" && payableOf(e) && (
                <PayButton type="button" onClick={() => startPay(e)}>
                  Pagar
                </PayButton>
              )}
            </ListItem>
          ))}
        </GroupedList>
      )}
    </Section>
  );

  const cardsBlock =
    cards && cards.cardsSummary.length > 0 ? (
      <Section>
        <GroupLabel>
          Cartões
          <AgendaLink to="/cartoes">
            Ver cartões <CaretRight weight="bold" />
          </AgendaLink>
        </GroupLabel>
        <GroupedList as="div">
          <CardsRow to="/cartoes">
            <CardsIcon $tone="indigo" $size={40}>
              <CreditCard weight="fill" />
            </CardsIcon>
            <CardsTitle>Limite disponível</CardsTitle>
            <CardsValue>{formatBRL(cards.totalCreditAvailable)}</CardsValue>
            <CardsMeta>
              {cards.cardsSummary.length}{" "}
              {cards.cardsSummary.length === 1 ? "cartão" : "cartões"} · fatura{" "}
              {formatBRL(cards.totalMonthlyInvoice)}
              {cards.totalMonthlyRemaining > 0 &&
                ` · falta ${formatBRL(cards.totalMonthlyRemaining)}`}
            </CardsMeta>
            <CardsChevron weight="bold" />
          </CardsRow>
        </GroupedList>
      </Section>
    ) : null;

  const inviteBlock = user?.houseId ? (
    <Section>
      <GroupLabel>Casa</GroupLabel>
      <GroupedList as="div">
        <InviteRow
          type="button"
          onClick={() => navigator.clipboard?.writeText(user.houseId)}
        >
          <Copy weight="bold" />
          <span>
            Copiar código da casa
            <small>
              Na tela de cadastro, a pessoa escolhe "Entrar em Casa Existente"
              e cola este código.
            </small>
          </span>
        </InviteRow>
      </GroupedList>
    </Section>
  ) : null;

  const chartBlock = (
    <Card>
      <SectionTitle>Entradas e saídas</SectionTitle>
      {overview.error ? (
        <ErrorBanner>{overview.error}</ErrorBanner>
      ) : overview.data ? (
        <MonthsChart months={overview.data} />
      ) : (
        <Loading />
      )}
    </Card>
  );

  return (
    <AppLayout
      title={`Olá, ${user?.name?.split(" ")[0] ?? ""}`}
      onRefresh={() =>
        Promise.all([summary.reload(), overview.reload()])
      }
    >
      {summary.error && <ErrorBanner>{summary.error}</ErrorBanner>}

      {statsBlock}

      <TodayCard items={dueToday} />

      {isMobile ? (
        <>
          {shortcutsBlock}
          {duesBlock}
          {cardsBlock}
          {inviteBlock}
        </>
      ) : (
        <Dashboard>
          <DashColumn>
            {chartBlock}
            {duesBlock}
          </DashColumn>
          <DashColumn>
            <ForecastCard
              months={overview.data}
              loading={overview.loading}
            />
            {/* no desktop os atalhos já estão na barra lateral */}
            {!isDesktop && shortcutsBlock}
            {cardsBlock}
            {inviteBlock}
          </DashColumn>
        </Dashboard>
      )}
      {paying && (
        <PayCreditCardSheet
          key={paying.id}
          card={paying}
          month={month}
          closing={payClosing}
          onClose={() => setPaying(null)}
          onPaid={async () => {
            setPaying(null);
            await Promise.all([summary.reload(), overview.reload()]);
          }}
        />
      )}
    </AppLayout>
  );
};

export default Home;
