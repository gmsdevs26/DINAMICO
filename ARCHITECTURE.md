# Arquitetura — DINAMICO

## Visão geral

O DINAMICO 0.1.0 é uma **aplicação local-first**: toda a lógica de negócio roda no navegador e os dados ficam no IndexedDB do dispositivo, acessados por meio do Dexie. Não há servidor, API, fila ou banco externo.

```text
Páginas (src/pages) e componentes (src/components)
        │  hooks de estado e leitura reativa
        ▼
Hooks (useActiveLoad, useSettings) + useLiveQuery (Dexie)
        │
        ▼
Serviços de domínio (src/services)
  ├─ routing/routeEngine.js   agrupamento, ordenação, estatísticas, próxima parada/entrega
  ├─ navigation/googleMaps.js URL e abertura do Google Maps
  └─ storage/                 backup JSON e demonstração
        │
        ▼
Repositórios (src/repositories)
  ├─ settingsRepository       preferências e merge de padrões
  ├─ clientsRepository        CRUD e busca por código interno
  ├─ loadsRepository          cargas, cargo ativa, finalização e cascata
  ├─ deliveriesRepository     CRUD, sequência, ações de situação e desfazer
  └─ eventsRepository         consulta de eventos
        │
        ▼
Dexie (src/database/db.js) ──► IndexedDB (banco "dinamico", versão 1)
```

As páginas não acessam IndexedDB diretamente: usam repositórios e serviços. A UI reage a mudanças com `useLiveQuery`, mantendo o painel, a rota, o histórico e os clientes sincronizados após cada gravação.

## Estrutura de rotas

| Rota | Página | Observação |
| --- | --- | --- |
| `/` | `DashboardPage` | Painel do motorista e carga ativa |
| `/cargas/nova` | `NewLoadPage` | Montagem da carga; bloqueia se já houver carga ativa |
| `/clientes` | `ClientsPage` | Cadastro permanente e inclusão de cliente na carga ativa |
| `/rota` | `RoutePage` | Rota da carga ativa |
| `/historico` | `HistoryPage` | Lista de cargas finalizadas |
| `/historico/:loadId` | `RoutePage` | Detalhe somente leitura de carga finalizada |
| `/configuracoes` | `SettingsPage` | Preferências, backup, demonstração e tema |
| `*` | `NotFoundPage` | Página não encontrada |

Todas as páginas são carregadas sob demanda com `React.lazy` e `Suspense`, reduzindo o bundle inicial. O layout (`AppLayout`) permanece estático com sidebar no desktop e header + navegação inferior no mobile.

## Modelo de dados (Dexie versão 1)

Banco: `dinamico`.

| Tabela | Chave primária | Índices | Finalidade |
| --- | --- | --- | --- |
| `settings` | `key` | — | Preferências (`key: 'app'`), janelas de recebimento, tema e padrões |
| `clients` | `id` | `internalCode, name, updatedAt` | Cadastro permanente de clientes |
| `loads` | `id` | `number, status, departureDate, createdAt` | Cargas (`active` ou `completed`) |
| `deliveries` | `id` | `loadId, sequence, status, invoiceNumber, clientId, internalCode` | Notas/entregas de uma carga |
| `events` | `++id` | `loadId, createdAt` | Eventos de alteração de situação/ocorrência com snapshots para desfazer |

### Campos relevantes

- **Carga**: `number` (único), `driverName`, `vehicle`, `plate`, `departureDate` (ISO `YYYY-MM-DD`), `departureTime` (`HH:mm`), `originAddress`, `defaultUnloadMinutes`, `returnToDepot`, `status` (`active|completed`), `isDemo`, `startedAt`, `completedAt`, `createdAt`, `updatedAt`.
- **Entrega**: `loadId`, `sequence`, `clientId`, `internalCode`, `clientName`, `addressText` (endereço em texto livre usado pelo formulário simplificado), `invoiceNumber` (opcional), `invoiceSeries`, `street`, `number`, `complement`, `district`, `city`, `state`, `zip`, `latitude`, `longitude` (campos estruturados mantidos para registros legados, clientes e demonstração), `notes`, `unloadMinutes`, `receivingPeriod`, `windowStart`, `windowEnd`, `status`, `completedAt`, `statusUpdatedAt`, `occurrence`, `occurrenceReason`, `occurrenceAt`, `createdAt`, `updatedAt`.
- **Cliente**: `internalCode`, `name`, endereço completo, `latitude`, `longitude`, `usualReceivingPeriod`, `customWindowStart`, `customWindowEnd`, `defaultUnloadMinutes`, `accessInstructions`, `truckRestrictions`, `notes`, `isDemo`, timestamps.
- **Evento**: `loadId`, `deliveryIds`, `previousStates` (snapshot de `status`, `completedAt`, `statusUpdatedAt`, `occurrence`, `occurrenceReason`, `occurrenceAt`, `updatedAt` por entrega), `label`, `createdAt`.

