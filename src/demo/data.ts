import type {
  CreditCard,
  CreditCardPayment,
  CreditCardRef,
  CreditCardsSummary,
  InvoiceItems,
  InvoiceStatementData,
  InvoiceStatus,
} from "../interfaces/creditCard";
import type {
  Debt,
  Expense,
  HouseMember,
  Income,
  MonthIncome,
  MonthSubscription,
  Receivable,
  ReceivableInstallment,
} from "../interfaces/finance";
import type { Settlement, SettlementItem } from "../interfaces/settlement";
import type { Spending } from "../interfaces/spending";
import {
  currentMonth,
  dateInputToISO,
  dayInMonth,
  shiftMonth,
  sumMoney,
  todayISODate,
  toNumber,
} from "../utils/format";
import { demoMember } from "./session";

const HISTORY = 3;
const CARD_ID = "demo-cartao";
const HOUSE_ID = demoMember.houseId;
const LIMIT = 6000;
const INSTALLMENTS = 10;
const DUE_DAY = 8;
const CLOSING_DAY = 31;

const ana = { id: demoMember.id, name: demoMember.name };
const bruno = { id: "demo-bruno", name: "Bruno Reis" };
const carla = { id: "demo-carla", name: "Carla Nunes" };

const people = [
  { ...ana, share: 0.5, pixKey: demoMember.pixKey ?? null },
  { ...bruno, share: 0.3, pixKey: "bruno@example.com" },
  { ...carla, share: 0.2, pixKey: "carla@example.com" },
];

const cardRef: CreditCardRef = {
  id: CARD_ID,
  bank: "nubank",
  dueDay: DUE_DAY,
  memberId: ana.id,
};

const iso = (day: string) => dateInputToISO(day) as string;

const start = () => shiftMonth(currentMonth(), -HISTORY);

const monthsApart = (from: string, to: string) => {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + toMonth - fromMonth;
};

const isPast = (month: string) => month < currentMonth();

const hasHistory = (month: string) =>
  month >= start() && month <= currentMonth();

const upToToday = (month: string, day: number) => {
  const date = dayInMonth(month, day);
  const today = todayISODate();
  return date > today ? today : date;
};

export const members = (): HouseMember[] =>
  people.map(({ id, name, pixKey }) => ({
    id,
    name,
    pixKey,
    email: id === ana.id ? demoMember.email : null,
    monthlyIncome: id === ana.id ? demoMember.monthlyIncome : null,
    role: id === ana.id ? "admin" : "resident",
    joinedMonth: null,
    leftMonth: null,
  }));

export const monthIncome = (month: string): MonthIncome => ({
  month,
  amount: demoMember.monthlyIncome,
  estimated: false,
  past: isPast(month),
  editable: !isPast(month),
});

export const expenses = (month: string): Expense[] => {
  if (!hasHistory(month)) return [];
  const bill = (
    id: string,
    title: string,
    amount: number,
    day: number,
    payer: typeof ana | null,
    status: Expense["status"],
  ): Expense => ({
    id: `demo-${id}-${month}`,
    houseId: HOUSE_ID,
    title,
    amount,
    frequency: "monthly",
    dueDate: iso(dayInMonth(month, day)),
    isShared: payer !== null,
    paidByMemberId: payer?.id ?? null,
    paidByMember: payer,
    ownerMemberId: payer?.id ?? ana.id,
    ownerMember: payer ?? ana,
    status,
    billingMonth: month,
    createdAt: iso(dayInMonth(month, 1)),
    creditCardId: null,
    creditCard: null,
  });
  const settled = dayInMonth(month, 28) < todayISODate();
  return [
    bill("aluguel", "Aluguel", 1800, 10, ana, "paid_by_member"),
    bill("energia", "Energia", 240, 15, bruno, "paid_by_member"),
    bill("internet", "Internet", 120, 20, carla, "paid_by_member"),
    bill(
      "plano",
      "Plano de saúde",
      320,
      28,
      null,
      settled ? "paid_by_pool" : "pending",
    ),
  ];
};

