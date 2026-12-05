/** IA simulada por regras (RF13 a RF15), sem chamada externa. */
import type {
  AiQueryResult,
  PacienteRecord,
  SetorHospitalar,
  TurnoAtendimento,
} from '../types/domain';
import {
  calculateDiasDispositivo,
  calculateDiasInternacao,
  evaluatePMR,
  formatDateBr,
  validatePacienteConsistency,
} from '../utils/clinicalCalculations';

/**
 * Simulação local do módulo de IA do Kineo (RF13, RF14, RF15, RNF07).
 * Todas as respostas utilizam exclusivamente os registros autorizados em memória.
 */
export async function queryKineoAi(
  pergunta: string,
  pacientesScope: PacienteRecord[],
  selectedPacienteId?: string
): Promise<AiQueryResult> {
  await new Promise((resolve) => window.setTimeout(resolve, 650));

  const q = pergunta.trim().toLowerCase();
  if (!q) {
    throw new Error('Digite uma pergunta ou selecione um paciente para gerar a análise.');
  }

  // Caso 1: Sumarização clínica de paciente específico (RF13 / US09)
  const targetPaciente =
    (selectedPacienteId
      ? pacientesScope.find((p) => p.id === selectedPacienteId)
      : undefined) ??
    pacientesScope.find(
      (p) =>
        q.includes(p.ra.toLowerCase()) ||
        q.includes(p.nome.toLowerCase().slice(0, 12))
    );

  const pedeAjuda = /reiot|perme|p-m-r|pmr|dashboard|indicador|significa|explic/.test(q);
  const pedeInsights = /padr|turno|insight|setor/.test(q);
  const pedeResumo = /evolu|resumo|paciente/.test(q);

  if (!pedeAjuda && !pedeInsights && (targetPaciente || pedeResumo)) {
    const pac = targetPaciente ?? pacientesScope[0];
    if (!pac) {
      return {
        id: `ai-${Date.now()}`,
        pergunta,
        tipo: 'sumarizacao_paciente',
        titulo: 'Sem dados disponíveis no escopo filtrado',
        resposta:
          'Não existem pacientes disponíveis nos filtros selecionados para gerar a sumarização de evolução clínica.',
        destaques: [],
        fontesUtilizadas: [],
        geradoEm: new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    }

    const pmr = evaluatePMR(pac.historico);
    const diasInt = calculateDiasInternacao(pac);
    const diasDisp = calculateDiasDispositivo(
      pac.dispositivoAtual,
      pac.dataInicioDispositivo,
      pac.dataDesfecho
    );
    const orderedHist = [...pac.historico].sort((a, b) =>
      a.dataRegistro.localeCompare(b.dataRegistro)
    );
    const primeiro = orderedHist[0];
    const ultimo = orderedHist[orderedHist.length - 1];

    return {
      id: `ai-${Date.now()}`,
      pergunta,
      tipo: 'sumarizacao_paciente',
      titulo: `Sumarização Clínica — ${pac.nome} (${pac.ra})`,
      resposta: `O paciente está vinculado ao ${pac.hospitalNome}, atualmente no setor ${pac.setorAtual}, com ${diasInt ?? '—'} dias de internação e suporte em ${pac.dispositivoAtual} (${diasDisp ?? '—'} dias). ${
        primeiro && ultimo && orderedHist.length >= 2
          ? `Na trajetória longitudinal entre ${formatDateBr(primeiro.dataRegistro)} e ${formatDateBr(ultimo.dataRegistro)}, a funcionalidade motora passou da Fase ${primeiro.funcionalidadeAtual} (PERME ${primeiro.escalaPerme}) para a Fase ${ultimo.funcionalidadeAtual} (PERME ${ultimo.escalaPerme}), resultando na classificação automática "${pmr}".`
          : `Atualmente encontra-se na Fase ${pac.funcionalidadeAtual} com escore PERME ${pac.escalaPerme} (${pmr}).`
      }`,
      destaques: [
        `Classificação P-M-R atual: ${pmr}`,
        `Setor atual: ${pac.setorAtual} | Condição: ${pac.condicaoAlta}`,
        `Última justificativa registrada: ${pac.justificativa || 'Sem justificativa informada.'}`,
      ],
      fontesUtilizadas: [
        `Prontuário ${pac.ra} (${pac.historico.length} registro(s) longitudinal(is))`,
      ],
      geradoEm: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }

  // Caso 2: Dúvidas sobre campos e métricas do Dashboard (RF15)
  if (pedeAjuda || (!pedeInsights && /como/.test(q))) {
    return {
      id: `ai-${Date.now()}`,
      pergunta,
      tipo: 'ajuda_dashboard',
      titulo: 'Explicação dos Indicadores da Dashboard',
      resposta:
        'A Dashboard consolida automaticamente os dados clínicos do banco relacional sem fórmulas manuais: (1) REIOT mede o percentual de reintubação orotraqueal precoce (< 48h após extubação eletiva), tratando períodos sem extubações sem erro de divisão por zero; (2) Em Regressão contabiliza pacientes com classificação Regrediu no Motor P-M-R; (3) Taxa de Progresso exibe o percentual de pacientes que evoluíram na combinação entre Fase do Protocolo de Mobilização (0 a 5) e Escala de PERME (0 a 35).',
      destaques: [
        'REIOT = (Reintubações < 48h ÷ Extubações eletivas) × 100',
        'Motor P-M-R cruza Funcionalidade Atual (0–5) e Escala PERME (0–35)',
        'Status de Internação preserva o último escore válido em casos de Óbito',
      ],
      fontesUtilizadas: ['Regras clínicas Kineo / Allianza Fisioterapia'],
      geradoEm: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }

  // Caso 3: Insights de supervisão por setor e turno (RF14 / US10)
  const regressaoPacientes = pacientesScope.filter(
    (p) => evaluatePMR(p.historico) === 'Regrediu'
  );
  const pendenciasCount = pacientesScope.reduce(
    (acc, p) => acc + validatePacienteConsistency(p).length,
    0
  );

  const bySetor = new Map<SetorHospitalar, number>();
  const byTurno = new Map<TurnoAtendimento, number>();

  for (const pac of regressaoPacientes) {
    bySetor.set(pac.setorAtual, (bySetor.get(pac.setorAtual) ?? 0) + 1);
    const last = pac.historico[pac.historico.length - 1];
    if (last) {
      byTurno.set(last.turno, (byTurno.get(last.turno) ?? 0) + 1);
    }
  }

  const topSetor = Array.from(bySetor.entries()).sort((a, b) => b[1] - a[1])[0];
  const topTurno = Array.from(byTurno.entries()).sort((a, b) => b[1] - a[1])[0];

  return {
    id: `ai-${Date.now()}`,
    pergunta,
    tipo: 'insights_supervisao',
    titulo: 'Insights Operacionais e Padrões Assistenciais',
    resposta: `Foram analisados ${pacientesScope.length} paciente(s) no recorte atual. ${
      regressaoPacientes.length > 0
        ? `Identificamos ${regressaoPacientes.length} caso(s) com regressão motora (P-M-R), com maior concentração em ${topSetor ? topSetor[0] : 'setores monitorados'}${topTurno ? ` no turno ${topTurno[0]}` : ''}.`
        : 'Não há casos de regressão motora registrados no recorte filtrado.'
    } Além disso, o rastreador de conformidade sinalizou ${pendenciasCount} pendência(s) de preenchimento.`,
    destaques: [
      `Pacientes analisados no contexto autorizado: ${pacientesScope.length}`,
      `Casos em regressão motora: ${regressaoPacientes.length}`,
      `Alertas de preenchimento/consistência (RF12): ${pendenciasCount}`,
    ],
    fontesUtilizadas: pacientesScope.map((p) => `${p.ra} (${p.setorAtual})`),
    geradoEm: new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}
