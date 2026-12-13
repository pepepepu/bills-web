import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import styled from "styled-components";
import { MonthDock, SideNav } from "../components";
import { useAuth } from "../hooks/useAuth";
import { useDevice } from "../hooks/useDevice";
import {
  Agenda,
  Bills,
  Calculator,
  Debts,
  Hero,
  Home,
  Incomes,
  Login,
  Receivables,
  Register,
  Settings,
  Subscriptions,
  Supplies,
} from "../pages";

const Shell = styled.div`
  height: 100dvh;
  display: flex;
`;

const ShellMain = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;

/**
 * Telas logadas. No desktop a navegação lateral e o seletor de mês ficam aqui, fora das telas,
 * para não ser recriada (nem reanimada) a cada troca de tela.
 */
const MONTHLESS = ["/configuracoes"];

function PrivateShell() {
  const { isAuthenticated, logout } = useAuth();
  const { isDesktop } = useDevice();
  const { pathname } = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isDesktop) return <Outlet />;
  return (
    <Shell>
      <SideNav onLogout={logout} />
      <ShellMain>
        <Outlet />
        {!MONTHLESS.some((p) => pathname.startsWith(p)) && <MonthDock />}
      </ShellMain>
    </Shell>
  );
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/home" replace /> : <>{children}</>;
}

const privatePages = [
  { path: "/home", element: <Home /> },
  { path: "/entradas", element: <Incomes /> },
  { path: "/contas", element: <Bills /> },
  { path: "/dividas", element: <Debts /> },
  { path: "/agenda", element: <Agenda /> },
  { path: "/compras", element: <Supplies /> },
  { path: "/assinaturas", element: <Subscriptions /> },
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
