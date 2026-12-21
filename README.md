# DINAMICO

**Logística inteligente. Entregas eficientes.**

PWA local-first para motoristas e pequenas distribuidoras organizarem cargas, clientes, notas e entregas. Funciona no navegador, é instalável em celular/desktop e opera **offline**, com os dados armazenados no IndexedDB do dispositivo.

> Versão atual: **2.0.0** — experiência mobile-first do motorista, seleção inteligente da próxima entrega e navegação inferior de 5 destinos. Continua sem backend, autenticação online ou serviços pagos.

## Destaques da versão 2.0

- **Início focado em uma entrega por vez**: carga ativa, progresso, estatísticas, próxima entrega, ocorrência, desfazer e conclusão na mesma tela.
- **Seleção inteligente da próxima entrega**: prioriza notas `pending`; se só restarem `closed`, oferece uma nova tentativa. Considera disponibilidade da janela atual, prioridade, prazo com tempo de descarga, distância estimada em linha reta (Haversine) a partir da localização autorizada e sequência. Quando nada está aberto agora, ordena os próximos horários.
- **Localização opcional e transparente**: o navegador só informa a posição após permissão do usuário. Sem permissão, localização indisponível ou coordenadas ausentes, o app continua funcionando e permite escolher qualquer entrega manualmente.
- **Provedor de distância plugável**: Haversine é apenas uma estimativa em linha reta, não distância rodoviária nem ETA. O contrato permite futuros adaptadores OSRM/VROOM sem acoplar a UI.
- **Navegação mobile com 5 destinos**: **Início**, **Minha rota**, **Cargas**, **Histórico** e **Perfil**, com alvos de toque de pelo menos 48 px, safe areas e tema claro/escuro. No desktop, a sidebar mantém todos os acessos.
- **Minha rota e finalização segura**: uma nota por vez, ações individuais, paradas agrupadas, ocorrências, devoluções e desfazer. A carga só pode ser finalizada quando não há entregas pendentes; o bloqueio aparece na interface e é validado também na transação do repositório.
- **Cargas e Perfil**: novas telas para acompanhar carga ativa, consultar finalizadas e acessar dados do motorista, preferências e atalhos.
- **Base local preservada**: schema Dexie versão 1 e backup JSON versão 1 continuam iguais; nenhum dado é enviado para servidores.

## Principais recursos

