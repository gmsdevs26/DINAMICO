# Arquitetura — DINAMICO

## Visão geral

O DINAMICO 2.0.0 é uma **aplicação local-first**: a lógica de negócio roda no navegador e os dados ficam no IndexedDB do dispositivo, acessados por meio do Dexie. Não há servidor, API, fila, banco externo ou autenticação online.

```text
Páginas (src/pages) e componentes (src/components)
        │  hooks de estado, seleção, ações e leitura reativa
        ▼
Hooks (useSettings, useActiveLoad, useNextDelivery, useDeliveryActions)
useLiveQuery (Dexie)
        │
        ▼
Serviços de domínio (src/services)
  ├─ routing/routeEngine.js           agrupamento, ordenação, estatísticas e próxima parada
  ├─ routing/selection/               janela, prioridade, Haversine, provedor de distância
  │    ├─ haversine.js                distância em linha reta e formatação
  │    ├─ distanceProvider.js         contrato plugável (futuro OSRM/VROOM)
  │    └─ nextDeliverySelector.js     ranking, seleção manual, próximos horários
  ├─ navigation/googleMaps.js         URL e abertura do Google Maps
  └─ storage/                         backup JSON e dados de demonstração
        │
        ▼
Repositórios (src/repositories)
  ├─ settingsRepository               preferências e merge de padrões
  ├─ clientsRepository                CRUD e busca por código interno
  ├─ loadsRepository                  cargas, carga ativa, finalização validada e cascata
  ├─ deliveriesRepository             CRUD, sequência, ações de situação e desfazer
  └─ eventsRepository                 consulta de eventos e último evento
        │
        ▼
Dexie (src/database/db.js) ──► IndexedDB (banco "dinamico", versão 1)
```

As páginas não acessam IndexedDB diretamente: usam repositórios, serviços e hooks. A UI reage a mudanças com `useLiveQuery`, mantendo Início, rota, cargas, histórico e clientes sincronizados após cada gravação.

## Estrutura de rotas

| Rota | Página | Observação |
| --- | --- | --- |
| `/` | `DashboardPage` | Início com carga ativa, estatísticas, próxima entrega, ocorrência e desfazer |
| `/rota` | `RoutePage` | Rota da carga ativa ou visualização somente leitura do histórico |
| `/cargas` | `LoadsPage` | Carga ativa, cargas finalizadas e atalho para nova carga |
| `/cargas/nova` | `NewLoadPage` | Montagem da carga; bloqueia nova carga se já houver ativa e bloqueia finalização com pendências |
| `/clientes` | `ClientsPage` | Cadastro permanente e inclusão de cliente na carga ativa |
| `/historico` | `HistoryPage` | Lista de cargas finalizadas e resumo |
| `/historico/:loadId` | `RoutePage` | Detalhe somente leitura de carga finalizada |
| `/perfil` | `ProfilePage` | Dados do motorista, preferências, tema e atalhos |
| `/configuracoes` | `SettingsPage` | Preferências, backup, demonstração e tema |
| `*` | `NotFoundPage` | Página não encontrada |

As páginas usam `React.lazy` e `Suspense`. `AppLayout` é estático: sidebar fixa no desktop (`lg`) e header + navegação inferior de 5 itens no mobile. A navegação inferior contém exatamente **Início**, **Minha rota**, **Cargas**, **Histórico** e **Perfil**; a sidebar inclui também **Nova carga**, **Clientes** e **Configurações**.

## Modelo de dados (Dexie versão 1)

Banco: `dinamico`. A versão 2.0.0 não alterou o schema nem o formato de backup.

| Tabela | Chave primária | Índices | Finalidade |
| --- | --- | --- | --- |
| `settings` | `key` | — | Preferências (`key: 'app'`), janelas, tema e padrões |
| `clients` | `id` | `internalCode, name, updatedAt` | Cadastro permanente de clientes |
| `loads` | `id` | `number, status, departureDate, createdAt` | Cargas (`active` ou `completed`) |
| `deliveries` | `id` | `loadId, sequence, status, invoiceNumber, clientId, internalCode` | Notas/entregas de uma carga |
| `events` | `++id` | `loadId, createdAt` | Eventos com snapshots para desfazer |

### Campos relevantes

