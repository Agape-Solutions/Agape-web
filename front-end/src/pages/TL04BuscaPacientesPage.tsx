/** TL04: busca, filtros e tabela de pacientes. */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PacienteDetailModal } from '../components/kineo/PacienteDetailModal';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import type { BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn } from '../components/ui/DataTable';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { useApp } from '../contexts/AppContext';
import type { ClassificacaoPMR, PacienteRecord } from '../types/domain';
import {
  calculateDiasDispositivo,
  calculateDiasInternacao,
  evaluatePMR,
  formatDateBr,
  validatePacienteConsistency,
} from '../utils/clinicalCalculations';
import './pages.css';

const PMR_TONE: Record<ClassificacaoPMR, BadgeTone> = {
  Progrediu: 'success',
  Manteve: 'info',
  Regrediu: 'error',
  'Avaliação Inicial': 'neutral',
};

const normalize = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const ALL = { value: 'ALL', label: 'Todos' };
const toOptions = (values: string[]) => [ALL, ...values.map((v) => ({ value: v, label: v }))];

type Field = [header: string, get: (p: PacienteRecord) => string | number];

const FIELDS: Field[] = [
  ['Nome do Paciente', (p) => p.nome],
  ['RA', (p) => p.ra],
  ['Data Nasc.', (p) => formatDateBr(p.dataNascimento)],
  ['Hipótese Diagnóstica', (p) => p.hipoteseDiagnostica || '—'],
  ['Setor Atual', (p) => p.setorAtual],
  ['Data Adm. Hosp.', (p) => formatDateBr(p.dataAdmissaoHospitalar)],
  ['Data Entr. Setor', (p) => formatDateBr(p.dataEntradaSetor)],
  ['Dias Internação', (p) => calculateDiasInternacao(p) ?? '—'],
  ['Especialidade', (p) => p.especialidade || '—'],
  ['Dispositivo Atual', (p) => p.dispositivoAtual],
  ['Programado', (p) => p.programado],
  ['Data Início Disp.', (p) => formatDateBr(p.dataInicioDispositivo)],
  ['Dias Ventilação', (p) =>
    // RF09: apenas ventilação (IOT/TQT/VNI); O2 é identificado à parte (RF10)
    p.dispositivoAtual === 'AA'
      ? 0
      : `${calculateDiasDispositivo(p.dispositivoAtual, p.dataInicioDispositivo, p.dataDesfecho) ?? '—'}${p.dispositivoAtual === 'O2' ? ' (O2)' : ''}`],
  ['Causas', (p) => p.causas || '—'],
  ['Funcionalidade Atual', (p) => `Fase ${p.funcionalidadeAtual}`],
  ['Escala Mobilidade', (p) => `PERME ${p.escalaPerme}`],
  ['Justificativa', (p) => p.justificativa || '—'],
  ['Previsão Alta', (p) => (p.previsaoAlta ? formatDateBr(p.previsaoAlta) : '—')],
  ['Condição Alta', (p) => p.condicaoAlta],
];

function Indicators({ p }: { p: PacienteRecord }) {
  const pmr = evaluatePMR(p.historico);
  const issues = validatePacienteConsistency(p);
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
      <Badge tone={PMR_TONE[pmr]}>P-M-R: {pmr}</Badge>
      {issues.length > 0 && (
        <span title={issues.map((i) => i.message).join('\n')}>
          <Badge tone="warning">{issues.length} pendência(s)</Badge>
          <span className="sr-only">{issues.map((i) => i.message).join(' ')}</span>
        </span>
      )}
    </div>
  );
}

const COLUMNS: DataTableColumn<PacienteRecord>[] = FIELDS.map(([header, get], index) => ({
  key: header,
  header,
  width: index === 0 ? '200px' : '120px',
  sortValue: header.startsWith('Data') || header.startsWith('Previsão') ? undefined : get,
  render: (p) =>
    index === 0 ? (
      <div>
        <strong>{p.nome}</strong>
        <Indicators p={p} />
      </div>
    ) : (
      get(p)
    ),
}));

