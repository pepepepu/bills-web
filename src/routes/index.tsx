import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import styled from "styled-components";
import { AppShell, MonthDock, SideNav } from "../components";
import { useAuth } from "../hooks/useAuth";
import { useDevice } from "../hooks/useDevice";
import {
  Agenda,
  Bills,
  Calculator,
  CreditCards,
  Debts,
  Hero,
  Home,
  Incomes,
  Login,
  Receivables,
  Register,
  Settings,
  Settlement,
  Spendings,
  Subscriptions,
} from "../pages";

const Shell = styled.div`
  display: flex;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
`;

const ShellMain = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const MONTHLESS = ["/configuracoes"];

function PrivateShell() {
  const { isAuthenticated, logout } = useAuth();
  const { isDesktop } = useDevice();
  const { pathname } = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isDesktop) return <AppShell />;
  return (
    <Shell>
      <SideNav onLogout={logout} />
      <ShellMain>
        <AppShell />
        {!MONTHLESS.some((p) => pathname.startsWith(p)) && <MonthDock />}
      </ShellMain>
    </Shell>
  );
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/home" replace /> : <>{children}</>;
}

function SpendingsRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: "/gastos", search, hash }} replace />;
}

const privatePages = [
  { path: "/home", element: <Home /> },
  { path: "/entradas", element: <Incomes /> },
  { path: "/contas", element: <Bills /> },
  { path: "/dividas", element: <Debts /> },
  { path: "/agenda", element: <Agenda /> },
  { path: "/gastos", element: <Spendings /> },
  { path: "/assinaturas", element: <Subscriptions /> },
  { path: "/cartoes", element: <CreditCards /> },
  { path: "/rateio", element: <Settlement /> },
  { path: "/receber", element: <Receivables /> },
  { path: "/calculadora", element: <Calculator /> },
  { path: "/configuracoes", element: <Settings /> },
];

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PublicOnlyRoute>
              <Hero />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <Register />
            </PublicOnlyRoute>
          }
        />
        <Route element={<PrivateShell />}>
          {privatePages.map((p) => (
            <Route key={p.path} path={p.path} element={p.element} />
          ))}
        </Route>
        <Route path="/compras" element={<SpendingsRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
