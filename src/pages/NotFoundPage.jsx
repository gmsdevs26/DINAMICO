import { Link } from 'react-router-dom'
import { ArrowLeft, MapPinned } from 'lucide-react'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'

export default function NotFoundPage() {
  return (
    <>
      <PageHeader
        eyebrow="Erro 404"
        title="Página não encontrada"
        description="O endereço acessado não existe ou foi movido dentro do aplicativo."
      />
      <Card className="p-5">
        <EmptyState
          icon={MapPinned}
          title="Caminho não localizado"
          description="Volte ao painel para continuar organizando suas entregas."
          action={
            <Button as={Link} to="/" variant="primary" icon={ArrowLeft}>
              Voltar ao início
            </Button>
          }
        />
      </Card>
    </>
  )
}
