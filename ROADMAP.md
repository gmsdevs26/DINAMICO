# Roadmap — DINAMICO

Status: **MVP local-first 0.1.0 entregue e publicado no GitHub Pages em https://gmsdevs26.github.io/DINAMICO/**.

## v0.1.0 — MVP local-first (concluído)

- [x] PWA instalável com funcionamento offline e ícones
- [x] Banco local IndexedDB com Dexie e camada de repositórios
- [x] Painel do motorista com carga ativa, progresso e próxima parada
- [x] Montagem de carga com entregas em memória (adicionar, editar, excluir, reordenar)
- [x] Formulário de entrega simplificado com nome do cliente e endereço em texto livre
- [x] Cadastro sequencial de entregas com **Adicionar e próximo** e **Concluir cadastro**
- [x] Modo **Entrega atual** com uma nota individual por vez, endereço, Google Maps e avanço automático
- [x] Status visuais **Feito** (verde) e **Cliente fechado** (laranja), com nova tentativa após notas pendentes
- [x] Devolução parcial/total com motivo e descrição, ocorrência com motivo e desfazer preservando ambos
- [x] Sugestões bidirecionais de cliente e endereço a partir de clientes, entregas salvas e rascunho atual, sem misturar demonstração
- [x] Cadastro permanente de clientes com preenchimento automático do endereço pelo nome
- [x] Controles de alternância com estado visível e área de toque adequada
- [x] Minha rota com agrupamento por endereço + janela compatível
- [x] Situações de entrega, ocorrências e desfazer da última alteração
- [x] Ordenação básica por horário e reordenação manual
- [x] Navegação pelo Google Maps com prioridade para coordenadas
- [x] Histórico de cargas finalizadas em modo somente leitura
- [x] Configurações de operação, janelas de recebimento e tema claro/escuro
- [x] Backup JSON exportável/importável com validação
- [x] Dados de demonstração isolados e removíveis
- [x] Testes unitários, de integração com IndexedDB e smoke tests de interface

## Publicação — GitHub Pages (concluído)

- [x] Configurar `VITE_BASE_PATH`, manifest/service worker e `BrowserRouter` para subcaminho
- [x] Workflow `.github/workflows/deploy.yml` com testes, build, `404.html` e deploy do Pages
- [x] Criar/vincular repositório remoto no GitHub (`gmsdevs26/DINAMICO`)
- [x] Ativar **Settings > Pages > Source: GitHub Actions**
- [x] Executar o primeiro deploy e validar a URL publicada (`https://gmsdevs26.github.io/DINAMICO/`)
- [ ] Validar instalação e modo offline do PWA em celular real

## v0.2.0 — Importação de notas e OCR

- [ ] Importação de XML de NF-e/NFS-e (leitura de emitente, destinatário, endereço e número/série)
- [ ] Importação de CSV/planilha com mapeamento de colunas e pré-visualização
- [ ] Leitura de PDF (texto) e OCR de imagens com Tesseract.js, sempre no dispositivo
- [ ] Revisão humana obrigatória antes de salvar dados extraídos
- [ ] Tratamento de duplicidades e inconsistências na importação
- [ ] Testes com arquivos de exemplo e limites de tamanho

## v0.3.0 — Geocodificação e roteirização

- [ ] Geocodificação gratuita (Nominatim/OpenStreetMap ou serviço configurável)
- [ ] Cache local de coordenadas por endereço/cliente
- [ ] Motor de rotas com matriz de distância (OSRM) e/ou otimização (VROOM)
- [ ] Janelas de tempo reais, tempo de descarga e retorno à distribuidora no cálculo
- [ ] Mapa da rota com paradas e sequência recomendada
- [ ] Integração com navegação por aplicativo externo mantendo o link gratuito atual
- [ ] Perfis de veículo e restrições quando suportados pelos serviços

## v0.4.0 — Backend, multiusuário e sincronização

- [ ] API e banco PostgreSQL/Prisma
- [ ] Autenticação, perfis (motorista, operador, gestor) e permissões
- [ ] Sincronização offline-first com fila de operações e resolução de conflitos
- [ ] Múltiplas cargas ativas por motorista e operação simultânea entre veículos
- [ ] Compartilhamento de clientes e catálogo entre dispositivos
- [ ] Backup automático e auditoria completa das ações

## v0.5.0 — Operação avançada

- [ ] Comprovantes de entrega (foto, assinatura, geolocalização)
- [ ] Acompanhamento em tempo real da carga para a distribuidora
- [ ] Relatórios (entregas por período, devoluções, ocorrências, produtividade)
- [ ] Notificações e lembretes de janelas de recebimento
- [ ] Exportação para ERP/planilhas e integrações fiscais
- [ ] Testes E2E em navegador real e auditoria de acessibilidade (WCAG)

## Critérios de qualidade para novas entregas

- `npm.cmd run check` deve passar (todos os testes + build).
- Novas regras de negócio devem ter testes unitários/integração.
- Migrações de schema Dexie devem preservar dados existentes.
- Funcionalidades offline devem continuar operando sem rede.
- Nenhum dado sensível deve ser enviado a terceiros sem decisão explícita e aviso ao usuário.
