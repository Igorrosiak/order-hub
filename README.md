# Order Hub — Central Inteligente de Processamento de Pedidos

Sistema IA-driven que recebe pedidos em texto livre, estrutura os dados via
LLM com **structured outputs**, persiste em SQLite e expõe API REST +
interface web com **disambiguação conversacional** e **entrada por voz**.

---

## Stack

### Backend
- **Node + TypeScript** (strict, `noUncheckedIndexedAccess`)
- **Fastify 5** com `fastify-type-provider-zod` (validação tipada de borda HTTP)
- **Zod** como única fonte de verdade dos schemas
- **Drizzle ORM** sobre `better-sqlite3` (queries tipadas sem code generation, `:memory:` para testes)
- **OpenAI SDK** (`gpt-4o-mini` via `client.beta.chat.completions.parse()` + `zodResponseFormat`)
- **Vitest** (69 testes — extractor mockado, service, repository `:memory:`, date-resolver)
- **Pino** (logger built-in do Fastify)

### Frontend
- **Vite 8 + React 19 + TypeScript**
- **Tailwind v4** (CSS-first config via `@theme`)
- Componentes **shadcn-style** locais (button, input, textarea, card, badge, alert, dialog, popover, dropdown, calendar, table, sonner)
- **TanStack Query v5** para server state (com `skipToken` em queries condicionais)
- **React Hook Form + zodResolver** para forms
- **Recharts** (lazy-loaded) para os charts do dashboard
- **Web Speech API** (entrada por voz nativa, sem dependência)
- **React Router v7** (rotas + URL state para filtros/sort/page)
- **Vitest + RTL + jsdom** (148 testes cobrindo hooks, componentes, integrações)

### Compartilhado
- **npm workspaces**: pacote interno `@order-hub/schemas` em [packages/schemas/](packages/schemas/).
- Back e front consomem como dep regular — zero hacks de path alias, schemas e tipos compartilhados nativamente.

---

## Estrutura

```
order-hub/
├── package.json                          workspaces: ["backend","frontend","packages/*"]
├── packages/schemas/
│   └── src/order.ts                      Zod canônicos: ExtractedOrder, OrderResponse,
│                                         CreateOrderRequest, RefineOrderRequest,
│                                         OrderListQuery, OrderListResponse,
│                                         OrderStats, OrderAnalytics, ClarificationQuestion
├── backend/src/
│   ├── server.ts                         listen()
│   ├── app.ts                            composition root (Fastify + DI manual)
│   ├── config/env.ts                     process.env validado por Zod
│   ├── domain/                           tipos puros (z.infer) + erros customizados
│   ├── services/
│   │   ├── llm-extractor.ts              OpenAI parse() + retry + refusal handling
│   │   ├── date-resolver.ts              fallback PT-BR ("hoje", "amanhã", dias da semana)
│   │   ├── clarification-generator.ts    perguntas a partir de warnings (heurística)
│   │   ├── order-service.ts              casos de uso (extract → persist, refine)
│   │   └── prompts/
│   │       ├── extract-order-v1.ts       prompt + few-shot versionados
│   │       └── refine-order-v1.ts        prompt do refinamento conversacional
│   ├── repositories/order-repository.ts  único arquivo com Drizzle queries
│   ├── infra/                            db (better-sqlite3), schema, openai-client
│   ├── http/
│   │   ├── routes/orders.ts              POST/GET/PATCH com Zod type provider
│   │   └── error-handler.ts              setErrorHandler central (400/404/422/429/503/504/500)
│   └── __tests__/                        4 specs · 69 testes verdes
└── frontend/src/
    ├── main.tsx                          QueryClientProvider + ThemeProvider
    ├── App.tsx
    ├── lib/                              api-client, format, error-messages, cn
    ├── hooks/                            useTheme, useMediaQuery
    ├── components/ui/                    shadcn-style local
    ├── components/layout/                Header + ThemeToggle
    ├── routes/                           AppRouter, Layout, DashboardPage,
    │                                     OrdersPage, OrderDetailPage,
    │                                     NewOrderPage, NotFoundPage
    ├── types/web-speech.d.ts             augmentation da Web Speech API
    └── features/orders/
        ├── api/orders-api.ts             cliente HTTP tipado por Zod
        ├── hooks/                        useOrders, useOrder, useCreateOrder,
        │                                 useOrderForm, useRefineOrder,
        │                                 useOrderFilters, useOrderSort, useOrderPage,
        │                                 useOrderStats, useOrderAnalytics,
        │                                 useSpeechRecognition
        ├── lib/                          customer (type guard), warnings (filtro)
        ├── components/                   OrderForm (com mic), OrderDetail,
        │   ├── filters/                  SearchInput, MultiSelectFilter,
        │   │                             DateRangeFilter, ActiveFiltersBar, OrderFiltersBar
        │   ├── table/                    OrderTable, OrderTableRow, Pagination,
        │   │                             StatusBadge, ConfidenceBadge
        │   ├── charts/                   OrdersPerDay, ConfidenceDonut,
        │   │                             StatusDistribution, TopClientes, TopProdutos
        │   ├── stats/                    StatCard, StatsCardsRow (4 KPIs com deltas)
        │   ├── activity/                 RecentActivity
        │   └── empty/                    EmptyOrders, NoResults
        └── query-keys.ts                 factory centralizada
```

