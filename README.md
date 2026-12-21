# DINAMICO

**Logística inteligente. Entregas eficientes.**

MVP de um aplicativo web progressivo (PWA) para motoristas e pequenas distribuidoras organizarem cargas, notas fiscais, clientes e paradas de entrega. Funciona no navegador, instalável em celular/desktop e opera **offline**, com os dados armazenados localmente no dispositivo.

> Versão atual: **0.1.0** — MVP local-first, sem backend, autenticação ou serviços pagos.

## Principais recursos

- **Painel do motorista**: saudação, data, carga ativa, progresso, contadores (notas, paradas, concluídas, pendentes, devoluções, ocorrências), próxima entrega e atalhos.
- **Carga ativa única**: apenas uma carga em andamento por vez; para criar outra, finalize a atual.
- **Montagem de carga**: dados de motorista, veículo, placa, data/horário de saída, origem e tempo médio de descarga; inclusão, edição, exclusão e reordenação de entregas antes de salvar. O botão **Adicionar e próximo** mantém a janela aberta e permite cadastrar várias entregas em sequência.
- **Entrega simplificada**: o formulário **Adicionar entrega** solicita apenas o nome do cliente e um endereço em texto livre, pensado para agilizar o cadastro no atendimento.
- **Clientes**: cadastro permanente com código interno, endereço, coordenadas opcionais, janela habitual de recebimento, tempo de descarga, instruções de acesso e restrições de veículo.
- **Preenchimento automático e sugestões**: ao digitar o nome ou o endereço, aparecem sugestões de clientes cadastrados, entregas salvas e do rascunho atual; selecionar uma sugestão preenche os dois campos. Um nome ou endereço exato também completa o outro campo, preservando edições manuais. Ao criar a carga, os pares ficam salvos para as próximas.
- **Minha rota**: modo **Entrega atual** com uma nota por vez, endereço e abertura do Google Maps; ao concluir, a próxima nota pendente aparece automaticamente. Também exibe paradas ordenadas, entregas agrupadas no mesmo endereço quando as janelas de recebimento se sobrepõem, situação por entrega, ocorrências, próxima parada, ordenação básica por horário, reordenação manual e desfazer a última alteração.
- **Situações de entrega**: pendente, **Feito** (verde), **Cliente fechado** (laranja, com nova tentativa disponível), pulada, devolução parcial e devolução total. Entregas marcadas como Feito saem das próximas entregas e permanecem no histórico.
- **Devoluções e ocorrências**: devolução parcial/total abre uma janela com motivo (avaria, produto a mais, vendedor digitou pedido errado ou falta) e descrição livre; o registro fica vinculado à nota e pode ser desfeito.
- **Navegação**: abre o Google Maps (URL oficial gratuita) priorizando coordenadas válidas e usando o endereço em texto livre ou estruturado como alternativa.
- **Histórico**: cargas finalizadas em modo somente leitura, com resumo, horários de início/encerramento, progresso, ocorrências e acesso aos detalhes.
- **Configurações**: dados padrão do motorista/empresa/veículo, origem, horário, janelas de recebimento, tema claro/escuro, backup JSON (exportar/importar), dados de demonstração e remoção deles.
- **Demonstração**: 12 clientes fictícios e 30 notas fictícias, com 6 entregues e 1 cliente fechado; os dados são marcados com `isDemo` e podem ser removidos sem afetar dados reais.
- **PWA**: manifest, ícones (inclusive maskable), service worker com precache dos arquivos, funcionamento offline após a primeira carga e instalação na tela inicial.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Interface | React 19, React Router 7, Tailwind CSS 4, Lucide React |
| Fonte | Inter Variable local (`@fontsource-variable/inter`) |
| Persistência | IndexedDB via Dexie 4 + `dexie-react-hooks` |
| Build | Vite 8, `@vitejs/plugin-react` |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`) |
| Testes | Vitest 5, jsdom, Testing Library, `fake-indexeddb` |
| Backend | Nenhum no MVP |

## Requisitos

- Node.js 24 (ambiente validado: `v24.21.0`; npm `11.19.0`)
- Navegador moderno com IndexedDB (Chrome, Edge, Firefox, Safari recentes)

## Instalação e comandos

No Windows PowerShell, use `npm.cmd` caso a execução de `npm.ps1` esteja bloqueada pela política do sistema.

```powershell
npm.cmd install
npm.cmd run dev       # servidor de desenvolvimento
npm.cmd run build     # build de produção em dist/
npm.cmd run preview   # pré-visualiza o build de produção
npm.cmd test          # executa os testes uma vez
npm.cmd run test:watch
npm.cmd run check     # testes + build (verificação completa)
```

O servidor de desenvolvimento imprime a URL local (normalmente `http://localhost:5173`). Para testar o PWA instalado/offline, use `preview` ou publique a pasta `dist/`.