- **Carga ativa única**: apenas uma carga em andamento por vez; para criar outra, finalize a atual.
- **Montagem de carga**: dados de motorista, veículo, placa, data/horário de saída, origem e tempo médio de descarga; inclusão, edição, exclusão e reordenação de entregas antes de salvar.
- **Entrega simplificada**: o formulário **Adicionar entrega** pede apenas nome do cliente e endereço em texto livre, com **Adicionar e próximo** para cadastrar várias entregas em sequência.
- **Sugestões e preenchimento automático**: nome e endereço exibem sugestões de clientes cadastrados, entregas salvas e do rascunho atual; selecionar uma sugestão preenche os dois campos. Dados de demonstração não contaminam sugestões reais.
- **Clientes**: cadastro permanente com código interno, endereço, coordenadas opcionais, janela habitual, tempo de descarga, instruções de acesso e restrições de veículo.
- **Situações de entrega**: `pending`, `delivered` (**Feito**, verde), `closed` (**Cliente fechado**, laranja, com nova tentativa), `skipped`, `partial_return` e `full_return`. Devoluções nunca contam como entrega realizada.
- **Devoluções e ocorrências**: devolução parcial/total exige motivo e descrição; ações de status/ocorrência geram eventos com snapshots para desfazer a última alteração.
- **Agrupamento de paradas**: somente mesmo endereço normalizado **e** janelas de recebimento sobrepostas. Endereços diferentes nunca são agrupados.
- **Google Maps**: URL oficial gratuita, priorizando coordenadas válidas e usando o endereço como alternativa. A abertura é manual e não há chave de API.
- **Histórico**: cargas finalizadas em modo somente leitura, com resumo, horários, progresso, ocorrências e detalhes.
- **Configurações**: padrões do motorista/empresa/veículo, origem, horário, janelas de recebimento, tema, backup JSON, dados de demonstração e remoção deles.
- **Demonstração**: 12 clientes fictícios e 30 notas fictícias (`isDemo: true`), removíveis sem afetar dados reais.
- **PWA**: manifest, ícones, service worker com precache e funcionamento offline após a primeira carga.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Interface | React 19, React Router 7, Tailwind CSS 4, Lucide React |
| Fonte | Inter Variable local (`@fontsource-variable/inter`) |
| Persistência | IndexedDB via Dexie 4 + `dexie-react-hooks` |
| Build | Vite 8, `@vitejs/plugin-react` |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`) |
| Testes | Vitest 5, jsdom, Testing Library, `fake-indexeddb` |
| Backend | Nenhum; administração online é apenas planejamento futuro |

## Requisitos e comandos

- Node.js 24 e npm 11 (ambiente validado no Windows PowerShell).
- Navegador moderno com IndexedDB e, para localização, API de Geolocalização.

```powershell
npm.cmd install
npm.cmd run dev       # servidor de desenvolvimento
npm.cmd run build     # build de produção em dist/
npm.cmd run preview   # pré-visualiza o build de produção
npm.cmd test          # testes uma vez
npm.cmd run test:watch
npm.cmd run check     # testes + build (verificação completa)
```

Use `npm.cmd` caso `npm.ps1` esteja bloqueado por ExecutionPolicy.

## Rotas

| Rota | Tela | Finalidade |
| --- | --- | --- |
| `/` | Início | Carga ativa, progresso, próxima entrega e ações rápidas |
| `/rota` | Minha rota | Entrega atual, paradas, ações, ocorrências, desfazer e finalização |
| `/cargas` | Cargas | Carga ativa, cargas finalizadas e nova carga |
| `/cargas/nova` | Nova carga | Montagem da carga e bloqueio de finalização com pendências |
| `/clientes` | Clientes | Cadastro permanente e inclusão na carga ativa |
| `/historico` | Histórico | Cargas finalizadas |
| `/historico/:loadId` | Detalhe | Carga finalizada em modo somente leitura |
| `/perfil` | Perfil | Dados do motorista, tema e atalhos |
| `/configuracoes` | Configurações | Preferências, backup, demonstração e tema |

## Como usar

1. Abra o app e, se quiser explorar, clique em **Carregar demonstração**.
2. Em **Nova carga**, informe os dados da carga e adicione entregas com nome do cliente e endereço em texto livre. Use **Adicionar e próximo** para cadastrar várias notas e **Concluir cadastro** para fechar o modal.
3. Clique em **Criar carga**. A carga é salva no IndexedDB e você é levado para **Minha rota**.
4. No **Início** ou em **Minha rota**, acompanhe uma entrega por vez. Autorize a localização para ver a proximidade estimada ou use **Escolher entrega** para selecionar manualmente.
5. Use **Iniciar navegação** para abrir o Google Maps, **Confirmar entrega**, **Cliente fechado**, **Pular**, **Devolução parcial/total** ou **Ocorrência**. A próxima entrega é recalculada automaticamente.
6. Finalize a carga somente após processar todas as entregas. Cargas finalizadas ficam no **Histórico** em modo somente leitura.
7. Em **Configurações**, ajuste padrões, tema e backup. Exporte um JSON antes de trocar de aparelho ou limpar o navegador.

## Estrutura do projeto

```text
public/                         # logo e ícones do PWA
src/
  App.jsx                       # rotas lazy
  main.jsx                      # providers e montagem
  styles/index.css              # Tailwind 4, tokens, tema e utilitários
  constants/                    # app, situações e ações de entrega
  database/db.js                # schema Dexie versão 1
  repositories/                 # settings, clients, loads, deliveries, events
  services/
    navigation/                 # Google Maps
    routing/routeEngine.js      # agrupamento, ordenação e estatísticas
    routing/selection/          # Haversine, provedor e seleção da próxima entrega
    storage/                    # backup JSON e demonstração
    ocr/                        # placeholder documentado
  hooks/                        # settings, carga ativa, tempo, localização, seleção e ações
  layouts/AppLayout.jsx         # sidebar desktop, header e navegação inferior mobile
  components/                   # UI base, formulários, entrega atual, painel e ocorrência
  pages/                        # Início, Rota, Cargas, Nova carga, Clientes, Histórico, Perfil, Configurações
  tests/                        # unitários, integração e smoke tests de interface
