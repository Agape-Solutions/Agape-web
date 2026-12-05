/** Modal de novo paciente e de evolução clínica. */
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, AlertTriangle, Clock, Plus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useToast } from '../../contexts/ToastContext';
import type {
  CondicaoAlta,
  DispositivoSuporte,
  PacienteRecord,
  SetorHospitalar,
  TurnoAtendimento,
} from '../../types/domain';
import {
  calculateDiasDispositivo,
  calculateDiasInternacao,
  evaluatePMR,
  formatDateBr,
  todayIso,
  validatePacienteConsistency,
} from '../../utils/clinicalCalculations';
import { Alert } from '../ui/Alert';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

export interface PacienteDetailModalProps {
  open: boolean;
  paciente: PacienteRecord | null;
  mode: 'view' | 'create';
  onClose: () => void;
}

const SETOR_OPTIONS: { value: SetorHospitalar; label: string }[] = [
  { value: 'UTI', label: 'UTI' },
  { value: 'UCI', label: 'UCI' },
  { value: 'Enfermaria / Clínica Médica', label: 'Enfermaria / Clínica Médica' },
];

const DISPOSITIVO_OPTIONS: { value: DispositivoSuporte; label: string }[] = [
  { value: 'IOT', label: 'IOT (Tubo Orotraqueal)' },
  { value: 'TQT', label: 'TQT (Traqueostomia)' },
  { value: 'VNI', label: 'VNI (Ventilação Não Invasiva)' },
  { value: 'O2', label: 'O2 (Oxigenoterapia)' },
  { value: 'AA', label: 'AA (Ar Ambiente)' },
];

const CONDICAO_OPTIONS: { value: CondicaoAlta; label: string }[] = [
  { value: 'Em acompanhamento', label: 'Em acompanhamento' },
  { value: 'Alta', label: 'Alta' },
  { value: 'Óbito', label: 'Óbito' },
];

