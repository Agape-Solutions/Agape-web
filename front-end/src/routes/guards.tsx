/** Proteção de rotas por sessão e por perfil. */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { AcessoRestritoPage } from '../pages/StatusPages';

export function ProtectedRoute() {
  const { user } = useApp();
  const { pathname } = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname }} />;
}

export function SupervisorRoute() {
  const { isSupervisor } = useApp();
  return isSupervisor ? <Outlet /> : <AcessoRestritoPage />;
}
