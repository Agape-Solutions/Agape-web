/**
 * CONFIGURAÇÃO DA API (Spring Boot, porta 8080) — único lugar com endereços.
 * VITE_API_URL vem do arquivo .env. Com "/api", o proxy do Vite (vite.config.ts) repassa
 * as chamadas ao back-end. Sem VITE_API_URL, o app usa dados de demonstração.
 */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const USE_API = API_URL !== '';

export const ENDPOINTS = {
  login: '/supervisoras/login', // POST {email, senha} -> {email, nome, token}
  hospitais: '/hospitais', // GET, POST, PUT /{id}, DELETE /{id}
};