export function PacienteDetailModal({
  open,
  paciente,
  mode,
  onClose,
}: PacienteDetailModalProps) {
  const { user, hospitais, savePaciente, registerEvolucao } = useApp();
  const { notify } = useToast();

  // Estado para novo paciente
  const [nome, setNome] = useState('');
  const [ra, setRa] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [hipoteseDiagnostica, setHipoteseDiagnostica] = useState('');
  const [hospitalId, setHospitalId] = useState('');
  const [especialidade, setEspecialidade] = useState('Clínica Médica');
  const [dataAdmissaoHospitalar, setDataAdmissaoHospitalar] = useState(todayIso());
  const [previsaoAlta, setPrevisaoAlta] = useState('');
  const [causas, setCausas] = useState('');

  // Estado compartilhado (evolução clínica / criação inicial)
  const [dataRegistro, setDataRegistro] = useState(todayIso());
  const [turno, setTurno] = useState<TurnoAtendimento>('Manhã');
  const [setorAtual, setSetorAtual] = useState<SetorHospitalar>('UTI');
  const [dataEntradaSetor, setDataEntradaSetor] = useState(todayIso());
  const [dispositivoAtual, setDispositivoAtual] = useState<DispositivoSuporte>('O2');
  const [dataInicioDispositivo, setDataInicioDispositivo] = useState(todayIso());
  const [programado, setProgramado] = useState<'Sim' | 'Não'>('Sim');
  const [funcionalidadeAtual, setFuncionalidadeAtual] = useState('2');
  const [escalaPerme, setEscalaPerme] = useState('15');
  const [condicaoAlta, setCondicaoAlta] = useState<CondicaoAlta>('Em acompanhamento');
  const [dataDesfecho, setDataDesfecho] = useState('');
  const [extubacaoEletiva, setExtubacaoEletiva] = useState(false);
  const [reintubacaoPrecoce48h, setReintubacaoPrecoce48h] = useState(false);
  const [justificativa, setJustificativa] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);

    if (mode === 'create') {
      setNome('');
      setRa(`RA-2026-${String(Math.floor(150 + Math.random() * 800))}`);
      setDataNascimento('1964-06-15');
      setHipoteseDiagnostica('');
      setHospitalId(user?.hospitalId ?? hospitais[0]?.id ?? '');
      setEspecialidade('Clínica Médica');
      setDataAdmissaoHospitalar(todayIso());
      setDataEntradaSetor(todayIso());
      setPrevisaoAlta('2026-12-12');
      setCausas('');
      setSetorAtual('UTI');
      setDispositivoAtual('O2');
      setDataInicioDispositivo(todayIso());
      setProgramado('Sim');
      setFuncionalidadeAtual('1');
      setEscalaPerme('10');
      setCondicaoAlta('Em acompanhamento');
      setDataDesfecho('');
      setExtubacaoEletiva(false);
      setReintubacaoPrecoce48h(false);
      setJustificativa('');
    } else if (paciente) {
      setDataRegistro(todayIso());
      setTurno('Manhã');
      setSetorAtual(paciente.setorAtual);
      setDataEntradaSetor(paciente.dataEntradaSetor);
      setDispositivoAtual(paciente.dispositivoAtual);
      setDataInicioDispositivo(paciente.dataInicioDispositivo);
      setProgramado(paciente.programado);
      setFuncionalidadeAtual(String(paciente.funcionalidadeAtual));
      setEscalaPerme(String(paciente.escalaPerme));
      setCondicaoAlta(paciente.condicaoAlta);
      setDataDesfecho(paciente.dataDesfecho ?? '');
      setExtubacaoEletiva(false);
      setReintubacaoPrecoce48h(false);
      setJustificativa('');
    }
  }, [open, mode, paciente, user, hospitais]);

  const previewPmr = useMemo(() => {
    const faseNum = Number(funcionalidadeAtual);
    const permeNum = Number(escalaPerme);
    if (Number.isNaN(faseNum) || Number.isNaN(permeNum)) return 'Avaliação Inicial';
    if (mode === 'create' || !paciente) return 'Avaliação Inicial';

    return evaluatePMR([
      ...paciente.historico,
      {
        id: 'preview',
        dataRegistro,
        turno,
        setorAtual,
        dispositivoAtual,
        dataInicioDispositivo,
        programado,
        funcionalidadeAtual: faseNum,
        escalaPerme: permeNum,
        extubacaoEletiva,
        reintubacaoPrecoce48h,
        fisioterapeutaNome: user?.nome ?? 'Fisioterapeuta',
        justificativa,
      },
    ]);
  }, [
    mode,
    paciente,
    dataRegistro,
    turno,
    setorAtual,
    dispositivoAtual,
    dataInicioDispositivo,
    programado,
    funcionalidadeAtual,
    escalaPerme,
    extubacaoEletiva,
    reintubacaoPrecoce48h,
    user?.nome,
    justificativa,
  ]);

  const previewDiasInternacao = useMemo(() => {
    const adm =
      mode === 'create'
        ? dataAdmissaoHospitalar
        : paciente?.dataAdmissaoHospitalar;
    return calculateDiasInternacao({
      dataAdmissaoHospitalar: adm ?? '',
      condicaoAlta,
      dataDesfecho,
    });
  }, [mode, dataAdmissaoHospitalar, paciente, condicaoAlta, dataDesfecho]);

  const previewDiasDisp = useMemo(
    () =>
      calculateDiasDispositivo(
        dispositivoAtual,
        dataInicioDispositivo,
        condicaoAlta !== 'Em acompanhamento' ? dataDesfecho : undefined
      ),
    [dispositivoAtual, dataInicioDispositivo, condicaoAlta, dataDesfecho]
  );

  const existingIssues = useMemo(
    () => (paciente ? validatePacienteConsistency(paciente) : []),
    [paciente]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const faseNum = Number(funcionalidadeAtual);
    const permeNum = Number(escalaPerme);

    if (Number.isNaN(faseNum) || faseNum < 0 || faseNum > 5) {
      setFormError('A Funcionalidade Atual deve estar entre Fase 0 e Fase 5.');
      return;
    }

    if (Number.isNaN(permeNum) || permeNum < 0 || permeNum > 35) {
      setFormError('A Escala de PERME deve estar entre 0 e 35 pontos.');
      return;
    }

    if (dispositivoAtual !== 'AA' && !dataInicioDispositivo) {
      setFormError(
        `Informe a data de início do dispositivo ${dispositivoAtual} para o cálculo automático.`
      );
      return;
    }

    if (condicaoAlta !== 'Em acompanhamento' && !dataDesfecho) {
      setFormError('Informe a data de desfecho para Alta ou Óbito.');
      return;
    }

    if (mode === 'create') {
      if (!nome.trim() || !ra.trim() || !dataAdmissaoHospitalar) {
        setFormError('Preencha Nome do Paciente, RA e Data de Admissão Hospitalar.');
        return;
      }
      if (dataEntradaSetor < dataAdmissaoHospitalar) {
        setFormError(
          'A data de entrada no setor não pode ser anterior à data de admissão hospitalar.'
        );
        return;
      }

      const hosp = hospitais.find((h) => h.id === hospitalId) ?? hospitais[0];
      savePaciente({
        ra: ra.trim(),
        nome: nome.trim(),
        dataNascimento,
        hipoteseDiagnostica: hipoteseDiagnostica.trim(),
        hospitalId: hosp.id,
        hospitalNome: hosp.nome,
        setorAtual,
        dataAdmissaoHospitalar,
        dataEntradaSetor,
        especialidade: especialidade.trim(),
        dispositivoAtual,
        programado,
        dataInicioDispositivo: dispositivoAtual === 'AA' ? '' : dataInicioDispositivo,
        causas: causas.trim(),
        funcionalidadeAtual: faseNum,
        escalaPerme: permeNum,
        justificativa: justificativa.trim() || 'Admissão inicial registrada.',
        previsaoAlta: previsaoAlta || '—',
        condicaoAlta,
        dataDesfecho: condicaoAlta === 'Em acompanhamento' ? undefined : dataDesfecho,
        historico: [
          {
            id: `ev-${Date.now()}`,
            dataRegistro,
            turno,
            setorAtual,
            dispositivoAtual,
            dataInicioDispositivo:
              dispositivoAtual === 'AA' ? '' : dataInicioDispositivo,
            programado,
            funcionalidadeAtual: faseNum,
            escalaPerme: permeNum,
            extubacaoEletiva,
            reintubacaoPrecoce48h,
            fisioterapeutaNome: user?.nome ?? 'Fisioterapeuta',
            justificativa: justificativa.trim() || 'Admissão inicial registrada.',
          },
        ],
      });

      notify({
        tone: 'success',
        title: 'Paciente cadastrado no sistema',
        description: `${nome.trim()} (${ra.trim()}) salvo com acompanhamento longitudinal ativo.`,
      });
      onClose();
      return;
    }

    if (!paciente) return;

    if (dataEntradaSetor < paciente.dataAdmissaoHospitalar) {
      setFormError(
        'A data de entrada no setor não pode ser anterior à admissão hospitalar.'
      );
      return;
    }

    registerEvolucao(
      paciente.id,
      {
        dataRegistro,
        turno,
        setorAtual,
        dispositivoAtual,
        dataInicioDispositivo:
          dispositivoAtual === 'AA' ? '' : dataInicioDispositivo,
        programado,
        funcionalidadeAtual: faseNum,
        escalaPerme: permeNum,
        extubacaoEletiva,
        reintubacaoPrecoce48h,
        fisioterapeutaNome: user?.nome ?? 'Fisioterapeuta',
        justificativa:
          justificativa.trim() ||
          `Evolução registrada (${setorAtual} · Fase ${faseNum} · PERME ${permeNum}).`,
      },
      {
        setorAtual,
        dataEntradaSetor,
        dispositivoAtual,
        dataInicioDispositivo:
          dispositivoAtual === 'AA' ? '' : dataInicioDispositivo,
        programado,
        funcionalidadeAtual: faseNum,
        escalaPerme: permeNum,
        justificativa: justificativa.trim() || paciente.justificativa,
        condicaoAlta,
        dataDesfecho:
          condicaoAlta === 'Em acompanhamento' ? undefined : dataDesfecho,
      }
    );

    notify({
      tone: previewPmr === 'Regrediu' ? 'warning' : 'success',
      title: 'Evolução clínica salva com cálculo P-M-R',
      description: `Status atualizado para "${previewPmr}" em ${setorAtual}.`,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        mode === 'create'
          ? 'Novo Registro de Paciente'
          : `Prontuário Longitudinal — ${paciente?.nome ?? ''}`
      }
      subtitle={
        mode === 'create'
          ? 'Cadastro único com acompanhamento contínuo entre setores (UTI > UCI > Enfermaria).'
          : `${paciente?.ra ?? ''} · ${paciente?.hospitalNome ?? ''}`
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {mode === 'view' && paciente && existingIssues.length > 0 && (
          <Alert
            variant="soft-pink"
            title="Rastreamento de Consistência (RF12)"
          >
            <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
              {existingIssues.map((issue) => (
                <li key={issue.field + issue.message}>{issue.message}</li>
              ))}
            </ul>
          </Alert>
        )}

        {/* Resumo automático calculado (RF08, RF09, RF10, RF11) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 'var(--space-3)',
            padding: 'var(--space-3)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--color-surface-subtle)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Clock size={18} color="#34495e" aria-hidden="true" />
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                Dias de Internação (RF08)
              </div>
              <strong style={{ color: 'var(--color-text-heading)' }}>
                {previewDiasInternacao !== null ? `${previewDiasInternacao} dia(s)` : 'A calcular'}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Activity size={18} color="#009688" aria-hidden="true" />
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                Dias em {dispositivoAtual} (RF09/10)
              </div>
              <strong style={{ color: 'var(--color-text-heading)' }}>
                {previewDiasDisp !== null ? `${previewDiasDisp} dia(s)` : 'A calcular'}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <AlertTriangle size={18} color="#eb6295" aria-hidden="true" />
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                Motor P-M-R (RF11)
              </div>
              <Badge
                tone={
                  previewPmr === 'Progrediu'
                    ? 'success'
                    : previewPmr === 'Regrediu'
                      ? 'error'
                      : 'info'
                }
              >
                {previewPmr}
              </Badge>
            </div>
          </div>
        </div>

        {mode === 'create' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <Input
              label="Nome do Paciente"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Paciente N. O. P. (Anonimizado)"
              required
            />
            <Input
              label="RA (Registro)"
              value={ra}
              onChange={(e) => setRa(e.target.value)}
              required
            />
            <Input
              label="Data de Nascimento"
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              required
            />
            <Select
              label="Hospital"
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
              options={hospitais.map((h) => ({ value: h.id, label: h.nome }))}
              disabled={user?.cargo === 'FISIOTERAPEUTA'}
              required
            />
            <Input
              label="Hipótese Diagnóstica"
              value={hipoteseDiagnostica}
              onChange={(e) => setHipoteseDiagnostica(e.target.value)}
              placeholder="Ex.: Insuficiência Respiratória"
            />
            <Input
              label="Especialidade"
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
            />
            <Input
              label="Data Admissão Hospitalar"
              type="date"
              value={dataAdmissaoHospitalar}
              onChange={(e) => setDataAdmissaoHospitalar(e.target.value)}
              required
            />
            <Input
              label="Previsão de Alta"
              type="date"
              value={previsaoAlta}
              onChange={(e) => setPrevisaoAlta(e.target.value)}
            />
          </div>
        )}

        {/* Campos clínicos de evolução (a partir do verde) */}
        <fieldset
          style={{
            border: '1px solid var(--color-dynasty-green)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-4)',
            margin: 0,
          }}
        >
          <legend
            style={{
              padding: '0 var(--space-2)',
              fontSize: 'var(--text-sm)',
              fontWeight: 700,
              color: '#00796b',
            }}
          >
            {mode === 'create'
              ? 'Snapshot Clínico Inicial'
              : 'Registrar Nova Evolução Clínica (Unificada)'}
          </legend>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <Input
              label="Data do Registro"
              type="date"
              value={dataRegistro}
              onChange={(e) => setDataRegistro(e.target.value)}
              required
            />
            <Select
              label="Turno"
              value={turno}
              onChange={(e) => setTurno(e.target.value as TurnoAtendimento)}
              options={[
                { value: 'Manhã', label: 'Manhã' },
                { value: 'Tarde', label: 'Tarde' },
                { value: 'Noite', label: 'Noite' },
              ]}
            />
            <Select
              label="Setor Atual"
              value={setorAtual}
              onChange={(e) => setSetorAtual(e.target.value as SetorHospitalar)}
              options={SETOR_OPTIONS}
            />
            <Input
              label="Data de Entrada no Setor"
              type="date"
              value={dataEntradaSetor}
              onChange={(e) => setDataEntradaSetor(e.target.value)}
              required
            />
            <Select
              label="Dispositivo Atual"
              value={dispositivoAtual}
              onChange={(e) =>
                setDispositivoAtual(e.target.value as DispositivoSuporte)
              }
              options={DISPOSITIVO_OPTIONS}
            />
            <Input
              label="Data de Início do Dispositivo"
              type="date"
              value={dataInicioDispositivo}
              onChange={(e) => setDataInicioDispositivo(e.target.value)}
              disabled={dispositivoAtual === 'AA'}
            />
            <Input
              label="Funcionalidade Atual (Fase 0 a 5)"
              type="number"
              min={0}
              max={5}
              value={funcionalidadeAtual}
              onChange={(e) => setFuncionalidadeAtual(e.target.value)}
              required
            />
            <Input
              label="Escala de PERME (0 a 35)"
              type="number"
              min={0}
              max={35}
              value={escalaPerme}
              onChange={(e) => setEscalaPerme(e.target.value)}
              required
            />
            <Select
              label="Programado"
              value={programado}
              onChange={(e) => setProgramado(e.target.value as 'Sim' | 'Não')}
              options={[
                { value: 'Sim', label: 'Sim' },
                { value: 'Não', label: 'Não' },
              ]}
            />
            <Select
              label="Condição de Alta / Desfecho"
              value={condicaoAlta}
              onChange={(e) => setCondicaoAlta(e.target.value as CondicaoAlta)}
              options={CONDICAO_OPTIONS}
            />
            {condicaoAlta !== 'Em acompanhamento' && (
              <Input
                label="Data do Desfecho"
                type="date"
                value={dataDesfecho}
                onChange={(e) => setDataDesfecho(e.target.value)}
                required
              />
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-4)',
              marginTop: 'var(--space-3)',
            }}
          >
            <Checkbox
              label="Extubação eletiva realizada"
              checked={extubacaoEletiva}
              onChange={(e) => setExtubacaoEletiva(e.target.checked)}
            />
            <Checkbox
              label="Reintubação precoce (< 48h)"
              checked={reintubacaoPrecoce48h}
              onChange={(e) => setReintubacaoPrecoce48h(e.target.checked)}
            />
          </div>

          <div style={{ marginTop: 'var(--space-3)' }}>
            <Textarea
              label="Justificativa / Observação Clínica"
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Descreva a resposta motora, elegibilidade ou motivo de alteração clínica."
            />
          </div>
        </fieldset>

        {formError && (
          <Alert variant="error" title="Revisão necessária antes de salvar">
            {formError}
          </Alert>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" leftIcon={<Plus size={16} />}>
            {mode === 'create' ? 'Salvar Paciente' : 'Registrar Evolução'}
          </Button>
        </div>

        {/* Histórico longitudinal do paciente (TL04) */}
        {mode === 'view' && paciente && (
          <section aria-label="Histórico longitudinal de evoluções">
            <h3 style={{ marginBottom: 'var(--space-3)' }}>
              Histórico Longitudinal ({paciente.historico.length} registro(s))
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {[...paciente.historico]
                .sort((a, b) => b.dataRegistro.localeCompare(a.dataRegistro))
                .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: 'var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'var(--color-surface-subtle)',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: 'var(--space-2)',
                        marginBottom: 'var(--space-1)',
                      }}
                    >
                      <strong style={{ color: 'var(--color-text-heading)' }}>
                        {formatDateBr(item.dataRegistro)} · Turno {item.turno} · {item.setorAtual}
                      </strong>
                      <span style={{ color: 'var(--color-text-secondary)' }}>
                        Dispositivo: {item.dispositivoAtual} | Fase {item.funcionalidadeAtual} | PERME {item.escalaPerme}
                      </span>
                    </div>
                    <p style={{ margin: 0, color: 'var(--color-text)' }}>
                      {item.justificativa} — <em>{item.fisioterapeutaNome}</em>
                    </p>
                  </div>
                ))}
            </div>
          </section>
        )}
      </form>
    </Modal>
  );
}