export const debts = (month: string): Debt[] => {
  const first = shiftMonth(currentMonth(), -2);
  const number = monthsApart(first, month) + 1;
  if (number < 1 || number > INSTALLMENTS) return [];
  return [
    {
      id: `demo-geladeira-${number}`,
      houseId: HOUSE_ID,
      debtorMemberId: null,
      debtorMember: null,
      paidByMemberId: null,
      paidByMember: null,
      title: "Geladeira",
      amount: 210,
      type: "family",
      status: "open",
      targetMonth: month,
      dueDate: iso(dayInMonth(month, 5)),
      installmentNumber: number,
      installmentTotal: INSTALLMENTS,
      installmentGroupId: "demo-geladeira",
      creditorName: null,
      creditorPixKey: null,
      createdAt: iso(dayInMonth(first, 1)),
      creditCardId: CARD_ID,
      creditCard: cardRef,
    },
  ];
};

export const subscriptions = (month: string): MonthSubscription[] => {
  if (month < start()) return [];
  const base = {
    houseId: HOUSE_ID,
    ownerMemberId: ana.id,
    ownerMember: ana,
    startMonth: start(),
    endMonth: null,
    createdAt: iso(dayInMonth(start(), 1)),
    billingMonth: month,
  };
  return [
    {
      ...base,
      id: "demo-streaming",
      title: "Streaming",
      amount: 55.9,
      currentAmount: 55.9,
      type: "family",
      splitCount: 1,
      billingDay: 1,
      dueDate: iso(dayInMonth(month, 1)),
      cardLinkedAt: iso(dayInMonth(start(), 1)),
      creditCardId: CARD_ID,
      creditCard: cardRef,
      currentCreditCardId: CARD_ID,
      shareAmount: 18.63,
      paid: false,
      automatic: true,
    },
    {
      ...base,
      id: "demo-academia",
      title: "Academia",
      amount: 99.9,
      currentAmount: 99.9,
      type: "individual",
      splitCount: 1,
      billingDay: 25,
      dueDate: iso(dayInMonth(month, 25)),
      cardLinkedAt: null,
      creditCardId: null,
      creditCard: null,
      currentCreditCardId: null,
      shareAmount: 99.9,
      paid: dayInMonth(month, 25) < todayISODate(),
      automatic: false,
    },
  ];
};

export const spendings = (month: string): Spending[] => {
  if (!hasHistory(month)) return [];
  const spending = (
    id: string,
    description: string,
    spendingCategory: string,
    amount: number,
    day: number,
    options: Partial<Spending> = {},
  ): Spending => ({
    id: `demo-${id}-${month}`,
    description,
    amount,
    suggestedAmount: null,
    spentAt: upToToday(month, day),
    spendingCategory,
    isShared: false,
    isPurchased: true,
    paymentMethod: "cash",
    creditCardId: null,
    creditCard: null,
    paidByMemberId: ana.id,
    paidByMember: ana,
    needsDateReview: false,
    billingMonth: month,
    ...options,
  });
  const onCard: Partial<Spending> = {
    paymentMethod: "card",
    creditCardId: CARD_ID,
    creditCard: cardRef,
  };
  return [
    spending("mercado", "Supermercado", "Mercado", 480.5, 3, {
      ...onCard,
      isShared: true,
    }),
    spending("farmacia", "Farmácia", "Saúde", 64.9, 6, onCard),
    spending("feira", "Feira", "Mercado", 96.3, 7, {
      isShared: true,
      paidByMemberId: bruno.id,
      paidByMember: bruno,
    }),
    spending("padaria", "Padaria", "Alimentação", 38, 11),
    spending("almoco", "Almoço", "Alimentação", 84.9, 12, {
      paymentMethod: "voucher",
    }),
    spending("cinema", "Cinema e jantar", "Lazer", 92.4, 14, onCard),
  ].sort((a, b) => (b.spentAt ?? "").localeCompare(a.spentAt ?? ""));
};

export const incomes = (month: string): Income[] => {
  if (!hasHistory(month)) return [];
  const income = (
    id: string,
    title: string,
    amount: number,
    kind: Income["kind"],
    day: number,
  ): Income => ({
    id: `demo-${id}-${month}`,
    houseId: HOUSE_ID,
    memberId: ana.id,
    member: ana,
    title,
    amount,
    kind,
    received: dayInMonth(month, day) <= todayISODate(),
    billingMonth: month,
    isShared: false,
    expectedDate: iso(dayInMonth(month, day)),
    createdAt: iso(dayInMonth(month, 1)),
  });
  return [
    income("vale", "Vale-refeição", 600, "voucher", 1),
    income("salario", "Salário", 5000, "salary", 5),
  ];
};

