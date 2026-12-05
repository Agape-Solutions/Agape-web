/** Cliente HTTP único: JSON, cookies de sessão, token Bearer opcional e erros em português. */
import { API_URL } from '../config/api';

const TOKEN_KEY = 'kineo_token';

export const setToken = (token?: string) => {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
};

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = sessionStorage.getItem(TOKEN_KEY);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include', // envia o cookie de sessão (exige CORS com credenciais no Java)
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined; // resposta sem JSON (ex.: texto simples)
  }

  if (!response.ok) {
    const message = (data as { message?: string } | undefined)?.message;
    throw new Error(
      message ??
        (response.status === 401
          ? 'E-mail, senha ou sessão inválidos.'
          : `O servidor recusou a operação (código ${response.status}).`),
    );
  }
  return data as T;
}
