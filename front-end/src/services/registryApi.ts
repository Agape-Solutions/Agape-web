/**
 * Cadastros integrados (hospitais e funcionários).
 * Se os nomes de campos do back-end forem diferentes, converta-os em fromApi.
 */
import { request } from './http';
import type { FuncionarioRecord, HospitalRecord } from '../types/domain';

// O Java costuma devolver ids numéricos; a interface trabalha com texto.
const fromApi = <T extends { id: string }>(item: T): T => {
  const record = item as T & { hospitalId?: unknown };
  return {
    ...record,
    id: String(record.id),
    ...(record.hospitalId != null ? { hospitalId: String(record.hospitalId) } : {}),
  };
};

function resource<T extends { id: string }>(path: string) {
  return {
    list: async () => (await request<T[]>(path)).map(fromApi),
    save: (payload: Omit<T, 'id' | 'criadoEm'>, id?: string) =>
      request<unknown>(id ? `${path}/${id}` : path, id ? 'PUT' : 'POST', payload),
    remove: (id: string) => request<unknown>(`${path}/${id}`, 'DELETE'),
  };
}

export const createRegistryApi = (paths: { hospitais: string; funcionarios: string }) => ({
  hospitais: resource<HospitalRecord>(paths.hospitais),
  funcionarios: resource<FuncionarioRecord>(paths.funcionarios),
});
