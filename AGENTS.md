# AGENTS — Guia para agentes de código

Este arquivo orienta agentes de IA e pessoas desenvolvedoras que forem alterar o repositório DINAMICO.

## Contexto

- Produto: DINAMICO, PWA de logística/entregas em português brasileiro.
- Stack: React 19 + Vite 8 + Tailwind CSS 4 + Dexie/IndexedDB + PWA (vite-plugin-pwa). JavaScript/JSX, sem TypeScript.
- Arquitetura local-first; **não há backend** no MVP. Não introduza servidor, banco remoto ou API sem solicitação explícita e plano de migração. `docs/DINAMICO-ADMIN.md` é somente planejamento futuro.
- Documentação de referência: `README.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `docs/DECISIONS.md`, `docs/TESTING.md`, `docs/DINAMICO-ADMIN.md`.

## Comandos

Ambiente validado: Windows PowerShell, Node 24, npm 11. Use `npm.cmd` (o `npm.ps1` pode estar bloqueado por ExecutionPolicy).

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
npm.cmd run preview
npm.cmd test
npm.cmd run test:watch
npm.cmd run check   # obrigatório antes de considerar a tarefa concluída
```

## Convenções de código

- UI e textos em **pt-BR**. Nomes de código, funções e variáveis em inglês, salvo termos de domínio já estabelecidos (`load`, `delivery`, `occurrence`, `window`).
- Estilo: sem ponto e vírgula, aspas simples, indentação de 2 espaços (seguir arquivos existentes).
- **Não adicionar comentários** no código, salvo quando forem estritamente necessários para explicar decisões não óbvias; siga o padrão existente.
- Componentes funcionais com hooks. Não criar componentes gigantes sem necessidade; reutilize `src/components/ui`.
- Use os tokens de tema (`bg-surface`, `text-ink`, `border-line`, `bg-brand-navy`, `bg-brand-green` etc.) em vez de cores soltas, garantindo tema claro/escuro.
- Ícones: Lucide React. Confirme que o nome existe na versão instalada antes de usar.
- Não adicione dependências sem justificar necessidade, tamanho e impacto offline/PWA.

## Fronteiras de camadas

- `src/database/db.js`: schema Dexie. Qualquer alteração exige nova `db.version(n)` com migração que preserve dados.
- `src/repositories/`: toda leitura/escrita no banco. Transações e regras de persistência ficam aqui.
- `src/services/`: regras de domínio puras (roteirização, Maps, backup, demo) e integrações. OCR fica em `services/ocr` como placeholder até implementação real.
- `src/pages` e `src/components`: UI; não acessar Dexie diretamente. Usar repositórios, serviços e hooks (`useSettings`, `useActiveLoad`, `useLiveQuery`).

## Regras de negócio que não devem ser quebradas

- Apenas **uma carga ativa** (`loads.status === 'active'`) por vez.
- Carga só pode ser finalizada sem pendências: apenas `delivered` e devoluções (`partial_return`/`full_return`) contam como resolvidas. `finalizeLoad` valida em transação e a UI bloqueia com aviso.
- Seleção da próxima entrega: `pending` antes de `closed`; `delivered`, devoluções e `skipped` não são elegíveis. Considera janela, prioridade opcional, prazo com descarga, Haversine (estimativa em linha reta) e sequência. Sem localização/coordenadas, nunca inventar distância; seleção manual permanece disponível.
- Geolocalização somente com permissão do navegador e sem rastreamento em segundo plano.
- Situações válidas: `pending`, `delivered`, `closed`, `skipped`, `partial_return`, `full_return`.
- Agrupamento apenas com **mesmo endereço normalizado E janelas sobrepostas**. Nunca agrupar endereços diferentes.
- Ações de parada (status/ocorrência) geram eventos com snapshots para desfazer. Preserve o formato de `events.previousStates`.
- Google Maps deve usar a URL oficial gratuita e priorizar coordenadas válidas; nunca inventar chaves de API.
- Backup JSON: `app: "DINAMICO"`, `version: 1`, `exportedAt`, `data.{settings,clients,loads,deliveries,events}`. Mudou o formato? Incremente a versão e trate retrocompatibilidade.
- Demo: registros com `isDemo: true` (`demo-load`, `DEMO-C001..C012`, `DEMO-0001..DEMO-0030`). Não misturar com dados reais; remoção deve preservar dados reais.
- Dados ficam somente no dispositivo. Não adicionar telemetria, requisições externas ou envio de dados sem necessidade explícita.

## Testes e verificação

- Testes em `src/tests/` com Vitest + Testing Library + `fake-indexeddb/auto` (configurado em `src/tests/setup.js`).
- Use `clearAllData()` em `beforeEach` para isolar testes de banco.
- Cobertura atual: janelas de horário, roteirização, seleção da próxima entrega/Haversine, duplicidades, Google Maps, validações, repositórios/desfazer/finalização, backup, demo e smoke tests de interface (10 arquivos, 92 testes).
- Ao alterar regras, adicione/atualize testes. Ao final rode `npm.cmd run check`.
- Testes jsdom não cobrem instalação real do PWA/service worker, IndexedDB real do navegador ou layout visual; mudanças de UI/PWA devem ser verificadas manualmente com `dev`/`preview`.

## Segurança e Git

- Nunca commitar segredos, tokens, `.env` ou backups com dados reais (`dinamico-backup-*.json`, `backups/`).
- Não executar commit, push ou PR sem pedido explícito.
- Antes de encerrar uma tarefa, informe o que mudou, testes executados e limitações.

## Skills do OpenCode

Skills disponíveis para orientar o desenvolvimento. Leia o `SKILL.md` correspondente antes de tarefas da área e carregue pela ferramenta de skills quando aplicável:

- `frontend-design` (`.opencode/skills/frontend-design/SKILL.md`): direção visual distinta, tipografia e crítica de design para novas interfaces.
- `dinamico-mobile-ux`: experiência mobile-first do motorista, uma entrega por vez, toques de 48px, safe areas, confirmação, pendências e seleção manual.
- `dinamico-dashboard-design`: identidade azul-marinho, verde-esmeralda e branco, tokens, hierarquia, estados e acessibilidade visual.
- `dinamico-react-quality`: padrões React/JSX, separação de camadas, hooks, tratamento assíncrono, acessibilidade e dependências.
- `dinamico-database-security`: schema Dexie e migrações, transações, backup, dados demo, segurança local e planejamento RLS/Supabase.
- `dinamico-testing`: padrões Vitest/Testing Library/fake-indexeddb, cenários de negócio obrigatórios e limitações do jsdom.

As skills locais ficam em `.opencode/skills/<nome>/SKILL.md`. Ao criar ou alterar uma skill, mantenha frontmatter com `name` e `description`, instruções práticas e critérios de qualidade, e atualize esta lista.

## Idioma da comunicação

Responder ao usuário em **português brasileiro**, de forma objetiva. Relatórios finais devem listar arquivos relevantes, comandos executados, resultados e pendências.
