---
name: dinamico-mobile-ux
description: Diretrizes mobile-first para o motorista do DINAMICO: foco em uma entrega por vez, áreas de toque de 48px, safe areas, feedback claro e uso em caminhão/campo. Aplicar ao redesenhar telas do motorista ou criar fluxos de entrega.
---

# DINAMICO — Mobile UX do motorista

## Quando usar

Use ao desenhar ou alterar qualquer tela operada pelo motorista (Início, Minha rota, Cargas, Histórico, Perfil, modais de entrega, ocorrência e devolução), especialmente em telas de 360 px a 430 px de largura.

## Contexto real

- Caminhoneiro em pé, na cabine ou na porta do cliente, muitas vezes com uma mão só e sob sol/reflexo.
- Cerca de 30 notas por carga, múltiplas notas no mesmo endereço e janelas de recebimento variadas.
- Funciona como PWA offline; o estado deve ser legível mesmo sem rede.

## Regras práticas

1. Na tela Início, mostre **somente uma entrega por vez**; nunca despeje a lista inteira de clientes.
2. A hierarquia da Início é: motorista/veículo/carga -> progresso -> localização -> entrega atual -> ações secundárias.
3. Ações principais (Iniciar navegação, Confirmar entrega) ficam em botões largos, empilhados no mobile, com altura mínima de 48 px (ideal 52–56 px).
4. Ações secundárias (Cliente fechado, Pular entrega, Devolução parcial, Devolução total, Registrar ocorrência, Desfazer última ação) usam grade de no máximo 2 colunas e alvo de toque de 48 px, com contraste menor que a ação principal.
5. Use `min-h-12`/`min-h-14`, `safe-area-inset-bottom` na navegação inferior e `dvh` para evitar corte pelo teclado do celular.
6. Rótulos de status em português: **Feito** (verde), **Cliente fechado** (laranja), **Pendente**, **Pulada**, **Devolução parcial**, **Devolução total**.
7. Confirmação de entrega deve ter feedback visual imediato (toast + selo/overlay) e avançar sozinha para a próxima entrega elegível, sem exigir um toque extra de "próxima".
8. Notas do mesmo endereço devem ser confirmadas individualmente, sem pedir novo deslocamento; avise quantas notas restam na parada.
9. Cliente fechado continua pendente para nova tentativa. Nunca finalize a carga automaticamente com pendências.
10. Distância só aparece como estimativa em linha reta (Haversine) quando há localização e coordenadas válidas; sem isso, informe que a proximidade não pôde ser calculada e ofereça seleção manual.
11. Se a localização for negada/indisponível, o app continua operando normalmente e oferece seleção manual.
12. Se nenhum cliente estiver disponível agora, liste os próximos horários de recebimento com clareza.
13. Evite textos menores que 12 px em informações operacionais; use tokens de tema (`bg-surface`, `text-ink`, `border-line`, `bg-brand-navy`, `bg-brand-green`) e contraste adequado nos temas claro/escuro.
14. Transições devem ser curtas e respeitar `prefers-reduced-motion`; não use animação decorativa contínua.

## Critérios de qualidade

- Testar visualmente em 360x800, 390x844, 412x915 e 430x932 sem rolagem horizontal.
- Nenhum botão principal com área menor que 48x48 px.
- Navegação inferior com 5 itens: Início, Minha rota, Cargas, Histórico, Perfil; item ativo evidente e rótulos legíveis.
- Concluir a entrega atual leva automaticamente à próxima entrega elegível; última entrega mostra estado de conclusão e mantém o desfazer acessível.
- Teclado/foco visível, `aria-label` em ícones, modais fecham com Escape.
- Fluxo completo utilizável sem localização e offline.
