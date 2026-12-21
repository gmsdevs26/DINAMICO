import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Clock,
  Database,
  Download,
  Info,
  MapPin,
  Moon,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Truck,
  Upload,
  User
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Field from '../components/ui/Field'
import { Input, Select } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import Toggle from '../components/ui/Toggle'
import { useToast } from '../components/ui/ToastProvider'
import { useSettings } from '../hooks/useSettings'
import { APP_NAME, APP_VERSION, RECEIVING_PERIODS } from '../constants/app'
import { importBackup, exportBackupFile, validateBackup } from '../services/storage/backup'
import {
  hasDemoData,
  removeDemoData,
  seedDemoData
} from '../services/storage/demoData'
import { isValidTime } from '../utils/dates'
import { isValidWindow } from '../utils/deliveryWindows'

const WINDOW_GROUPS = [
  { key: 'morning', label: 'Manhã' },
  { key: 'afternoon', label: 'Tarde' },
  { key: 'allday', label: 'Dia inteiro' }
]

function settingsToForm(settings) {
  return {
    driverName: settings.driverName ?? '',
    company: settings.company ?? '',
    vehicle: settings.vehicle ?? '',
    plate: settings.plate ?? '',
    departureAddress: settings.departureAddress ?? '',
    departureTime: settings.departureTime ?? '06:50',
    defaultReceivingPeriod: settings.defaultReceivingPeriod ?? 'allday',
    defaultUnloadMinutes: settings.defaultUnloadMinutes ?? 15,
    morningStart: settings.windows?.morning?.start ?? '08:00',
    morningEnd: settings.windows?.morning?.end ?? '12:00',
    afternoonStart: settings.windows?.afternoon?.start ?? '13:00',
    afternoonEnd: settings.windows?.afternoon?.end ?? '18:00',
    alldayStart: settings.windows?.allday?.start ?? '08:00',
    alldayEnd: settings.windows?.allday?.end ?? '18:00'
  }
}