---

## Como executar

### Pré-requisitos
- Node 20+
- Chave da OpenAI

### Setup (uma vez)
```bash
# raiz do monorepo
npm install                            # instala todos os workspaces
cp backend/.env.example backend/.env   # preencher OPENAI_API_KEY no .env
```

### Rodar em dev
```bash
npm -w backend run dev                 # http://localhost:3001
npm -w frontend run dev                # http://localhost:5173 (proxy /api → :3001)
```

### Comandos úteis
```bash
npm -w backend run typecheck    # TS sem emit
npm -w backend test             # 69 testes vitest
npm -w frontend run typecheck
npm -w frontend test            # 148 testes vitest + RTL
npm -w frontend run lint        # eslint flat config (typescript-eslint)
npm -w frontend run build       # build prod
```

### Healthcheck
`curl http://localhost:3001/health` → `{"status":"ok"}`

---

## Endpoints

| Verbo | Rota | Função |
|---|---|---|
| `POST` | `/pedido` | Cria pedido a partir de texto livre |
| `GET` | `/pedidos` | Lista paginada (10/página) com filtros, busca e sort |
| `GET` | `/pedidos/stats` | KPIs (total, por status, confiança média) + deltas 30/60d |
| `GET` | `/pedidos/analytics` | Series para charts (ordersPerDay, top clientes/produtos, distribuições) |
| `GET` | `/pedido/:id` | Detalha um pedido |
| `PATCH` | `/pedido/:id/refine` | Refina pedido com respostas do usuário (disambiguação) |
| `GET` | `/health` | Liveness |

### Filtros disponíveis em `GET /pedidos`

`search` (texto livre busca em cliente + JSON de itens), `status[]`,
`confidence[]`, `from`/`to` (intervalo de `data_entrega`), `sortBy` (`id` /
`cliente` / `itens` / `data_entrega` / `createdAt`), `sortDir` (`asc`/`desc`),
`page` (1-indexed).

### Códigos de erro
- `400 validation` — body inválido contra schema Zod
- `404 not_found` — pedido inexistente
- `422 llm_refusal` — modelo recusou processar
- `422 extraction_failed` — JSON inválido / `finish_reason != "stop"` / parsed null
- `422 invalid_json` — resposta do servidor não é JSON válido (proxy/gateway intermediário)
- `429 llm_rate_limit` — limite de requisições da OpenAI
- `503 llm_auth` — `OPENAI_API_KEY` inválida ou sem permissão pro modelo
- `503 llm_quota` — chave válida mas conta sem créditos (`insufficient_quota`)
- `504 llm_timeout` — timeout depois do retry
- `500 internal` — erro inesperado

---

## Decisões técnicas

