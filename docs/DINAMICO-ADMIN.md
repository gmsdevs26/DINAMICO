# DINAMICO Admin — arquitetura planejada (Supabase/PostgreSQL)

> **Status: documento de planejamento.** Nenhum backend, projeto Supabase, chave, senha de administrador ou login online foi criado ou ativado. O DINAMICO v2.0 continua sendo um PWA local-first, sem envio de dados para servidores. Este documento descreve a arquitetura futura para aprovação antes de qualquer implementação.

## 1. Objetivo e escopo

Criar um painel administrativo web multiempresa para distribuidoras e operações logísticas, separado da experiência mobile do motorista:

- Empresas isoladas entre si (multi-tenant por `company_id`).
- Perfis: **administrador**, **supervisor/operador** e **motorista**; cada motorista é um usuário individual, sem contas ou senhas compartilhadas.
- Frota de referência: cerca de 50 veículos por empresa, com atribuição de motorista, veículo e carga.
- Cadastro de clientes, veículos, motoristas e cargas; montagem/atribuição de carga pelo painel.
- Acompanhamento em tempo real (última posição conhecida, progresso, status e ocorrências), sem transformar o PWA em vigilância contínua.
- Revisão de devoluções, ocorrências e evidências; relatórios e exportação.
- Auditoria completa de ações administrativas e do motorista, com trilha de alterações.

O PWA atual continua funcionando offline. A sincronização com o servidor será uma etapa posterior, opcional e explicitamente autorizada no dispositivo. Nenhum dado local será enviado automaticamente durante a migração.

## 2. Decisões de arquitetura

### 2.1 Supabase como backend gerenciado

- **PostgreSQL + Supabase Auth + Row Level Security (RLS) + Realtime + Storage + Edge Functions**.
- O painel administrativo será uma aplicação separada (por exemplo, `admin.dinamico...`), carregada sob demanda e sem incluir o bundle administrativo no PWA do motorista.
- O PWA do motorista usará apenas a URL pública do Supabase e a chave anônima (`anon`), que é pública por definição. **A chave `service_role` nunca vai para o navegador, PWA, painel, variáveis `VITE_*` ou repositório.**
- Operações privilegiadas (convites, jobs, integrações, exportações pesadas) rodam em Edge Functions com validação de sessão e segredo apenas no servidor.
- Nenhum segredo em `localStorage`, `sessionStorage`, código-fonte, `opencode.json` ou logs.

### 2.2 Separação de camadas no painel

```text
Admin UI (rotas protegidas) ──► Supabase client (anon key + sessão do usuário)
        │                                  │
        │ regras de apresentação            ▼
        ▼                         PostgreSQL + RLS + RPCs
Serviços de domínio admin ────────────────┤
        │                                  ├─ Auth (JWT, convite, MFA)
        ▼                                  ├─ Realtime (canais com RLS)
Repositórios de dados ────────────────────┤
                                           ├─ Storage privado (signed URLs)
                                           └─ Edge Functions (service_role)
```

## 3. Modelo de dados proposto

Todas as tabelas de domínio carregam `company_id uuid not null references companies(id)` e timestamps. Identificadores são UUIDs; nunca IDs sequenciais previsíveis para dados expostos. Nunca confiar em `company_id` enviado pelo cliente sem validação por RLS/RPC.

