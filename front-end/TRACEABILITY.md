# Rastreabilidade — Ágape Solutions / Kineo

## Telas
| ID | Rota | Arquivo / componente |
|---|---|---|
| TL01 | `/login` | `pages/TL01LoginPage.tsx` |
| TL02 | `/dashboard` | `pages/TL02DashboardPage.tsx` |
| TL03 | `/ia-relatorios` | `pages/TL03ConsultaIAPage.tsx` |
| TL04 | `/pacientes` | `pages/TL04BuscaPacientesPage.tsx` |
| TL05 | `/hospitais` | `pages/TL05HospitaisPage.tsx` |
| TL06 | `/hospitais/cadastro` | `pages/TL06CadastroHospitalModal.tsx` |
| TL07 | `/funcionarios` | `pages/TL07FuncionariosPage.tsx` |
| TL08 | `/funcionarios/cadastro` | `pages/TL08CadastroFuncionarioModal.tsx` |
| — | acesso restrito / 404 | `pages/StatusPages.tsx` |

## Requisitos funcionais
| RF | Situação no front-end | Onde |
|---|---|---|
| RF01 | **Não implementado**: depende da API | `services/kineoService.ts` (localStorage) |
| RF02 | Simulado | `routes/guards.tsx`, `contexts/AppContext.tsx` |
| RF03 | Simulado (cookie criado no navegador) | `services/authService.ts` |
| RF04 | Implementado | TL04, TL02 |
| RF05 | Implementado | TL02, TL04, TL05, TL07 |
| RF06, RF07 | Gera arquivo; formato não validado com o destino | `services/exportService.ts`, TL02 |
| RF08–RF10 | Implementado | `utils/clinicalCalculations.ts` |
| RF11 | Implementado; limiares precisam de validação clínica | `evaluatePMR` |
| RF12 | Implementado | `validatePacienteConsistency`, TL04 |
| RF13–RF15 | Simulado por regras, sem LLM | `services/aiService.ts`, TL03 |

## User stories
| US | RF/RNF | Telas | Situação |
|---|---|---|---|
| US01 | RF01, RNF04 | — | Pendente (back-end) |
| US02 | RF02, RF03, RNF02 | TL01, guards | Simulado |
| US03 | RF04, RF05 | TL02, TL04 | Front-end pronto |
| US04 | RF06, RF07 | TL02 | Parcial |
| US05 | RNF01 | — | Depende da hospedagem (HTTPS) |
| US06 | RF08–RF10 | TL04 | Front-end pronto |
| US07 | RF11 | TL02, TL04 | Pronto; validar regra |
| US08 | RF12 | TL04 | Front-end pronto |
| US09 | RF13 | TL03 | Simulado |
| US10 | RF14 | TL03 | Simulado |

## Divergências e decisões
- TL08: o segundo campo "Email" virou **CREFITO**.
- TL08: incluídos **Hospital vinculado** (necessário ao RBAC) e **Ativo**.
- TL07: incluído **NOVO REGISTRO +**, ausente no wireframe.
- Grafia padronizada: "E-mail", "Funcionários"; operações Cadastrar / Atualizar / Excluir.
- Dashboard disponível aos dois perfis; fisioterapeuta vê só a própria unidade. Cadastros só para Supervisor.
- Dashboard: o wireframe (REIOT, Em Regressão) difere da planilha (Pacientes Ativos, Em Ventilação).
- IA: o menu tem "Consulta IA". A sugestão de padrões por turno/setor aparece só ao Supervisor (texto livre ainda é aceito de ambos).
- TL04: P-M-R e pendências ficam na célula do nome, mantendo 19 colunas. Cartões abaixo de 768px; a partir daí, tabela com rolagem interna.
- "Dias Ventilação" marca "(O2)" quando o dispositivo é oxigênio.
- Hospital com vínculos não pode ser excluído; o usuário não exclui o próprio acesso.
- Cálculos em aberto agora usam a data de hoje (antes, 01/12/2026 fixo).

## Depende do back-end
API e Google Sheets (RF01, RNF04); autenticação e autorização no servidor; cookie HttpOnly/Secure (RNF02); HTTPS (RNF01); LLM e Data Lake (RF13–RF15); formatos Interact / Florence CEJAN (RNF05).

**Antes de usar com dados reais:** remover a senha de demonstração `kineo123` (aceita para qualquer usuário) e o armazenamento de senhas em texto puro no localStorage.

## Validação
- Não executados: `tsc -b`, `lint`, `build`, `dev` (pacotes indisponíveis no ambiente).
- Teste no navegador com esbuild + React 19 e **substitutos** de `react-router-dom` e `lucide-react`: login nos dois perfis, 360/768/1024/1440px sem rolagem horizontal da página, filtros da TL04, CRUD de hospitais e funcionários, fechamento de modais, três consultas de IA.
- Não verificados: auditoria WCAG 2.1 AA, valores dos cálculos, exportações, salvamento de paciente/evolução.
- A revisar: o filtro "7d" da Dashboard parece não filtrar os últimos 7 dias.

## Atualização: integração
`/` agora é o Site Institucional (antes redirecionava). Login e cadastros usam a API quando `VITE_API_URL` está definida; ver `INSTRUCOES_INTEGRACAO.txt`.