| Tópico | Decisão | Por quê |
|---|---|---|
| Linguagem | TypeScript ponta-a-ponta | Schema Zod compartilhado → tipagem grátis no front; structured outputs do LLM ficam tipados sem cast manual |
| HTTP | Fastify | Type provider Zod nativo, validação body/response automática, Pino integrado |
| ORM | Drizzle | Type-safe sem code generation; `:memory:` trivial para testes; sem engine binário (vs Prisma) |
| Banco | SQLite via better-sqlite3 | API síncrona, demo-friendly; trocar por Postgres = mudar driver do Drizzle |
| LLM | `parse()` + `zodResponseFormat` | Helper oficial converte Zod → JSON Schema, valida saída, separa refusal de parsed |
| Front state | TanStack Query v5 | Cache, invalidação, loading/error sem boilerplate; `skipToken` para queries condicionais |
| URL state | `useSearchParams` (React Router) | Filtros/sort/page sobrevivem refresh + são compartilháveis por link |
| Forms | React Hook Form + zodResolver | Mesmo Zod do backend valida o form — divergência impossível |
| UI | Tailwind v4 + shadcn-style | Componentes copiados pro projeto (revisáveis), sem dep de UI lib |
| Charts | Recharts (lazy via `React.lazy`) | Pesa ~80KB gz — isolado em chunk separado para a primeira paint |
| Compartilhamento | npm workspaces (`@order-hub/schemas`) | Padrão monorepo; sem hacks de path alias |
| Voice | Web Speech API nativa | Zero dependência; degrada gracioso em Firefox |
| Paginação | Server-side com count separado | Frontend só recebe a página; `useOrderPage` gerencia via URL |

### Convenção de idioma (PT vs EN)

O codebase mistura português e inglês de forma deliberada — cada um no seu lugar:

| Área | Idioma | Razão |
|---|---|---|
| Nomes de arquivos, pastas, funções, hooks, componentes | **Inglês** | Convenção React/Node; padrão para reviewers externos. Ex.: `OrderForm`, `useOrderFilters`, `formatDate`. |
| Campos de schema (DB, API, Zod) | **Português** | Vocabulário do produto, alinhado ao usuário-base BRT. Ex.: `cliente`, `data_entrega`, `itens`, `pedido`. |
| URLs de API | **Português** | `/pedido`, `/pedidos` — segue o vocabulário do produto. |
| Strings de UI (labels, mensagens) | **Português** | Idioma do usuário final. |
| Comentários no código | **Português** | Time brasileiro; LLM prompts também em PT. |
| Testes (descrição) | **Português** | Pareia com o tom dos comentários e da spec funcional. |

Decisão explícita: **não traduzir o schema** pra inglês (`cliente` → `customer`). O custo de quebrar contratos e SQL não compensa, e o time entende o domínio em português.

### Validação em camadas (sem duplicar)

| Boundary | Schema | Falha → |
|---|---|---|
| HTTP entrada (`POST /pedido`) | `CreateOrderRequestSchema` | 400 (fastify-type-provider-zod) |
| Saída do LLM | `ExtractedOrderSchema` (forçado pelo `zodResponseFormat`) | 422 (`LLMExtractionError`) |
| Antes do DB | tipo TS (sem revalidação) | erro SQL → 500 |
| HTTP saída | `OrderResponseSchema = ExtractedOrderSchema.extend({id,status,createdAt,clarification_questions})` | serializerCompiler |
| Front (defesa) | mesmo `OrderResponseSchema.safeParse(json)` | `ApiError("response_validation")` |
| Front (parser de JSON) | try/catch em `api-client.ts` | `ApiError("invalid_json")` se proxy retornar HTML |
| Front (datas) | guard de `Invalid Date` em `formatDate` | retorna string raw como fallback |

---

## Verificação end-to-end

Cenários para validar manualmente após `npm install` raiz e `OPENAI_API_KEY` no `.env`:

1. **Golden path**: digitar *"Quero 10 caixas de leite integral e 5 fardos de água para entrega amanhã"* → ver pedido criado com `data_entrega` = amanhã, 2 itens, `cliente: null`, warnings sobre cliente não informado e volume do fardo, painel de clarificação com 2-3 perguntas.
2. **Refine**: responder as perguntas → pedido vira `estruturado`, warnings somem.
3. **Listagem com filtros**: criar 12+ pedidos → ir em `/orders` → testar busca, filtro de status/confiança, intervalo de datas, sort por coluna, paginação (10/página com `Página 1 de N`).
4. **Dashboard**: ir em `/` → 4 KPIs com deltas vs período anterior, charts de orders/dia, distribuição de confiança/status, top clientes/produtos.
5. **Voice input** (Chrome/Edge): clicar mic → permitir → falar pedido → texto aparece no textarea → submit.
6. **Edge cases**:
   - Texto vazio/curto → erro client-side (Zod resolver) antes de hit no backend.
   - Texto sem item ("oi tudo bem") → 422 com mensagem amigável.
   - Firefox: botão de mic mostra `MicOff` desabilitado, textarea continua funcionando.
   - Dark mode: clicar `ThemeToggle` no header cicla light → dark → system.