Novas versões de schema devem incrementar `db.version(n)` no Dexie e preservar os dados existentes; não altere a versão 1 sem migração.

## Decisões de arquitetura

### 1. Local-first com IndexedDB/Dexie

Escolhido para permitir operação offline, instalação como PWA, uso em celular no galpão/rua e custo zero de infraestrutura no MVP. Consequências: dados restritos ao dispositivo, sem sincronização e necessidade de backup manual. A camada de repositórios isola a UI para facilitar uma futura troca por API/backend.

### 2. Uma carga ativa por vez

O painel e a rota sempre exibem a carga em andamento. `loadsRepository.listActiveLoads()` filtra `status = 'active'`, e `NewLoadPage` bloqueia a criação enquanto houver carga ativa, oferecendo finalizar a atual. Isso evita misturar notas e progresso de operações diferentes.

### 3. Situações e desfazer por eventos

Alterações de situação e registro de ocorrência são aplicados em transação Dexie (`deliveries` + `events`). Antes de atualizar, o repositório grava um snapshot do estado anterior de cada entrega, incluindo `occurrenceReason`. Devoluções parciais/totais gravam `status`, `completedAt`, `statusUpdatedAt`, ocorrência, motivo e descrição no mesmo evento. `undoLastEvent` restaura o snapshot mais recente e exclui o evento, permitindo desfazer sequencialmente. Edições comuns, reordenações e exclusões não geram eventos.

### 4. Agrupamento de paradas

`buildStops` agrupa entregas quando o endereço normalizado é idêntico **e** `windowsOverlap` retorna verdadeiro. O endereço normalizado usa os campos estruturados quando presentes; caso contrário, normaliza `addressText`, sem acentos/caixa. A janela da parada resultante é a união dos limites. `findGroupingSuggestions` apenas avisa na tela de nova carga; não altera notas.

### 5. Ordenação e estatísticas

A ordenação por horário usa `windowStart` (com desempate por `sequence`) e é intencionalmente básica. Não há cálculo de distância, trânsito, tempo de deslocamento ou otimização. `computeLoadStats` calcula totais, paradas, concluídas, pendentes, devoluções, ocorrências e progresso com base apenas em `delivered`. `findNextStop` e `findNextDelivery` priorizam entregas `pending` por `sequence` e recorrem a `closed` (nova tentativa) somente quando não há pendentes; `delivered`, `skipped` e devoluções não são próxima entrega.

### 6. Navegação gratuita com Google Maps

A URL usa o esquema oficial `dir/?api=1&destination=...&travelmode=driving&dir_action=navigate`, sem chave paga. Coordenadas válidas (`parseLatitude`/`parseLongitude`) têm prioridade; sem coordenadas, usa `formatAddressFull`, que monta o endereço estruturado quando presente ou retorna `addressText`. A função rejeita entregas sem endereço ou coordenadas (`hasAddressData`). A interface alerta que o Google Maps pode não considerar restrições de caminhões.

### 7. Backup versionado e validado

`createBackup` exporta as cinco tabelas. `validateBackup` verifica `app === "DINAMICO"`, `version === 1`, presença de `data` e de todas as tabelas como arrays. `importBackup` limpa e regrava tudo em uma única transação. A importação é destrutiva e substitui os dados locais, com confirmação na UI.

### 8. Dados de demonstração isolados

O seed cria carga `demo-load` (`DEMO-001`), 12 clientes (`DEMO-C001..C012`) e 30 entregas (`DEMO-0001..DEMO-0030`), todas com `isDemo: true`. É bloqueado se houver carga ativa real e não roda duas vezes. `removeDemoData` exclui apenas registros marcados como demonstração, preservando clientes/dados reais.

### 9. PWA e desempenho