export const receivables = (): Receivable[] => {
  const month = currentMonth();
  const id = "demo-ingressos";
  const installments: ReceivableInstallment[] = [
    {
      id: `${id}-1`,
      receivableId: id,
      number: 1,
      amount: 90,
      dueDate: iso(dayInMonth(shiftMonth(month, -1), 20)),
      paidAt: iso(dayInMonth(shiftMonth(month, -1), 20)),
    },
    {
      id: `${id}-2`,
      receivableId: id,
      number: 2,
      amount: 90,
      dueDate: iso(dayInMonth(shiftMonth(month, 1), 20)),
      paidAt: null,
    },
  ];
  return [
    {
      id,
      houseId: HOUSE_ID,
      memberId: ana.id,
      kind: "personal",
      debtorName: "Lívia",
      debtorPhone: null,
      title: "Ingressos do show",
      originalAmount: 180,
      discount: 0,
      amount: 180,
      saleDate: null,
      paymentMethod: "pix",
      notes: null,
      createdAt: iso(dayInMonth(shiftMonth(month, -1), 1)),
      installments,
      status: "partial",
      paidCount: 1,
      installmentTotal: installments.length,
      receivedAmount: 90,
      remainingAmount: 90,
      nextDueDate: installments[1].dueDate,
    },
  ];
};

const invoiceItems = (month: string): InvoiceItems => {
  const cycle = shiftMonth(month, -1);
  return {
    expenses: [],
    debts: debts(cycle).map((debt) => ({
      id: debt.id,
      title: debt.title,
      amount: toNumber(debt.amount),
      type: debt.type,
      status: debt.status,
      targetMonth: debt.targetMonth,
      dueDate: debt.dueDate,
      installmentNumber: debt.installmentNumber ?? null,
      installmentTotal: debt.installmentTotal ?? null,
    })),
    subscriptions: subscriptions(cycle)
      .filter((subscription) => subscription.creditCardId)
      .map((subscription) => ({
        id: subscription.id,
        title: subscription.title,
        amount: toNumber(subscription.amount),
        type: subscription.type,
        billingDay: subscription.billingDay,
        startMonth: subscription.startMonth,
        endMonth: subscription.endMonth,
        billingMonth: cycle,
        chargeDate: subscription.dueDate,
        automatic: true,
        markedPaid: false,
      })),
    supplies: spendings(cycle)
      .filter((spending) => spending.creditCardId)
      .map((spending) => ({
        id: spending.id,
        title: spending.description,
        amount: spending.amount ?? 0,
        category: spending.spendingCategory,
        spendingCategory: spending.spendingCategory,
        spentAt: spending.spentAt,
        billingMonth: spending.billingMonth,
      })),
  };
};

const itemsTotal = (items: InvoiceItems) =>
  sumMoney(
    [
      ...items.expenses,
      ...items.debts,
      ...items.subscriptions,
      ...items.supplies,
    ].map((item) => item.amount),
  );

const invoiceTotal = (month: string) => itemsTotal(invoiceItems(month));

const isInvoicePaid = (month: string) => month <= currentMonth();

const unpaidBefore = (month: string) => {
  const totals: number[] = [];
  for (let m = shiftMonth(currentMonth(), 1); m < month; m = shiftMonth(m, 1)) {
    totals.push(invoiceTotal(m));
  }
  return sumMoney(totals);
};

const invoicePayments = (month: string): CreditCardPayment[] => {
  const amount = invoiceTotal(month);
  if (!isInvoicePaid(month) || amount === 0) return [];
  const [year, monthNumber] = month.split("-").map(Number);
  const paidAt = iso(upToToday(month, 4));
  return [
    {
      id: `demo-pagamento-${month}`,
      creditCardId: CARD_ID,
      amount,
      month: monthNumber,
      year,
      billingMonth: month,
      paidAt,
      note: null,
      createdAt: paidAt,
      source: "own_money",
      linkedDebtId: null,
      linkedDebt: null,
      allocations: [{ billingMonth: month, amount }],
      credit: 0,
      unlisted: 0,
    },
  ];
};