### Endpoints diretos via curl

```bash
curl -X POST localhost:3001/pedido \
  -H 'content-type: application/json' \
  -d '{"text":"5 caixas de arroz para sexta"}'

curl 'localhost:3001/pedidos?page=1&status=estruturado&sortBy=createdAt&sortDir=desc'
curl localhost:3001/pedidos/stats
curl localhost:3001/pedidos/analytics
curl localhost:3001/pedido/1

curl -X PATCH localhost:3001/pedido/1/refine \
  -H 'content-type: application/json' \
  -d '{"answers":[{"question_id":"cliente","answer":"Mercado Central"}]}'
```

### Comandos automatizados

```bash
npm -w backend test          # 69 testes
npm -w backend run typecheck # TS verde
npm -w frontend test         # 148 testes
npm -w frontend run typecheck
npm -w frontend run lint
npm -w frontend run build    # build prod sem erros
```

---

## 📦 Entregáveis — Resposta aos critérios do desafio

Esta seção responde ponto a ponto os entregáveis listados no briefing:
**(a) ferramentas usadas e para quais partes**, **(b) como refinei prompts**,
**(c) como validei respostas da IA**, **(d) onde precisei corrigir a IA**.

### (a) Quais ferramentas usei e para quais partes

| Ferramenta | Tipo | Onde foi usada |
|---|---|---|
| **Claude (Sonnet / Opus, 1M)** | LLM assistente em IDE | Programação pareada durante toda a construção |
| **OpenAI `gpt-4o-mini`** | LLM em runtime | Extrator de pedidos (parsing) — chamado pelo backend via SDK |
| **GitHub** | Versionamento | Repositório do projeto |

Detalhamento por área:

| Camada | O que a IA fez |
|---|---|
| **Arquitetura** | Discussão das trade-offs em par com o Claude: Fastify vs Express, Drizzle vs Prisma, npm workspaces vs OpenAPI vs tRPC, server-side vs client-side filtering, lazy-loading do Recharts, padrão "uncontrolled while typing" no Pagination, ref-pattern para callbacks em `useEffect` debounceado, `skipToken` v5 para queries condicionais. |
| **Backend** | Skeleton do Fastify com type provider Zod; composition root manual (DI sem container); hierarquia de erros de domínio; integração OpenAI SDK + `zodResponseFormat`; queries Drizzle com `json_each`/`json_extract` para search e analytics; máquina de status (`estruturado` / `pendente_revisao` / `aguardando_clarificacao`) com limite de rodadas de clarificação. |
| **Frontend** | Geração de componentes shadcn-style locais; hooks de URL state (`useOrderFilters`, `useOrderSort`, `useOrderPage`) com `useSearchParams`; integração TanStack Query v5; charts com Recharts lazy-loaded; tema light/dark/system com `useSyncExternalStore`; entrada por voz com Web Speech API + baseline ref para mesclar voz com texto digitado. |
| **Parsing** | LLM faz a extração estruturada via `gpt-4o-mini` com `zodResponseFormat`. Para datas relativas, complemento determinístico em [`date-resolver.ts`](backend/src/services/date-resolver.ts) com regex PT-BR — mais confiável que confiar 100% no LLM para "amanhã", "sexta", etc. |
| **Testes** | Geração inicial de cenários Vitest (happy path + edge cases) por sugestão do Claude; eu validei a cobertura e adicionei casos que faltavam (datas calendário inválidas, timeout com retry, refusal, paginação no boundary, ciclo asc/desc/asc do sort, etc.). |
| **Documentação** | Este README foi escrito por mim e revisado em par com Claude — estrutura, decisões técnicas, validação em camadas. |

### (b) Como refinei o prompt

