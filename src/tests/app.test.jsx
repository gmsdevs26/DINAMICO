import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { ToastProvider } from '../components/ui/ToastProvider'
import { SettingsProvider } from '../hooks/useSettings'
import { clearAllData } from '../database/db'
import { createClient } from '../repositories/clientsRepository'
import { getDelivery } from '../repositories/deliveriesRepository'
import { createLoadWithDeliveries, finalizeLoad } from '../repositories/loadsRepository'

function renderApp(initialPath = '/') {
  return render(
    <ToastProvider>
      <SettingsProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <App />
        </MemoryRouter>
      </SettingsProvider>
    </ToastProvider>
  )
}

async function seedSimpleLoad() {
  await createLoadWithDeliveries(
    {
      id: 'load-ui',
      number: '2026-777',
      driverName: 'Ana Motorista',
      vehicle: 'Volkswagen Delivery',
      plate: 'ABC1D23',
      departureDate: '2026-12-19',
      departureTime: '07:00',
      originAddress: 'Campo Bom, RS'
    },
    [
      {
        id: 'delivery-ui-1',
        invoiceNumber: '9001',
        invoiceSeries: '1',
        clientName: 'Cliente Único',
        street: 'Rua Um',
        number: '10',
        district: 'Centro',
        city: 'Campo Bom',
        state: 'RS',
        receivingPeriod: 'morning',
        windowStart: '08:00',
        windowEnd: '12:00',
        unloadMinutes: 15,
        status: 'pending'
      }
    ]
  )
}

async function seedTwoPendingLoad() {
  await createLoadWithDeliveries(
    {
      id: 'load-ui-two',
      number: '2026-778',
      driverName: 'Ana Motorista',
      vehicle: 'Volkswagen Delivery',
      plate: 'ABC1D23',
      departureDate: '2026-12-19',
      departureTime: '07:00',
      originAddress: 'Campo Bom, RS'
    },
    [
      {
        id: 'delivery-ui-two-1',
        invoiceNumber: '1001',
        clientName: 'Cliente Um',
        addressText: 'Rua Um, 10 - Centro, Campo Bom - RS',
        receivingPeriod: 'morning',
        windowStart: '08:00',
        windowEnd: '12:00',
        unloadMinutes: 15,
        status: 'pending'
      },
      {
        id: 'delivery-ui-two-2',
        invoiceNumber: '1002',
        clientName: 'Cliente Dois',
        addressText: 'Rua Dois, 20 - Centro, Campo Bom - RS',
        receivingPeriod: 'morning',
        windowStart: '08:00',
        windowEnd: '12:00',
        unloadMinutes: 15,
        status: 'pending'
      }
    ]
  )
}

async function seedCompletedHistory({
  id = 'load-history',
  number = '2026-888',
  clientName = 'Padaria Histórica',
  addressText = 'Rua Histórica, 50 - Centro, Campo Bom - RS',
  isDemo = false
} = {}) {
  await createLoadWithDeliveries(
    {
      id,
      number,
      driverName: 'Ana Motorista',
      vehicle: 'Volkswagen Delivery',
      plate: 'ABC1D23',
      departureDate: '2026-12-18',
      departureTime: '07:00',
      originAddress: 'Campo Bom, RS',
      isDemo
    },
    [
      {
        id: `${id}-delivery`,
        clientName,
        addressText,
        isDemo,
        status: 'delivered'
      }
    ]
  )
  await finalizeLoad(id)
}

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  window.localStorage.clear()
  await clearAllData()
})

