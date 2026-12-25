export interface SettlementBalance {
  memberId: string;
  name: string;
  pixKey: string | null;
  incomeRatio: number;
  expectedShare: number;
  directPayments: number;
  debtsOwed: number;
  netBalance: number;
  status: "DEBTOR" | "CREDITOR" | "SETTLED";
}

export interface SettlementTransfer {
  fromMemberId: string;
  toMemberId: string | null;
  amount: number;
}

export interface SettlementItem {
  kind: "expense" | "subscription" | "spending" | "debt";
  id: string;
  title: string;
  date: string | null;
  paidByMemberId: string | null;
  amount: number;
}

export interface Settlement {
  houseName: string;
  billingMonth: string;
  housePixAccount: { receiverName: string; pixKey: string | null };
  totalExpenses: number;
  totalSharedDebts: number;
  balances: SettlementBalance[];
  transfers: SettlementTransfer[];
  items: SettlementItem[];
  spendingsWithoutPayer: {
    count: number;
    total: number;
    items: SettlementItem[];
  };
}
