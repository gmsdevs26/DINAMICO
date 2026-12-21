# Roadmap — DINAMICO

Status: **v2.0.0 local-first implementada no repositório, com verificação automatizada e documentação atualizadas.** A publicação de versões anteriores ocorreu em `https://gmsdevs26.github.io/DINAMICO/`; o deploy desta versão depende de push na branch padrão e do workflow do GitHub Pages.

## v2.0.0 — Experiência mobile-first do motorista (implementado)

- [x] Início focado em uma entrega por vez, com progresso, estatísticas, próxima entrega, ocorrência, desfazer e conclusão
- [x] Navegação inferior mobile com 5 destinos: Início, Minha rota, Cargas, Histórico e Perfil
- [x] Sidebar desktop com acessos adicionais a Nova carga, Clientes e Configurações
- [x] Seleção inteligente da próxima entrega em módulo puro (`src/services/routing/selection`)
- [x] Prioridade para `pending`, nova tentativa de `closed`, disponibilidade de janela, prioridade, prazo, sequência e distância estimada
- [x] Distância Haversine em linha reta com provedor plugável para futuros OSRM/VROOM, sem chaves ou chamadas externas
- [x] Geolocalização somente com permissão, com fallback sem localização e seleção manual de entrega
- [x] Ordenação de próximos horários quando nenhuma janela está disponível agora
- [x] Minha rota redesenhada com uma nota por vez, ações individuais, ocorrências, devoluções e desfazer
- [x] Finalização bloqueada enquanto houver pendências, aplicada na UI e em transação no repositório
- [x] Novas telas Cargas e Perfil e rotas `/cargas` e `/perfil`
- [x] Revisão visual azul-marinho, verde-esmeralda e branco com tokens, tema claro/escuro, alvos ≥ 48 px, safe areas e movimento reduzido
- [x] Testes da seleção, navegação inferior, escolha manual, bloqueio de finalização e atualização de expectativas legadas
- [x] Documentação da arquitetura administrativa futura em `docs/DINAMICO-ADMIN.md`, sem backend implementado
- [x] Schema Dexie versão 1 e backup JSON versão 1 preservados
- [ ] Validar instalação e modo offline do PWA em celular real

## v0.1.0 — MVP local-first (concluído)

- [x] PWA instalável com funcionamento offline e ícones
- [x] Banco local IndexedDB com Dexie e camada de repositórios
- [x] Montagem de carga com entregas em memória e cadastro sequencial simplificado
- [x] Situações de entrega, devoluções com motivo/descrição, ocorrências e desfazer por eventos
- [x] Agrupamento por endereço + janela, ordenação básica e reordenação manual
- [x] Google Maps por URL oficial gratuita
- [x] Histórico, Configurações, backup JSON e dados de demonstração isolados
- [x] Publicação estática via GitHub Pages

## v2.1.0 — Importação de notas e OCR no dispositivo

- [ ] Importação de XML de NF-e/NFS-e com leitura de emitente, destinatário, endereço e número/série
- [ ] Importação de CSV/planilha com mapeamento de colunas e pré-visualização
- [ ] Leitura de PDF com texto e OCR de imagens com Tesseract.js, sempre localmente
- [ ] Revisão humana obrigatória antes de salvar dados extraídos
- [ ] Tratamento de duplicidades e inconsistências na importação
- [ ] Testes com arquivos de exemplo e limites de tamanho

## v2.2.0 — Geocodificação e roteirização real

- [ ] Geocodificação opcional e configurável com cache local de coordenadas
- [ ] Adaptadores OSRM e/ou VROOM para distância rodoviária, matriz e otimização respeitando o contrato de `distanceProvider`
- [ ] Janelas de tempo reais, tempo de descarga e retorno à distribuidora no cálculo
- [ ] Mapa da rota com sequência recomendada
- [ ] Perfis de veículo e restrições quando suportados
- [ ] Manter seleção manual e fallback Haversine quando os serviços estiverem indisponíveis

## v3.0.0 — Administração, multiusuário e sincronização (planejamento)

Consulte `docs/DINAMICO-ADMIN.md`. Nada desta etapa está implementado.

- [ ] Aprovação de arquitetura, política de dados/LGPD e empresa piloto
- [ ] Projeto Supabase de desenvolvimento com schema versionado e RLS testada
- [ ] Autenticação individual, convites, empresas e papéis `admin`/`supervisor`/`driver`
- [ ] Cadastro administrativo de clientes, veículos, motoristas e cargas
- [ ] Sincronização offline-first com outbox idempotente e resolução explícita de conflitos
- [ ] Acompanhamento em tempo real com RLS e fallback de polling
- [ ] Revisão de ocorrências/devoluções, anexos privados, relatórios e auditoria imutável
- [ ] Migração explícita e consentida de backup local v1

## v3.1.0 — Operação avançada

- [ ] Comprovantes de entrega (foto, assinatura, geolocalização)
- [ ] Relatórios de produtividade, devoluções e ocorrências
- [ ] Notificações e lembretes de janelas de recebimento
- [ ] Exportação para ERP/planilhas e integrações fiscais
- [ ] Testes E2E em navegador real e auditoria de acessibilidade (WCAG)

## Critérios de qualidade

- `npm.cmd run check` deve passar (todos os testes + build).
- Novas regras de negócio devem ter testes unitários/integração.
- Migrações de schema Dexie devem preservar dados existentes.
- Funcionalidades offline devem continuar operando sem rede.
- A geolocalização deve ser opcional e transparente; nenhum dado sensível deve ser enviado a terceiros sem decisão explícita e aviso ao usuário.
- Funcionalidades que dependam de serviços externos devem manter fallback local e nunca embutir chaves no cliente.
