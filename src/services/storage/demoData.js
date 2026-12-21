import { DELIVERY_STATUS } from '../../constants/deliveryStatus'
import { db } from '../../database/db'
import { nowISO, todayISO } from '../../utils/dates'

const DEMO_CLIENTS = [
  {
    id: 'demo-client-01',
    internalCode: 'DEMO-C001',
    name: 'Mercado Bom Preço (demonstração)',
    street: 'Rua das Palmeiras',
    number: '120',
    complement: '',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    zip: '93700-000',
    latitude: '-29.6783',
    longitude: '-51.0567',
    usualReceivingPeriod: 'morning',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 15,
    accessInstructions: 'Entrada pela rua lateral, ao lado do estacionamento.',
    truckRestrictions: 'Caminhão pequeno. Doca baixa.',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-02',
    internalCode: 'DEMO-C002',
    name: 'Padaria Trigo Dourado (demonstração)',
    street: 'Avenida Brasil',
    number: '455',
    complement: '',
    district: 'Operária',
    city: 'Campo Bom',
    state: 'RS',
    zip: '93700-000',
    latitude: '-29.6741',
    longitude: '-51.0612',
    usualReceivingPeriod: 'custom',
    customWindowStart: '08:00',
    customWindowEnd: '11:00',
    defaultUnloadMinutes: 10,
    accessInstructions: 'Estacionar na frente da padaria.',
    truckRestrictions: '',
    notes: 'Entregar cedo até as 11:00 horas.',
    isDemo: true
  },
  {
    id: 'demo-client-03',
    internalCode: 'DEMO-C003',
    name: 'Supermercado Vale Verde (demonstração)',
    street: 'Rua Sapiranga',
    number: '890',
    complement: '',
    district: 'Centro',
    city: 'Sapiranga',
    state: 'RS',
    zip: '93800-000',
    latitude: '-29.6389',
    longitude: '-51.0064',
    usualReceivingPeriod: 'afternoon',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 25,
    accessInstructions: 'Usar a doca de recebimento nos fundos.',
    truckRestrictions: 'Doca com altura limitada.',
    notes: 'Recebe somente à tarde.',
    isDemo: true
  },
  {
    id: 'demo-client-04',
    internalCode: 'DEMO-C004',
    name: 'Restaurante Sabor Caseiro (demonstração)',
    street: 'Rua das Acácias',
    number: '33',
    complement: '',
    district: 'Imigrante',
    city: 'Sapiranga',
    state: 'RS',
    zip: '93800-000',
    latitude: '-29.6452',
    longitude: '-51.0128',
    usualReceivingPeriod: 'custom',
    customWindowStart: '10:00',
    customWindowEnd: '14:00',
    defaultUnloadMinutes: 15,
    accessInstructions: 'Entregar na porta lateral, evitar horário de almoço.',
    truckRestrictions: '',
    notes: 'Recebimento entre 10h e 14h.',
    isDemo: true
  },
  {
    id: 'demo-client-05',
    internalCode: 'DEMO-C005',
    name: 'Mini Mercado Estrela (demonstração)',
    street: 'Avenida João Corrêa',
    number: '1200',
    complement: '',
    district: 'Rio Branco',
    city: 'Novo Hamburgo',
    state: 'RS',
    zip: '93510-000',
    latitude: '-29.6875',
    longitude: '-51.1321',
    usualReceivingPeriod: 'allday',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 20,
    accessInstructions: 'Entrada de serviço pela rua lateral.',
    truckRestrictions: 'Não subir na calçada.',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-06',
    internalCode: 'DEMO-C006',
    name: 'Mercearia Dois Irmãos (demonstração)',
    street: 'Rua Hamburgo',
    number: '78',
    complement: '',
    district: 'Ideal',
    city: 'Novo Hamburgo',
    state: 'RS',
    zip: '93530-000',
    latitude: '-29.6912',
    longitude: '-51.1255',
    usualReceivingPeriod: 'morning',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 15,
    accessInstructions: 'Carga e descarga na frente da loja.',
    truckRestrictions: '',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-07',
    internalCode: 'DEMO-C007',
    name: 'Loja Natural Vida (demonstração)',
    street: 'Rua Carlos Gomes',
    number: '210',
    complement: '',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    zip: '93700-000',
    latitude: '',
    longitude: '',
    usualReceivingPeriod: 'afternoon',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 10,
    accessInstructions: 'Loja fica em uma esquina; estacionar na rua lateral.',
    truckRestrictions: 'Rua estreita.',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-08',
    internalCode: 'DEMO-C008',
    name: 'Distribuidora de Bebidas Sul (demonstração)',
    street: 'Avenida dos Estados',
    number: '3400',
    complement: '',
    district: 'Santo Afonso',
    city: 'Novo Hamburgo',
    state: 'RS',
    zip: '93420-000',
    latitude: '-29.7045',
    longitude: '-51.1188',
    usualReceivingPeriod: 'custom',
    customWindowStart: '08:00',
    customWindowEnd: '11:00',
    defaultUnloadMinutes: 30,
    accessInstructions: 'Entrar pelo portão 2.',
    truckRestrictions: 'Doca pequena; apenas veículo Delivery.',
    notes: 'Entregar cedo até as 11:00 horas.',
    isDemo: true
  },
  {
    id: 'demo-client-09',
    internalCode: 'DEMO-C009',
    name: 'Panificadora Pão Quente (demonstração)',
    street: 'Rua 1º de Maio',
    number: '560',
    complement: '',
    district: 'Centro',
    city: 'Sapiranga',
    state: 'RS',
    zip: '93800-000',
    latitude: '',
    longitude: '',
    usualReceivingPeriod: 'morning',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 10,
    accessInstructions: 'Entregar no balcão de recebimento.',
    truckRestrictions: '',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-10',
    internalCode: 'DEMO-C010',
    name: 'Mercado Popular (demonstração)',
    street: 'Rua Vinte de Setembro',
    number: '90',
    complement: '',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    zip: '93700-000',
    latitude: '-29.6798',
    longitude: '-51.0549',
    usualReceivingPeriod: 'allday',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 20,
    accessInstructions: 'Recepção ao lado do caixa.',
    truckRestrictions: '',
    notes: '',
    isDemo: true
  },
  {
    id: 'demo-client-11',
    internalCode: 'DEMO-C011',
    name: 'Casa de Carnes Boi Bom (demonstração)',
    street: 'Rua das Hortênsias',
    number: '150',
    complement: '',
    district: 'Vila Nova',
    city: 'Campo Bom',
    state: 'RS',
    zip: '93700-000',
    latitude: '',
    longitude: '',
    usualReceivingPeriod: 'custom',
    customWindowStart: '14:00',
    customWindowEnd: '17:00',
    defaultUnloadMinutes: 15,
    accessInstructions: 'Entregar na porta dos fundos.',
    truckRestrictions: '',
    notes: 'Recebimento após as 14h.',
    isDemo: true
  },
  {
    id: 'demo-client-12',
    internalCode: 'DEMO-C012',
    name: 'Empório da Família (demonstração)',
    street: 'Rua Bento Gonçalves',
    number: '780',
    complement: '',
    district: 'Centro',
    city: 'Sapiranga',
    state: 'RS',
    zip: '93800-000',
    latitude: '-29.6372',
    longitude: '-51.0087',
    usualReceivingPeriod: 'afternoon',
    customWindowStart: '',
    customWindowEnd: '',
    defaultUnloadMinutes: 15,
    accessInstructions: 'Estacionar em frente ao empório.',
    truckRestrictions: 'Caminhão pequeno.',
    notes: '',
    isDemo: true
  }
]