- **Carga**: `number` (único), `driverName`, `vehicle`, `plate`, `departureDate`, `departureTime`, `originAddress`, `defaultUnloadMinutes`, `returnToDepot`, `status`, `isDemo`, `startedAt`, `completedAt`, `createdAt`, `updatedAt`.
- **Entrega**: `loadId`, `sequence`, `clientId`, `internalCode`, `clientName`, `addressText`, `invoiceNumber` (opcional), `invoiceSeries`, `street`, `number`, `complement`, `district`, `city`, `state`, `zip`, `latitude`, `longitude`, `notes`, `unloadMinutes`, `receivingPeriod`, `windowStart`, `windowEnd`, `status`, `priority`, `completedAt`, `statusUpdatedAt`, `occurrence`, `occurrenceReason`, `occurrenceAt`, `createdAt`, `updatedAt`.
- **Cliente**: `internalCode`, `name`, endereço, coordenadas opcionais, janela habitual, tempo de descarga, instruções de acesso, restrições de veículo, notas, `isDemo`, timestamps.
- **Evento**: `loadId`, `deliveryIds`, `previousStates` (snapshot de `status`, `completedAt`, `statusUpdatedAt`, `occurrence`, `occurrenceReason`, `occurrenceAt`, `updatedAt` por entrega), `label`, `createdAt`.

Qualquer mudança de schema deve criar `db.version(n)` com migração que preserve dados; nunca editar a versão 1 no lugar.

## Decisões de arquitetura

### 1. Local-first com IndexedDB/Dexie

Escolhido para operar offline, instalar como PWA e ter custo zero de infraestrutura. Consequências: dados restritos ao dispositivo, sem sincronização e com backup manual. Os repositórios isolam a UI para permitir futura troca por API/backend.

### 2. Uma carga ativa por vez e finalização transacional

`loadsRepository.listActiveLoads()` filtra `status = 'active'`. `NewLoadPage` bloqueia a criação enquanto houver carga ativa. `finalizeLoad(id)` roda em transação `rw` sobre `loads` e `deliveries`: conta como pendente toda entrega que não seja `delivered` nem devolução (`partial_return`/`full_return`) e lança erro se houver pendências. A UI também desabilita o botão e mostra aviso; a validação do repositório protege chamadas diretas e corridas.

### 3. Seleção inteligente da próxima entrega

O módulo `src/services/routing/selection/` é puro e testável:

- **Elegibilidade**: somente `pending` e `closed`. `delivered`, `partial_return`, `full_return` e `skipped` não são próximas entregas.
- **Ranking**: `pending` antes de `closed`; janela disponível antes de janela futura; maior prioridade (`crítica` 200, `urgente` 100, `alta` 50, `normal` 0, `baixa` -50 ou valor numérico lido do campo opcional `priority`, ainda sem edição na interface); menor prazo (`windowEnd - unloadMinutes`); menor distância estimada; menor `sequence`; id como desempate final.
- **Janela**: `upcoming` antes do início, `open` dentro do intervalo, `late` após o fim e `unscheduled` sem janela válida. `open`, `late` e `unscheduled` são disponíveis agora; `upcoming` alimenta a lista de próximos horários.
- **Distância**: `resolveDeliveryCoordinates` usa coordenadas válidas da entrega e, como fallback, do cliente vinculado. `haversineKm` calcula distância em linha reta; sem localização do motorista ou coordenadas, `distanceKm` fica `null` e o ranking segue sem distância, informando o motivo.
- **Provedor plugável**: `resolveDistanceProvider` valida um contrato `{ id, label, isEstimate, distanceKm }`. O padrão é Haversine (`isEstimate: true`). OSRM/VROOM poderão ser adaptadores futuros sem mudar a UI.
- **Seleção manual**: `manualDeliveryId` tem prioridade se a entrega ainda for elegível. `useNextDelivery` limpa a escolha manual quando a entrega deixa de existir entre as elegíveis, após ações ou desfazer.
- **Atualização**: `useCurrentTime` atualiza o relógio a cada minuto; `useLiveQuery` recalcula após alterações no banco.

Haversine não representa distância rodoviária, trânsito ou ETA. Não há geocodificação nem chamadas a serviços externos.

### 4. Geolocalização opt-in e fallback

`useDriverLocation` usa a API de Geolocalização do navegador somente quando a tela solicita (`autoRequestLocation`), após permissão do usuário. Estados de permissão negada, indisponibilidade, erro ou ausência de coordenadas mantêm o app funcional: a proximidade não é exibida e a seleção manual continua disponível. Não há rastreamento contínuo em segundo plano nem envio de posição.

### 5. Situações e desfazer por eventos

Alterações de situação e ocorrência rodam em transação Dexie (`deliveries` + `events`). O repositório grava snapshot do estado anterior de cada entrega, incluindo `occurrenceReason`. Devoluções parciais/totais gravam status, `completedAt`, `statusUpdatedAt`, ocorrência, motivo e descrição no mesmo evento. `undoLastEvent` restaura o snapshot mais recente e remove o evento, permitindo desfazer sequencialmente. Edições cadastrais, reordenações e exclusões não geram eventos.

### 6. Agrupamento de paradas