const invoice = (month: string) => {
  const items = invoiceItems(month);
  const total = itemsTotal(items);
  const paid = isInvoicePaid(month) ? total : 0;
  const cycle = shiftMonth(month, -1);
  const status: InvoiceStatus = isPast(cycle) ? "paid" : "open";
  return {
    billingMonth: month,
    cycleStart: iso(dayInMonth(cycle, 1)),
    cycleEnd: iso(dayInMonth(cycle, CLOSING_DAY)),
    dueDate: iso(dayInMonth(month, DUE_DAY)),
    status,
    total,
    paid,
    remaining: sumMoney([total, -paid]),
    creditCarriedIn: 0,
    excessDefault: "credit" as const,
    items,
  };
};

const usedLimit = () => {
  const open = shiftMonth(currentMonth(), 1);
  const later = Array.from({ length: INSTALLMENTS }, (_, index) =>
    debts(shiftMonth(open, index)),
  ).flat();
  return sumMoney([invoiceTotal(open), ...later.map((debt) => debt.amount)]);
};

export const creditCard = (month: string): CreditCard => {
  const current = invoice(month);
  const used = usedLimit();
  const createdAt = iso(dayInMonth(start(), 1));
  return {
    id: CARD_ID,
    memberId: ana.id,
    bank: "nubank",
    limit: LIMIT,
    initialUsedLimit: 0,
    closingDay: CLOSING_DAY,
    dueDay: DUE_DAY,
    createdAt,
    updatedAt: createdAt,
    isArchived: false,
    archivedAt: null,
    hasHistory: true,
    billingMonth: month,
    dueDate: current.dueDate,
    cycleStart: current.cycleStart,
    cycleEnd: current.cycleEnd,
    status: current.status,
    usedLimit: used,
    availableLimit: sumMoney([LIMIT, -used]),
    overLimit: 0,
    creditAvailable: 0,
    creditCarriedIn: 0,
    creditCarriedOut: 0,
    previousRemaining: unpaidBefore(month),
    monthlyInvoice: current.total,
    unlistedAmount: 0,
    excessDefault: "credit",
    creditPayments: [],
    monthlyPaid: current.paid,
    monthlyRemaining: current.remaining,
    monthlyCommitment: current.total,
    items: current.items,
    payments: invoicePayments(month),
    openInvoice: invoice(shiftMonth(currentMonth(), 1)),
  };
};

export const cardsSummary = (month: string): CreditCardsSummary => {
  const card = creditCard(month);
  const { items } = card;
  return {
    billingMonth: month,
    totalCreditLimit: card.limit,
    totalCreditUsed: card.usedLimit,
    totalCreditAvailable: card.availableLimit,
    totalMonthlyInvoice: card.monthlyInvoice,
    totalMonthlyPaid: card.monthlyPaid,
    totalMonthlyRemaining: card.monthlyRemaining,
    totalMonthlyCommitment: card.monthlyCommitment,
    cardsSummary: [card],
    agenda:
      card.monthlyInvoice > 0
        ? [
            {
              type: "credit_card_invoice",
              creditCardId: card.id,
              bank: card.bank,
              date: card.dueDate,
              status: card.status,
              invoice: card.monthlyInvoice,
              paid: card.monthlyPaid,
              remaining: card.monthlyRemaining,
              items: [
                ...items.debts.map((item) => ({
                  ...item,
                  kind: "debt" as const,
                })),
                ...items.subscriptions.map((item) => ({
                  ...item,
                  kind: "subscription" as const,
                })),
                ...items.supplies.map((item) => ({
                  ...item,
                  kind: "supply" as const,
                })),
              ],
            },
          ]
        : [],
    linkedItemIds: {
      expenses: [],
      debts: [...debts(month), ...items.debts].map((debt) => debt.id),
      subscriptions: month < start() ? [] : ["demo-streaming"],
      supplies: items.supplies.map((item) => item.id),
    },
  };
};

const cents = (value: number) => Math.round(value * 100);

const centsText = (value: number) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 }).format(
    value / 100,
  );

const statementGroup = <T extends { amountCents: number }>(items: T[]) => ({
  totalCents: items.reduce((total, item) => total + item.amountCents, 0),
  items,
});

