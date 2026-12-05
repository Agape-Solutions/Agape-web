/** Geração de arquivos de exportação (RF06 e RF07). */
import type { PacienteRecord } from '../types/domain';
import {
  calculateDiasDispositivo,
  calculateDiasInternacao,
  evaluatePMR,
  formatDateBr,
} from '../utils/clinicalCalculations';

export type ExportFormatTarget = 'csv_customizado' | 'interact' | 'florence_cejan';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * RF06 & RF07: Exportação de relatórios customizados e geração de índices
 * formatados para sistemas hospitalares primários (Interact / Florence CEJAN).
 */
export function exportPacientesReport(
  pacientes: PacienteRecord[],
  target: ExportFormatTarget
): { filename: string; count: number } {
  const timestamp = new Date().toISOString().slice(0, 10);

  if (target === 'interact') {
    const payload = {
      sistemaDestino: 'Interact',
      geradoEm: new Date().toISOString(),
      totalRegistros: pacientes.length,
      indicesAssistenciais: pacientes.map((p) => ({
        raPaciente: p.ra,
        unidadeHospitalar: p.hospitalNome,
        setor: p.setorAtual,
        diasInternacao: calculateDiasInternacao(p),
        dispositivo: p.dispositivoAtual,
        diasSuporteVentilatorioOuO2: calculateDiasDispositivo(
          p.dispositivoAtual,
          p.dataInicioDispositivo,
          p.dataDesfecho
        ),
        faseMobilizacao: p.funcionalidadeAtual,
        escorePerme: p.escalaPerme,
        classificacaoPMR: evaluatePMR(p.historico),
        desfecho: p.condicaoAlta,
      })),
    };
    const filename = `kineo-indice-interact-${timestamp}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json');
    return { filename, count: pacientes.length };
  }

  if (target === 'florence_cejan') {
    const header = [
      'COD_ATENDIMENTO_RA',
      'UNIDADE',
      'SETOR',
      'DIAS_INTERNACAO',
      'SUPORTE_RESPIRATORIO',
      'DIAS_SUPORTE',
      'FASE_MOBILIZACAO',
      'ESCORE_PERME',
      'STATUS_PMR',
      'DESFECHO',
    ].join(';');

    const rows = pacientes.map((p) =>
      [
        p.ra,
        p.hospitalNome,
        p.setorAtual,
        calculateDiasInternacao(p) ?? '',
        p.dispositivoAtual,
        calculateDiasDispositivo(p.dispositivoAtual, p.dataInicioDispositivo, p.dataDesfecho) ?? '',
        `Fase ${p.funcionalidadeAtual}`,
        p.escalaPerme,
        evaluatePMR(p.historico),
        p.condicaoAlta,
      ].join(';')
    );

    const filename = `kineo-florence-cejan-${timestamp}.csv`;
    downloadTextFile(filename, `\uFEFF${[header, ...rows].join('\n')}`, 'text/csv');
    return { filename, count: pacientes.length };
  }

  // Relatório CSV customizado completo (19 colunas da TL04)
  const headers = [
    'Nome do Paciente',
    'RA',
    'Data Nasc.',
    'Hipótese Diagnóstica',
    'Setor Atual',
    'Data Adm. Hosp.',
    'Data Entr. Setor',
    'Dias Internação',
    'Especialidade',
    'Dispositivo Atual',
    'Programado',
    'Data Início Disp.',
    'Dias Ventilação',
    'Causas',
    'Funcionalidade Atual',
    'Escala Mobilidade (PERME)',
    'Classificação P-M-R',
    'Justificativa',
    'Previsão Alta',
    'Condição Alta',
  ];

  const escapeCsv = (val: string | number) =>
    `"${String(val).replace(/"/g, '""')}"`;

  const lines = pacientes.map((p) =>
    [
      p.nome,
      p.ra,
      formatDateBr(p.dataNascimento),
      p.hipoteseDiagnostica,
      p.setorAtual,
      formatDateBr(p.dataAdmissaoHospitalar),
      formatDateBr(p.dataEntradaSetor),
      calculateDiasInternacao(p) ?? '',
      p.especialidade,
      p.dispositivoAtual,
      p.programado,
      formatDateBr(p.dataInicioDispositivo),
      calculateDiasDispositivo(p.dispositivoAtual, p.dataInicioDispositivo, p.dataDesfecho) ?? '',
      p.causas,
      `Fase ${p.funcionalidadeAtual}`,
      p.escalaPerme,
      evaluatePMR(p.historico),
      p.justificativa,
      p.previsaoAlta.includes('-') ? formatDateBr(p.previsaoAlta) : p.previsaoAlta,
      p.condicaoAlta,
    ]
      .map(escapeCsv)
      .join(';')
  );

  const filename = `kineo-relatorio-pacientes-${timestamp}.csv`;
  downloadTextFile(
    filename,
    `\uFEFF${[headers.map(escapeCsv).join(';'), ...lines].join('\n')}`,
    'text/csv'
  );
  return { filename, count: pacientes.length };
}
