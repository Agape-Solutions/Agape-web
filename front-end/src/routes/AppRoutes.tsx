/** Mapa de rotas: site público, login, área autenticada e área exclusiva do Supervisor. */
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { NotFoundPage } from '../pages/StatusPages';
import { SiteInstitucionalPage } from '../pages/SiteInstitucionalPage';
import { TL01LoginPage } from '../pages/TL01LoginPage';
import { TL02DashboardPage } from '../pages/TL02DashboardPage';
import { TL03ConsultaIAPage } from '../pages/TL03ConsultaIAPage';
import { TL04BuscaPacientesPage } from '../pages/TL04BuscaPacientesPage';
import { TL05HospitaisPage } from '../pages/TL05HospitaisPage';
import { TL07FuncionariosPage } from '../pages/TL07FuncionariosPage';
import { ProtectedRoute, SupervisorRoute } from './guards';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SiteInstitucionalPage />} />
        <Route path="/login" element={<TL01LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<TL02DashboardPage />} />
          <Route path="/ia-relatorios" element={<TL03ConsultaIAPage />} />
          <Route path="/pacientes" element={<TL04BuscaPacientesPage />} />
          <Route element={<SupervisorRoute />}>
            <Route path="/hospitais" element={<TL05HospitaisPage />} />
            <Route path="/hospitais/cadastro" element={<TL05HospitaisPage />} />
            <Route path="/funcionarios" element={<TL07FuncionariosPage />} />
            <Route path="/funcionarios/cadastro" element={<TL07FuncionariosPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