export const statement = (month: string): InvoiceStatementData => {
  const card = creditCard(month);
  const { items } = card;
  const charges = cents(card.monthlyInvoice);
  const previous = cents(card.previousRemaining ?? 0);
  const paid = cents(card.monthlyPaid);
  const remaining = cents(card.monthlyRemaining);
  const open = previous + remaining;
  const terms: InvoiceStatementData["summary"]["terms"] = [
    { key: "charges" as const, sign: 1 as const, cents: charges },
    { key: "previousBalance" as const, sign: 1 as const, cents: previous },
    { key: "payments" as const, sign: -1 as const, cents: paid },
  ].filter((term) => term.cents > 0);
  const left = terms
    .map(({ sign, cents: value }, index) =>
      index === 0
        ? centsText(value)
        : `${sign === 1 ? "+" : "−"} ${centsText(value)}`,
    )
    .join(" ");
  return {
    creditCardId: card.id,
    bank: card.bank,
    isArchived: false,
    billingMonth: month,
    period: {
      cycleStart: (card.cycleStart ?? "").slice(0, 10),
      cycleEnd: (card.cycleEnd ?? "").slice(0, 10),
    },
    dueDate: card.dueDate.slice(0, 10),
    status: card.status ?? "open",
    groups: {
      spendings: statementGroup(
        items.supplies
          .map((item) => ({
            id: item.id,
            description: item.title,
            category: item.spendingCategory,
            spentAt: item.spentAt,
            amountCents: cents(item.amount),
          }))
          .sort((a, b) => (a.spentAt ?? "").localeCompare(b.spentAt ?? "")),
      ),
      subscriptions: statementGroup(
        items.subscriptions.map((item) => ({
          id: item.id,
          description: item.title,
          chargeDate: (item.chargeDate ?? "").slice(0, 10),
          automatic: true,
          amountCents: cents(item.amount),
        })),
      ),
      expenses: statementGroup([]),
      debts: statementGroup(
        items.debts.map((item) => ({
          id: item.id,
          description: item.title,
          dueDate: item.dueDate?.slice(0, 10) ?? null,
          installmentNumber: item.installmentNumber,
          installmentTotal: item.installmentTotal,
          amountCents: cents(item.amount),
        })),
      ),
      payments: statementGroup(
        card.payments.map((payment) => ({
          id: payment.id,
          paidAt: payment.paidAt,
          source: "own_money" as const,
          note: payment.note,
          linkedDebt: null,
          amountCents: cents(payment.amount),
        })),
      ),
    },
    summary: {
      totalCents: charges,
      unlistedCents: 0,
      previousBalanceCents: previous,
      coveredByInitialLimitCents: 0,
      creditCarriedInCents: 0,
      paymentsCents: paid,
      laterPaymentsCents: 0,
      remainingCents: remaining,
      previousRemainingCents: previous,
      creditCarriedOutCents: 0,
      result: { kind: open > 0 ? "remaining" : "settled", cents: open },
      equation: `${left || centsText(0)} = ${centsText(open)}`,
      terms,
    },
  };
};