O prompt vive isolado em [`backend/src/services/prompts/extract-order-v1.ts`](backend/src/services/prompts/extract-order-v1.ts) — versionado pelo nome do arquivo (um `v2` pode coexistir para A/B sem alterar o extractor). Iterações que aconteceram:

1. **Versão inicial** (genérica): *"extraia o pedido em JSON"*.
   Resultado: LLM **inventava** clientes ("Cliente Padrão") e quantidades quando ambíguas.

2. **Adicionei regras inquebráveis**: *"NUNCA invente o cliente. NUNCA invente quantidade ou unidade. Se ambíguas, devolva null e adicione warning."*
   Resultado: comportamento muito mais conservador.

3. **Adicionei `confidence` e `warnings[]`** no schema canônico.
   Resultado: o próprio LLM passou a sinalizar suas dúvidas em vez de chutar.

4. **Adicionei few-shot com 7 exemplos** cobrindo: cliente nominado, item ambíguo (fardo de água sem litros), data relativa, abreviação, typo, múltiplos itens, item desconhecido.
   Resultado: aderência muito maior às convenções de output.

5. **`temperature: 0`** + sistema com `Hoje é {today}` para ancorar datas relativas e tornar a saída determinística.

6. **Suporte a abreviações e typos**: testei *"5 cx de bolacha e 3 pct de sal"* e o LLM devolveu `unidade: "desconhecida"` porque o enum não tinha `pacote` (era forçado pelo `zodResponseFormat`). Duas mudanças:
   - **Enum expandido** com `pacote, saco, garrafa, lata, duzia`.
   - **Dicionário no prompt** ensinando abreviações (cx→caixa, pct→pacote, sc→saco, gf→garrafa, dz→duzia, etc.) + tolerância a typos com warning explícito (*"interpretei 'caixs' como 'caixa'"*). O usuário entende quando a IA fez palpite e pode discordar via clarificação.

7. **Prompt separado para refine** ([`refine-order-v1.ts`](backend/src/services/prompts/refine-order-v1.ts)): recebe o pedido anterior + Q&A pairs estruturados e devolve novo `ExtractedOrder` com warnings reduzidos. Mantém o mesmo schema canônico — sem duplicação.

### (c) Como validei as respostas da IA

A validação acontece em **5 camadas**:

1. **Schema canônico Zod forçado pelo `zodResponseFormat`** — o helper oficial do SDK converte `ExtractedOrderSchema` para JSON Schema e a OpenAI **rejeita** estruturas erradas antes de chegar no meu código. Garante shape correto.

2. **Discriminação `refusal` vs `parsed`** em [`llm-extractor.ts`](backend/src/services/llm-extractor.ts) — `choice.message.refusal` vira `LLMRefusalError`; `finish_reason !== "stop"` ou `parsed === null` viram `LLMExtractionError`.

3. **Fallback determinístico** em [`date-resolver.ts`](backend/src/services/date-resolver.ts) — quando o LLM devolve `data_entrega: null` mas `data_entrega_raw: "amanhã"`, tento normalizar via regex PT-BR (`hoje` / `amanhã` / `depois de amanhã` / dias da semana).

4. **Classificação de erros do SDK** (`classifyOpenAIError`): traduz `AuthenticationError` → `LLMAuthError`, `RateLimitError` com `code: insufficient_quota` → `LLMQuotaError`, `RateLimitError` genérico → `LLMRateLimitError`, `APIConnectionTimeoutError` → `LLMTimeoutError`. Erros viram status HTTP semânticos (503/429/504), não 500 genérico.

5. **Testes Vitest com mocks determinísticos** — 69 testes backend cobrindo:
   - [`llm-extractor.spec.ts`](backend/src/__tests__/llm-extractor.spec.ts) (12 testes): parsed OK, refusal, `finish_reason` ruim, parsed null, retry em timeout com sucesso, propagação de timeout depois do retry, fallback de data via `date-resolver`, classificação 401/403/429-quota/429-rate-limit.
   - [`order-service.spec.ts`](backend/src/__tests__/order-service.spec.ts) (7 testes): orquestração, disambiguação, limite de rodadas, status final após limite.
   - [`order-repository.spec.ts`](backend/src/__tests__/order-repository.spec.ts) (39 testes): insert/getById/update + JSON round-trip + filters (search, status, confidence, date range) + sort + pagination + stats + analytics, contra SQLite `:memory:`.
   - [`date-resolver.spec.ts`](backend/src/__tests__/date-resolver.spec.ts) (11 testes): "hoje", "amanhã", "depois de amanhã", dias da semana, variantes com/sem acento, case-insensitivity, expressões fora de escopo, mesmo dia da semana (vai para próxima).

