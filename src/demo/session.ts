import type { Member } from "../interfaces/auth";

const DEMO_KEY = "@Bills:demo";

export const DEMO_TOKEN = "demo";

export const DEMO_MESSAGE =
  "Esta é uma demonstração, então nada é salvo. Crie uma conta para usar de verdade.";

export const demoMember: Member = {
  id: "demo-ana",
  houseId: "demo-casa",
  name: "Ana Lima",
  email: "ana@example.com",
  monthlyIncome: 5000,
  pixKey: "ana@example.com",
  role: "admin",
  cycleStartDay: 1,
  emailNotifications: false,
  notifyDaysBefore: 2,
  notifyOverdue: true,
  sellerMode: false,
};

const readFlag = () => {
  try {
    return sessionStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
};

let active = readFlag();

export const isDemo = () => active;

export const setDemo = (next: boolean) => {
  active = next;
  try {
    if (next) sessionStorage.setItem(DEMO_KEY, "1");
    else sessionStorage.removeItem(DEMO_KEY);
  } catch {
    return;
  }
};

export const localKey = (key: string) => (active ? `${key}:demo` : key);
