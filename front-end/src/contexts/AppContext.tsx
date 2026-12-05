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
import { createRegistryApi } from '../services/registryApi';
import { ENDPOINTS, USE_API } from '../config/api';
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
    existingId?: string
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

const api = createRegistryApi(ENDPOINTS);

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getPersistedUser());
  const [hospitais, setHospitais] = useState<HospitalRecord[]>(() =>
    USE_API ? [] : kineoService.listHospitais()
  );
  const [funcionarios, setFuncionarios] = useState<FuncionarioRecord[]>(() =>
    USE_API ? [] : kineoService.listFuncionarios()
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

  // Com API, as listas vêm do servidor após o login.
  const { notify } = useToast();
  useEffect(() => {
    if (!USE_API || !user) return;
    const onError = (e: Error) =>
      notify({ tone: 'error', title: 'Falha ao carregar cadastros', description: e.message });
    api.hospitais.list().then(setHospitais).catch(onError);
    // A lista de funcionários é exclusiva do Supervisor (RF02).
    if (user.cargo === 'SUPERVISOR') {
      api.funcionarios.list().then(setFuncionarios).catch(onError);
    }
  }, [user, notify]);

  // Cadastrar/atualizar: grava na API e recarrega a lista; erros sobem para o formulário.
  const saveHospital = useCallback(
    async (payload: Omit<HospitalRecord, 'id' | 'criadoEm'>, existingId?: string) => {
      if (!USE_API) {
        setHospitais(kineoService.upsertHospital(payload, existingId));
        return;
      }
      await api.hospitais.save(payload, existingId);
      setHospitais(await api.hospitais.list());
    },
    []
  );

  const removeHospital = useCallback(async (id: string) => {
    if (!USE_API) {
      setHospitais(kineoService.deleteHospital(id));
      return;
    }
    await api.hospitais.remove(id);
    setHospitais(await api.hospitais.list());
  }, []);

  // Cadastrar/atualizar: grava na API e recarrega a lista; erros sobem para o formulário.
  const saveFuncionario = useCallback(
    async (payload: Omit<FuncionarioRecord, 'id' | 'criadoEm'>, existingId?: string) => {
      if (!USE_API) {
        setFuncionarios(kineoService.upsertFuncionario(payload, existingId));
        return;
      }
      await api.funcionarios.save(payload, existingId);
      setFuncionarios(await api.funcionarios.list());
    },
    []
  );

  const removeFuncionario = useCallback(async (id: string) => {
    if (!USE_API) {
      setFuncionarios(kineoService.deleteFuncionario(id));
      return;
    }
    await api.funcionarios.remove(id);
    setFuncionarios(await api.funcionarios.list());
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
    if (USE_API) return; // não sobrescreve dados do servidor
    const fresh = kineoService.resetDemoData();
    setHospitais(fresh.hospitais);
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
