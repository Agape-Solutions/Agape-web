/** Autenticação: API quando configurada, ou simulação local. */
import { ENDPOINTS, USE_API } from '../config/api';
import { getToken, request, setToken } from './http';
import type { AuthUser, FuncionarioRecord } from '../types/domain';

const SESSION_COOKIE_NAME = 'kineo_session';
const SESSION_STORAGE_KEY = 'kineo_auth_user_v1';

/**
 * RF03: Persistência de sessão por Cookies (simulada no front-end).
 * Nota: atributos HttpOnly/Secure reais exigem cabeçalho Set-Cookie do back-end (RNF02).
 */
function writeSessionCookie(tokenPayload: string): void {
  const maxAgeSeconds = 60 * 60 * 8; // 8 horas
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    tokenPayload
  )}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
}

function clearSessionCookie(): void {
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export function hasSessionCookie(): boolean {
  return document.cookie
    .split(';')
    .some((cookie) => cookie.trim().startsWith(`${SESSION_COOKIE_NAME}=`));
}

export function getPersistedUser(): AuthUser | null {
  try {
    // Com API, sem token (aba nova ou token descartado) não há sessão válida.
    if (!hasSessionCookie() || (USE_API && !getToken())) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function authenticateUser(
  email: string,
  password: string,
  funcionarios: FuncionarioRecord[]
): Promise<AuthUser> {
  // LOGIN INTEGRADO: POST /supervisoras/login -> { email, nome, token }.
  // O back-end só autentica supervisoras, então o cargo é sempre SUPERVISOR.
  if (USE_API) {
    const data = await request<{ email: string; nome: string; token: string }>(
      ENDPOINTS.login,
      'POST',
      { email: email.trim(), senha: password },
    );
    if (!data?.token || !data.email) {
      throw new Error('Resposta de login inesperada do servidor.');
    }
    const apiUser: AuthUser = {
      id: data.email, // a API não devolve id; o e-mail é único
      nome: data.nome,
      email: data.email,
      cargo: 'SUPERVISOR',
    };
    setToken(data.token);
    writeSessionCookie(`${apiUser.id}:${apiUser.cargo}`);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(apiUser));
    return apiUser;
  }

  // MODO DEMONSTRAÇÃO: simula latência da API RESTful (RF01/RF02)
  await new Promise((resolve) => window.setTimeout(resolve, 450));

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPass = password.trim();

  if (!normalizedEmail || !normalizedPass) {
    throw new Error('Informe seu e-mail e senha para acessar o Kineo.');
  }

  const matched = funcionarios.find(
    (f) => f.email.toLowerCase() === normalizedEmail
  );

  if (!matched) {
    throw new Error(
      'Não encontramos uma conta com este e-mail. Verifique os dados ou use um dos acessos de demonstração.'
    );
  }

  if (!matched.ativo) {
    throw new Error(
      'Este usuário está inativo no momento. Solicite à Supervisão a reativação do acesso.'
    );
  }

  const expectedPass = matched.senha ?? 'kineo123';
  if (normalizedPass !== expectedPass && normalizedPass !== 'kineo123') {
    throw new Error('Senha incorreta. Confira suas credenciais e tente novamente.');
  }

  const user: AuthUser = {
    id: matched.id,
    nome: matched.nome,
    email: matched.email,
    cargo: matched.cargo,
    hospitalId: matched.hospitalId,
    setorPadrao: matched.cargo === 'FISIOTERAPEUTA' ? 'UTI' : undefined,
    crefito: matched.crefito,
  };

  writeSessionCookie(`${user.id}:${user.cargo}`);
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  return user;
}

export function logoutUser(): void {
  // O back-end é stateless (JWT): sair = descartar o token no navegador.
  setToken();
  clearSessionCookie();
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
