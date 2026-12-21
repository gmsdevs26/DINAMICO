# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [2.0.0] — 2026-12-20

### Adicionado

- Início mobile-first focado em uma entrega por vez, com hero de progresso, estatísticas da carga ativa, próxima entrega, ocorrência, desfazer e estado de conclusão.
- Navegação inferior mobile com 5 destinos (Início, Minha rota, Cargas, Histórico e Perfil), header mobile com tema/perfil, safe areas e alvos de toque de pelo menos 48 px.
- Novas telas `LoadsPage` (`/cargas`) e `ProfilePage` (`/perfil`), com atalhos para rota, cargas, histórico, clientes e configurações.
- Módulo puro de seleção da próxima entrega em `src/services/routing/selection`: janela atual, prioridade, prazo com tempo de descarga, distância Haversine, sequência e seleção manual.
- Provedor de distância plugável (`distanceProvider.js`) com Haversine como estimativa em linha reta e contrato preparado para futuros adaptadores OSRM/VROOM.
- Ordenação de próximos horários quando nenhuma janela está disponível agora.
- Hooks `useCurrentTime`, `useDriverLocation` (Geolocalização opt-in com fallback e estados de permissão), `useNextDelivery` e `useDeliveryActions`.
- `NextDeliveryPanel`, `DeliveryFocusCard` redesenhado e `OccurrenceDialog` compartilhado entre Início e Minha rota.
- Bloqueio de finalização com pendências na interface de Minha rota e Nova carga, com aviso e botão desabilitado.
- Testes do seletor de próxima entrega (janelas, prioridade, Haversine, provedor customizado, fallback de coordenadas, seleção manual, retentativa e vazio) e novos smoke tests de navegação, seleção manual e bloqueio de finalização.
- Documento `docs/DINAMICO-ADMIN.md` com arquitetura futura de painel administrativo multiempresa (Supabase/PostgreSQL, Auth, RLS, Realtime, Storage, sincronização offline, auditoria e LGPD), explicitamente sem implementação.

### Alterado

- `RoutePage` passou a integrar seleção inteligente, escolha manual, ações compartilhadas, ocorrência, modo somente leitura e bloqueio de finalização.
- `NewLoadPage` também impede finalizar carga ativa com pendências, com aviso e validação antes de abrir a confirmação.
- `finalizeLoad` agora valida dentro de transação que todas as entregas estão `delivered` ou em devolução; caso contrário rejeita com mensagem clara.
- `applyStatusAction` retorna `appliedAt` e `completedAt`, usados para atualizar a interface após ações.
- Layout desktop mantém sidebar com todos os acessos; navegação mobile foi reduzida aos 5 destinos principais.
- Tokens visuais, tipografia, cartões e botões revisados para a identidade azul-marinho, verde-esmeralda e branco, com suporte a tema claro/escuro e `prefers-reduced-motion`.
- Revisão mobile-first de toque e tipografia: controles com alvo mínimo de 48 px, textos operacionais com pelo menos 12 px, metadados de veículo/placa em badges, ações de cabeçalho em coluna no mobile, pluralização de contagens e estados desabilitados legíveis no tema escuro.
- Modal com foco preso ao diálogo, restauração do foco anterior, fechamento por Escape/backdrop e avisos toast limitados a dois itens, sem duplicatas e com posicionamento acima da navegação inferior.
- Rótulos das ações alinhados entre telas e testes (`Confirmar entrega`, `Iniciar navegação`, `Devolução parcial`, `Desfazer última ação`).
- Versão do aplicativo atualizada para `2.0.0` em `package.json`, `package-lock.json` e `src/constants/app.js`.
- Documentação sincronizada: README, ARCHITECTURE, ROADMAP, CHANGELOG, docs/DECISIONS e docs/TESTING.

### Corrigido

