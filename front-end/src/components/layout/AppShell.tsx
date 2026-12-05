/** Estrutura das telas autenticadas: menu lateral, cabeçalho e saída. */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { Badge } from '../ui/Badge';
import { KineoLogo } from '../ui/KineoLogo';
import './AppShell.css';

export interface AppShellProps {
  headerActions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ headerActions, children }: AppShellProps) {
  const { user, isSupervisor, hospitais, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const userHospital = hospitais.find((h) => h.id === user?.hospitalId);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="kineo-shell">
      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>

      {mobileMenuOpen && (
        <div
          className="kineo-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`kineo-sidebar ${mobileMenuOpen ? 'kineo-sidebar--open' : ''}`}
        aria-label="Menu lateral de navegação"
      >
        <div className="kineo-sidebar__top">
          <div className="kineo-sidebar__brand">
            <KineoLogo />
            <button
              type="button"
              className="kineo-sidebar__close-mobile"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fechar menu de navegação"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav className="kineo-nav" aria-label="Navegação principal">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `kineo-nav__link ${isActive ? 'kineo-nav__link--active' : ''}`
              }
            >
              <span className="kineo-nav__link-inner">
                <LayoutDashboard size={18} aria-hidden="true" />
                <span>Dashboard</span>
              </span>
            </NavLink>

            <NavLink
              to="/pacientes"
              className={({ isActive }) =>
                `kineo-nav__link ${isActive ? 'kineo-nav__link--active' : ''}`
              }
            >
              <span className="kineo-nav__link-inner">
                <Search size={18} aria-hidden="true" />
                <span>Busca de Pacientes</span>
              </span>
            </NavLink>

            <NavLink
              to="/ia-relatorios"
              className={({ isActive }) =>
                `kineo-nav__link ${isActive ? 'kineo-nav__link--active' : ''}`
              }
            >
              <span className="kineo-nav__link-inner">
                <Bot size={18} aria-hidden="true" />
                <span>Consulta IA</span>
              </span>
              <span className="kineo-nav__pill">Kineo IA</span>
            </NavLink>

            {isSupervisor && (
              <>
                <div className="kineo-nav__group-label">Cadastros:</div>

                <NavLink
                  to="/hospitais"
                  className={({ isActive }) =>
                    `kineo-nav__link ${isActive ? 'kineo-nav__link--active' : ''}`
                  }
                >
                  <span className="kineo-nav__link-inner">
                    <Building2 size={18} aria-hidden="true" />
                    <span>Hospitais</span>
                  </span>
                </NavLink>

                <NavLink
                  to="/funcionarios"
                  className={({ isActive }) =>
                    `kineo-nav__link ${isActive ? 'kineo-nav__link--active' : ''}`
                  }
                >
                  <span className="kineo-nav__link-inner">
                    <UserCheck size={18} aria-hidden="true" />
                    <span>Funcionários</span>
                  </span>
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="kineo-sidebar__footer">
          {user && (
            <div className="kineo-user-chip">
              <div className="kineo-user-chip__avatar" aria-hidden="true">
                <UserRound size={18} />
              </div>
              <div className="kineo-user-chip__meta">
                <span className="kineo-user-chip__name">{user.nome}</span>
                <span className="kineo-user-chip__role">
                  {user.cargo === 'SUPERVISOR'
                    ? 'Supervisora · Visão Global'
                    : `Fisioterapeuta · ${userHospital?.nome ?? 'Unidade'}`}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            className="kineo-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div className="kineo-main-col">
        <header className="kineo-topbar">
          <div className="kineo-topbar__left">
            <button
              type="button"
              className="kineo-menu-toggle"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <div>
              <div className="kineo-topbar__brand-title">Ágape Solutions</div>
              <div className="kineo-topbar__brand-sub">
                Allianza Fisioterapia · Plataforma Kineo
              </div>
            </div>
          </div>

          <div className="kineo-topbar__right">
            {headerActions}
            {user && (
              <Badge tone={isSupervisor ? 'primary' : 'info'}>
                {isSupervisor ? 'Perfil: Supervisor' : 'Perfil: Fisioterapeuta'}
              </Badge>
            )}
          </div>
        </header>

        <main id="main-content" className="kineo-main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