describe('smoke tests da interface', () => {
  it('abre o painel vazio e carrega a demonstração pela interface', async () => {
    const user = userEvent.setup()
    renderApp('/')

    expect(await screen.findByText('Nenhuma carga ativa', {}, { timeout: 10000 })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /carregar demonstração/i }))

    expect(
      await screen.findByText('Modo demonstração ativo', {}, { timeout: 4000 })
    ).toBeInTheDocument()
    expect(screen.getByText('Carga DEMO-001')).toBeInTheDocument()
    expect(await screen.findByText(/6 de 30 concluídas/i, {}, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()
  })

  it('conclui uma entrega na rota e desfaz a alteração pela interface', async () => {
    const user = userEvent.setup()
    await seedSimpleLoad()
    renderApp('/rota')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Carga 2026-777' }, { timeout: 4000 })
    ).toBeInTheDocument()
    const focus = await screen.findByRole('region', { name: /NF 9001/i })
    expect(within(focus).getByText('Pendente')).toBeInTheDocument()

    await user.click(within(focus).getByRole('button', { name: /confirmar entrega/i }))

    expect(await screen.findByText('Feito: 1 nota(s) atualizada(s).')).toBeInTheDocument()
    expect(await screen.findByText('Todas as entregas foram processadas')).toBeInTheDocument()
    expect(screen.getByText('Feito')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /desfazer última ação/i }))

    await waitFor(() => {
      expect(screen.queryByText('Feito')).not.toBeInTheDocument()
    })
    expect(await screen.findByRole('region', { name: /NF 9001/i })).toBeInTheDocument()
    expect(within(await screen.findByRole('region', { name: /NF 9001/i })).getByText('Pendente')).toBeInTheDocument()
    expect(
      screen.getByText('Última alteração desfeita: Feito.')
    ).toBeInTheDocument()
  })

  it('mostra uma nota por vez e avança para a próxima entrega após concluir', async () => {
    const user = userEvent.setup()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null)
    await seedTwoPendingLoad()
    renderApp('/rota')

    const firstFocus = await screen.findByRole(
      'region',
      { name: /NF 1001/i },
      { timeout: 4000 }
    )
    expect(within(firstFocus).getByText(/Rua Um/)).toBeInTheDocument()

    await user.click(within(firstFocus).getByRole('button', { name: /iniciar navegação/i }))
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('Rua%20Um'),
      '_blank',
      'noopener,noreferrer'
    )

    await user.click(within(firstFocus).getByRole('button', { name: /confirmar entrega/i }))

    const secondFocus = await screen.findByRole('region', { name: /NF 1002/i })
    expect(within(secondFocus).getByText(/Rua Dois/)).toBeInTheDocument()
  })

  it('mantém cliente fechado disponível para nova tentativa depois das pendentes', async () => {
    const user = userEvent.setup()
    await seedTwoPendingLoad()
    renderApp('/rota')

    const firstFocus = await screen.findByRole(
      'region',
      { name: /NF 1001/i },
      { timeout: 4000 }
    )
    await user.click(within(firstFocus).getByRole('button', { name: /cliente fechado/i }))

    const secondFocus = await screen.findByRole('region', { name: /NF 1002/i })
    expect(within(secondFocus).getByText('Pendente')).toBeInTheDocument()

    await user.click(within(secondFocus).getByRole('button', { name: /confirmar entrega/i }))

    const retryFocus = await screen.findByRole('region', { name: /NF 1001/i })
    expect(
      within(retryFocus).getByText('Cliente fechado', { selector: 'span' })
    ).toBeInTheDocument()
    expect(
      within(retryFocus).getByText(/pode tentar esta entrega novamente/i)
    ).toBeInTheDocument()

    await user.click(within(retryFocus).getByRole('button', { name: /confirmar entrega/i }))
    expect(await screen.findByText('Todas as entregas foram processadas')).toBeInTheDocument()
  })

  it('registra devolução parcial com motivo e descrição e permite desfazer', async () => {
    const user = userEvent.setup()
    await seedSimpleLoad()
    renderApp('/rota')

    const focus = await screen.findByRole(
      'region',
      { name: /NF 9001/i },
      { timeout: 4000 }
    )
    await user.click(within(focus).getByRole('button', { name: /devolução parcial/i }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: /registrar devolução parcial/i })
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /^avaria$/i }))
    await user.type(within(dialog).getByLabelText(/descrição/i), 'Caixa amassada')
    await user.click(within(dialog).getByRole('button', { name: /salvar devolução/i }))

    expect(
      await screen.findByText('Devolução parcial registrada: 1 nota(s) atualizada(s).')
    ).toBeInTheDocument()
    expect(await screen.findByText(/Avaria:/)).toBeInTheDocument()
    expect(screen.getByText(/Caixa amassada/)).toBeInTheDocument()
    expect(screen.getByText('Devolução parcial')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /desfazer última ação/i }))

    await waitFor(() => {
      expect(screen.queryByText(/Caixa amassada/i)).not.toBeInTheDocument()
    })
    const restoredFocus = await screen.findByRole('region', { name: /NF 9001/i })
    expect(within(restoredFocus).getByText('Pendente')).toBeInTheDocument()
  })

  it('cadastra entrega com apenas nome do cliente e endereço em texto livre', async () => {
    const user = userEvent.setup()
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    const nameField = within(dialog).getByLabelText(/nome do cliente/i)
    const addressField = within(dialog).getByLabelText(/^endereço/i)

    expect(nameField).toBeInTheDocument()
    expect(addressField).toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/nota fiscal/i)).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/código interno/i)).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/horário de recebimento/i)).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/latitude/i)).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/observações/i)).not.toBeInTheDocument()

    await user.type(nameField, 'Padaria Central')
    await user.type(addressField, 'Rua das Flores, 10 - Centro, Campo Bom - RS')
    await user.click(
      within(dialog).getByRole('button', { name: /^adicionar e próximo$/i })
    )

    await waitFor(() => {
      expect(within(dialog).getByLabelText(/nome do cliente/i)).toHaveValue('')
    })
    expect(within(dialog).getByLabelText(/^endereço/i)).toHaveValue('')
    expect(screen.getByText('Padaria Central')).toBeInTheDocument()
    expect(screen.getByText('Rua das Flores, 10 - Centro, Campo Bom - RS')).toBeInTheDocument()
    expect(screen.getByText('Entrega 1')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /concluir cadastro/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('preenche o endereço ao informar o nome de um cliente cadastrado', async () => {
    const user = userEvent.setup()

    await createClient({
      internalCode: 'C010',
      name: 'Mercado Central',
      street: 'Rua das Palmeiras',
      number: '120',
      district: 'Centro',
      city: 'Campo Bom',
      state: 'RS',
      usualReceivingPeriod: 'morning',
      defaultUnloadMinutes: 10
    })
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    const nameField = within(dialog).getByLabelText(/nome do cliente/i)

    await user.type(nameField, 'Mercado')
    await within(dialog).findByRole('option', { name: /Mercado Central/i })
    await user.type(nameField, ' Central')

    await waitFor(() => {
      expect(within(dialog).getByLabelText(/^endereço/i)).toHaveValue(
        'Rua das Palmeiras, 120, Centro, Campo Bom - RS, Brasil'
      )
    })
  })

  it('sugere cliente e endereço de entregas salvas e preenche os dois campos', async () => {
    const user = userEvent.setup()
    await seedCompletedHistory()
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    const addressField = within(dialog).getByLabelText(/^endereço/i)
    await user.type(addressField, 'Rua Histórica')

    const option = await within(dialog).findByRole('option', { name: /Padaria Histórica/i })
    expect(option).toHaveTextContent('Rua Histórica, 50 - Centro, Campo Bom - RS')

    await user.click(option)

    expect(within(dialog).getByLabelText(/nome do cliente/i)).toHaveValue('Padaria Histórica')
    expect(addressField).toHaveValue('Rua Histórica, 50 - Centro, Campo Bom - RS')
  })

  it('preenche o nome ao digitar exatamente um endereço salvo', async () => {
    const user = userEvent.setup()
    const address = 'Avenida Central, 200 - Centro, Campo Bom - RS'
    await seedCompletedHistory({
      id: 'load-history-reverse',
      number: '2026-889',
      clientName: 'Mercado Histórico',
      addressText: address
    })
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    const nameField = within(dialog).getByLabelText(/nome do cliente/i)
    const addressField = within(dialog).getByLabelText(/^endereço/i)

    await user.type(addressField, address)

    await waitFor(() => {
      expect(nameField).toHaveValue('Mercado Histórico')
    })
  })

  it('sugere nome e endereço já adicionados no rascunho atual da carga', async () => {
    const user = userEvent.setup()
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    const draftNameField = within(dialog).getByLabelText(/nome do cliente/i)
    const draftAddressField = within(dialog).getByLabelText(/^endereço/i)
    await user.type(draftNameField, 'Padaria Nova')
    expect(draftNameField).toHaveValue('Padaria Nova')
    await user.type(draftAddressField, 'Rua Nova, 30 - Centro, Campo Bom - RS')
    expect(draftNameField).toHaveValue('Padaria Nova')
    expect(draftAddressField).toHaveValue('Rua Nova, 30 - Centro, Campo Bom - RS')
    await user.click(
      within(dialog).getByRole('button', { name: /^adicionar e próximo$/i })
    )

    await waitFor(() => {
      expect(draftAddressField).toHaveValue('')
    })

    const addressField = within(dialog).getByLabelText(/^endereço/i)
    await user.type(addressField, 'Rua Nova')

    const option = await within(dialog).findByRole('option', { name: /Padaria Nova/i })
    await user.click(option)

    expect(within(dialog).getByLabelText(/nome do cliente/i)).toHaveValue('Padaria Nova')
    expect(addressField).toHaveValue('Rua Nova, 30 - Centro, Campo Bom - RS')
  })

  it('não mistura sugestões de demonstração com dados reais', async () => {
    const user = userEvent.setup()
    await seedCompletedHistory({
      id: 'load-demo-history',
      number: 'DEMO-HIST',
      clientName: 'Cliente Demonstração',
      addressText: 'Rua Demo, 10 - Centro, Campo Bom - RS',
      isDemo: true
    })
    await seedCompletedHistory({
      id: 'load-real-history',
      number: '2026-890',
      clientName: 'Cliente Real',
      addressText: 'Rua Real, 20 - Centro, Campo Bom - RS'
    })
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /adicionar primeira entrega/i }))

    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/nome do cliente/i), 'Cliente')

    expect(
      await within(dialog).findByRole('option', { name: /Cliente Real/i })
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('option', { name: /Demonstração/i })
    ).not.toBeInTheDocument()
  })

  it('ativa o retorno à distribuidora clicando em qualquer parte do controle', async () => {
    const user = userEvent.setup()
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Montar nova carga' }, { timeout: 4000 })
    ).toBeInTheDocument()

    const toggle = screen.getByRole('switch', { name: /retorno à distribuidora/i })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(within(toggle).getByText('Desativado')).toBeInTheDocument()

    await user.click(within(toggle).getByText(/retorno à distribuidora/i))

    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(within(toggle).getByText('Ativado')).toBeInTheDocument()
  })

  it('exibe aviso de carga ativa ao tentar montar outra carga', async () => {
    await seedSimpleLoad()
    renderApp('/cargas/nova')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Já existe uma carga ativa' }, { timeout: 4000 })
    ).toBeInTheDocument()
    expect(screen.getByText('Carga 2026-777')).toBeInTheDocument()
    expect(
      screen.getByText(/Finalização bloqueada: ainda existem 1 entrega\(s\) pendente\(s\)/i)
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /finalizar carga ativa/i })).toBeDisabled()
  })

  it('exibe a navegação inferior com os cinco destinos do motorista', async () => {
    renderApp('/')

    expect(
      await screen.findByText('Nenhuma carga ativa', {}, { timeout: 4000 })
    ).toBeInTheDocument()
    const bottomNav = screen.getByRole('navigation', { name: /navegação inferior/i })
    expect(within(bottomNav).getAllByRole('link').map((link) => link.textContent.trim())).toEqual([
      'Início',
      'Minha rota',
      'Cargas',
      'Histórico',
      'Perfil'
    ])
  })

  it('mostra apenas uma entrega no Início, permite escolha manual sem localização e avança', async () => {
    const user = userEvent.setup()
    await seedTwoPendingLoad()
    renderApp('/')

    const firstFocus = await screen.findByRole(
      'region',
      { name: /NF 1001/i },
      { timeout: 4000 }
    )
    expect(screen.getAllByRole('region', { name: /entrega atual/i })).toHaveLength(1)
    expect(
      within(firstFocus).getByText(/proximidade não pôde ser calculada/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /escolher entrega/i }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Rua Dois, 20 - Centro, Campo Bom - RS')).toBeInTheDocument()
    expect(within(dialog).getByText('Rua Um, 10 - Centro, Campo Bom - RS')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: /selecionar cliente dois/i }))

    const secondFocus = await screen.findByRole(
      'region',
      { name: /NF 1002/i },
      { timeout: 4000 }
    )
    expect(within(secondFocus).getByText('Seleção manual')).toBeInTheDocument()

    await user.click(within(secondFocus).getByRole('button', { name: /confirmar entrega/i }))
    expect(await screen.findByText('Feito: 1 nota(s) atualizada(s).')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: /NF 1001/i }, { timeout: 4000 })
    ).toBeInTheDocument()
    expect(screen.getAllByRole('region', { name: /entrega atual/i })).toHaveLength(1)
  })

  it('bloqueia finalização com pendências e libera quando todas são processadas', async () => {
    const user = userEvent.setup()
    await seedSimpleLoad()
    renderApp('/rota')

    expect(
      await screen.findByText('Finalização bloqueada por pendências', {}, { timeout: 4000 })
    ).toBeInTheDocument()
    const finalizeButton = screen.getByRole('button', { name: /finalizar carga/i })
    expect(finalizeButton).toBeDisabled()

    const focus = await screen.findByRole('region', { name: /NF 9001/i })
    await user.click(within(focus).getByRole('button', { name: /confirmar entrega/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /finalizar carga/i })).toBeEnabled()
    })
    expect(screen.queryByText('Finalização bloqueada por pendências')).not.toBeInTheDocument()
    expect(await screen.findByText('Feito: 1 nota(s) atualizada(s).')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /finalizar carga/i }))
    const dialog = await screen.findByRole('dialog')
    expect(screen.queryByText('Feito: 1 nota(s) atualizada(s).')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: /finalizar carga/i }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Carga 2026-777' }, { timeout: 4000 })
    ).toBeInTheDocument()
    expect(await screen.findByText('Carga finalizada')).toBeInTheDocument()
  })

  it('ações em lote da parada não sobrescrevem notas já entregues', async () => {
    const user = userEvent.setup()
    await createLoadWithDeliveries(
      {
        id: 'load-mixed-stop',
        number: '2026-779',
        driverName: 'Ana Motorista',
        vehicle: 'Volkswagen Delivery',
        plate: 'ABC1D23',
        departureDate: '2026-12-19',
        departureTime: '07:00',
        originAddress: 'Campo Bom, RS'
      },
      [
        {
          id: 'delivery-mixed-delivered',
          invoiceNumber: '1101',
          clientName: 'Cliente Entregue',
          addressText: 'Rua Compartilhada, 50 - Centro, Campo Bom - RS',
          windowStart: '08:00',
          windowEnd: '12:00',
          unloadMinutes: 15,
          status: 'delivered',
          completedAt: '2026-12-19T10:00:00.000Z'
        },
        {
          id: 'delivery-mixed-pending',
          invoiceNumber: '1102',
          clientName: 'Cliente Pendente',
          addressText: 'Rua Compartilhada, 50 - Centro, Campo Bom - RS',
          windowStart: '08:00',
          windowEnd: '12:00',
          unloadMinutes: 15,
          status: 'pending'
        }
      ]
    )
    renderApp('/rota')

    const stopCard = await screen.findByRole('article', {}, { timeout: 4000 })
    await user.click(within(stopCard).getByRole('button', { name: /cliente fechado/i }))

    expect(
      await screen.findByText('Cliente fechado: 1 nota(s) atualizada(s).')
    ).toBeInTheDocument()
    await waitFor(async () => {
      expect((await getDelivery('delivery-mixed-delivered')).status).toBe('delivered')
      expect((await getDelivery('delivery-mixed-pending')).status).toBe('closed')
    })
  })

  it.each([
    ['/clientes', 'Clientes'],
    ['/historico', 'Histórico de cargas'],
    ['/configuracoes', 'Configurações'],
    ['/cargas', 'Cargas'],
    ['/cargas/nova', 'Montar nova carga'],
    ['/perfil', 'Perfil'],
    ['/rota', 'Minha rota']
  ])('renderiza a rota %s sem erros', async (path, heading) => {
    renderApp(path)

    expect(
      await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 4000 })
    ).toBeInTheDocument()
  })
})