- Importação de utilitários no seletor de próxima entrega (`timeToMinutes`, `formatWindow`, `isValidWindow`).
- Removida importação não utilizada e inconsistências de layout na navegação.
- Falhas de testes legados causadas por rótulos antigos e pela nova regra de finalização sem pendências.
- Texto e critérios de acessibilidade dos novos painéis e cartões de foco.
- Endereço da entrega no seletor manual da próxima entrega, que recebia o objeto completo em vez do texto formatado.
- Ações em lote da parada passaram a atualizar apenas notas elegíveis, evitando sobrescrever entregas já concluídas.
- Acúmulo de toasts em ações rápidas: limite de dois avisos, remoção de duplicatas e limpeza automática ao abrir um modal, impedindo que cobrissem diálogos de confirmação e conteúdo.

### Preservado

- Schema Dexie versão 1 e banco `dinamico`, sem migração necessária.
- Backup JSON versão 1 com `app`, `version`, `exportedAt` e as cinco tabelas.
- Dados de demonstração isolados por `isDemo`.
- Funcionamento local-first, sem backend, autenticação, telemetria ou chamadas externas.

### Limitações conhecidas

- Distância Haversine é estimativa em linha reta; não há geocodificação, trânsito, ETA ou otimização de rota.
- Localização depende de permissão do navegador; sem ela, a seleção manual continua disponível.
- Sem backend, multiusuário, sincronização ou painel administrativo implementado.
- Importação de notas e OCR permanecem como etapa futura.
- Instalação real do PWA e modo offline do service worker ainda exigem verificação manual em dispositivo.

## [0.1.0] — 2026-12-20

### Adicionado

- Estrutura React 19 + Vite 8 + Tailwind CSS 4 + PWA instalável e offline.
- Banco local IndexedDB (Dexie versão 1) com tabelas `settings`, `clients`, `loads`, `deliveries` e `events`.
- Repositórios separados para configurações, clientes, cargas, entregas e eventos.
- Painel do motorista com saudação, data, carga ativa, progresso, contadores, próxima parada e modo demonstração.
- Criação de carga com uma carga ativa por vez, rascunho de entregas em memória, edição, exclusão, reordenação e sugestão de agrupamento.
- Cadastro permanente de clientes, busca por código interno e inclusão de cliente na carga ativa.
- Formulário **Adicionar entrega** simplificado: apenas nome do cliente e endereço em texto livre (`addressText`), com preenchimento automático do endereço ao digitar o nome de um cliente cadastrado.
- Cadastro sequencial em **Nova carga**: **Adicionar e próximo** mantém o modal aberto, limpa os campos e foca o nome; **Concluir cadastro** fecha a janela.
- Modo **Entrega atual** em Minha Rota: exibe uma nota individual por vez com NF, cliente, endereço, janela, descarga, observações e ocorrência, oferece abertura do Google Maps e avança automaticamente para a próxima pendente ao concluir.
- Devoluções parcial/total com motivo e descrição obrigatória em modal, salvando `partial_return`/`full_return` junto com `occurrenceReason` na mesma transação; ocorrências também aceitam motivo.
- Workflow de deploy no GitHub Pages com detecção de `VITE_BASE_PATH`, manifesto/service worker no subcaminho do projeto e fallback SPA `404.html`.
- Sugestões bidirecionais nos campos de nome e endereço, reunindo clientes cadastrados, entregas salvas e o rascunho atual, com preenchimento dos dois campos ao escolher uma sugestão e isolamento entre dados reais e demonstração.
- Controle `Toggle` reformulado como botão único com rótulo/descrição clicáveis, indicador visual "Ativado/Desativado" e área de toque maior.
- Detecção de notas duplicadas por número e série disponível como utilitário de domínio, sem alerta na interface simplificada.
- Tela Minha Rota com paradas, notas agrupadas por endereço e janela compatível, situação por nota, ocorrências, próxima parada, ordenação básica por horário, reordenação manual e ações em lote na parada.
- Situações de entrega `pending`, `delivered` (**Feito**, verde), `closed` (**Cliente fechado**, laranja), `skipped`, `partial_return` e `full_return`. Entregas concluídas saem das próximas e permanecem no histórico; `closed` fica disponível como nova tentativa quando não há pendentes.
- Registro de eventos com snapshot e desfazer da última alteração de situação/ocorrência, incluindo `occurrenceReason`.
- Navegação pelo Google Maps priorizando coordenadas válidas e usando endereço completo como alternativa, com aviso sobre restrições de caminhões.
- Histórico de cargas finalizadas em modo somente leitura, com resumo e detalhes.
- Configurações: motorista/empresa/veículo, origem e horário padrão, janelas de recebimento, tempo de descarga, tema claro/escuro, backup JSON exportar/importar e gerenciamento de dados de demonstração.
- Dados de demonstração com 12 clientes e 30 notas fictícias (6 entregues e 1 cliente fechado), isolados por `isDemo`.
- PWA com manifest, service worker Workbox, precache, ícones 192/512/maskable/apple-touch e logo SVG.
- Interface responsiva com sidebar no desktop, header e navegação inferior no mobile, acessibilidade básica e respeito a `prefers-reduced-motion`.
- Carregamento sob demanda das páginas com `React.lazy`/`Suspense`.
- Documentação: README, ARCHITECTURE, ROADMAP, AGENTS, CHANGELOG, docs/DECISIONS e docs/TESTING.
- 73 testes automatizados em 9 arquivos (unitários, integração com IndexedDB e smoke tests de interface).