const DEMO_DELIVERY_PLAN = [
  { client: 1, period: 'morning', status: DELIVERY_STATUS.DELIVERED },
  { client: 2, period: 'custom', status: DELIVERY_STATUS.DELIVERED },
  { client: 3, period: 'afternoon', status: DELIVERY_STATUS.DELIVERED },
  { client: 4, period: 'custom', status: DELIVERY_STATUS.DELIVERED },
  { client: 5, period: 'allday', status: DELIVERY_STATUS.DELIVERED },
  { client: 6, period: 'morning', status: DELIVERY_STATUS.DELIVERED },
  { client: 7, period: 'afternoon' },
  { client: 8, period: 'custom' },
  { client: 9, period: 'morning' },
  { client: 10, period: 'allday', status: DELIVERY_STATUS.CLOSED, occurrence: 'Cliente estava fechado. Reagendar a entrega.' },
  { client: 1, period: 'morning' },
  { client: 3, period: 'afternoon' },
  { client: 5, period: 'allday' },
  { client: 11, period: 'custom' },
  { client: 12, period: 'afternoon' },
  { client: 2, period: 'custom' },
  { client: 7, period: 'afternoon' },
  { client: 1, period: 'morning' },
  { client: 8, period: 'custom' },
  { client: 10, period: 'allday' },
  { client: 3, period: 'afternoon' },
  { client: 4, period: 'custom' },
  { client: 5, period: 'allday' },
  { client: 6, period: 'morning' },
  { client: 9, period: 'morning' },
  { client: 11, period: 'custom' },
  { client: 12, period: 'afternoon' },
  { client: 2, period: 'custom' },
  { client: 7, period: 'afternoon' },
  { client: 12, period: 'afternoon' }
]

function resolveDemoWindow(period, client) {
  if (period === 'custom') {
    return { start: client.customWindowStart, end: client.customWindowEnd }
  }

  if (period === 'morning') return { start: '08:00', end: '12:00' }
  if (period === 'afternoon') return { start: '13:00', end: '18:00' }
  return { start: '08:00', end: '18:00' }
}