| Tabela | Campos principais | Regras |
| --- | --- | --- |
| `companies` | `id`, `name`, `slug`, `timezone`, `active` | Tenant raiz; criação apenas por fluxo administrativo seguro |
| `profiles` | `id` (= `auth.users.id`), `full_name`, `email`, `phone`, `created_at` | Dados mínimos do usuário autenticado |
| `memberships` | `company_id`, `user_id`, `role` (`admin`, `supervisor`, `driver`), `driver_id` opcional, `active` | Define o tenant e o papel; um vínculo ativo por empresa; revogação imediata |
| `drivers` | `id`, `company_id`, `user_id`, `name`, `cnh` (quando necessário), `active` | Motorista individual; não usar nome fixo ou senha compartilhada |
| `vehicles` | `id`, `company_id`, `plate`, `model`, `capacity`, `active`, `restrictions` | Placa única por empresa |
| `clients` | `id`, `company_id`, `name`, `internal_code`, endereço, `latitude`, `longitude`, janelas, `default_unload_minutes`, `notes` | Coordenadas válidas opcionais; endereço em texto livre permitido |
| `loads` | `id`, `company_id`, `number`, `driver_id`, `vehicle_id`, `departure_date`, `departure_time`, `origin_address`, `status` (`draft`, `planned`, `active`, `completed`, `cancelled`), `created_by`, `completed_at` | Número único por empresa; apenas uma carga `active` por motorista |
| `deliveries` | `id`, `company_id`, `load_id`, `sequence`, `client_id`, `invoice_number`, `invoice_series`, `client_name`, `address_text`, campos estruturados, `latitude`, `longitude`, `window_start`, `window_end`, `unload_minutes`, `status`, `notes`, `completed_at` | Status: `pending`, `delivered`, `closed`, `skipped`, `partial_return`, `full_return`; nunca agrupar endereços diferentes |
| `delivery_events` | `id`, `company_id`, `load_id`, `delivery_id`/`delivery_ids`, `type`, `previous_states jsonb`, `next_states jsonb`, `label`, `reason`, `actor_user_id`, `device_id`, `client_event_id` único, `created_at` | Append-only; desfazer é um novo evento compensatório, nunca `DELETE` do histórico |
| `occurrences` | `id`, `company_id`, `load_id`, `delivery_id`, `reason`, `description`, `status` (`open`, `reviewed`, `resolved`), `created_by`, `reviewed_by` | Revisão pelo supervisor gera evento de auditoria |
| `returns` | `id`, `company_id`, `load_id`, `delivery_id`, `type` (`partial`, `full`), `reason`, `description`, `review_status`, `reviewed_by` | Devolução exige motivo e descrição; não conta como entrega concluída |
| `attachments` | `id`, `company_id`, `load_id`, `delivery_id`, caminho no Storage, `mime`, `size`, `checksum`, `uploaded_by` | Bucket privado; URLs assinadas curtas |
| `audit_log` | `id`, `company_id`, `actor_user_id`, `action`, `entity`, `entity_id`, `before jsonb`, `after jsonb`, `ip_hash`, `created_at` | Imutável para perfis comuns; retenção definida em política |
| `sync_outbox` (cliente) | `operation_id`, `device_id`, `entity`, `operation`, `payload`, `base_version`, `attempts`, `created_at` | Fila local no IndexedDB; enviada somente com sessão autorizada |
| `idempotency_keys` (servidor) | `company_id`, `key`, `user_id`, `request_hash`, `response`, `expires_at` | Evita duplicar ações em retentativas offline |

Índices obrigatórios: `(company_id, ...)` em todas as consultas; `loads (company_id, number)` único; índice parcial único para carga ativa por motorista (`unique (company_id, driver_id) where status = 'active'`); `deliveries (load_id, sequence)`; `occurrences (company_id, review_status)`; `delivery_events (company_id, load_id, created_at)`.

### 3.1 Regras de negócio no servidor

- Finalizar carga somente quando não houver entregas pendentes não resolvidas (pendentes, cliente fechado ou puladas ainda a tratar). Entregas `delivered` e devoluções registradas são consideradas resolvidas; a mesma regra deve existir em RPC/constraint lógica e no PWA.
- Apenas uma carga `active` por motorista; administradores podem planejar várias cargas em `draft`/`planned`.
- Validação de transições de status no servidor (não apenas na UI): `pending`/`closed` podem evoluir para os demais estados permitidos; devolução exige descrição; entrega `delivered` registra `completed_at`.
- Agrupamento de paradas continua sendo decisão de apresentação: mesmo endereço normalizado **e** janelas sobrepostas; nunca agrupar endereços diferentes.
- Exclusão de cargas/entregas com histórico deve ser lógica (`cancelled`/arquivada) ou bloqueada após conclusão; nunca apagar eventos de auditoria em cascata.

## 4. Autenticação e autorização