docs/
  DECISIONS.md                  # ADRs resumidos
  DINAMICO-ADMIN.md             # arquitetura administrativa futura (planejamento)
  TESTING.md                    # cobertura, verificações e checklist manual
```

## Regras de negócio essenciais

- **Uma carga ativa por vez** (`loads.status === 'active'`).
- **Finalização bloqueada**: `finalizeLoad` rejeita a operação se existir entrega que não seja `delivered` nem devolução (`partial_return`/`full_return`). A UI mantém o botão desabilitado e explica as pendências.
- **Próxima entrega**: notas `pending` têm preferência; sem pendentes, notas `closed` ficam disponíveis para nova tentativa. `delivered`, devoluções e `skipped` não são elegíveis.
- **Critério de seleção**: disponibilidade da janela atual, prioridade (campo opcional `priority` do registro, ainda sem edição na interface), prazo (`windowEnd - unloadMinutes`), distância Haversine quando há origem e coordenadas válidas, e sequência como desempate. Sem localização, ordena sem distância e informa que a proximidade não pôde ser calculada.
- **Agrupamento**: mesmo endereço normalizado **e** janelas sobrepostas; endereços diferentes nunca são agrupados.
- **Progresso**: entregas `delivered` sobre o total; devoluções são contabilizadas separadamente como pendência resolvida.
- **Desfazer**: cobre ações de situação e ocorrências, inclusive devolução com motivo/descrição. Edições cadastrais, reordenações e exclusões não entram no histórico de desfazer.
- **Backup**: `{ app: "DINAMICO", version: 1, exportedAt, data }`, com `settings`, `clients`, `loads`, `deliveries` e `events`. A importação valida o arquivo e substitui todos os dados locais em uma transação.

## Dados, privacidade e administração futura

- Os dados ficam somente no IndexedDB do dispositivo. Não há backend, conta online, telemetria nem envio de dados para servidores.
- A geolocalização só é solicitada pelo navegador com permissão; não há rastreamento contínuo em segundo plano.
- Limpar os dados do navegador apaga as informações locais. Exporte um backup antes.
- O backup contém dados pessoais e comerciais; armazene-o com cuidado.
- A arquitetura futura de painel administrativo, autenticação, RLS e sincronização está descrita em [docs/DINAMICO-ADMIN.md](./docs/DINAMICO-ADMIN.md), apenas como planejamento. Nenhum projeto Supabase, chave ou serviço externo foi criado.

## Limitações conhecidas

- Sem backend, login, multiusuário ou sincronização entre dispositivos.
- A distância é Haversine em linha reta; não há geocodificação, trânsito, tempo real de viagem, OSRM/VROOM ou otimização de rota.
- A localização depende da permissão e da precisão do dispositivo; sem ela, a seleção manual permanece disponível.
- Importação de notas (XML, PDF, CSV, planilhas) e OCR (Tesseract.js) ainda não implementadas.
- Google Maps convencional pode não respeitar restrições de veículos de carga.
- Sem assinatura digital, emissão fiscal ou integração com ERPs.
- Backup manual, sem criptografia própria nem agendamento.
- Testes automatizados rodam em jsdom; instalação real do PWA, service worker offline e layout em dispositivo físico exigem verificação manual.

## Publicação no GitHub Pages

O workflow `.github/workflows/deploy.yml` testa, calcula `VITE_BASE_PATH`, gera o build, cria `dist/404.html` para rotas diretas e publica no GitHub Pages. Em **Settings > Pages**, selecione **Source: GitHub Actions**.

O app fica em `https://<usuario>.github.io/<repositorio>/` (ou na raiz em `<usuario>.github.io`). O service worker só é ativado em HTTPS ou `localhost`; para instalar no celular, publique `dist/` em HTTPS e use **Instalar app** (Android/Chrome) ou **Compartilhar > Adicionar à Tela de Início** (iPhone/Safari).

## Documentação

Consulte [ARCHITECTURE.md](./ARCHITECTURE.md), [ROADMAP.md](./ROADMAP.md), [docs/DECISIONS.md](./docs/DECISIONS.md), [docs/TESTING.md](./docs/TESTING.md), [docs/DINAMICO-ADMIN.md](./docs/DINAMICO-ADMIN.md) e [CHANGELOG.md](./CHANGELOG.md).