### Publicar no GitHub Pages

O repositório inclui o workflow `.github/workflows/deploy.yml`, que testa, gera o build com o caminho base correto do projeto, cria `dist/404.html` para rotas diretas e publica no GitHub Pages.

1. Envie o projeto para um repositório no GitHub (branch `main` ou `master`).
2. Em **Settings > Pages**, selecione **Source: GitHub Actions**.
3. Faça push ou rode o workflow **Deploy no GitHub Pages** na aba **Actions**.
4. O app ficará em `https://<usuario>.github.io/<repositorio>/` (ou na raiz, se o repositório for `<usuario>.github.io`). O workflow calcula `VITE_BASE_PATH` e configura manifest, service worker e rotas do React Router para esse caminho.

### Instalar no celular (PWA)

O projeto já é um PWA instalável, sem backend. O service worker só é ativado em HTTPS (ou em `localhost`):

1. Gere o build com `npm.cmd run build` e publique a pasta `dist/` em uma hospedagem estática HTTPS, ou use um túnel HTTPS durante os testes. Acessar `http://IP-da-rede` no celular não habilita o service worker.
2. No Android/Chrome, abra o menu e escolha **Instalar app** (ou **Adicionar à tela inicial**). No iPhone/Safari, toque em **Compartilhar > Adicionar à Tela de Início**.
3. Abra uma vez conectado para guardar os arquivos; depois o app funciona offline. Os dados ficam somente no armazenamento do navegador do aparelho, por isso exporte backup antes de trocar de dispositivo ou limpar os dados do site.

## Como usar

1. Abra o aplicativo e, se desejar, clique em **Carregar demonstração** para explorar com dados fictícios.
2. Em **Nova carga**, informe os dados da carga, clique em **Adicionar entrega** e informe o nome do cliente e o endereço em texto livre. Use **Adicionar e próximo** para cadastrar várias notas sem fechar a janela; **Concluir cadastro** fecha o modal. As sugestões aparecem enquanto digita em qualquer um dos campos; selecione uma para preencher os dois.
3. Clique em **Criar carga**. A carga é salva no IndexedDB e você é levado para **Minha rota**.
4. Em **Minha rota**, use a **Entrega atual** para concluir uma nota por vez: o botão **Abrir no Google Maps** mostra o endereço e, ao marcar **Concluir**, a próxima pendente aparece automaticamente. Marque **Cliente fechado**, devoluções (com motivo e descrição), ocorrências, ordene/reordene paradas ou desfaça a última alteração.
5. Finalize a carga para movê-la ao **Histórico** (somente leitura).
6. Em **Clientes**, mantenha o cadastro permanente e, com uma carga ativa, adicione clientes diretamente à carga.
7. Em **Configurações**, ajuste padrões, alterne o tema, exporte/importe backup JSON e gerencie os dados de demonstração.

## Estrutura do projeto

```text
public/
  logo.svg                 # marca em SVG
  icons/                   # ícones PNG do PWA
src/
  App.jsx                  # rotas com carregamento sob demanda (lazy)
  main.jsx                 # providers e montagem da aplicação
  styles/index.css         # Tailwind 4, tema claro/escuro e utilitários
  constants/               # configurações padrão, situações e ações de entrega
  database/db.js           # schema Dexie/IndexedDB
  repositories/            # acesso a dados (settings, clients, loads, deliveries, events)
  services/
    navigation/            # URL e abertura do Google Maps
    routing/               # agrupamento, ordenação e estatísticas
    storage/               # backup JSON e dados de demonstração
    ocr/                   # placeholder documentado (sem UI falsa)
  hooks/                   # SettingsProvider/useSettings e useActiveLoad
  layouts/AppLayout.jsx    # sidebar desktop, header e navegação inferior mobile
  components/              # UI, formulários de entrega e cliente, cartão de parada e entrega atual
  pages/                   # Dashboard, Nova carga, Clientes, Rota, Histórico, Configurações, 404
  tests/                   # testes unitários e smoke tests de interface
docs/
  DECISIONS.md             # decisões de arquitetura (ADRs resumidos)
  TESTING.md               # cobertura e checklist manual
```