- **Auth:** Supabase Auth com e-mail/senha forte ou magic link/OTP conforme política da empresa; convite criado por administrador ou Edge Function. Não usar senhas fixas, usuários demo com acesso real ou chaves de administrador no cliente.
- **Sessão:** gerenciada pelo SDK oficial; tokens de acesso curtos e refresh seguro; logout em dispositivo perdido; revogação de vínculo (`memberships.active = false`) passa a negar acesso imediatamente na próxima requisição.
- **Papéis:**
  - `admin`: gerencia empresa, convites, usuários, veículos, clientes, cargas, relatórios e auditoria da própria empresa.
  - `supervisor`: cria/atribui cargas, acompanha operação, revisa ocorrências/devoluções e relatórios; não altera papéis nem configurações críticas.
  - `driver`: vê apenas cargas atribuídas a ele e seus próprios dados; registra status/ocorrências/devoluções permitidas; não lista colegas, clientes globais ou relatórios.
- **MFA** recomendado para administradores; políticas de senha e bloqueio por tentativas via Auth/Edge.
- **Sem `user_metadata` como fonte de autorização:** papéis ficam em `memberships`, consultados por funções SQL `security definer` com search_path fixo.

### 4.1 Row Level Security (RLS)

- Ativar RLS em **todas** as tabelas do schema exposto (`alter table ... enable row level security`); negar por padrão, sem políticas permissivas implícitas.
- Funções auxiliares: `auth.uid()`, `current_company_id()` (derivada de vínculo ativo), `has_company_role(roles text[])`, `is_assigned_driver(load_id)`. Funções devem ser `stable`/`security definer` com `set search_path = public, pg_temp` e sem `execute` para `public`/`anon`.
- Políticas de `select`: membros ativos da empresa; motorista apenas registros de cargas atribuídas a ele (`loads.driver_id` vinculado ao `memberships.driver_id`).
- Políticas de `insert/update`: administradores/supervisores conforme papel; motorista apenas eventos de progresso das próprias entregas e transições válidas; `company_id` sempre fixado por RPC/trigger a partir do vínculo, nunca aceito livremente do cliente.
- `delete`: negado para dados históricos; usar status/arquivamento. Eventos e auditoria não podem ser alterados pelo cliente.
- Storage: bucket privado por empresa/carga; políticas de objeto espelhando RLS; URLs assinadas de curta duração; limite de tamanho e MIME; remover metadados EXIF sensíveis quando aplicável.
- Realtime: habilitar apenas tabelas/canais necessários; postgres changes respeitam RLS; evitar transmitir dados pessoais/notas completas em payloads de broadcast.
- Testes obrigatórios de RLS: usuário A da empresa 1 não lê/grava dados da empresa 2; motorista não lê carga de outro motorista; supervisor não altera papéis; anônimo não acessa nada; tentativa de alterar `company_id` falha; `service_role` não aparece em bundle.

## 5. Sincronização offline-first

O motorista frequentemente fica sem sinal. A sincronização futura deve preservar o uso offline:

1. Ações locais continuam sendo gravadas primeiro no IndexedDB, com `operation_id` UUID e `device_id`.
2. Uma fila `sync_outbox` envia operações em ordem quando houver sessão e conectividade; cada operação referencia a versão base (`version`/`updated_at`) conhecida.
3. O servidor grava a operação e o evento na mesma transação; `idempotency_keys`/`client_event_id` garantem que retentativas não dupliquem entregas, ocorrências ou devoluções.
4. Conflitos: status atuais usam concorrência otimista; se a versão base divergiu, o servidor rejeita com `409` e devolve o estado atual. A UI mostra conflito e pede decisão; nunca sobrescreve silenciosamente.
5. Eventos são append-only e carregam snapshots `previous_states`/`next_states`, permitindo auditoria e compensação. Desfazer no cliente/servidor gera novo evento compensatório e exige permissão; administrador não “apaga” o passado.
6. Fotos/assinaturas (etapas futuras) sobem após o texto da ação, com checksum e nova tentativa; a ação principal não fica bloqueada por upload pendente.
7. Backoff exponencial, limites de tentativas, indicação de pendências no PWA e opção de exportar backup local permanecem disponíveis. Importação de backup local para o servidor é ação explícita, com revisão e mapeamento para a empresa atual.
8. Migrações de schema local continuam versionadas no Dexie; o formato de backup v1 permanece legível ou recebe migração e incremento de versão.

