import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Clock,
  Info,
  MapPin,
  PackagePlus,
  Pencil,
  Search,
  Truck,
  UserPlus,
  Users,
  X
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { Input } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import { useToast } from '../components/ui/ToastProvider'
import ClientForm from '../components/clients/ClientForm'
import DeliveryForm from '../components/deliveries/DeliveryForm'
import { useSettings } from '../hooks/useSettings'
import useActiveLoad from '../hooks/useActiveLoad'
import { createClient, deleteClient, listClients, updateClient } from '../repositories/clientsRepository'
import { createDelivery } from '../repositories/deliveriesRepository'
import { formatAddressShort } from '../utils/address'
import { formatWindow, resolveReceivingWindow } from '../utils/deliveryWindows'
import { normalizeCode, normalizeText } from '../utils/text'

export default function ClientsPage() {
  const { settings } = useSettings()
  const toast = useToast()
  const { activeLoad, loading: activeLoading } = useActiveLoad()
  const clients = useLiveQuery(() => listClients(), [])

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState(null)
  const [addClientTarget, setAddClientTarget] = useState(null)

  const filteredClients = useMemo(() => {
    const list = clients ?? []
    const query = normalizeText(search)
    const codeQuery = normalizeCode(search)

    if (!query) return list

    return list.filter((client) => {
      return (
        normalizeText(client.name).includes(query) ||
        normalizeCode(client.internalCode).includes(codeQuery) ||
        normalizeText(client.city).includes(query) ||
        normalizeText(client.district).includes(query)
      )
    })
  }, [clients, search])

  if (clients === undefined) {
    return <PageLoader label="Carregando clientes..." />
  }

  const canAddToLoad = Boolean(activeLoad) && !activeLoading

  async function handleSaveClient(values, client) {
    if (client) {
      await updateClient(client.id, values)
      toast.success('Cliente atualizado.')
      return
    }

    await createClient(values)
    toast.success('Cliente cadastrado.')
  }

  async function handleDeleteClient(client) {
    await deleteClient(client.id)
    toast.success('Cliente excluído. As entregas já registradas foram mantidas.')
  }

  async function handleSaveDeliveryToLoad(payload) {
    if (!activeLoad) {
      throw new Error('Não existe carga ativa para receber esta entrega.')
    }

    await createDelivery(activeLoad.id, payload)
    toast.success(`Entrega de ${payload.clientName} adicionada à carga ${activeLoad.number}.`)
  }

  function openNewClient() {
    setEditingClient(null)
    setFormOpen(true)
  }

  function openEditClient(client) {
    setEditingClient(client)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastro permanente"
        title="Clientes"
        description="Guarde endereço, horário habitual, tempo de descarga e instruções de acesso. Ao escolher um cliente cadastrado em uma entrega, o endereço é preenchido automaticamente."
        actions={
          <Button variant="primary" icon={UserPlus} onClick={openNewClient}>
            Novo cliente
          </Button>
        }
      />

      {!activeLoading && !activeLoad && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
            <Info size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              Nenhuma carga ativa no momento. Você pode cadastrar clientes agora; para adicionar
              um cliente diretamente a uma carga, crie uma nova carga primeiro.
            </p>
          </div>
          <Button as={Link} to="/cargas/nova" variant="outline" size="sm" icon={PackagePlus}>
            Nova carga
          </Button>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nome, código ou cidade"
            className="pl-10 pr-14"
            aria-label="Pesquisar clientes"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-0.5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-xl text-ink-soft transition hover:bg-surface-muted hover:text-ink"
              aria-label="Limpar pesquisa"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-ink-soft">
          {filteredClients.length} de {clients.length}{' '}
          {clients.length === 1 ? 'cliente' : 'clientes'}
        </p>
      </div>

      {clients.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={Users}
            title="Nenhum cliente cadastrado"
            description="Cadastre os clientes recorrentes para agilizar o preenchimento das entregas e manter os horários habituais de recebimento."
            action={
              <Button variant="primary" icon={UserPlus} onClick={openNewClient}>
                Cadastrar primeiro cliente
              </Button>
            }
          />
        </Card>
      ) : filteredClients.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhum cliente encontrado"
          description={`Não encontramos clientes para "${search}". Tente outro nome ou código interno.`}
          action={
            <Button variant="outline" onClick={() => setSearch('')}>
              Limpar pesquisa
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredClients.map((client) => {
            const window = resolveReceivingWindow(
              {
                receivingPeriod: client.usualReceivingPeriod,
                customWindowStart: client.customWindowStart,
                customWindowEnd: client.customWindowEnd
              },
              settings.windows
            )

            return (
              <Card
                key={client.id}
                className="flex flex-col p-4 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold leading-tight tracking-tight text-ink">
                      {client.name}
                    </h2>
                    {client.internalCode && (
                      <Badge tone="neutral" className="mt-2">
                        Código {client.internalCode}
                      </Badge>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditClient(client)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-surface-muted hover:text-ink"
                    aria-label={`Editar cliente ${client.name}`}
                    title="Editar cliente"
                  >
                    <Pencil size={16} />
                  </button>
                </div>

                <div className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                  <p className="flex items-start gap-2">
                    <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {formatAddressShort(client) || 'Endereço não informado'}
                      {client.zip ? ` · CEP ${client.zip}` : ''}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Clock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {window.valid
                        ? formatWindow(window.start, window.end)
                        : 'Horário habitual inválido'}{' '}
                      · Descarga {client.defaultUnloadMinutes ?? 0} min
                    </span>
                  </p>
                  {client.accessInstructions && (
                    <p className="rounded-lg bg-surface-muted px-2.5 py-2">
                      <span className="font-semibold text-ink">Acesso:</span>{' '}
                      {client.accessInstructions}
                    </p>
                  )}
                  {client.truckRestrictions && (
                    <p className="flex items-start gap-2 rounded-lg bg-brand-orange/10 px-2.5 py-2 text-amber-800 dark:text-brand-orange">
                      <Truck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{client.truckRestrictions}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row">
                  <Button
                    variant="soft"
                    size="sm"
                    icon={PackagePlus}
                    onClick={() => setAddClientTarget(client)}
                    disabled={!canAddToLoad}
                    className="flex-1"
                    title={
                      canAddToLoad
                        ? `Adicionar ${client.name} à carga ativa ${activeLoad.number}`
                        : 'Crie uma carga ativa para adicionar este cliente'
                    }
                  >
                    Adicionar à carga
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Pencil}
                    onClick={() => openEditClient(client)}
                  >
                    Editar
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ClientForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingClient(null)
        }}
        onSave={handleSaveClient}
        onDelete={handleDeleteClient}
        client={editingClient}
      />

      <DeliveryForm
        open={Boolean(addClientTarget)}
        onClose={() => setAddClientTarget(null)}
        onSave={handleSaveDeliveryToLoad}
        initialClient={addClientTarget}
      />
    </>
  )
}
