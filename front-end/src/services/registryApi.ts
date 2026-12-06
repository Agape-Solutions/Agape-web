/**
 * Cadastro de hospitais integrado ao back-end (HospitalController).
 * Traduz o formato do front (nome) para o da API (nomeHospital) e exige, no cadastro,
 * os blocos "endereco" e "unidade" que o back-end valida (HospitalService.cadastrar).
 */
import { ENDPOINTS } from '../config/api';
import { request } from './http';
import type { HospitalRecord } from '../types/domain';

/** Endereço e unidade exigidos pela API ao CADASTRAR um hospital (não existem na atualização). */
export interface HospitalCadastroExtras {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  estado: string; // UF, 2 letras
  nomeUnidade: string;
}

type HospitalPayload = Omit<HospitalRecord, 'id' | 'criadoEm'>;

interface HospitalResponse {
  id: number;
  nomeHospital: string;
  cnpj: string | null;
  cidade: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean | null;
  criadoEm: string | null; // LocalDateTime ISO
}

const fromApi = (h: HospitalResponse): HospitalRecord => ({
  id: String(h.id),
  nome: h.nomeHospital,
  cnpj: h.cnpj ?? '',
  cidade: h.cidade ?? '',
  telefone: h.telefone ?? '',
  email: h.email ?? '',
  ativo: h.ativo ?? true,
  criadoEm: (h.criadoEm ?? '').slice(0, 10),
});

const digits = (v: string) => v.replace(/\D/g, '');

function toApi(p: HospitalPayload, extras?: HospitalCadastroExtras) {
  const base = {
    nomeHospital: p.nome,
    cnpj: p.cnpj,
    cidade: p.cidade,
    telefone: p.telefone,
    email: p.email,
    ativo: p.ativo,
  };
  if (!extras) return base; // atualização: a API recusa endereço/unidade
  return {
    ...base,
    endereco: {
      cep: extras.cep,
      logradouro: extras.logradouro,
      numero: extras.numero,
      complemento: extras.complemento || undefined,
      bairro: extras.bairro,
      cidade: p.cidade,
      estado: extras.estado.toUpperCase(),
    },
    // A unidade reaproveita os dados do endereço (limites do banco: cep 8 dígitos, textos de 50).
    unidade: {
      cep: digits(extras.cep),
      rua: extras.logradouro.slice(0, 50),
      numero: extras.numero.slice(0, 50),
      cidade: p.cidade.slice(0, 50),
      nomeUnidade: extras.nomeUnidade,
      emailResponsavel: p.email.length <= 50 ? p.email : undefined,
      telefoneResponsavel: digits(p.telefone).slice(0, 11),
    },
  };
}

export const hospitaisApi = {
  list: async () => (await request<HospitalResponse[]>(ENDPOINTS.hospitais)).map(fromApi),
  create: (p: HospitalPayload, extras: HospitalCadastroExtras) =>
    request<HospitalResponse>(ENDPOINTS.hospitais, 'POST', toApi(p, extras)),
  update: (id: string, p: HospitalPayload) =>
    request<HospitalResponse>(`${ENDPOINTS.hospitais}/${id}`, 'PUT', toApi(p)),
  remove: (id: string) => request<void>(`${ENDPOINTS.hospitais}/${id}`, 'DELETE'),
};