function buildDemoNotes(client, period) {
  const parts = []

  if (period === 'custom' && client.notes) parts.push(client.notes)
  if (period === 'morning' && client.notes && client.notes.includes('cedo')) parts.push(client.notes)
  if (period === 'afternoon' && client.notes && client.notes.includes('tarde')) parts.push(client.notes)

  if (client.accessInstructions) parts.push(client.accessInstructions)

  return [...new Set(parts)].join(' ')
}

function buildDemoDeliveries(now) {
  return DEMO_DELIVERY_PLAN.map((plan, index) => {
    const client = DEMO_CLIENTS[plan.client - 1]
    const window = resolveDemoWindow(plan.period, client)
    const delivered = plan.status === DELIVERY_STATUS.DELIVERED
    const closed = plan.status === DELIVERY_STATUS.CLOSED
    const timestamp = new Date(Date.now() - (30 - index) * 12 * 60 * 1000).toISOString()

    return {
      id: `demo-delivery-${String(index + 1).padStart(2, '0')}`,
      loadId: 'demo-load',
      sequence: index + 1,
      clientId: client.id,
      internalCode: client.internalCode,
      clientName: client.name,
      invoiceNumber: `DEMO-${String(index + 1).padStart(4, '0')}`,
      invoiceSeries: 'D',
      street: client.street,
      number: client.number,
      complement: client.complement,
      district: client.district,
      city: client.city,
      state: client.state,
      zip: client.zip,
      latitude: client.latitude,
      longitude: client.longitude,
      notes: buildDemoNotes(client, plan.period),
      unloadMinutes: client.defaultUnloadMinutes,
      receivingPeriod: plan.period,
      windowStart: window.start,
      windowEnd: window.end,
      status: plan.status ?? DELIVERY_STATUS.PENDING,
      completedAt: delivered ? timestamp : null,
      statusUpdatedAt: plan.status ? timestamp : now,
      occurrence: plan.occurrence ?? '',
      occurrenceAt: closed ? timestamp : null,
      isDemo: true,
      createdAt: now,
      updatedAt: now
    }
  })
}

export async function hasDemoData() {
  const [loads, clients] = await Promise.all([
    db.loads.toArray(),
    db.clients.toArray()
  ])

  return {
    loads: loads.filter((load) => load.isDemo).length,
    clients: clients.filter((client) => client.isDemo).length
  }
}

export async function seedDemoData() {
  const existingDemo = await hasDemoData()

  if (existingDemo.loads > 0) {
    throw new Error(
      'Já existem dados de demonstração. Remova-os nas Configurações antes de carregar novamente.'
    )
  }

  const activeLoad = (await db.loads.where('status').equals('active').toArray())[0]
  if (activeLoad) {
    throw new Error(
      'Finalize a carga ativa antes de carregar a demonstração. Assim os dados fictícios não se misturam com a operação real.'
    )
  }

  const now = nowISO()
  const startedAt = new Date().toISOString()
  const load = {
    id: 'demo-load',
    number: 'DEMO-001',
    driverName: 'Motorista de Demonstração',
    vehicle: 'Volkswagen Delivery (demonstração)',
    plate: 'DEMO-0000',
    departureDate: todayISO(),
    departureTime: '06:50',
    originAddress: 'Campo Bom, RS, Brasil',
    defaultUnloadMinutes: 15,
    returnToDepot: true,
    status: 'active',
    isDemo: true,
    startedAt,
    completedAt: null,
    createdAt: now,
    updatedAt: now
  }

  const clients = DEMO_CLIENTS.map((client) => ({
    ...client,
    createdAt: now,
    updatedAt: now
  }))
  const deliveries = buildDemoDeliveries(now)

  await db.transaction(
    'rw',
    [db.clients, db.loads, db.deliveries, db.events],
    async () => {
      await db.clients.bulkAdd(clients)
      await db.loads.add(load)
      await db.deliveries.bulkAdd(deliveries)
    }
  )

  return {
    loadId: load.id,
    clients: clients.length,
    deliveries: deliveries.length
  }
}

export async function removeDemoData() {
  const demoLoads = (await db.loads.toArray()).filter((load) => load.isDemo)
  const demoLoadIds = demoLoads.map((load) => load.id)

  await db.transaction(
    'rw',
    [db.clients, db.loads, db.deliveries, db.events],
    async () => {
      for (const loadId of demoLoadIds) {
        await db.deliveries.where('loadId').equals(loadId).delete()
        await db.events.where('loadId').equals(loadId).delete()
      }

      if (demoLoadIds.length) {
        await db.loads.bulkDelete(demoLoadIds)
      }

      const demoClients = (await db.clients.toArray())
        .filter((client) => client.isDemo)
        .map((client) => client.id)

      if (demoClients.length) {
        await db.clients.bulkDelete(demoClients)
      }
    }
  )

  return { loads: demoLoadIds.length }
}
