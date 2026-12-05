/** TL03: consulta à IA simulada. */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Search } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { EmptyState, ErrorState, Spinner } from '../components/ui/StateFeedback';
import { useApp } from '../contexts/AppContext';
import { queryKineoAi } from '../services/aiService';
import type { AiQueryResult } from '../types/domain';
import './pages.css';

export function TL03ConsultaIAPage() {
  const { pacientesVisible, isSupervisor } = useApp();
  const [pergunta, setPergunta] = useState('');
  const [pacienteId, setPacienteId] = useState('');
  const [result, setResult] = useState<AiQueryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async (text: string) => {
    setPergunta(text);
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      setResult(await queryKineoAi(text, pacientesVisible, pacienteId || undefined));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível gerar a análise.');
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(pergunta);
  };

  const sugestoes = [
    'Resumo da evolução clínica do paciente',
    ...(isSupervisor ? ['Padrões de regressão por turno e setor'] : []),
    'Como funcionam os indicadores da Dashboard?',
  ];

  return (
    <AppShell>
      <div className="pg">
        <div className="pg-center">
          <h1>Consulta Relatório IA</h1>
          <p>Respostas simuladas, geradas somente com os registros que o seu perfil pode ver.</p>
        </div>
        <form className="pg-ask" onSubmit={submit} role="search">
          <input
            aria-label="Pergunte para o Kineo"
            placeholder="Pergunte para o Kineo"
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
          />
          <Button type="submit" loading={loading} leftIcon={<Search size={16} />}>
            Perguntar
          </Button>
        </form>
        <div className="pg-center">
          <Select
            label="Paciente / escopo (opcional)"
            value={pacienteId}
            onChange={(e) => setPacienteId(e.target.value)}
            options={[
              { value: '', label: 'Todos os pacientes autorizados' },
              ...pacientesVisible.map((p) => ({ value: p.id, label: `${p.ra} · ${p.nome}` })),
            ]}
          />
        </div>
        <div className="pg-chips" aria-label="Sugestões rápidas">
          {sugestoes.map((s) => (
            <Button key={s} variant="outline" size="sm" disabled={loading} onClick={() => void ask(s)}>
              {s}
            </Button>
          ))}
        </div>
        <div aria-live="polite">
          {loading && <Spinner label="Analisando os registros..." />}
          {error && <ErrorState description={error} onRetry={() => void ask(pergunta)} />}
          {!loading && !error && !result && (
            <EmptyState title="Nenhuma análise ainda" description="Faça uma pergunta ou escolha uma sugestão." />
          )}
          {result && (
            <Card title={result.titulo} subtitle={`Gerado às ${result.geradoEm}`}>
              <p>{result.resposta}</p>
              <ul>
                {result.destaques.map((d) => <li key={d}>{d}</li>)}
              </ul>
              <h3>Fontes utilizadas</h3>
              {result.fontesUtilizadas.length === 0 ? (
                <p>Nenhum registro utilizado.</p>
              ) : (
                <ul className="pg-sources" tabIndex={0} aria-label="Fontes utilizadas">
                  {result.fontesUtilizadas.map((f) => <li key={f}>{f}</li>)}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  );
}
