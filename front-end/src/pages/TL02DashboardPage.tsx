/** TL02: Dashboard (somente front-end, dados locais de pacientes). */
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  Download,
  Plus,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useToast } from '../contexts/ToastContext';
import type { DashboardFilters, PacienteRecord } from '../types/domain';
import {
  calculateDiasInternacao,
  evaluatePMR,
  formatDateBr,
  validatePacienteConsistency,
} from '../utils/clinicalCalculations';
import { exportPacientesReport } from '../services/exportService';
import type { ExportFormatTarget } from '../services/exportService';
import { AppShell } from '../components/layout/AppShell';
import {
  DonutChartCard,
  VerticalBarChartCard,
} from '../components/kineo/DashboardCharts';
import { PacienteDetailModal } from '../components/kineo/PacienteDetailModal';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn } from '../components/ui/DataTable';
import { Select } from '../components/ui/Select';
import { EmptyState, ErrorState, SkeletonBlock } from '../components/ui/StateFeedback';
import './TL02DashboardPage.css';

export function TL02DashboardPage() {
  const { user, isSupervisor, hospitais, pacientesVisible } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<DashboardFilters>({
    hospitalId: 'ALL',
    setor: 'ALL',
    periodo: 'ciclo_atual',
    buscaRapida: '',
  });
  const [exportTarget, setExportTarget] = useState<ExportFormatTarget>('csv_customizado');
  const [selectedPaciente, setSelectedPaciente] = useState<PacienteRecord | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const availableHospitais = useMemo(() => {
    if (isSupervisor) return hospitais;
    return hospitais.filter((h) => h.id === user?.hospitalId);
  }, [isSupervisor, hospitais, user?.hospitalId]);

  const filteredPacientes = useMemo(() => {
    const query = filters.buscaRapida.trim().toLowerCase();
    return pacientesVisible.filter((pac) => {
      if (filters.hospitalId !== 'ALL' && pac.hospitalId !== filters.hospitalId) {
        return false;
      }
      if (filters.setor !== 'ALL' && pac.setorAtual !== filters.setor) {
        return false;
      }
      if (filters.periodo === '7d') {
        const dias = calculateDiasInternacao(pac);
        if (dias !== null && dias > 14 && pac.condicaoAlta !== 'Em acompanhamento') {
          return false;
        }
      }
      if (query) {
        const hay = `${pac.nome} ${pac.ra} ${pac.hipoteseDiagnostica} ${pac.setorAtual}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [pacientesVisible, filters]);

  const metrics = useMemo(() => {
    let extubacoes = 0;
    let reintubacoes = 0;
    let emRegressao = 0;
    let progrediu = 0;
    let avaliados = 0;
    let ativos = 0;
    let emVentilacao = 0;

    const dispCounts: Record<string, number> = {
      IOT: 0,
      TQT: 0,
      VNI: 0,
      O2: 0,
      AA: 0,
    };
    const faseCounts: Record<string, number> = {
      'Fase 0': 0,
      'Fase 1': 0,
      'Fase 2': 0,
      'Fase 3': 0,
      'Fase 4': 0,
      'Fase 5': 0,
    };
    const statusCounts: Record<string, number> = {
      'Em acompanhamento': 0,
      Alta: 0,
      Óbito: 0,
    };

    for (const p of filteredPacientes) {
      if (p.condicaoAlta === 'Em acompanhamento') ativos += 1;
      if (p.dispositivoAtual === 'IOT' || p.dispositivoAtual === 'TQT' || p.dispositivoAtual === 'VNI') {
        emVentilacao += 1;
      }

      dispCounts[p.dispositivoAtual] = (dispCounts[p.dispositivoAtual] ?? 0) + 1;
      faseCounts[`Fase ${p.funcionalidadeAtual}`] =
        (faseCounts[`Fase ${p.funcionalidadeAtual}`] ?? 0) + 1;
      statusCounts[p.condicaoAlta] = (statusCounts[p.condicaoAlta] ?? 0) + 1;

      const pmr = evaluatePMR(p.historico);
      if (pmr !== 'Avaliação Inicial') {
        avaliados += 1;
        if (pmr === 'Regrediu') emRegressao += 1;
        if (pmr === 'Progrediu') progrediu += 1;
      }

      for (const h of p.historico) {
        if (h.extubacaoEletiva) extubacoes += 1;
        if (h.reintubacaoPrecoce48h) reintubacoes += 1;
      }
    }

    const reiotPct = extubacoes > 0 ? Math.round((reintubacoes / extubacoes) * 100) : 0;
    const progressoPct = avaliados > 0 ? Math.round((progrediu / avaliados) * 100) : 0;

    return {
      reiotPct,
      extubacoes,
      reintubacoes,
      emRegressao,
      progressoPct,
      progrediu,
      avaliados,
      ativos,
      emVentilacao,
      dispCounts,
      faseCounts,
      statusCounts,
    };
  }, [filteredPacientes]);

  const handleExport = () => {
    const res = exportPacientesReport(filteredPacientes, exportTarget);
    notify({
      tone: 'success',
      title: 'Relatório gerado com sucesso',
      description: `Arquivo ${res.filename} exportado com ${res.count} registro(s).`,
    });
  };

  const triggerFilterRefresh = (patch: Partial<DashboardFilters>) => {
    setSimError(null);
    setSimLoading(true);
    setFilters((prev) => ({ ...prev, ...patch }));
    window.setTimeout(() => setSimLoading(false), 180);
  };

  const activePatients = useMemo(
    () => filteredPacientes.filter((p) => p.condicaoAlta === 'Em acompanhamento'),
    [filteredPacientes]
  );

  const buscaAtivaColumns: DataTableColumn<PacienteRecord>[] = [
    {
      key: 'nome',
      header: 'Nome do Paciente',
      sortValue: (r) => r.nome,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--color-text-heading)' }}>{r.nome}</strong>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
            {r.ra} · {r.hospitalNome}
          </div>
        </div>
      ),
    },
    {
      key: 'setor',
      header: 'Setor Atual',
      sortValue: (r) => r.setorAtual,
      render: (r) => r.setorAtual,
    },
    {
      key: 'dispositivo',
      header: 'Dispositivo',
      sortValue: (r) => r.dispositivoAtual,
      render: (r) => <Badge tone="info">{r.dispositivoAtual}</Badge>,
    },
    {
      key: 'mobilidade',
      header: 'Mobilidade / PERME',
      render: (r) => `Fase ${r.funcionalidadeAtual} · PERME ${r.escalaPerme}`,
    },
    {
      key: 'pmr',
      header: 'Motor P-M-R',
      render: (r) => {
        const pmr = evaluatePMR(r.historico);
        return (
          <Badge
            tone={
              pmr === 'Progrediu'
                ? 'success'
                : pmr === 'Regrediu'
                  ? 'error'
                  : 'neutral'
            }
          >
            {pmr}
          </Badge>
        );
      },
    },
    {
      key: 'pendencias',
      header: 'Conformidade (RF12)',
      render: (r) => {
        const issues = validatePacienteConsistency(r);
        if (issues.length === 0) {
          return <Badge tone="success">Completo</Badge>;
        }
        return (
          <Badge tone="warning" icon={<AlertTriangle size={12} />}>
            {issues.length} alerta(s)
          </Badge>
        );
      },
    },
  ];

  return (
    <AppShell
      headerActions={
        isSupervisor ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Select
              label="Formato de exportação"
              hideLabel
              value={exportTarget}
              onChange={(e) => setExportTarget(e.target.value as ExportFormatTarget)}
              options={[
                { value: 'csv_customizado', label: 'Relatório CSV' },
                { value: 'interact', label: 'Índice Interact (JSON)' },
                { value: 'florence_cejan', label: 'Florence CEJAN (CSV)' },
              ]}
            />
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download size={15} />}
              onClick={handleExport}
              disabled={filteredPacientes.length === 0}
            >
              Exportar
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="tl02-page">
        <div className="tl02-header-row">
          <div>
            <h1>Dashboard</h1>
            <p className="tl02-subtitle">
              Acompanhamento de pacientes · Os indicadores de KPI consolidados eliminam
              tabulações manuais.
            </p>
          </div>

          <div className="tl02-filters-bar" role="region" aria-label="Filtros da Dashboard">
            <Select
              label="Hospital"
              value={filters.hospitalId}
              onChange={(e) => triggerFilterRefresh({ hospitalId: e.target.value })}
              disabled={!isSupervisor}
              options={[
                ...(isSupervisor
                  ? [{ value: 'ALL', label: 'Todos os hospitais' }]
                  : []),
                ...availableHospitais.map((h) => ({
                  value: h.id,
                  label: h.nome,
                })),
              ]}
            />
            <Select
              label="Setor"
              value={filters.setor}
              onChange={(e) => triggerFilterRefresh({ setor: e.target.value })}
              options={[
                { value: 'ALL', label: 'Todos os setores' },
                { value: 'UTI', label: 'UTI' },
                { value: 'UCI', label: 'UCI' },
                {
                  value: 'Enfermaria / Clínica Médica',
                  label: 'Enfermaria / Clínica Médica',
                },
              ]}
            />
            <Select
              label="Período"
              value={filters.periodo}
              onChange={(e) =>
                triggerFilterRefresh({
                  periodo: e.target.value as DashboardFilters['periodo'],
                })
              }
              options={[
                { value: 'ciclo_atual', label: 'Ciclo atual' },
                { value: '7d', label: 'Últimos 14 dias' },
                { value: '30d', label: 'Últimos 30 dias' },
                { value: 'todos', label: 'Todo o histórico' },
              ]}
            />
          </div>
        </div>

        {/* Barra de busca rápida conforme dash-wireframe.png */}
        <form
          className="tl02-search-pill-form"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`/pacientes?q=${encodeURIComponent(filters.buscaRapida)}`);
          }}
        >
          <Plus size={18} color="#34495e" aria-hidden="true" />
          <label htmlFor="dash-quick-search" className="sr-only">
            Buscar paciente ou filtrar indicadores
          </label>
          <input
            id="dash-quick-search"
            type="search"
            className="tl02-search-pill-input"
            placeholder="Busque por paciente, RA ou hipótese diagnóstica..."
            value={filters.buscaRapida}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, buscaRapida: e.target.value }))
            }
          />
          <Button type="submit" variant="ghost" size="sm" aria-label="Ir para Busca de Pacientes">
            <Search size={17} aria-hidden="true" />
          </Button>
        </form>

        {!isSupervisor && (
          <Alert variant="info" title="Visão assistencial filtrada (RBAC)">
            Você está visualizando exclusivamente os dados da sua unidade hospitalar
            vinculada, garantindo a segurança das informações dos pacientes.
          </Alert>
        )}

        {simError ? (
          <ErrorState description={simError} onRetry={() => setSimError(null)} />
        ) : simLoading ? (
          <div className="tl02-kpi-grid" aria-busy="true">
            <SkeletonBlock height={128} />
            <SkeletonBlock height={128} />
            <SkeletonBlock height={128} />
          </div>
        ) : filteredPacientes.length === 0 ? (
          <EmptyState
            title="Não encontramos pacientes ativos para este filtro"
            description="Não encontramos pacientes ativos na seleção atual. Ajuste os filtros acima ou inicie uma nova admissão na Busca de Pacientes."
            action={
              <Button
                variant="primary"
                onClick={() =>
                  setFilters({
                    hospitalId: 'ALL',
                    setor: 'ALL',
                    periodo: 'ciclo_atual',
                    buscaRapida: '',
                  })
                }
              >
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <>
            {/* Faixa Superior de KPIs (REIOT, Em Regressão, Taxa de Progresso) */}
            <section className="tl02-kpi-grid" aria-label="Indicadores-chave de desempenho">
              <Card title="REIOT" subtitle="Reintubação precoce (< 48h)">
                <div className="tl02-kpi-value">{metrics.reiotPct}%</div>
                <p className="tl02-kpi-foot">
                  {metrics.reintubacoes} reintubação(ões) em {metrics.extubacoes}{' '}
                  extubação(ões) eletiva(s)
                </p>
              </Card>

              <Card title="Em Regressão" subtitle="Motor P-M-R">
                <div
                  className="tl02-kpi-value"
                  style={{
                    color:
                      metrics.emRegressao > 0
                        ? 'var(--color-error)'
                        : 'var(--color-text-heading)',
                  }}
                >
                  {metrics.emRegressao}
                </div>
                <p className="tl02-kpi-foot">
                  Casos prioritários para auditoria clínica da supervisão
                </p>
              </Card>

              <Card title="Taxa de Progresso" subtitle="Protocolo de Mobilização">
                <div
                  className="tl02-kpi-value"
                  style={{ color: 'var(--color-success)' }}
                >
                  {metrics.progressoPct}%
                </div>
                <p className="tl02-kpi-foot">
                  {metrics.progrediu} de {metrics.avaliados} paciente(s) avaliados
                  progrediram
                </p>
              </Card>
            </section>

            {/* Indicadores complementares da planilha (Pacientes Ativos / Em Ventilação) */}
            <div className="tl02-secondary-strip">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                <span>
                  <strong>Pacientes Ativos:</strong> {metrics.ativos}
                </span>
                <span>
                  <strong>Em Ventilação (IOT/TQT/VNI):</strong> {metrics.emVentilacao}
                </span>
                <span>
                  <strong>Total no Recorte:</strong> {filteredPacientes.length}
                </span>
              </div>
              <Link
                to="/pacientes"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 600,
                  fontSize: 'var(--text-sm)',
                }}
              >
                <TrendingUp size={16} aria-hidden="true" />
                <span>Ver todos na Busca de Pacientes</span>
              </Link>
            </div>

            {/* Gráficos de Pizza (Pacientes por dispositivos + Fase de mobilização) */}
            <section className="tl02-charts-grid" aria-label="Distribuições clínicas">
              <DonutChartCard
                title="Pacientes por dispositivos"
                subtitle="Suporte ventilatório e oxigenoterapia"
                emptyMessage="Nenhum dispositivo registrado neste recorte."
                data={[
                  { label: 'IOT', value: metrics.dispCounts.IOT, color: '#34495e' },
                  { label: 'TQT', value: metrics.dispCounts.TQT, color: '#eb6295' },
                  { label: 'VNI', value: metrics.dispCounts.VNI, color: '#fb6f92' },
                  { label: 'O2', value: metrics.dispCounts.O2, color: '#009688' },
                  { label: 'AA', value: metrics.dispCounts.AA, color: '#5cdb95' },
                ]}
              />

              <DonutChartCard
                title="Fase de mobilização"
                subtitle="Protocolo de Mobilização Precoce (0 a 5)"
                emptyMessage="Nenhuma fase de mobilização registrada."
                data={[
                  { label: 'Fase 0', value: metrics.faseCounts['Fase 0'], color: '#64748b' },
                  { label: 'Fase 1', value: metrics.faseCounts['Fase 1'], color: '#eb6295' },
                  { label: 'Fase 2', value: metrics.faseCounts['Fase 2'], color: '#fd9bc3' },
                  { label: 'Fase 3', value: metrics.faseCounts['Fase 3'], color: '#34495e' },
                  { label: 'Fase 4', value: metrics.faseCounts['Fase 4'], color: '#009688' },
                  { label: 'Fase 5', value: metrics.faseCounts['Fase 5'], color: '#5cdb95' },
                ]}
              />
            </section>

            {/* Gráfico de Barras Verticais (Status de internação) */}
            <VerticalBarChartCard
              title="Status de internação"
              subtitle="Pacientes por status (preservando último escore válido em óbitos)"
              data={[
                {
                  label: 'Em acompanhamento',
                  value: metrics.statusCounts['Em acompanhamento'],
                  color: '#34495e',
                },
                { label: 'Alta', value: metrics.statusCounts.Alta, color: '#009688' },
                { label: 'Óbito', value: metrics.statusCounts['Óbito'], color: '#eb6295' },
              ]}
            />

            {/* Tabela de Busca Ativa (Conteúdo das Páginas TL02) */}
            <section aria-label="Tabela de Busca Ativa">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 'var(--space-3)',
                }}
              >
                <h2 style={{ margin: 0 }}>Tabela de Busca Ativa</h2>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  Clique em um paciente para visualizar ou registrar evolução
                </span>
              </div>

              <DataTable
                caption="Tabela de Busca Ativa de pacientes em acompanhamento"
                columns={buscaAtivaColumns}
                data={activePatients}
                getRowKey={(r) => r.id}
                onRowClick={(r) => setSelectedPaciente(r)}
                emptyTitle="Nenhum paciente em acompanhamento ativo"
                emptyDescription="Não encontramos pacientes ativos para os filtros atuais."
                renderMobileCard={(r) => (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{r.nome}</strong>
                      <Badge tone="info">{r.dispositivoAtual}</Badge>
                    </div>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                      {r.ra} · {r.setorAtual} · Adm: {formatDateBr(r.dataAdmissaoHospitalar)}
                    </span>
                    <span style={{ fontSize: 'var(--text-xs)' }}>
                      Fase {r.funcionalidadeAtual} · PERME {r.escalaPerme} · {evaluatePMR(r.historico)}
                    </span>
                  </div>
                )}
              />
            </section>
          </>
        )}

        {/* Atalho flutuante do robô IA (conforme dash-wireframe.png -> TL03) */}
        <Link
          to="/ia-relatorios"
          className="tl02-ia-fab"
          aria-label="Abrir Consulta Relatório IA — Pergunte para o Kineo"
        >
          <Bot size={20} aria-hidden="true" />
          <span>Pergunte ao Kineo</span>
        </Link>

        <PacienteDetailModal
          open={Boolean(selectedPaciente)}
          paciente={selectedPaciente}
          mode="view"
          onClose={() => setSelectedPaciente(null)}
        />
      </div>
    </AppShell>
  );
}
