/** TL01: login (integrado com a API). */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, Stethoscope, UserRoundCog } from 'lucide-react';
import { USE_API } from '../config/api';
import { useApp } from '../contexts/AppContext';
import { useToast } from '../contexts/ToastContext';
import { isValidEmail } from '../utils/clinicalCalculations';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { KineoLogo } from '../components/ui/KineoLogo';
import './TL01LoginPage.css';

export function TL01LoginPage() {
  const { user, login } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; senha?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const fromPath =
    (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const nextErrors: { email?: string; senha?: string } = {};
    if (!email.trim()) {
      nextErrors.email = 'Informe seu e-mail institucional.';
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Formato de e-mail inválido.';
    }

    if (!senha.trim()) {
      nextErrors.senha = 'Informe sua senha de acesso.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const logged = await login(email, senha);
      notify({
        tone: 'success',
        title: `Bem-vindo(a), ${logged.nome}`,
        description:
          logged.cargo === 'SUPERVISOR'
            ? 'Sessão autenticada como Supervisora (visão global).'
            : 'Sessão autenticada como Fisioterapeuta.',
      });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Erro ao autenticar usuário. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setSenha('kineo123');
    setFieldErrors({});
    setAuthError(null);
  };

  return (
    <div className="tl01-page">
      <section className="tl01-brand-pane" aria-label="Apresentação institucional">
        <div className="tl01-brand-topline">
          <KineoLogo inverted />
          <span className="tl01-secure-label">
            <ShieldCheck size={15} aria-hidden="true" />
            Ambiente seguro
          </span>
        </div>

        <div className="tl01-brand-copy">
          <h1 className="tl01-slogan">
            <span className="tl01-slogan-kineo">Kineo</span> que
            <br />
            <span className="tl01-slogan-accent">cuida.</span>
          </h1>
          <p className="tl01-inst-text">
            Soluções inteligentes para transformar a gestão e o acompanhamento em
            saúde.
          </p>
          <div className="tl01-brand-rule" aria-hidden="true" />
        </div>

        <div className="tl01-brand-footer">
          <span>Ágape Solutions</span>
          <span>Allianza Fisioterapia</span>
        </div>
        <span className="tl01-decoration tl01-decoration-one" aria-hidden="true" />
        <span className="tl01-decoration tl01-decoration-two" aria-hidden="true" />
      </section>

      <main className="tl01-auth-pane">
        <div className="tl01-auth-card">
          <div className="tl01-auth-header">
            <span className="tl01-welcome">Bem-vindo</span>
            <h2 className="tl01-title">Acesse sua conta</h2>
            <p className="tl01-instruction">
              Entre com seus dados para continuar.
            </p>
          </div>

          {authError && (
            <Alert variant="error" title="Não foi possível entrar">
              {authError}
            </Alert>
          )}

          <form className="tl01-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="E-mail"
              type="email"
              autoComplete="email"
              placeholder="nome@allianza.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              leftIcon={<Mail size={17} />}
              required
            />

            <Input
              label="Senha"
              type="password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              error={fieldErrors.senha}
              leftIcon={<Lock size={17} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              loadingText="Autenticando..."
              leftIcon={<Lock size={17} />}
            >
              Entrar
            </Button>
          </form>

          {/* Atalhos de demonstração: ocultos quando a API está configurada */}
          {!USE_API && (
          <div className="tl01-demo-box">
            <div className="tl01-demo-heading">
              <span className="tl01-demo-icon"><ShieldCheck size={16} aria-hidden="true" /></span>
              <span className="tl01-demo-title">Acesso rápido para demonstração</span>
            </div>
            <p className="tl01-demo-description">
              Selecione um perfil para preencher os dados de acesso.
            </p>
            <div className="tl01-demo-actions">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<UserRoundCog size={17} />}
                onClick={() => fillDemo('leticia.sendao@allianza.com.br')}
              >
                Supervisora
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Stethoscope size={17} />}
                onClick={() => fillDemo('marques.henrique@allianza.com.br')}
              >
                Fisioterapeuta
              </Button>
            </div>
            <span className="tl01-demo-hint">Senha de demonstração: <code>kineo123</code></span>
          </div>
          )}

          <footer className="tl01-auth-footer">
            <span>© 2026 Ágape Solutions</span>
            <span className="tl01-session-note">
              Sessão protegida{USE_API ? ' por autenticação segura' : ' · simulação local'}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