`buildStops` agrupa entregas somente quando o endereço normalizado é idêntico **e** `windowsOverlap` retorna verdadeiro. Endereços diferentes nunca são agrupados. O endereço normalizado usa campos estruturados quando presentes; caso contrário, normaliza `addressText`, sem acentos/caixa. A janela da parada é a união dos limites. `findGroupingSuggestions` apenas avisa na montagem da carga.

### 7. Ordenação, estatísticas e situações

A ordenação por horário usa `windowStart` (desempate por `sequence`) e é intencionalmente básica. `computeLoadStats` calcula total, paradas, concluídas, pendentes, devoluções, ocorrências e progresso. `pending = total - delivered - returns`, portanto inclui `pending`, `closed` e `skipped`; `closed` e `skipped` também contam como ocorrências quando não há texto. O progresso usa apenas `delivered`.

Os status visuais ficam em `deliveryStatus.js`/`deliveryActions.js`: **Feito** verde para `delivered`, **Cliente fechado** laranja para `closed`, **Devolução parcial/total** e **Pulada** como alerta.

### 8. Navegação gratuita com Google Maps

A URL usa `https://www.google.com/maps/dir/?api=1&destination=...&travelmode=driving&dir_action=navigate`, sem chave paga. Coordenadas válidas têm prioridade; sem elas, usa o endereço em texto livre ou estruturado. A função rejeita entrega sem endereço/coordenadas. O alerta sobre restrições de caminhões aparece na UI.

### 9. Backup versionado e validado

`createBackup` exporta as cinco tabelas. `validateBackup` verifica `app === "DINAMICO"`, `version === 1`, presença de `data` e de todas as tabelas como arrays. `importBackup` limpa e regrava tudo em uma única transação, com confirmação na UI. O formato permanece compatível com a versão 2.0.0.

### 10. Dados de demonstração isolados

O seed cria carga `demo-load` (`DEMO-001`), 12 clientes (`DEMO-C001..C012`) e 30 entregas (`DEMO-0001..DEMO-0030`), todas com `isDemo: true`. É bloqueado se houver carga ativa real e não roda duas vezes. `removeDemoData` exclui apenas registros marcados como demonstração.

### 11. PWA e desempenho

`vite-plugin-pwa` gera manifest e service worker com precache, `cleanupOutdatedCaches`, fallback de navegação e `autoUpdate`; é desativado em testes (`disable: Boolean(process.env.VITEST)`). Ícones PNG ficam em `public/icons`. Páginas usam `React.lazy`. `vite.config.js` aplica `VITE_BASE_PATH` em `base`, manifest, service worker e `navigateFallback`; o workflow copia `dist/index.html` para `dist/404.html` e o `BrowserRouter` usa `import.meta.env.BASE_URL` como `basename`.

### 12. Interface mobile-first e acessibilidade

Tema claro/escuro via classe `.dark`, `color-scheme` e persistência em `localStorage` (`dinamico:theme`). Tokens semânticos (`canvas`, `surface`, `surface-muted`, `ink`, `ink-soft`, `line`, `brand-navy`, `brand-green`) garantem contraste nos dois temas. A navegação inferior usa `safe-bottom`, o header `safe-top` e o conteúdo `pb-mobile-nav`. Botões têm alvo mínimo de 48 px; modais têm foco inicial sem roubar foco de campo ativo e fechamento por `Escape`; toasts usam `aria-live`, há skip link e suporte a `prefers-reduced-motion`.

### 13. Entrega simplificada e sugestões

O formulário **Adicionar entrega** exibe nome do cliente e endereço em texto livre (`addressText`). Nota fiscal, série, horário, coordenadas, descarga e observações não aparecem na tela; novos registros herdam padrões do cliente ou das configurações e usam `invoiceNumber: ''`. A validação aceita `addressText` ou endereço estruturado legado. Sugestões combinam clientes cadastrados, entregas salvas e o rascunho atual, deduplicadas por nome + endereço normalizados e filtradas por `isDemo`; correspondência exata preenche o outro campo somente se vazio ou ainda automático.

### 14. Administração futura (planejamento)

O painel administrativo multiempresa com Supabase/PostgreSQL, Auth, RLS, Realtime, Storage e sincronização offline está descrito em `docs/DINAMICO-ADMIN.md`. Nada disso está implementado: não há projeto Supabase, chave, tabela remota ou login. O PWA continua sendo a fonte de verdade local até decisão e migração explícitas.

## Limitações arquiteturais

- Sem backend, autenticação, autorização online, sincronização ou auditoria remota.
- Sem geocodificação, motor de rotas real, trânsito, OSRM/VROOM ou otimização; Haversine é estimativa em linha reta.
- Sem importação/OCR de notas.
- Testes de interface usam jsdom; instalação real do PWA e modo offline do service worker não são automatizados.
- Desfazer não cobre edição cadastral, reordenação ou exclusão.
- A abertura do Google Maps é manual e não há redirecionamento automático.
