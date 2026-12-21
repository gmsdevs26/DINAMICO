---
name: dinamico-database-security
description: Segurança e integridade do banco local Dexie/IndexedDB e planejamento de backend seguro (Supabase/PostgreSQL com RLS). Aplicar ao alterar schema, repositórios, backup, dados demo ou documentar autenticação/sincronização.
---

# DINAMICO — Banco de dados e segurança

## Quando usar

Use ao alterar `src/database/db.js`, repositórios, formato de backup, dados de demonstração, ou ao planejar/implementar autenticação, sincronização e backend. Também ao revisar privacidade e isolamento de dados.

## Regras práticas — camada local

1. O schema atual está em `db.version(1)` no banco `dinamico` com tabelas `settings`, `clients`, `loads`, `deliveries`, `events`.
2. Qualquer mudança de schema exige nova `db.version(n)` com migração que preserve os dados existentes; nunca edite a versão 1 no lugar.
3. Toda transação de negócio (status + evento, devolução + ocorrência, importação de backup, seed/remoção demo) fica em `db.transaction` no repositório/serviço, não na UI.
4. Eventos de alteração guardam `previousStates` com `id`, `status`, `completedAt`, `statusUpdatedAt`, `occurrence`, `occurrenceReason`, `occurrenceAt`, `updatedAt`; preserve esse formato para desfazer.
5. Backup JSON: `app: "DINAMICO"`, `version: 1`, `exportedAt`, `data.{settings,clients,loads,deliveries,events}`. Mudou o formato? Incremente a versão e trate retrocompatibilidade.
6. Dados `isDemo: true` nunca podem se misturar com dados reais em sugestões, remoção ou backup operacional. Remoção de demo preserva dados reais.
7. Nada de telemetria ou envio de dados para terceiros sem solicitação explícita. Dados ficam no dispositivo.
8. Nunca commitar `.env`, tokens, chaves ou backups com dados reais (`dinamico-backup-*.json`, `backups/`).

## Regras práticas — backend futuro (Supabase/PostgreSQL)

1. Nesta versão o backend é apenas documentado em `docs/DINAMICO-ADMIN.md`; não criar projeto Supabase, tabelas remotas, autenticação fictícia, senhas fixas ou chaves administrativas no frontend.
2. No futuro, o cliente usa apenas chave anônima pública com **Row Level Security** ativa e política deny-by-default em todas as tabelas; `service_role` só em servidor/Edge Function.
3. Isolamento multiempresa por `company_id` em todas as tabelas e funções auxiliares de RLS (`current_company_id()`, `current_role()`); motorista só acessa cargas atribuídas a ele.
4. Papéis: administrador, supervisor e motorista com contas individuais (Supabase Auth); permissões verificadas no banco, nunca só na UI.
5. Sincronização offline-first: IDs gerados no cliente, fila/outbox idempotente, versionamento/cursor de sincronização, auditoria append-only e resolução de conflitos documentada.
6. Dados sensíveis e LGPD: mínimo necessário, exportação/remoção, retenção definida e logs sem segredos.

## Critérios de qualidade

- Nenhuma migração destrutiva; dados antigos continuam legíveis e o backup v1 continua importável.
- Operações compostas são atômicas e desfazem corretamente via snapshot.
- Testes cobrem repositórios, validação de backup, isolamento de demo e cenários de erro.
- Planejamento de segurança descreve RLS, papéis, realtime, sync offline e limites sem prometer implementação não feita.
- Nenhum segredo ou chave administrativa no repositório ou no bundle.
