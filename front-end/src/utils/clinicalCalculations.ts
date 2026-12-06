/** Regras de cálculo (RF08 a RF12), máscaras e validações. */
import type {
  AcompanhamentoEvolucao,
  ClassificacaoPMR,
  DispositivoSuporte,
  PacienteRecord,
  ValidationIssue,
} from '../types/domain';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Data local de hoje em formato ISO (YYYY-MM-DD). */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Calcula a diferença em dias inteiros não-negativos entre duas datas ISO (YYYY-MM-DD).
 * Retorna null se a data inicial for inválida ou posterior à data final.
 */
export function calculateDaysBetween(
  startIso?: string,
  endIso?: string
): number | null {
  if (!startIso) return null;
  const start = new Date(`${startIso}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const reference = endIso ? new Date(`${endIso}T00:00:00`) : new Date(`${todayIso()}T00:00:00`);
  if (Number.isNaN(reference.getTime())) return null;

  const diff = Math.floor((reference.getTime() - start.getTime()) / MS_PER_DAY);
  if (diff < 0) return null;
  return diff;
}

/**
 * RF08: Cálculo automático do tempo de internação hospitalar.
 */
export function calculateDiasInternacao(paciente: Pick<
  PacienteRecord,
  'dataAdmissaoHospitalar' | 'condicaoAlta' | 'dataDesfecho'
>): number | null {
  const endDate =
    paciente.condicaoAlta !== 'Em acompanhamento' && paciente.dataDesfecho
      ? paciente.dataDesfecho
      : undefined;
  return calculateDaysBetween(paciente.dataAdmissaoHospitalar, endDate);
}

/**
 * RF09 & RF10: Cálculo automático de dias de ventilação mecânica (IOT/TQT/VNI)
 * ou dias de utilização de oxigênio (O2). Retorna 0 para Ar Ambiente (AA).
 */
export function calculateDiasDispositivo(
  dispositivo: DispositivoSuporte,
  dataInicioDispositivo?: string,
  dataFim?: string
): number | null {
  if (dispositivo === 'AA') return 0;
  return calculateDaysBetween(dataInicioDispositivo, dataFim);
}

/**
 * RF11: Motor de Progressão Motora P-M-R.
 * Cruza a Fase do Protocolo de Mobilização (0 a 5) e o escore da Escala de PERME (0 a 35)
 * entre dois registros longitudinais consecutivos.
 */
export function evaluatePMR(
  historico: AcompanhamentoEvolucao[]
): ClassificacaoPMR {
  if (historico.length < 2) {
    return 'Avaliação Inicial';
  }

  const ordered = [...historico].sort((a, b) =>
    a.dataRegistro.localeCompare(b.dataRegistro)
  );
  const previous = ordered[ordered.length - 2];
  const current = ordered[ordered.length - 1];

  const deltaFase = current.funcionalidadeAtual - previous.funcionalidadeAtual;
  const deltaPerme = current.escalaPerme - previous.escalaPerme;

  // Progressão clínica se houve avanço de fase sem queda severa de PERME, ou ganho de PERME mantendo fase
  if (deltaFase > 0 && deltaPerme >= -1) {
    return 'Progrediu';
  }
  if (deltaFase < 0 || deltaPerme <= -3) {
    return 'Regrediu';
  }
  if (deltaFase === 0 && deltaPerme >= 2) {
    return 'Progrediu';
  }
  if (deltaFase === 0 && deltaPerme < 0) {
    return 'Regrediu';
  }

  return 'Manteve';
}

/**
 * RF12: Rastreamento automático de campos em branco ou inconsistências clínicas.
 */
export function validatePacienteConsistency(
  paciente: PacienteRecord
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!paciente.nome.trim()) {
    issues.push({
      field: 'nome',
      message: 'Nome do paciente obrigatório para rastreabilidade.',
      severity: 'error',
    });
  }

  if (!paciente.ra.trim()) {
    issues.push({
      field: 'ra',
      message: 'Registro de Atendimento (RA) não informado.',
      severity: 'error',
    });
  }

  if (!paciente.hipoteseDiagnostica.trim()) {
    issues.push({
      field: 'hipoteseDiagnostica',
      message: 'Hipótese diagnóstica em branco; revise antes do fechamento de indicadores.',
      severity: 'warning',
    });
  }

  if (
    paciente.dataAdmissaoHospitalar &&
    paciente.dataEntradaSetor &&
    paciente.dataEntradaSetor < paciente.dataAdmissaoHospitalar
  ) {
    issues.push({
      field: 'dataEntradaSetor',
      message: 'Data de entrada no setor está anterior à data de admissão hospitalar.',
      severity: 'error',
    });
  }

  if (
    paciente.condicaoAlta !== 'Em acompanhamento' &&
    paciente.dataDesfecho &&
    paciente.dataAdmissaoHospitalar &&
    paciente.dataDesfecho < paciente.dataAdmissaoHospitalar
  ) {
    issues.push({
      field: 'dataDesfecho',
      message: 'Data de desfecho anterior à data de admissão hospitalar.',
      severity: 'error',
    });
  }

  if (paciente.dispositivoAtual !== 'AA' && !paciente.dataInicioDispositivo) {
    issues.push({
      field: 'dataInicioDispositivo',
      message: `Dispositivo ${paciente.dispositivoAtual} ativo sem data de início informada.`,
      severity: 'error',
    });
  }

  if (paciente.funcionalidadeAtual < 0 || paciente.funcionalidadeAtual > 5) {
    issues.push({
      field: 'funcionalidadeAtual',
      message: 'Funcionalidade atual deve estar entre Fase 0 e Fase 5.',
      severity: 'error',
    });
  }

  if (paciente.escalaPerme < 0 || paciente.escalaPerme > 35) {
    issues.push({
      field: 'escalaPerme',
      message: 'Escala de PERME deve pontuar entre 0 e 35.',
      severity: 'error',
    });
  }

  // Alerta preventivo de abandono sistêmico (Tom de Voz do briefing)
  if (paciente.condicaoAlta === 'Em acompanhamento' && paciente.historico.length > 0) {
    const ordered = [...paciente.historico].sort((a, b) =>
      a.dataRegistro.localeCompare(b.dataRegistro)
    );
    const lastDate = ordered[ordered.length - 1].dataRegistro;
    const daysSinceLast = calculateDaysBetween(lastDate);
    if (daysSinceLast !== null && daysSinceLast > 7) {
      issues.push({
        field: 'historico',
        message: `Atenção: Este paciente está ativo desde ${formatDateBr(
          paciente.dataAdmissaoHospitalar
        )}, mas não possui registros nos últimos ${daysSinceLast} dias. Deseja atualizar o status?`,
        severity: 'warning',
      });
    }
  }

  if (
    evaluatePMR(paciente.historico) === 'Regrediu' &&
    !paciente.justificativa.trim()
  ) {
    issues.push({
      field: 'justificativa',
      message: 'Regressão motora detectada pelo motor P-M-R sem justificativa clínica registrada.',
      severity: 'warning',
    });
  }

  return issues;
}

export function formatDateBr(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function isValidCnpjFormat(cnpj: string): boolean {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  const calcDigit = (base: string, weights: number[]) => {
    const sum = base
      .split('')
      .reduce((acc, char, idx) => acc + Number(char) * weights[idx], 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  const d1 = calcDigit(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calcDigit(digits.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return Number(digits[12]) === d1 && Number(digits[13]) === d2;
}

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  return digits.replace(/^(\d{5})(\d)/, '$1-$2');
}

export function formatPhoneBr(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