### Alterado

- Modal **Adicionar entrega** reduzido a dois campos: nome do cliente e endereço em texto livre; removidos da tela nota fiscal, série, código interno, endereço estruturado, coordenadas, horário de recebimento, tempo de descarga e observações.
- Novas entregas guardam `addressText`, usam nota fiscal opcional e herdam janela/descarga/observações do cliente ou das configurações; registros legados e de demonstração continuam compatíveis.
- Validação, agrupamento de paradas e Google Maps aceitam `addressText` e mantêm suporte ao endereço estruturado legado, preservado ao editar sem alterar o endereço.
- Listagens de rascunho, rota e painel exibem "Entrega" quando não há número de nota fiscal.
- Próxima parada e próxima entrega priorizam notas `pending` e usam notas `closed` como nova tentativa quando não há pendentes; status `delivered` deixou de aparecer como próxima.
- Ações de status e ocorrência compartilham rótulos e ícones em `deliveryActions.js`; o snapshot de desfazer passou a incluir `occurrenceReason`.

### Corrigido

- Caminhos de importação incorretos em `ToastProvider`, `DeliveryForm` e `ClientForm` que quebravam o build.
- `listActiveLoads` agora filtra corretamente cargas com status `active`.
- `buildGoogleMapsUrl` não trata mais entrega sem endereço/coordenadas como destino "Brasil"; lança erro claro.
- Consultas de entregas ligadas à carga ativa permanecem em estado de carregamento até o id da carga estar disponível, evitando exibição transitória de 0 notas/paradas.
- Removidos imports não utilizados e simplificada a geração de `windowLabel` no motor de rota.
- Modal não reexecuta o foco inicial a cada renderização, evitando perda de foco durante a digitação.
- Foco inicial do modal só é movido para o painel se nenhum campo dentro dele já estiver focado, evitando perda de caracteres ao digitar logo após abrir.
- Edição de entrega preserva os padrões/valores ocultos ao alterar nome ou endereço, sem sobrescrever nota fiscal, janela, descarga ou observações.

### Limitações conhecidas

- Sem backend, autenticação, multiusuário ou sincronização.
- Importação de notas fiscais (XML/PDF/CSV) e OCR não implementados (placeholder documentado).
- Roteirização sem geocodificação, distância, trânsito ou otimização.
- Desfazer cobre apenas alterações de situação e ocorrências.
- A abertura do Google Maps na **Entrega atual** é manual (botão), para não ser bloqueada como pop-up; o próximo endereço aparece na tela automaticamente.
- Testes E2E em navegador real e verificação automatizada de instalação/offline do PWA não incluídos.
- O deploy no GitHub Pages depende de repositório remoto e da opção **Settings > Pages > Source: GitHub Actions** no GitHub.