`vite-plugin-pwa` gera manifest e service worker com precache dos assets, `cleanupOutdatedCaches`, fallback de navegação e `autoUpdate`. O plugin é desativado em testes (`disable: Boolean(process.env.VITEST)`). Ícones são PNGs gerados localmente em `public/icons`. Páginas usam `React.lazy`, mantendo o bundle inicial em cerca de 378 kB (121 kB gzip) antes dos chunks sob demanda. `vite.config.js` aceita `VITE_BASE_PATH` (normalizado com barras inicial/final) e aplica o mesmo caminho em `base`, `start_url`, `scope`, ícones do manifest e `navigateFallback`; para o subcaminho de projeto no GitHub Pages, o workflow copia `dist/index.html` para `dist/404.html` e o `BrowserRouter` usa `import.meta.env.BASE_URL` como `basename`.

### 10. Interface e acessibilidade

Tema claro/escuro via classe `.dark` e `color-scheme`, com persistência em `localStorage` (`dinamico:theme`) e espelhamento nas configurações. Foco visível customizado, rótulos/`aria-label` em ações, `aria-live` nos toasts, modais com foco inicial (sem roubar o foco de um campo já focado) e fechamento por `Escape`, link "Pular para o conteúdo", respeito a `prefers-reduced-motion`. O `Toggle` é um único botão `role="switch"` com rótulo e descrição clicáveis, área mínima de toque e estado visível "Ativado/Desativado". Layout responsivo: sidebar fixa no desktop e navegação inferior de 5 itens no mobile.

### 11. Entrega simplificada com endereço em texto livre

O formulário **Adicionar entrega** exibe apenas nome do cliente e endereço em texto livre, registrado em `addressText`. Nota fiscal, série, horário de recebimento, coordenadas, tempo de descarga e observações não aparecem na tela; novos registros herdam padrões das configurações ou do cliente selecionado e usam `invoiceNumber: ''`. A validação aceita `addressText` ou o endereço estruturado legado. O campo opcional não exige migração Dexie porque não é indexado; backup e importação preservam `addressText` automaticamente.

Os campos de nome e endereço exibem até 6 sugestões salvas, agregadas de clientes cadastrados, entregas já persistidas e entregas do rascunho atual. Os pares são deduplicados por nome + endereço normalizados e filtrados por `isDemo`, sem misturar demonstração com dados reais. Selecionar uma sugestão preenche os dois campos; digitar um nome ou endereço exato preenche o outro somente se estiver vazio ou tiver sido preenchido automaticamente, preservando edição manual. Ao criar a carga, os pares passam a fazer parte das entregas salvas e ficam disponíveis nas próximas, sem cadastrar clientes automaticamente nem alterar o schema.

### 12. Cadastro sequencial, entrega atual e devoluções

`DeliveryForm` aceita `continuous`: em Nova carga, **Adicionar e próximo** salva a entrega, limpa o rascunho do formulário e devolve o foco ao nome do cliente; **Concluir cadastro** fecha o modal. Na rota, `DeliveryFocusCard` mostra uma entrega individual por vez (a próxima pendente ou uma nova tentativa `closed`), com endereço, janela, ocorrência e ações individuais. Ao concluir, o `useLiveQuery` recalcula `findNextDelivery` e o card avança automaticamente. A abertura do Google Maps continua manual para não depender de pop-up permitido pelo navegador.

Devoluções parciais/totais abrem um modal com motivos comuns (`Avaria`, `Produto a mais`, `Vendedor digitou pedido errado`, `Falta`), descrição livre obrigatória e status `partial_return`/`full_return`. Os status visuais são centralizados em `deliveryStatus.js`/`deliveryActions.js`: **Feito** verde para `delivered` e **Cliente fechado** laranja para `closed`.

### 13. Publicação no GitHub Pages

O workflow `.github/workflows/deploy.yml` roda testes, calcula o caminho base (raiz para repositórios `<usuario>.github.io`, `/<repositorio>/` nos demais), executa o build com `VITE_BASE_PATH`, cria `404.html` e publica `dist/` com `actions/deploy-pages`. O repositório precisa estar no GitHub e com **Settings > Pages > Source** definido como **GitHub Actions**.

## Limitações arquiteturais

- Sem backend/API, autenticação, autorização ou auditoria completa.
- Sem sincronização, resolução de conflitos ou backup automático.
- Sem geocodificação nem motor de rotas real.
- Sem importação/OCR.
- Testes de interface usam jsdom; a instalação real do PWA e o modo offline do service worker não são automatizados neste repositório.
- O desfazer não cobre edição cadastral, reordenação ou exclusão de entregas/cargas.
- A abertura do Google Maps na entrega atual é manual (botão) e não há redirecionamento automático para o app externo.
