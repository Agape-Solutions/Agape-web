/** Site Institucional (público, rota "/"). Somente front-end; textos baseados no briefing. */
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { KineoLogo } from '../components/ui/KineoLogo';
import { useApp } from '../contexts/AppContext';
import './SiteInstitucionalPage.css';

const RECURSOS = [
  ['Acompanhamento clínico', 'Dias de internação, ventilação e oxigênio calculados automaticamente.'],
  ['Progressão motora', 'Classificação Progrediu, Manteve ou Regrediu a partir do protocolo de mobilização e da Escala de PERME.'],
  ['Dados completos', 'Alertas para campos em branco ou inconsistentes.'],
];

export function SiteInstitucionalPage() {
  const { user } = useApp();
  const destino = user ? '/dashboard' : '/login';

  return (
    <div className="site">
      <header className="site-header">
        <KineoLogo />
        <Link className="site-cta" to={destino}>{user ? 'Ir para a Dashboard' : 'Entrar'}</Link>
      </header>
      <main className="site-main">
        <section className="site-hero">
          <h1>Kineo que cuida.</h1>
          <p>Soluções inteligentes para transformar a gestão e o acompanhamento em saúde.</p>
        </section>
        <section className="site-grid" aria-label="Recursos">
          {RECURSOS.map(([titulo, texto]) => (
            <Card key={titulo} title={titulo}><p>{texto}</p></Card>
          ))}
        </section>
      </main>
      <footer className="site-footer">Ágape Solutions · Kineo</footer>
    </div>
  );
}
