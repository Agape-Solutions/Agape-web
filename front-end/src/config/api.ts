/**
 * CONFIGURAÇÃO DA API (Java REST) — é o único lugar com endereços.
 * 1) Defina VITE_API_URL no arquivo .env (ex.: http://localhost:8080/api).
 * 2) Se os caminhos do back-end forem diferentes, ajuste ENDPOINTS abaixo.
 * Sem VITE_API_URL, o app funciona em modo demonstração (dados locais).
 */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const USE_API = API_URL !== '';

export const ENDPOINTS = {
  login: '/auth/login', // POST {email, senha}
  logout: '/auth/logout', // POST
  hospitais: '/hospitais', // GET, POST, PUT /{id}, DELETE /{id}
  funcionarios: '/funcionarios', // GET, POST, PUT /{id}, DELETE /{id}
};
