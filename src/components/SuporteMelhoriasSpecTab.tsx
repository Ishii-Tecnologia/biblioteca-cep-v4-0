import { useState, useEffect } from 'react'
import { useToast } from '@/hooks/use-toast'
import { SuporteService, SuporteMensagem, SuporteStatus } from '@/services/suporte'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatDateBR } from '@/lib/utils'
import { SuporteSolucaoModal } from '@/components/SuporteSolucaoModal'
import { ConfirmModal } from '@/components/ConfirmModal'
import { CheckCircle2, LifeBuoy, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react'

export function SuporteMelhoriasSpecTab() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [mensagens, setMensagens] = useState<SuporteMensagem[]>([])
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<string>('todos')
  const [processandoId, setProcessandoId] = useState<string | null>(null)
  const [solucaoAlvo, setSolucaoAlvo] = useState<SuporteMensagem | null>(null)
  const [excluirAlvo, setExcluirAlvo] = useState<SuporteMensagem | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFiltro])

  async function carregar() {
    try {
      setLoading(true)
      const filtro = busca.trim() !== '' ? busca.trim() : undefined
      const status = statusFiltro !== 'todos' ? (statusFiltro as SuporteStatus) : undefined
      const data = await SuporteService.listar(filtro, status)
      setMensagens(data)
    } catch (err: unknown) {
      toast({
        title: 'Erro ao carregar ocorrências',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  async function marcarAnalisado(mensagem: SuporteMensagem) {
    const novoStatus: SuporteStatus = mensagem.status === 'pendente' ? 'analisado' : 'pendente'

    try {
      setProcessandoId(mensagem.id)
      await SuporteService.marcarStatus(mensagem.id, novoStatus)
      setMensagens((prev) =>
        prev.map((m) => (m.id === mensagem.id ? { ...m, status: novoStatus } : m)),
      )
      toast({
        title:
          novoStatus === 'analisado'
            ? 'Ocorrência marcada como analisada.'
            : 'Ocorrência devolvida para pendente.',
      })
    } catch (err: unknown) {
      toast({
        title: 'Erro ao atualizar ocorrência',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setProcessandoId(null)
    }
  }

  function handleSolucaoSalva(id: string, solucao: string) {
    setMensagens((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              status: 'analisado',
              solucao_aplicada: solucao,
              analisado_em: new Date().toISOString(),
            }
          : m,
      ),
    )
    setSolucaoAlvo(null)
    toast({ title: 'Ocorrência marcada como analisada.' })
  }

  async function excluirChamado() {
    if (!excluirAlvo) return
    const alvo = excluirAlvo

    try {
      setExcluindo(true)
      await SuporteService.excluir(alvo.id)
      setMensagens((prev) => prev.filter((m) => m.id !== alvo.id))
      setExcluirAlvo(null)
      toast({ title: 'Ocorrência excluída.' })
    } catch (err: unknown) {
      toast({
        title: 'Erro ao excluir ocorrência',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setExcluindo(false)
    }
  }

  const pendentes = mensagens.filter((m) => m.status === 'pendente').length

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-xl flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-primary" />
                Suporte e Melhorias
              </CardTitle>
              <CardDescription>
                Ocorrências registradas pelos usuários do Manual do Sistema, para análise e
                acompanhamento.
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={carregar}
              disabled={loading}
              className="h-9 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="suporte-busca" className="sr-only">
                Buscar ocorrência
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="suporte-busca"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') carregar()
                  }}
                  placeholder="Buscar por nome, assunto ou descrição..."
                  className="pl-9 h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="suporte-status" className="sr-only">
                Filtrar por status
              </Label>
              <Select value={statusFiltro} onValueChange={setStatusFiltro}>
                <SelectTrigger id="suporte-status" className="w-[180px] h-9 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Status</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="analisado">Analisado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Carregando ocorrências...
            </div>
          ) : mensagens.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground border rounded-lg">
              Nenhuma ocorrência registrada até o momento.
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {mensagens.length} ocorrência(s) encontrada(s)
                {pendentes > 0 && ` · ${pendentes} pendente(s) de análise`}
              </p>

              <ul role="list" className="space-y-3">
                {mensagens.map((msg) => (
                  <li
                    key={msg.id}
                    className="border rounded-lg p-4 bg-white space-y-2 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={msg.status === 'pendente' ? 'default' : 'outline'}
                          className="text-[11px]"
                        >
                          {msg.status === 'pendente' ? 'Pendente' : 'Analisado'}
                        </Badge>
                        <Badge variant="secondary" className="text-[11px]">
                          {msg.assunto}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {formatDateBR(msg.criado_em)}
                        </span>
                        <Button
                          type="button"
                          variant={msg.status === 'pendente' ? 'default' : 'outline'}
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() =>
                            msg.status === 'pendente' ? setSolucaoAlvo(msg) : marcarAnalisado(msg)
                          }
                          disabled={processandoId === msg.id}
                        >
                          {processandoId === msg.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : msg.status === 'pendente' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                              Marcar como analisado
                            </>
                          ) : (
                            'Voltar para pendente'
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          aria-label={`Excluir ocorrência de ${msg.nome_usuario}`}
                          onClick={() => setExcluirAlvo(msg)}
                          disabled={processandoId === msg.id || excluindo}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-500 uppercase text-[10px] block">
                          Usuário
                        </span>
                        <p className="text-slate-800 font-medium">{msg.nome_usuario}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-slate-500 uppercase text-[10px] block">
                          Assunto
                        </span>
                        <p className="text-slate-800">{msg.assunto}</p>
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-500 uppercase text-[10px] block">
                        Descrição
                      </span>
                      <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {msg.descricao}
                      </p>
                    </div>

                    {msg.solucao_aplicada && (
                      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
                        <span className="font-semibold text-emerald-700 uppercase text-[10px] block">
                          Solução aplicada
                        </span>
                        <p className="text-emerald-900 text-xs whitespace-pre-wrap leading-relaxed">
                          {msg.solucao_aplicada}
                        </p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <SuporteSolucaoModal
        mensagem={solucaoAlvo}
        onClose={() => setSolucaoAlvo(null)}
        onSalvo={handleSolucaoSalva}
      />

      <ConfirmModal
        open={excluirAlvo !== null}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindo) setExcluirAlvo(null)
        }}
        title="Excluir ocorrência?"
        description="A ocorrência será removida definitivamente da listagem de suporte. Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        variant="destructive"
        loading={excluindo}
        onConfirm={excluirChamado}
      />
    </div>
  )
}
