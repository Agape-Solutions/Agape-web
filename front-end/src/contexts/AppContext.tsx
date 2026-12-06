/** Estado global: sessão, permissões e dados (API ou demonstração). */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type {
  AcompanhamentoEvolucao,
  AuthUser,
  FuncionarioRecord,
  HospitalRecord,
  PacienteRecord,
} from '../types/domain';
import {
  authenticateUser,
  getPersistedUser,
  logoutUser,
} from '../services/authService';
import { kineoService } from '../services/kineoService';
import { hospitaisApi } from '../services/registryApi';
import type { HospitalCadastroExtras } from '../services/registryApi';
import { setUnauthorizedHandler } from '../services/http';
import { USE_API } from '../config/api';
import { useToast } from './ToastContext';

interface AppContextValue {
  user: AuthUser | null;
  isSupervisor: boolean;
  hospitais: HospitalRecord[];
  funcionarios: FuncionarioRecord[];
  pacientesAll: PacienteRecord[];
  pacientesVisible: PacienteRecord[];
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  saveHospital: (
    payload: Omit<HospitalRecord, 'id' | 'criadoEm'>,
    existingId?: string,
    extras?: HospitalCadastroExtras
  ) => Promise<void>;
  removeHospital: (id: string) => Promise<void>;
  saveFuncionario: (
    payload: Omit<FuncionarioRecord, 'id' | 'criadoEm'>,
    existingId?: string
  ) => Promise<void>;
  removeFuncionario: (id: string) => Promise<void>;
  savePaciente: (
    payload: Omit<PacienteRecord, 'id'>,
    existingId?: string
  ) => void;
  registerEvolucao: (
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
  ) => void;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getPersistedUser());
  const [hospitais, setHospitais] = useState<HospitalRecord[]>(() =>
    USE_API ? [] : kineoService.listHospitais()
  );
  const [funcionarios, setFuncionarios] = useState<FuncionarioRecord[]>(() =>
    kineoService.listFuncionarios() // funcionários ainda não integrados: seguem locais
  );
  const [pacientesAll, setPacientesAll] = useState<PacienteRecord[]>(() =>
    kineoService.listPacientes()
  );

  const isSupervisor = user?.cargo === 'SUPERVISOR';

  // RBAC (RF02 / Mitigação de Risco Seção 7):
  // Supervisores visualizam todos os hospitais; Fisioterapeutas visualizam apenas sua unidade vinculada.
  const pacientesVisible = useMemo(() => {
    if (!user) return [];
    if (user.cargo === 'SUPERVISOR' || !user.hospitalId) {
      return pacientesAll;
    }
    return pacientesAll.filter((p) => p.hospitalId === user.hospitalId);
  }, [user, pacientesAll]);

  const login = useCallback(
    async (email: string, password: string) => {
      const authenticated = await authenticateUser(email, password, funcionarios);
      setUser(authenticated);
      return authenticated;
    },
    [funcionarios]
  );

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
  }, []);

  // Com API, a lista de hospitais vem do servidor depois do login.
  const { notify } = useToast();
  const loadHospitais = useCallback(
    () =>
      hospitaisApi.list().then(setHospitais).catch((e: Error) =>
        notify({ tone: 'error', title: 'Falha ao carregar hospitais', description: e.message })
      ),
    [notify]
  );
  useEffect(() => {
    if (USE_API && user) void loadHospitais();
  }, [user, loadHospitais]);

  // Token expirado/recusado (HTTP 401): encerra a sessão e volta ao login.
  useEffect(() => {
    if (!USE_API) return;
    setUnauthorizedHandler(() => {
      logoutUser();
      window.location.assign('/login');
    });
    return () => setUnauthorizedHandler();
  }, []);

  // Cadastrar/atualizar: grava na API e recarrega a lista; erros sobem para o formulário.
  const saveHospital = useCallback(
    async (
      payload: Omit<HospitalRecord, 'id' | 'criadoEm'>,
      existingId?: string,
      extras?: HospitalCadastroExtras
    ) => {
      if (!USE_API) {
        setHospitais(kineoService.upsertHospital(payload, existingId));
        return;
      }
      if (existingId) await hospitaisApi.update(existingId, payload);
      else if (extras) await hospitaisApi.create(payload, extras);
      else throw new Error('Informe o endereço e a unidade do hospital.');
      setHospitais(await hospitaisApi.list());
    },
    []
  );

  const removeHospital = useCallback(async (id: string) => {
    if (!USE_API) {
      setHospitais(kineoService.deleteHospital(id));
      return;
    }
    await hospitaisApi.remove(id);
    setHospitais(await hospitaisApi.list());
  }, []);

  // Funcionários: ainda sem integração (local).
  const saveFuncionario = useCallback(
    async (payload: Omit<FuncionarioRecord, 'id' | 'criadoEm'>, existingId?: string) => {
      setFuncionarios(kineoService.upsertFuncionario(payload, existingId));
    },
    []
  );

  const removeFuncionario = useCallback(async (id: string) => {
    setFuncionarios(kineoService.deleteFuncionario(id));
  }, []);

  const savePaciente = useCallback(
    (payload: Omit<PacienteRecord, 'id'>, existingId?: string) => {
      setPacientesAll(kineoService.upsertPaciente(payload, existingId));
    },
    []
  );

  const registerEvolucao = useCallback(
    (
      pacienteId: string,
      evolucao: Omit<AcompanhamentoEvolucao, 'id'>,
      updates: Parameters<typeof kineoService.addEvolucaoPaciente>[2]
    ) => {
      setPacientesAll(
        kineoService.addEvolucaoPaciente(pacienteId, evolucao, updates)
      );
    },
    []
  );

  const resetDemo = useCallback(() => {
    const fresh = kineoService.resetDemoData();
    if (!USE_API) setHospitais(fresh.hospitais); // com API, hospitais vêm do servidor
    setFuncionarios(fresh.funcionarios);
    setPacientesAll(fresh.pacientes);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        isSupervisor,
        hospitais,
        funcionarios,
        pacientesAll,
        pacientesVisible,
        login,
        logout,
        saveHospital,
        removeHospital,
        saveFuncionario,
        removeFuncionario,
        savePaciente,
        registerEvolucao,
        resetDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp deve ser utilizado dentro de AppProvider');
  }
  return ctx;
}