6. **Smoke test E2E manual** via interface — os 6 cenários documentados na seção *Verificação end-to-end* acima.

### (d) Onde precisei corrigir a IA

| Problema observado | Mitigação aplicada |
|---|---|
| LLM **inventava cliente** quando não havia menção | Regra explícita no prompt + few-shot mostrando `cliente: null` |
| LLM **chutava quantidade** em "fardo de água" | Regra "NUNCA invente quantidade" + exemplo com `quantidade: null` + `observacao: "litros não especificados"` |
| LLM **normalizava "amanhã" inconsistentemente** (às vezes só populava `_raw`, às vezes só `data_entrega`, às vezes ambos divergentes) | Fallback determinístico em `date-resolver.ts` quando `data_entrega` vier null mas `data_entrega_raw` está preenchido |
| LLM marcava `confidence: "alta"` mesmo com warnings | Heurística no `clarification-generator` gera perguntas a partir dos warnings → frontend mostra `ClarificationPanel` e o usuário corrige via refine |
| `client.chat.completions.parse()` (caminho que o tutorial mostrava) **não existia no SDK** | Confirmei via `Object.getOwnPropertyNames` que o método real é `client.beta.chat.completions.parse` |
| TS reclamou que campos `.optional()` no schema do LLM eram **rejeitados pela OpenAI** | Troquei tudo para `.nullable()` (documentado no comentário do schema canônico) |
| Abreviação "pct" virava `unidade: "desconhecida"` porque enum não tinha `pacote` | Expandi `UnidadeSchema` com `pacote, saco, garrafa, lata, duzia` + dicionário no prompt |
| Typos ("caixs") faziam o LLM devolver `null` em vez de fuzzy match | Regra explícita "faça fuzzy match + warning"; UI mostra o palpite para o usuário discordar via `ClarificationPanel` |
| Claude sugeriu MSW para mocks de teste no front | **Descartei** — `vi.stubGlobal("fetch")` é suficiente pro escopo, MSW é over-engineering aqui |
| Claude sugeriu graceful shutdown, helmet, OpenTelemetry, índices no schema, versionamento `/api/v1` | **Descartei todos** — válidos em produção real, fora de escopo de um take-home |
| Claude sugeriu mover `statusLabel` pra `@/lib/format` por consistência com `confidenceLabel` | **Descartei** — usado em 3 lugares com import via `../table/StatusBadge`, mover seria churn estético |

### (e) Diferenciais com IA

- **Disambiguação conversacional**: quando o pedido sai com warnings, o backend
  gera perguntas (heurística determinística em `clarification-generator.ts`,
  zero LLM extra) e o front renderiza `ClarificationPanel`. O usuário responde,
  o backend chama `extractor.refineExtraction` com o pedido anterior + Q&A
  estruturados, e atualiza o pedido. Limite de **2 rodadas** evita loop —
  depois disso o pedido vai pra `pendente_revisao`.
- **Voice input**: hook `useSpeechRecognition` em cima da Web Speech API
  nativa. Transcript progressivo no textarea enquanto o usuário fala, com
  `baselineRef` para mesclar voz com texto previamente digitado sem
  duplicação. Ao parar, é "commitado" no form e segue o fluxo normal.
  Degrada gracioso em Firefox (botão de mic vira `MicOff` desabilitado).
- **Dashboard com analytics**: 4 KPIs com deltas comparativos vs período
  anterior + 5 charts lazy-loaded (orders/dia, distribuição de
  confiança/status, top clientes/produtos) consumindo um único endpoint
  `/pedidos/analytics`.

---

## 📋 Checklist dos entregáveis

- [x] **Código no GitHub** — este repositório
- [x] **Instruções de execução** — seção *Como executar*
- [x] **Explicação do uso de IA** — seção *Entregáveis* (a, b, c, d, e)
- [x] **Decisões técnicas** — seção *Decisões técnicas* (stack, idioma, validação em camadas)