## Regras de negócio essenciais

- **Uma carga ativa por vez.** O status da carga é `active` ou `completed`.
- Situações de entrega: `pending`, `delivered` (rótulo **Feito**, verde), `closed` (**Cliente fechado**, laranja), `skipped`, `partial_return` e `full_return`.
- **Próxima entrega**: prioriza notas `pending`; se não houver, oferece notas `closed` para nova tentativa. Notas `delivered` saem das próximas e permanecem visíveis nas paradas e no histórico.
- **Agrupamento de paradas**: somente mesmo endereço normalizado **e** janelas de recebimento sobrepostas. Endereços diferentes nunca são agrupados. Entregas novas usam `addressText`; registros legados e de demonstração mantêm os campos estruturados, preservados ao editar sem alterar o endereço.
- **Progresso**: percentual de entregas `delivered` sobre o total; devoluções são contabilizadas à parte.
- **Ações por parada**: concluir, cliente fechado, pular, devolução parcial/total e registrar ocorrência aplicam-se a todas as notas daquela parada; na **Entrega atual**, as ações valem para a nota individual exibida.
- **Devoluções**: parcial/total exigem descrição, aceitam motivo comum e mudam o status para `partial_return`/`full_return`, sem marcar a nota como entregue.
- **Desfazer**: alterações de situação e ocorrências (inclusive devolução com motivo/descrição) geram eventos com snapshot do estado anterior; o desfazer restaura o último evento e o remove. Edições de cadastro, reordenações e exclusões não entram no histórico de desfazer.
- **Google Maps**: `https://www.google.com/maps/dir/?api=1&destination=<destino>&travelmode=driving&dir_action=navigate`; coordenadas válidas têm prioridade e, sem elas, é usado o endereço em texto livre ou estruturado. O aviso sobre restrições de caminhões aparece na interface.
- **Ordenação por horário**: básica, pelo início da janela de recebimento; não calcula distância, trânsito ou otimização geográfica.
- **Backup**: arquivo JSON com `app: "DINAMICO"`, `version: 1`, `exportedAt` e as tabelas `settings`, `clients`, `loads`, `deliveries` e `events`; a importação valida o arquivo e substitui todos os dados locais.

## Dados e privacidade

- Tudo é salvo no IndexedDB do próprio navegador. Não há envio de dados para servidores nem telemetria.
- Limpar os dados do navegador apaga as informações locais; exporte um backup antes.
- Os dados não são sincronizados entre dispositivos no MVP.
- O backup contém dados pessoais e comerciais; armazene-o com cuidado.

## Limitações conhecidas do MVP

- Sem backend, login, multiusuário, sincronização ou controle de permissões.
- Importação de notas (XML, PDF, CSV, planilhas) e OCR (Tesseract.js) ainda não implementados; existe apenas o serviço placeholder e o aviso de etapa futura na interface.
- Roteirização sem geocodificação, matriz de distância ou otimização (OSRM/VROOM/OpenStreetMap ficam para etapas futuras).
- Google Maps convencional pode não respeitar restrições de veículos de carga.
- Sem assinatura digital, emissão de documentos fiscais ou integração com ERPs.
- Backup é manual, sem criptografia própria nem agendamento.
- O formulário simplificado de entrega não coleta nota fiscal, janela de recebimento, coordenadas, tempo de descarga nem observações; novos registros usam os padrões das configurações/cliente e endereço em texto livre.
- A abertura do Google Maps na **Entrega atual** é manual (botão), para evitar bloqueios de pop-up; o endereço da próxima nota aparece na tela assim que a anterior é concluída.

## Próximos passos

Consulte [ROADMAP.md](./ROADMAP.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [docs/DECISIONS.md](./docs/DECISIONS.md) e [docs/TESTING.md](./docs/TESTING.md).

## Versão

Consulte [CHANGELOG.md](./CHANGELOG.md).
