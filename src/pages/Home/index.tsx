import { Link, useNavigate } from "react-router-dom";
import styled from "styled-components";
import {
  ArrowCircleDown,
  CaretRight,
  Confetti,
  Copy,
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem 0.5rem;

  ${media.tabletAndUp} {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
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
  { to: "/receber", label: "A receber", icon: <HandArrowDown weight="fill" />, tone: "purple" },
];

/** Tela de cada tipo de lançamento (para o card "Para hoje"). */
const kindPath = {
  expense: "/contas",
  debt: "/dividas",
  subscription: "/assinaturas",
} as const;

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
      amount: e.amount,
      onOpen: () => navigate(kindPath[e.kind]),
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
              <DueRow type="button" onClick={() => navigate(kindPath[e.kind])}>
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
                <Amount>{formatBRL(e.amount)}</Amount>
                <CaretRight weight="bold" />
              </DueRow>
            </ListItem>
          ))}
        </GroupedList>
      )}
    </Section>
  );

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
            {inviteBlock}
          </DashColumn>
        </Dashboard>
      )}
    </AppLayout>
  );
};

export default Home;
