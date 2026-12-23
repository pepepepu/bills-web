import type { CreditCardRef } from "./creditCard";

export type ExpenseFrequency = "monthly" | "weekly" | "daily";
export type ExpenseStatus = "pending" | "paid_by_pool" | "paid_by_member";

export interface MemberRef {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  houseId: string;
  title: string;
  amount: number | string;
  frequency: ExpenseFrequency;
  dueDate: string | null;
  isShared: boolean;
  paidByMemberId: string | null;
  paidByMember?: MemberRef | null;
  /** Quem lançou. Conta "só minha" só aparece para essa pessoa. */
  ownerMemberId?: string | null;
  ownerMember?: MemberRef | null;
  status: ExpenseStatus;
  billingMonth: string;
  createdAt?: string;
  creditCardId?: string | null;
  creditCard?: CreditCardRef | null;
}

export interface ExpenseInput {
  title: string;
  amount: number;
  frequency: ExpenseFrequency;
  dueDate?: string | null;
  isShared?: boolean;
  paidByMemberId?: string | null;
  status?: ExpenseStatus;
  billingMonth: string;
  creditCardId?: string | null;
}

export type DebtType = "individual" | "family";
export type DebtStatus = "open" | "paid" | "postponed" | "rolled_over";

export interface Debt {
  id: string;
  houseId: string;
  debtorMemberId: string | null;
  debtorMember?: MemberRef | null;
  title: string;
  amount: number | string;
  type: DebtType;
  status: DebtStatus;
  targetMonth: string;
  dueDate: string | null;
  /** Parcela deste mês / total. As próximas a API já cria nos meses seguintes. */
  installmentNumber?: number | null;
  installmentTotal?: number | null;
  installmentGroupId?: string | null;
  /** Para quem se deve (opcional). */
  creditorName?: string | null;
  creditorPixKey?: string | null;
  createdAt?: string;
  creditCardId?: string | null;
  creditCard?: CreditCardRef | null;
}

export interface DebtInput {
  debtorMemberId?: string | null;
  title: string;
  amount: number;
  type: DebtType;
  status?: DebtStatus;
  targetMonth: string;
  dueDate?: string | null;
  /** Só na criação. */
  installmentNumber?: number | null;
  installmentTotal?: number | null;
  creditorName?: string | null;
  creditorPixKey?: string | null;
  creditCardId?: string | null;
}

/**
 * Assinatura mensal recorrente.
 * - individual: só o assinante vê
 * - family: cobrada de todos da casa (entra no rateio, paga pelo assinante)
 */
export type SubscriptionType = "individual" | "family";

export interface Subscription {
  id: string;
  houseId: string;
  ownerMemberId: string;
  ownerMember?: MemberRef | null;
  title: string;
  amount: number | string;
  type: SubscriptionType;
  /** Em quantas pessoas é dividida, contando o assinante. */
  splitCount: number;
  billingDay: number;
  startMonth: string;
  endMonth: string | null;
  createdAt?: string;
  creditCardId?: string | null;
  creditCard?: CreditCardRef | null;
}

/** Assinatura como vem na lista de um mês (GET /subscriptions?month=). */
export interface MonthSubscription extends Subscription {
  billingMonth: string;
  dueDate: string;
  shareAmount: number;
  paid: boolean;
}

export interface SubscriptionInput {
  title: string;
  amount: number;
  type: SubscriptionType;
  splitCount: number;
  billingDay: number;
  startMonth: string;
  endMonth?: string | null;
  creditCardId?: string | null;
}

/** cash: pago em dinheiro (conta como saída) · voucher: pago com vale */
export type SupplyPaymentMethod = "cash" | "voucher" | "card";

export interface Supply {
  id: string;
  houseId: string;
  itemName: string;
  category: string;
  estimatedCost: number | string;
  actualCost: number | string;
  isPurchased: boolean;
  billingMonth: string;
  isShared?: boolean;
  paymentMethod?: SupplyPaymentMethod;
  creditCardId?: string | null;
  creditCard?: CreditCardRef | null;
}

export interface SupplyInput {
  itemName: string;
  category: string;
  estimatedCost?: number;
  actualCost?: number;
  isPurchased?: boolean;
  billingMonth: string;
  isShared?: boolean;
  paymentMethod?: SupplyPaymentMethod;
  creditCardId?: string | null;
}

export interface HouseMember {
  id: string;
  name: string;
  email: string;
  monthlyIncome: number | string;
  pixKey?: string | null;
  role: "admin" | "resident";
  cycleStartDay?: number;
  emailNotifications?: boolean;
  notifyDaysBefore?: number;
  notifyOverdue?: boolean;
  themePreference?: "light" | "dark" | "system";
  sellerMode?: boolean;
}

/**
 * Entradas do mês (salário, extras, vales).
 * - salary: salário fixo
 * - extra: valor variável que soma na renda da pessoa no rateio da casa
 * - voucher: vale/benefício (entra no bruto, não no líquido)
 */
export type IncomeKind = "salary" | "extra" | "voucher";

export interface Income {
  id: string;
  houseId: string;
  memberId: string;
  member?: MemberRef | null;
  title: string;
  amount: number | string;
  kind: IncomeKind;
  received: boolean;
  billingMonth: string;
  /** Entrada da casa: não é de ninguém e qualquer morador altera. */
  isShared?: boolean;
  /** Previsão de quando entra. */
  expectedDate?: string | null;
  createdAt?: string;
}

export interface IncomeInput {
  title: string;
  amount: number;
  kind: IncomeKind;
  received?: boolean;
  billingMonth: string;
  isShared?: boolean;
  expectedDate?: string | null;
}

/** mine: minhas pessoais · house: entradas da casa · all: tudo da casa */
export type IncomeScope = "mine" | "house" | "available" | "all";

/**
 * Valores a receber.
 * - personal: "Quem me deve"
 * - sale: vendas (modo vendedor)
 */
export type ReceivableKind = "personal" | "sale";
export type ReceivableStatus = "open" | "partial" | "paid" | "overdue";
export type ReceivablePaymentMethod = "pix" | "cash" | "card" | "boleto" | "other";

export interface ReceivableInstallment {
  id: string;
  receivableId: string;
  number: number;
  amount: number | string;
  dueDate: string;
  paidAt: string | null;
}

export interface Receivable {
  id: string;
  houseId: string;
  memberId: string;
  kind: ReceivableKind;
  debtorName: string;
  debtorPhone: string | null;
  /** Motivo (Quem me deve) ou produto (venda). */
  title: string;
  originalAmount: number | string;
  /** Desconto fixo em R$. */
  discount: number | string;
  /** Valor final (original - desconto). */
  amount: number | string;
  saleDate: string | null;
  paymentMethod: ReceivablePaymentMethod | null;
  notes: string | null;
  createdAt: string;
  installments: ReceivableInstallment[];
  /** Calculados pela API a partir das parcelas. */
  status: ReceivableStatus;
  paidCount: number;
  installmentTotal: number;
  receivedAmount: number;
  remainingAmount: number;
  nextDueDate: string | null;
}

export interface ReceivableInput {
  kind?: ReceivableKind;
  debtorName: string;
  debtorPhone?: string | null;
  title: string;
  originalAmount: number;
  discount?: number;
  saleDate?: string | null;
  /** Vencimento da 1ª parcela; as demais vencem mês a mês. */
  firstDueDate: string;
  installmentTotal?: number;
  /** Só na criação: quantas das primeiras já foram pagas. */
  paidInstallments?: number;
  paymentMethod?: ReceivablePaymentMethod | null;
  notes?: string | null;
}