## 6. Painel administrativo — telas planejadas

- **Login/convite** com recuperação de acesso e logout; mensagens genéricas para não revelar contas.
- **Visão geral:** cargas ativas, motoristas em rota, entregas concluídas/pendentes, devoluções e ocorrências abertas, atualização em tempo real com fallback de polling.
- **Cargas:** criar/planejar, atribuir motorista e veículo, definir ordem e janelas, acompanhar progresso, encerrar/cancelar com auditoria.
- **Motoristas e veículos:** cadastro, convite, associação, revogação e disponibilidade; frota de aproximadamente 50 veículos por empresa.
- **Clientes:** cadastro compartilhado da empresa, endereço, coordenadas, janelas e instruções.
- **Ocorrências e devoluções:** fila de revisão, motivo/descrição, anexos, decisão e histórico.
- **Relatórios:** período, motorista, entregas, devoluções, ocorrências e exportação CSV/PDF; respeitar isolamento por empresa.
- **Auditoria:** consulta por ator, entidade e período, somente leitura.
- **Configurações:** janelas, parâmetros da empresa, usuários/papéis, integrações.

## 7. Segurança, privacidade e LGPD

- TLS obrigatório; Cookies/sessão conforme SDK; CSP restritiva no painel; dependências atualizadas e auditoria de pacotes.
- Validar autorização no servidor em toda RPC/Edge Function; nunca confiar apenas no botão oculto da UI.
- Rate limiting para login, convites, exportações e endpoints de escrita; logs sem tokens, senhas, documentos completos ou PII desnecessária.
- Dados pessoais (nome, telefone, endereço, ocorrências, localização) com finalidade e retenção documentadas; acesso por menor privilégio; processo de exportação/exclusão mediante solicitação e obrigações contratuais/legais.
- Localização: coletar apenas quando necessário para a operação, com aviso claro e permissão do sistema; não rastrear em segundo plano sem transparência e base legal.
- Backups administrativos criptografados em repouso; restauração testada; trilha de auditoria imutável.
- Segredos e chaves de servidor em cofre/variáveis protegidas, nunca no Git; rotação documentada.
- Nenhuma telemetria ou integração de terceiros será adicionada sem decisão explícita.

## 8. Fases de implementação e critérios de saída

1. **Fase 0 — Aprovação e descoberta:** requisitos, empresa piloto, política de retenção, fluxo de convites e aceite de custos. Sem código de produção.
2. **Fase 1 — Fundação local:** projeto Supabase de desenvolvimento via CLI, schema inicial com `company_id`, migrações SQL versionadas, funções auxiliares e suíte de testes de RLS (incluindo tentativas cross-tenant).
3. **Fase 2 — Identidade e tenants:** Auth, convites, `memberships`, papéis, MFA para admin, telas de usuários e auditoria básica.
4. **Fase 3 — Operação administrativa:** CRUD de clientes/veículos/motoristas, planejamento e atribuição de cargas, regras de finalização no servidor, relatórios iniciais.
5. **Fase 4 — Sincronização do motorista:** outbox no IndexedDB, RPCs idempotentes, resolução de conflitos, modo offline contínuo, importação explícita de backup v1.
6. **Fase 5 — Tempo real e revisão:** painel ao vivo com RLS, fila de ocorrências/devoluções, anexos privados, notificações e auditoria completa.
7. **Fase 6 — Piloto controlado:** testes com uma empresa, 50 veículos simulados/operacionais, plano de rollback, monitoramento, revisão de segurança/LGPD e treinamento.

Critérios de saída por fase: `npm.cmd run check` verde no repositório atual; testes SQL/RLS verdes no ambiente de desenvolvimento; nenhum segredo no bundle; revisão de ameaças; documentação atualizada; rollback possível sem perda de dados locais do motorista.

## 9. Fora de escopo nesta entrega

- Criar projeto Supabase, chaves, tabelas remotas ou autenticação real agora.
- Transformar o PWA atual em aplicação online obrigatória.
- Senhas fixas, contas administrativas fictícias, chaves administrativas no navegador ou dados demo em ambiente de produção.
- Integrações fiscais/ERP, telemetria, rastreamento contínuo ou recursos pagos.
