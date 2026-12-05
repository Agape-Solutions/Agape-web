/** Telas de acesso restrito e de página não encontrada. */
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { useApp } from '../contexts/AppContext';
import './pages.css';

export function AcessoRestritoPage() {
  return (
    <AppShell>
      <div className="pg pg-center">
        <h1>Acesso restrito</h1>
        <p>Esta área é exclusiva do perfil Supervisor.</p>
        <Link to="/dashboard">Voltar para a Dashboard</Link>
      </div>
    </AppShell>
  );
}

export function NotFoundPage() {
  const { user } = useApp();
  return (
    <main className="pg pg-center" style={{ padding: 'var(--space-8) var(--space-4)' }}>
      <h1>Página não encontrada</h1>
      <p>O endereço pode ter mudado ou não existir.</p>
      <Link to={user ? '/dashboard' : '/login'}>{user ? 'Voltar para a Dashboard' : 'Ir para o login'}</Link>
    </main>
  );
}
