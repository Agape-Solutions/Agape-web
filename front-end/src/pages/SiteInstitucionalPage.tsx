/** Site Institucional (público, rota "/"). Somente front-end; textos baseados no briefing. */
import { Link } from 'react-router-dom';
import { Activity, ArrowDown, ArrowRight, BarChart3, HeartPulse, Search, ShieldCheck, Stethoscope } from 'lucide-react';
import { KineoLogo } from '../components/ui/KineoLogo';
import { useApp } from '../contexts/AppContext';
import './SiteInstitucionalPage.css';

const RECURSOS = [
  { icon: Activity, number: '01', title: 'Acompanhamento clínico', text: 'Dias de internação, ventilação e oxigênio organizados em um só lugar.' },
  { icon: Stethoscope, number: '02', title: 'Evolução funcional', text: 'Acompanhe a mobilização e a evolução do paciente ao longo da internação.' },
  { icon: BarChart3, number: '03', title: 'Visão integrada', text: 'Indicadores claros para apoiar a equipe na rotina e na tomada de decisão.' },
];

export function SiteInstitucionalPage() {
  const { user } = useApp();
  const destino = user ? '/dashboard' : '/login';

  return (
    <div className="site">
      <header className="site-header">
        <a className="site-brand" href="#inicio" aria-label="Kineo, início"><KineoLogo /></a>
        <nav className="site-nav" aria-label="Navegação principal">
          <a href="#solucao">A solução</a><a href="#recursos">Recursos</a>
        </nav>
        <Link className="site-cta" to={destino}>{user ? 'Acessar sistema' : 'Entrar no sistema'}<ArrowRight size={17} /></Link>
      </header>
      <main className="site-main" id="inicio">
        <section className="site-hero" id="solucao">
          <div className="site-hero-copy">
            <span className="site-eyebrow"><span /> GESTÃO FISIOTERAPÊUTICA HOSPITALAR</span>
            <h1>Cuidado que se move.<br /><em>Gestão que acompanha.</em></h1>
            <p>Uma visão integrada do acompanhamento fisioterapêutico para conectar dados, rotina clínica e evolução do paciente durante a internação.</p>
            <div className="site-hero-actions">
              <Link className="site-cta site-cta-primary" to={destino}>{user ? 'Acessar sistema' : 'Acessar plataforma'}<ArrowRight size={18} /></Link>
              <a className="site-scroll-link" href="#recursos"><span><ArrowDown size={16} /></span>Conheça a solução</a>
            </div>
            <div className="site-trust"><ShieldCheck size={17} /><span>Desenvolvido com a equipe de fisioterapia</span></div>
          </div>
          <div className="site-hero-art" aria-label="Visão ilustrativa de dados clínicos integrados">
            <div className="site-orbit site-orbit-one" /><div className="site-orbit site-orbit-two" />
            <div className="site-heart"><HeartPulse size={52} /><strong>Kineo</strong><span>cuidado em movimento</span></div>
            <div className="site-float site-float-top"><span className="site-float-icon"><Activity size={18} /></span><span><small>EVOLUÇÃO FUNCIONAL</small><b>Acompanhamento contínuo</b></span><i>↗</i></div>
            <div className="site-float site-float-bottom"><span className="site-float-icon mint"><BarChart3 size={18} /></span><span><small>DADOS INTEGRADOS</small><b>Mais clareza para a equipe</b></span></div>
            <div className="site-art-dot dot-one"/><div className="site-art-dot dot-two"/>
          </div>
        </section>
        <section className="site-mission">
          <span className="site-section-tag">A PROPOSTA</span>
          <p>Menos informação espalhada.<br /><strong>Mais tempo para acompanhar quem importa.</strong></p>
          <span className="site-mission-icon"><Search size={22} /></span>
        </section>
        <section className="site-resources" id="recursos">
          <div className="site-section-heading"><div><span className="site-section-tag">UMA VISÃO COMPLETA</span><h2>Informação que acompanha<br />cada etapa do cuidado.</h2></div><p>O Kineo reúne dados e indicadores para facilitar o acompanhamento da jornada do paciente no ambiente hospitalar.</p></div>
          <div className="site-grid">
            {RECURSOS.map(({ icon: Icon, number, title, text }) => <article className="site-feature" key={number}><div className="site-feature-top"><span className="site-feature-icon"><Icon size={21} /></span><span>{number}</span></div><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </section>
      </main>
      <footer className="site-footer"><KineoLogo compact /><span>Ágape Solutions · Tecnologia a serviço do cuidado</span><a href="#inicio">Voltar ao topo ↑</a></footer>
    </div>
  );
}