const INITIAL_FILTERS = { hospital: 'ALL', setor: 'ALL', dispositivo: 'ALL', pmr: 'ALL', pendencia: 'ALL' };

export function TL04BuscaPacientesPage() {
  const { user, isSupervisor, hospitais, pacientesVisible } = useApp();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [busca, setBusca] = useState('');
  const [modal, setModal] = useState<{ mode: 'view' | 'create'; id: string | null } | null>(null);

  const set = (key: keyof typeof INITIAL_FILTERS) => (e: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const termo = normalize(busca.trim());
  const rows = pacientesVisible.filter((p) => {
    const pendente = validatePacienteConsistency(p).length > 0;
    return (
      (!termo || normalize(`${p.nome} ${p.ra} ${p.hipoteseDiagnostica}`).includes(termo)) &&
      (filters.hospital === 'ALL' || p.hospitalId === filters.hospital) &&
      (filters.setor === 'ALL' || p.setorAtual === filters.setor) &&
      (filters.dispositivo === 'ALL' || p.dispositivoAtual === filters.dispositivo) &&
      (filters.pmr === 'ALL' || evaluatePMR(p.historico) === filters.pmr) &&
      (filters.pendencia === 'ALL' || pendente === (filters.pendencia === 'COM'))
    );
  });

  const hospitalOptions = hospitais
    .filter((h) => isSupervisor || h.id === user?.hospitalId)
    .map((h) => ({ value: h.id, label: h.nome }));

  return (
    <AppShell>
      <div className="pg">
        <div className="pg-head">
          <h1>Busca de Pacientes</h1>
          <Button leftIcon={<Plus size={16} />} onClick={() => setModal({ mode: 'create', id: null })}>
            Novo Registro +
          </Button>
        </div>
        <fieldset className="pg-grid pg-grid--filters" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><strong>Filtros</strong></legend>
          <Select label="Hospital" value={filters.hospital} onChange={set('hospital')} options={[ALL, ...hospitalOptions]} />
          <Select label="Setor" value={filters.setor} onChange={set('setor')} options={toOptions(['UTI', 'UCI', 'Enfermaria / Clínica Médica'])} />
          <Select label="Dispositivo" value={filters.dispositivo} onChange={set('dispositivo')} options={toOptions(['IOT', 'TQT', 'VNI', 'O2', 'AA'])} />
          <Select label="P-M-R" value={filters.pmr} onChange={set('pmr')} options={toOptions(Object.keys(PMR_TONE))} />
          <Select label="Pendências" value={filters.pendencia} onChange={set('pendencia')} options={[ALL, { value: 'COM', label: 'Com pendências' }, { value: 'SEM', label: 'Sem pendências' }]} />
        </fieldset>
        <div className="pg-center">
          <h2>Buscar por Paciente</h2>
          <Input label="Nome, RA ou hipótese diagnóstica" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <p role="status">{rows.length} paciente(s) encontrado(s)</p>
        <DataTable
          caption="Pacientes"
          columns={COLUMNS}
          data={rows}
          getRowKey={(p) => p.id}
          onRowClick={(p) => setModal({ mode: 'view', id: p.id })}
          emptyTitle="Não encontramos pacientes"
          emptyDescription="Ajuste a busca ou os filtros para ver outros registros."
          emptyAction={<Button variant="outline" onClick={() => { setBusca(''); setFilters(INITIAL_FILTERS); }}>Limpar filtros</Button>}
          renderMobileCard={(p) => (
            <>
              <Indicators p={p} />
              <dl className="pg-dl">
                {FIELDS.map(([header, get]) => (
                  <div key={header} style={{ display: 'contents' }}>
                    <dt>{header}</dt>
                    <dd>{get(p)}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        />
        <PacienteDetailModal
          open={modal !== null}
          mode={modal?.mode ?? 'view'}
          paciente={pacientesVisible.find((p) => p.id === modal?.id) ?? null}
          onClose={() => setModal(null)}
        />
      </div>
    </AppShell>
  );
}
