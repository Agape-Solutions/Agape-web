/** Persistência local usada no modo demonstração e nos dados de pacientes. */
import {
  INITIAL_FUNCIONARIOS,
  INITIAL_HOSPITAIS,
  INITIAL_PACIENTES,
} from '../mocks/initialData';
import type {
  AcompanhamentoEvolucao,
  FuncionarioRecord,
  HospitalRecord,
  PacienteRecord,
} from '../types/domain';

const KEYS = {
  hospitais: 'kineo_hospitais_v1',
  funcionarios: 'kineo_funcionarios_v1',
  pacientes: 'kineo_pacientes_v1',
};

function readCollection<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T[];
  } catch {
    return fallback;
  }
}

function saveCollection<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

export const kineoService = {
  // Hospitais (TL05 / TL06)
  listHospitais(): HospitalRecord[] {
    return readCollection(KEYS.hospitais, INITIAL_HOSPITAIS);
  },

  upsertHospital(
    payload: Omit<HospitalRecord, 'id' | 'criadoEm'>,
    existingId?: string
  ): HospitalRecord[] {
    const current = this.listHospitais();
    let next: HospitalRecord[];
    if (existingId) {
      next = current.map((h) =>
        h.id === existingId ? { ...h, ...payload } : h
      );
    } else {
      const created: HospitalRecord = {
        ...payload,
        id: `hosp-${Date.now()}`,
        criadoEm: new Date().toISOString().slice(0, 10),
      };
      next = [created, ...current];
    }
    saveCollection(KEYS.hospitais, next);
    return next;
  },

  deleteHospital(id: string): HospitalRecord[] {
    const next = this.listHospitais().filter((h) => h.id !== id);
    saveCollection(KEYS.hospitais, next);
    return next;
  },

  // Funcionários (TL07 / TL08)
  listFuncionarios(): FuncionarioRecord[] {
    return readCollection(KEYS.funcionarios, INITIAL_FUNCIONARIOS);
  },

  upsertFuncionario(
    payload: Omit<FuncionarioRecord, 'id' | 'criadoEm'>,
    existingId?: string
  ): FuncionarioRecord[] {
    const current = this.listFuncionarios();
    let next: FuncionarioRecord[];
    if (existingId) {
      next = current.map((f) =>
        f.id === existingId ? { ...f, ...payload } : f
      );
    } else {
      const created: FuncionarioRecord = {
        ...payload,
        id: `func-${Date.now()}`,
        criadoEm: new Date().toISOString().slice(0, 10),
      };
      next = [created, ...current];
    }
    saveCollection(KEYS.funcionarios, next);
    return next;
  },

  deleteFuncionario(id: string): FuncionarioRecord[] {
    const next = this.listFuncionarios().filter((f) => f.id !== id);
    saveCollection(KEYS.funcionarios, next);
    return next;
  },

  // Pacientes & Acompanhamentos (TL02 / TL04)
  listPacientes(): PacienteRecord[] {
    return readCollection(KEYS.pacientes, INITIAL_PACIENTES);
  },

  upsertPaciente(
    payload: Omit<PacienteRecord, 'id'>,
    existingId?: string
  ): PacienteRecord[] {
    const current = this.listPacientes();
    let next: PacienteRecord[];
    if (existingId) {
      next = current.map((p) =>
        p.id === existingId ? { ...payload, id: existingId } : p
      );
    } else {
      const created: PacienteRecord = {
        ...payload,
        id: `pac-${Date.now()}`,
      };
      next = [created, ...current];
    }
    saveCollection(KEYS.pacientes, next);
    return next;
  },

  addEvolucaoPaciente(
    pacienteId: string,
    evolucao: Omit<AcompanhamentoEvolucao, 'id'>,
    updates: Partial<
      Pick<
        PacienteRecord,
        | 'setorAtual'
        | 'dataEntradaSetor'
        | 'dispositivoAtual'
        | 'dataInicioDispositivo'
        | 'programado'
        | 'funcionalidadeAtual'
        | 'escalaPerme'
        | 'justificativa'
        | 'condicaoAlta'
        | 'dataDesfecho'
      >
    >
  ): PacienteRecord[] {
    const current = this.listPacientes();
    const next = current.map((pac) => {
      if (pac.id !== pacienteId) return pac;
      const newEntry: AcompanhamentoEvolucao = {
        ...evolucao,
        id: `ev-${Date.now()}`,
      };
      return {
        ...pac,
        ...updates,
        historico: [...pac.historico, newEntry],
      };
    });
    saveCollection(KEYS.pacientes, next);
    return next;
  },

  resetDemoData(): {
    hospitais: HospitalRecord[];
    funcionarios: FuncionarioRecord[];
    pacientes: PacienteRecord[];
  } {
    saveCollection(KEYS.hospitais, INITIAL_HOSPITAIS);
    saveCollection(KEYS.funcionarios, INITIAL_FUNCIONARIOS);
    saveCollection(KEYS.pacientes, INITIAL_PACIENTES);
    return {
      hospitais: INITIAL_HOSPITAIS,
      funcionarios: INITIAL_FUNCIONARIOS,
      pacientes: INITIAL_PACIENTES,
    };
  },
};
