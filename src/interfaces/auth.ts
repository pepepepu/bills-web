export interface Member {
  id: string;
  houseId: string;
  name: string;
  email: string;
  monthlyIncome: number;
  pixKey?: string | null;
  role: "admin" | "resident";
  /** Dia em que começa a janela de pagamentos (1-28). */
  cycleStartDay?: number;
  /** Lembretes de vencimento por e-mail. */
  emailNotifications?: boolean;
  /** Quantos dias antes avisar (0 = só no dia). */
  notifyDaysBefore?: number;
  /** Também avisar contas atrasadas. */
  notifyOverdue?: boolean;
  /** Tema do app ("system" segue o aparelho). */
  themePreference?: "light" | "dark" | "system";
  /** Modo vendedor: libera a aba de vendas em "A receber". */
  sellerMode?: boolean;
  createdAt?: string;
}

export interface RegisterRequest {
  houseName?: string;
  houseId?: string;
  name: string;
  email: string;
  password: string;
  monthlyIncome: number;
  pixKey?: string;
  role?: "admin" | "resident";
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  member: Member;
  token: string;
}

export interface AuthContextData {
  user: Member | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  startDemo: () => void;
  logout: () => void;
  /** Atualiza os dados do usuário salvos (ex.: renda fixa editada). */
  updateUser: (data: Partial<Member>) => void;
  clearError: () => void;
}
