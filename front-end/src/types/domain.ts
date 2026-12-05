/** Tipos do domínio. Os campos de cadastro e login são o contrato esperado da API. */
export type UserRole = 'SUPERVISOR' | 'FISIOTERAPEUTA';

export interface AuthUser {
  id: string;
  nome: string;
  email: string;
  cargo: UserRole;
  hospitalId?: string;
  setorPadrao?: SetorHospitalar;
  crefito?: string;
}

export type SetorHospitalar = 'UTI' | 'UCI' | 'Enfermaria / Clínica Médica';

export type DispositivoSuporte = 'IOT' | 'TQT' | 'VNI' | 'O2' | 'AA';

export type ClassificacaoPMR = 'Progrediu' | 'Manteve' | 'Regrediu' | 'Avaliação Inicial';

export type CondicaoAlta = 'Em acompanhamento' | 'Alta' | 'Óbito';

export type TurnoAtendimento = 'Manhã' | 'Tarde' | 'Noite';

export type CrudOperationType = 'Cadastrar' | 'Atualizar' | 'Excluir';

export interface HospitalRecord {
  id: string;
  nome: string;
  cnpj: string;
  cidade: string;
  telefone: string;
  email: string;
  ativo: boolean;
  criadoEm: string;
}

export interface FuncionarioRecord {
  id: string;
  nome: string;
  email: string;
  crefito: string;
  telefone: string;
  cargo: UserRole;
  hospitalId: string;
  ativo: boolean;
  senha?: string;
  criadoEm: string;
}

export interface AcompanhamentoEvolucao {
  id: string;
  dataRegistro: string;
  turno: TurnoAtendimento;
  setorAtual: SetorHospitalar;
  dispositivoAtual: DispositivoSuporte;
  dataInicioDispositivo: string;
  programado: 'Sim' | 'Não';
  funcionalidadeAtual: number; // 0 a 5 (Protocolo de Mobilização Precoce)
  escalaPerme: number; // 0 a 35 (Escala de PERME)
  reintubacaoPrecoce48h: boolean;
  extubacaoEletiva: boolean;
  fisioterapeutaNome: string;
  justificativa: string;
}

export interface PacienteRecord {
  id: string;
  ra: string;
  nome: string;
  dataNascimento: string;
  hipoteseDiagnostica: string;
  hospitalId: string;
  hospitalNome: string;
  setorAtual: SetorHospitalar;
  dataAdmissaoHospitalar: string;
  dataEntradaSetor: string;
  especialidade: string;
  dispositivoAtual: DispositivoSuporte;
  programado: 'Sim' | 'Não';
  dataInicioDispositivo: string;
  causas: string;
  funcionalidadeAtual: number; // 0 a 5
  escalaPerme: number; // 0 a 35
  justificativa: string;
  previsaoAlta: string;
  condicaoAlta: CondicaoAlta;
  dataDesfecho?: string;
  historico: AcompanhamentoEvolucao[];
}

export interface ValidationIssue {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface DashboardFilters {
  hospitalId: string; // 'ALL' ou id do hospital
  setor: string; // 'ALL' ou SetorHospitalar
  periodo: 'ciclo_atual' | '7d' | '30d' | 'todos';
  buscaRapida: string;
}

export interface AiQueryResult {
  id: string;
  pergunta: string;
  tipo: 'sumarizacao_paciente' | 'insights_supervisao' | 'ajuda_dashboard';
  titulo: string;
  resposta: string;
  destaques: string[];
  fontesUtilizadas: string[];
  geradoEm: string;
}