export default function SettingsPage() {
  const { settings, loading, updateSettings, toggleTheme } = useSettings()
  const toast = useToast()
  const formId = 'settings-form'
  const fileInputRef = useRef(null)

  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [pendingImport, setPendingImport] = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const [demoBusy, setDemoBusy] = useState(false)
  const [removeDemoOpen, setRemoveDemoOpen] = useState(false)

  const demo = useLiveQuery(() => hasDemoData(), [])

  useEffect(() => {
    if (!loading && form === null) {
      setForm(settingsToForm(settings))
    }
  }, [loading, settings, form])

  if (loading || form === null) {
    return <PageLoader label="Carregando configurações..." />
  }

  function clearError(field) {
    setErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    clearError(field)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = {}

    if (!form.departureAddress.trim()) {
      validationErrors.departureAddress = 'Informe o endereço padrão de saída.'
    }

    if (!isValidTime(form.departureTime)) {
      validationErrors.departureTime = 'Informe um horário de saída válido.'
    }

    const unloadMinutes = Number(form.defaultUnloadMinutes)
    if (!Number.isInteger(unloadMinutes) || unloadMinutes < 0 || unloadMinutes > 240) {
      validationErrors.defaultUnloadMinutes = 'Informe um tempo entre 0 e 240 minutos.'
    }

    for (const group of WINDOW_GROUPS) {
      const start = form[`${group.key}Start`]
      const end = form[`${group.key}End`]

      if (!isValidTime(start)) {
        validationErrors[`${group.key}Start`] = `Informe um início válido para ${group.label.toLowerCase()}.`
      }

      if (!isValidTime(end)) {
        validationErrors[`${group.key}End`] = `Informe um fim válido para ${group.label.toLowerCase()}.`
      }

      if (isValidTime(start) && isValidTime(end) && !isValidWindow(start, end)) {
        validationErrors[`${group.key}End`] = 'O encerramento deve ser posterior ao início.'
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      toast.error('Revise os campos destacados antes de salvar.')
      return
    }

    setSaving(true)

    try {
      await updateSettings({
        driverName: form.driverName.trim(),
        company: form.company.trim(),
        vehicle: form.vehicle.trim(),
        plate: form.plate.trim().toUpperCase(),
        departureAddress: form.departureAddress.trim(),
        departureTime: form.departureTime,
        defaultReceivingPeriod: form.defaultReceivingPeriod,
        defaultUnloadMinutes: unloadMinutes,
        windows: {
          morning: { start: form.morningStart, end: form.morningEnd },
          afternoon: { start: form.afternoonStart, end: form.afternoonEnd },
          allday: { start: form.alldayStart, end: form.alldayEnd }
        }
      })
      setErrors({})
      toast.success('Configurações salvas neste dispositivo.')
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível salvar as configurações.')
    } finally {
      setSaving(false)
    }
  }

  async function handleThemeToggle() {
    try {
      await toggleTheme()
    } catch {
      toast.error('Não foi possível alterar o tema agora.')
    }
  }

  async function handleExport() {
    setExporting(true)

    try {
      await exportBackupFile()
      toast.success('Backup exportado como arquivo JSON.')
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível exportar o backup.')
    } finally {
      setExporting(false)
    }
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    try {
      const text = await file.text()
      let parsed

      try {
        parsed = JSON.parse(text)
      } catch {
        throw new Error('O arquivo selecionado não é um JSON válido.')
      }

      validateBackup(parsed)
      setPendingImport(parsed)
      setImportOpen(true)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível ler o arquivo de backup.')
    }
  }

  async function handleImport() {
    if (!pendingImport) return

    setImporting(true)

    try {
      const result = await importBackup(pendingImport)
      setImportOpen(false)
      toast.success(
        `Backup importado: ${result.loads} carga(s), ${result.clients} cliente(s) e ${result.deliveries} entrega(s). Recarregando...`
      )
      window.setTimeout(() => window.location.reload(), 1200)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível importar o backup.')
    } finally {
      setImporting(false)
    }
  }

  async function handleSeedDemo() {
    setDemoBusy(true)

    try {
      const result = await seedDemoData()
      toast.success(
        `Demonstração carregada: ${result.deliveries} notas fictícias e ${result.clients} clientes.`
      )
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível carregar a demonstração.')
    } finally {
      setDemoBusy(false)
    }
  }

  async function handleRemoveDemo() {
    setDemoBusy(true)

    try {
      await removeDemoData()
      toast.success('Dados de demonstração removidos. Os dados reais foram preservados.')
      setRemoveDemoOpen(false)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível remover a demonstração.')
    } finally {
      setDemoBusy(false)
    }
  }

  const hasDemo = Boolean(demo && demo.loads > 0)
  const defaultPeriods = RECEIVING_PERIODS.filter((period) => period.value !== 'custom')

  return (
    <>
      <PageHeader
        eyebrow="Preferências"
        title="Configurações"
        description="Defina os padrões de operação, o tema visual e gerencie o backup local dos dados."
        actions={
          <Button
            type="submit"
            form={formId}
            variant="primary"
            icon={Save}
            loading={saving}
          >
            Salvar configurações
          </Button>
        }
      />

      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                Motorista, empresa e veículo
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                Esses dados são sugeridos automaticamente ao criar uma nova carga.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nome do motorista" htmlFor="settings-driver">
              <Input
                id="settings-driver"
                value={form.driverName}
                onChange={(event) => updateField('driverName', event.target.value)}
                placeholder="Nome do motorista"
                autoComplete="name"
              />
            </Field>

            <Field label="Empresa" htmlFor="settings-company">
              <Input
                id="settings-company"
                value={form.company}
                onChange={(event) => updateField('company', event.target.value)}
                placeholder="Nome da distribuidora"
                autoComplete="organization"
              />
            </Field>

            <Field label="Veículo" htmlFor="settings-vehicle">
              <Input
                id="settings-vehicle"
                value={form.vehicle}
                onChange={(event) => updateField('vehicle', event.target.value)}
                placeholder="Ex.: Volkswagen Delivery"
              />
            </Field>

            <Field label="Placa" htmlFor="settings-plate" hint="Opcional.">
              <Input
                id="settings-plate"
                value={form.plate}
                onChange={(event) => updateField('plate', event.target.value.toUpperCase())}
                placeholder="ABC1D23"
                maxLength={8}
              />
            </Field>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              <MapPin size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                Operação padrão
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                Endereço de origem, horário de saída e padrões usados nas novas cargas e entregas.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Endereço padrão de saída"
              htmlFor="settings-origin"
              error={errors.departureAddress}
              required
              className="sm:col-span-2"
            >
              <Input
                id="settings-origin"
                value={form.departureAddress}
                onChange={(event) => updateField('departureAddress', event.target.value)}
                invalid={Boolean(errors.departureAddress)}
                placeholder="Ex.: Campo Bom, RS, Brasil"
              />
            </Field>

            <Field
              label="Horário padrão de saída"
              htmlFor="settings-departure-time"
              error={errors.departureTime}
              required
            >
              <Input
                id="settings-departure-time"
                type="time"
                value={form.departureTime}
                onChange={(event) => updateField('departureTime', event.target.value)}
                invalid={Boolean(errors.departureTime)}
              />
            </Field>

            <Field
              label="Horário padrão de recebimento"
              htmlFor="settings-receiving-period"
              hint="Aplicado às novas entregas."
            >
              <Select
                id="settings-receiving-period"
                value={form.defaultReceivingPeriod}
                onChange={(event) => updateField('defaultReceivingPeriod', event.target.value)}
              >
                {defaultPeriods.map((period) => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Tempo médio de descarga"
              htmlFor="settings-unload"
              error={errors.defaultUnloadMinutes}
              hint="Tempo em minutos."
            >
              <Input
                id="settings-unload"
                type="number"
                min="0"
                max="240"
                step="1"
                value={form.defaultUnloadMinutes}
                onChange={(event) => updateField('defaultUnloadMinutes', event.target.value)}
                invalid={Boolean(errors.defaultUnloadMinutes)}
              />
            </Field>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <div className="flex items-center gap-2">
              <Clock size={17} className="text-brand-green" />
              <h3 className="text-sm font-bold text-ink">Janelas de recebimento</h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Horários usados pelas opções Manhã, Tarde e Dia inteiro. Entregas já cadastradas
              mantêm os horários que receberam no momento do cadastro.
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {WINDOW_GROUPS.map((group) => (
                <div key={group.key} className="rounded-xl border border-line p-3">
                  <p className="text-sm font-bold text-ink">{group.label}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Field
                      label="Início"
                      htmlFor={`settings-${group.key}-start`}
                      error={errors[`${group.key}Start`]}
                    >
                      <Input
                        id={`settings-${group.key}-start`}
                        type="time"
                        value={form[`${group.key}Start`]}
                        onChange={(event) =>
                          updateField(`${group.key}Start`, event.target.value)
                        }
                        invalid={Boolean(errors[`${group.key}Start`])}
                      />
                    </Field>
                    <Field
                      label="Fim"
                      htmlFor={`settings-${group.key}-end`}
                      error={errors[`${group.key}End`]}
                    >
                      <Input
                        id={`settings-${group.key}-end`}
                        type="time"
                        value={form[`${group.key}End`]}
                        onChange={(event) => updateField(`${group.key}End`, event.target.value)}
                        invalid={Boolean(errors[`${group.key}End`])}
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              {settings.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold tracking-tight text-ink">Aparência</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                Escolha o tema mais confortável para o ambiente de trabalho.
              </p>
              <div className="mt-4 rounded-xl border border-line bg-surface-muted/40 p-3.5">
                <Toggle
                  checked={settings.theme === 'dark'}
                  onChange={handleThemeToggle}
                  label="Tema escuro"
                  description="A alteração é aplicada e salva imediatamente em todo o aplicativo."
                />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              <Database size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                Backup local
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                Exporte todos os dados do dispositivo em um arquivo JSON ou restaure um backup
                criado pelo DINAMICO.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              variant="primary"
              icon={Download}
              onClick={handleExport}
              loading={exporting}
            >
              Exportar backup
            </Button>
            <Button
              variant="outline"
              icon={Upload}
              onClick={() => fileInputRef.current?.click()}
            >
              Importar backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
              aria-label="Selecionar arquivo de backup"
            />
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              Privacidade: os dados ficam somente neste navegador (IndexedDB). Nenhuma informação é
              enviada para servidores externos. Não guarde documentos fiscais, senhas ou chaves de
              acesso no backup.
            </p>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-orange/10 text-amber-700 dark:text-brand-orange">
              <Sparkles size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Modo demonstração
                </h2>
                <Badge tone="warning">Dados fictícios</Badge>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                Carrega 30 notas fictícias com clientes repetidos e situações variadas. Use somente
                para conhecer o aplicativo. A demonstração não pode ser carregada enquanto houver
                uma carga ativa.
              </p>

              {demo && demo.loads > 0 && (
                <p className="mt-3 rounded-xl border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-brand-orange">
                  Existem {demo.loads} carga(s) e {demo.clients} cliente(s) de demonstração neste
                  dispositivo. Remova-os antes de usar dados reais.
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="secondary"
                  icon={Sparkles}
                  onClick={handleSeedDemo}
                  loading={demoBusy}
                  disabled={hasDemo || demoBusy}
                >
                  Carregar demonstração
                </Button>
                <Button
                  variant="dangerSoft"
                  icon={Trash2}
                  onClick={() => setRemoveDemoOpen(true)}
                  disabled={!hasDemo || demoBusy}
                >
                  Remover demonstração
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              <Smartphone size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                Aplicativo instalável (PWA)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                O DINAMICO pode ser instalado no celular ou no computador. No menu do navegador,
                escolha &quot;Instalar aplicativo&quot; ou &quot;Adicionar à tela inicial&quot;.
                Depois da primeira abertura, o aplicativo funciona offline. As atualizações são
                aplicadas automaticamente quando houver conexão.
              </p>
              <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                A instalação depende do navegador e exige uma conexão segura (HTTPS ou localhost).
              </p>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-2 p-4 text-xs leading-relaxed text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-2.5">
            <Store size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              <span className="font-bold text-ink">
                {APP_NAME} v{APP_VERSION}
              </span>{' '}
              · Logística inteligente. Entregas eficientes. Dados locais, sem APIs pagas.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="neutral" icon={Truck}>
              MVP
            </Badge>
            <Badge tone="neutral" icon={ShieldCheck}>
              Offline
            </Badge>
          </div>
        </Card>
      </form>

      <ConfirmDialog
        open={importOpen}
        onClose={() => {
          if (!importing) setImportOpen(false)
        }}
        onConfirm={handleImport}
        title="Importar backup?"
        description="Todos os dados atuais deste dispositivo serão substituídos pelo conteúdo do arquivo. Exporte um backup antes se quiser guardar o estado atual."
        confirmLabel="Importar e substituir"
        tone="danger"
        loading={importing}
      >
        <div className="rounded-xl bg-surface-muted p-3.5 text-sm text-ink-soft">
          <p className="font-semibold text-ink">Conteúdo do arquivo</p>
          <ul className="mt-2 space-y-1 text-xs">
            <li>Clientes: {pendingImport?.data?.clients?.length ?? 0}</li>
            <li>Cargas: {pendingImport?.data?.loads?.length ?? 0}</li>
            <li>Entregas: {pendingImport?.data?.deliveries?.length ?? 0}</li>
            <li>Eventos de alteração: {pendingImport?.data?.events?.length ?? 0}</li>
          </ul>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={removeDemoOpen}
        onClose={() => {
          if (!demoBusy) setRemoveDemoOpen(false)
        }}
        onConfirm={handleRemoveDemo}
        title="Remover dados de demonstração?"
        description="Somente cargas, clientes, entregas e eventos marcados como demonstração serão apagados. Os dados reais cadastrados por você não são afetados."
        confirmLabel="Remover demonstração"
        tone="danger"
        loading={demoBusy}
      />
    </>
  )
}