export const settlement = (month: string): Settlement => {
  const sharedItems: SettlementItem[] = [
    ...expenses(month)
      .filter((expense) => expense.isShared)
      .map((expense) => ({
        kind: "expense" as const,
        id: expense.id,
        title: expense.title,
        date: expense.dueDate?.slice(0, 10) ?? null,
        paidByMemberId: expense.paidByMemberId,
        amount: toNumber(expense.amount),
      })),
    ...subscriptions(month)
      .filter((subscription) => subscription.type === "family")
      .map((subscription) => ({
        kind: "subscription" as const,
        id: subscription.id,
        title: subscription.title,
        date: subscription.dueDate.slice(0, 10),
        paidByMemberId: subscription.ownerMemberId,
        amount: toNumber(subscription.amount),
      })),
    ...spendings(month)
      .filter((spending) => spending.isShared)
      .map((spending) => ({
        kind: "spending" as const,
        id: spending.id,
        title: spending.description,
        date: spending.spentAt,
        paidByMemberId: spending.paidByMemberId,
        amount: spending.amount ?? 0,
      })),
  ];
  const sharedDebts: SettlementItem[] = debts(month).map((debt) => ({
    kind: "debt",
    id: debt.id,
    title: debt.title,
    date: debt.dueDate?.slice(0, 10) ?? null,
    paidByMemberId: ana.id,
    amount: toNumber(debt.amount),
  }));
  const items = [...sharedItems, ...sharedDebts];
  const totalExpenses = sumMoney(sharedItems.map((item) => item.amount));
  const totalSharedDebts = sumMoney(sharedDebts.map((item) => item.amount));
  const balances = people.map(({ id, name, pixKey, share }) => {
    const expectedShare = sumMoney([totalExpenses * share]);
    const debtsOwed = sumMoney([totalSharedDebts * share]);
    const directPayments = sumMoney(
      items
        .filter((item) => item.paidByMemberId === id)
        .map((item) => item.amount),
    );
    const beforeSettling = sumMoney([
      directPayments,
      -expectedShare,
      -debtsOwed,
    ]);
    const settled = isPast(month) ? beforeSettling : 0;
    const netBalance = sumMoney([beforeSettling, -settled]);
    const status: Settlement["balances"][number]["status"] =
      netBalance < 0 ? "DEBTOR" : netBalance > 0 ? "CREDITOR" : "SETTLED";
    return {
      memberId: id,
      name,
      pixKey,
      incomeRatio: share,
      expectedShare,
      directPayments,
      debtsOwed,
      settlementsPaid: Math.max(0, -settled),
      settlementsReceived: Math.max(0, settled),
      incomeEstimated: false,
      netBalance,
      status,
    };
  });
  return {
    houseName: "Casa da demonstração",
    billingMonth: month,
    housePixAccount: { receiverName: ana.name, pixKey: people[0].pixKey },
    totalExpenses,
    totalSharedDebts,
    balances,
    transfers: balances
      .filter((balance) => balance.netBalance < 0)
      .map((balance) => ({
        fromMemberId: balance.memberId,
        toMemberId: ana.id,
        amount: -balance.netBalance,
      })),
    items,
    settlements: balances
      .filter((balance) => balance.settlementsPaid > 0)
      .map((balance) => ({
        id: `demo-acerto-${balance.memberId}-${month}`,
        billingMonth: month,
        fromMemberId: balance.memberId,
        toMemberId: ana.id,
        amount: balance.settlementsPaid,
        paidOn: dayInMonth(month, 28),
      })),
    openDebts: { count: 0, total: 0, items: [] },
    debtsWithoutPayer: { count: 0, total: 0, items: [] },
    spendingsWithoutPayer: { count: 0, total: 0, items: [] },
  };
};

export const monthFlow = (month: string) => {
  const cards = cardsSummary(month);
  const monthExpenses = expenses(month);
  const monthSubscriptions = subscriptions(month);
  const monthIncomes = incomes(month);
  const ownPart = <T>(
    items: T[],
    amountOf: (item: T) => unknown,
    isShared: (item: T) => boolean,
  ) =>
    sumMoney(
      items.map(
        (item) =>
          toNumber(amountOf(item) as number) *
          (isShared(item) ? people[0].share : 1),
      ),
    );
  const outflow = {
    expenses: ownPart(
      monthExpenses,
      (expense) => expense.amount,
      (expense) => expense.isShared,
    ),
    debts: 0,
    subscriptions: ownPart(
      monthSubscriptions.filter((subscription) => !subscription.creditCardId),
      (subscription) => subscription.amount,
      (subscription) => subscription.type === "family",
    ),
    spendings: ownPart(
      spendings(month).filter((spending) => spending.paymentMethod === "cash"),
      (spending) => spending.amount,
      (spending) => spending.isShared,
    ),
    invoices: cards.totalMonthlyPaid,
  };
  const total = sumMoney(Object.values(outflow));
  const income = sumMoney(
    monthIncomes
      .filter((item) => item.kind !== "voucher")
      .map((item) => item.amount),
  );
  const cash = sumMoney([income, -total]);
  const cardLimit = cards.totalCreditAvailable;
  return {
    month,
    expenses: monthExpenses,
    debts: debts(month),
    subscriptions: monthSubscriptions,
    cards,
    incomes: monthIncomes,
    remaining: {
      cash,
      cardLimit,
      total: sumMoney([cash, cardLimit]),
      income,
      outflow: { ...outflow, total },
      openInvoice: cards.totalMonthlyRemaining,
      borrowedPayments: 0,
      houseShare: people[0].share,
    },
  };
};
