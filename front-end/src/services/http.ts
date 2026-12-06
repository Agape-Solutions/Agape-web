/** Cliente HTTP único: JSON, token JWT (Bearer) e mensagens de erro em português. */
import { API_URL, ENDPOINTS } from '../config/api';

const TOKEN_KEY = 'kineo_token';

export const setToken = (token?: string) => {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
};
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

// Chamado quando o servidor recusa o token (expirado ou inválido): o AppContext encerra a sessão.
let onUnauthorized: (() => void) | undefined;
export const setUnauthorizedHandler = (handler?: () => void) => {
  onUnauthorized = handler;
};

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Verifique se a API está em execução.');
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined; // resposta sem JSON
  }

  if (!response.ok) {
    if (response.status === 401 && path !== ENDPOINTS.login) {
      onUnauthorized?.(); // sessão expirada (o token do back-end dura 1 hora por padrão)
      throw new Error('Sua sessão expirou. Entre novamente.');
    }
    // O Spring devolve {"message": ...} (erros do servidor) ou {"erro": ...} (validação e duplicidade).
    const body = data as { message?: string; erro?: string } | undefined;
    throw new Error(
      body?.message ?? body?.erro ?? `O servidor recusou a operação (código ${response.status}).`,
    );
  }
  return data as T;
}
