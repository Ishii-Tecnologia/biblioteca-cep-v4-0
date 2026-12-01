import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { SUPORTE_ASSUNTOS, SuporteMensagem, SuporteService } from '@/services/suporte'
import { formatDateTime } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Download,
  LifeBuoy,
  Loader2,
  Lock,
  PenLine,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react'

const STATUS_LABEL: Record<string, string> = {
  pendente: 'Não analisado',
  analisado: 'Analisado',
}

function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? 'Não analisado'
}

function escapeHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeCsv(valor: string): string {
  return `"${valor.replace(/"/g, '""')}"`
}

function dataHoraSegura(valor: string | null | undefined): string {
  if (!valor) return '-'
  try {
    return formatDateTime(valor)
  } catch {
    return valor
  }
}

/**
 * Relatório de Suporte: lista as ocorrências registradas pelo "Suporte e Melhorias".
 * Mesma política da aba de Configurações: somente Administrador vê os dados.
 */
export function RelatorioSuporte() {
  const { isAdmin, loading: authLoading } = useAuth()
  const { toast } = useToast()

  const [mensagens, setMensagens] = useState<SuporteMensagem[]>([])
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [assuntoFiltro, setAssuntoFiltro] = useState<string>('todos')
  const [statusFiltro, setStatusFiltro] = useState<string>('todos')
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [ocorrenciaEmEdicao, setOcorrenciaEmEdicao] = useState<SuporteMensagem | null>(null)
  const [solucaoTexto, setSolucaoTexto] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    try {
      setLoading(true)
      setErro(null)
      const { data, error } = await supabase
        .from('suporte_mensagens')
        .select('*')
        .order('criado_em', { ascending: false })
      if (error) throw error
      // Resposta do Supabase normalizada para array antes de guardar no estado
      setMensagens(Array.isArray(data) ? (data as SuporteMensagem[]) : [])
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : (err as { message?: string } | null)?.message || 'Tente novamente em instantes.'
      setErro(msg)
      setMensagens([])
      toast({
        title: 'Erro ao carregar ocorrências de suporte',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && isAdmin) {
      carregar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAdmin])

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return mensagens.filter((m) => {
      if (!m) return false
      if (assuntoFiltro !== 'todos' && m.assunto !== assuntoFiltro) return false
      if (statusFiltro !== 'todos' && m.status !== statusFiltro) return false
      if (!q) return true
      return (
        (m.nome_usuario || '').toLowerCase().includes(q) ||
        (m.assunto || '').toLowerCase().includes(q) ||
        (m.descricao || '').toLowerCase().includes(q)
      )
    })
  }, [mensagens, busca, assuntoFiltro, statusFiltro])

  const total = mensagens.length
  const naoAnalisadas = mensagens.filter((m) => m?.status === 'pendente').length

  const resumoFiltros = [
    `Busca: ${busca.trim() || 'nenhuma'}`,
    `Assunto: ${assuntoFiltro === 'todos' ? 'todos' : assuntoFiltro}`,
    `Status: ${statusFiltro === 'todos' ? 'todos' : statusLabel(statusFiltro)}`,
  ].join(' · ')

  function abrirDialogoAtualizacao(m: SuporteMensagem) {
    setOcorrenciaEmEdicao(m)
    setSolucaoTexto(m.solucao_aplicada || '')
    setDialogoAberto(true)
  }

  function fecharDialogo() {
    if (salvando) return
    setDialogoAberto(false)
  }

  async function salvarSolucao() {
    if (!ocorrenciaEmEdicao) return
    const solucao = solucaoTexto.trim()
    if (!solucao) return

    try {
      setSalvando(true)
      await SuporteService.atualizarSolucao(ocorrenciaEmEdicao.id, solucao)
      setMensagens((prev) =>
        prev.map((m) =>
          m.id === ocorrenciaEmEdicao.id
            ? {
                ...m,
                status: 'analisado',
                solucao_aplicada: solucao,
                analisado_em: new Date().toISOString(),
              }
            : m,
        ),
      )
      toast({ title: 'Solução aplicada registrada e ocorrência marcada como analisada.' })
      setDialogoAberto(false)
      setOcorrenciaEmEdicao(null)
      setSolucaoTexto('')
    } catch (err: unknown) {
      toast({
        title: 'Erro ao atualizar ocorrência',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  function exportarCsv() {
    const cabecalho = ['Data/hora', 'Usuário', 'Assunto', 'Descrição', 'Status', 'Solução aplicada']
    const linhas = filtradas.map((m) => [
      dataHoraSegura(m.criado_em),
      m.nome_usuario || '-',
      m.assunto || '-',
      m.descricao || '-',
      statusLabel(m.status),
      m.solucao_aplicada || '-',
    ])
    const conteudo =
      '\uFEFF' +
      [cabecalho, ...linhas]
        .map((linha) => linha.map((c) => escapeCsv(String(c ?? ''))).join(';'))
        .join('\r\n')
    const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const hoje = new Date().toISOString().slice(0, 10)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio_suporte_${hoje}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function imprimir() {
    const janela = window.open('', '_blank')
    if (!janela) {
      toast({
        title: 'Pop-up bloqueado',
        description: 'Permita pop-ups para imprimir ou gerar o PDF do relatório.',
        variant: 'destructive',
      })
      return
    }
    const linhasHtml = filtradas
      .map(
        (m) =>
          `<tr><td>${escapeHtml(dataHoraSegura(m.criado_em))}</td><td>${escapeHtml(
            m.nome_usuario || '-',
          )}</td><td>${escapeHtml(m.assunto || '-')}</td><td>${escapeHtml(
            m.descricao || '-',
          )}</td><td>${escapeHtml(statusLabel(m.status))}</td><td>${escapeHtml(
            m.solucao_aplicada || '-',
          )}</td></tr>`,
      )
      .join('')
    const emitido = escapeHtml(new Date().toLocaleString('pt-BR'))
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de Suporte</title><style>body{font-family:Arial,sans-serif;font-size:12px;color:#111;margin:24px}header{border-bottom:2px solid #333;padding-bottom:8px;margin-bottom:12px}h1{font-size:16px;margin:0 0 4px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:4px;text-align:left;vertical-align:top}th{background:#eee}.rodape{margin-top:12px;font-size:11px}</style></head><body><header><h1>Biblioteca CEP</h1><div>Relatório de Suporte e Melhorias</div><div>Emitido em ${emitido}</div></header><table><thead><tr><th>Data/hora</th><th>Usuário</th><th>Assunto</th><th>Descrição</th><th>Status</th><th>Solução aplicada</th></tr></thead><tbody>${linhasHtml}</tbody></table><div class="rodape"><div><strong>Filtros aplicados:</strong> ${escapeHtml(
      resumoFiltros,
    )}</div><div>Total de ocorrências: ${total} · Não analisadas: ${naoAnalisadas} · Exibidas: ${
      filtradas.length
    }</div></div></body></html>`
    janela.document.open()
    janela.document.write(html)
    janela.document.close()
    janela.focus()
    janela.print()
  }

  if (authLoading) {
    return (
      <Card className="border-border/60 shadow-sm">
        <CardContent className="p-6 space-y-3" aria-busy="true">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (!isAdmin) {
    return (
      <Card className="border-border/60 shadow-sm">
        <CardContent className="p-8 flex flex-col items-center gap-3 text-center">
          <Lock className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-semibold">Acesso restrito</p>
          <p className="text-sm text-muted-foreground max-w-md">
            O relatório de Suporte é restrito a administradores, da mesma forma que a aba de Suporte
            e Melhorias em Configurações.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <LifeBuoy className="h-5 w-5 text-primary" />
              Relatório de Suporte e Melhorias
            </CardTitle>
            <CardDescription className="max-w-xl">
              Ocorrências registradas pelos usuários em "Suporte e Melhorias" do Manual do Sistema.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => carregar()}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Atualizar
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={exportarCsv}
              disabled={loading || filtradas.length === 0}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={imprimir}
              disabled={loading || filtradas.length === 0}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Imprimir / PDF
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="relatorio-suporte-busca">Buscar</Label>
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="relatorio-suporte-busca"
                type="search"
                autoComplete="off"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, assunto ou descrição..."
                className="pl-9 h-9"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="relatorio-suporte-assunto">Assunto</Label>
            <Select value={assuntoFiltro} onValueChange={setAssuntoFiltro}>
              <SelectTrigger id="relatorio-suporte-assunto" className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os assuntos</SelectItem>
                {SUPORTE_ASSUNTOS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="relatorio-suporte-status">Status</Label>
            <Select value={statusFiltro} onValueChange={setStatusFiltro}>
              <SelectTrigger id="relatorio-suporte-status" className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="pendente">Não analisado</SelectItem>
                <SelectItem value="analisado">Analisado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-sm">
          <span className="rounded-md border px-3 py-1.5">
            Total de ocorrências: <strong>{total}</strong>
          </span>
          <span className="rounded-md border px-3 py-1.5">
            Não analisadas: <strong>{naoAnalisadas}</strong>
          </span>
          <span className="rounded-md border px-3 py-1.5 text-muted-foreground">
            Exibidas: <strong>{filtradas.length}</strong>
          </span>
        </div>

        {loading ? (
          <div className="space-y-2" aria-busy="true" aria-live="polite">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : erro ? (
          <div
            role="alert"
            className="p-6 text-sm border rounded-lg border-destructive/40 text-destructive"
          >
            Não foi possível carregar as ocorrências: {erro}
          </div>
        ) : mensagens.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground border rounded-lg">
            Nenhuma ocorrência registrada
          </div>
        ) : filtradas.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground border rounded-lg">
            Nenhuma ocorrência corresponde aos filtros aplicados.
          </div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Assunto</TableHead>
                  <TableHead className="min-w-[240px]">Descrição</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="min-w-[240px]">Solução aplicada</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {dataHoraSegura(m.criado_em)}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{m.nome_usuario || '-'}</TableCell>
                    <TableCell className="text-xs">{m.assunto || '-'}</TableCell>
                    <TableCell className="text-xs whitespace-pre-wrap max-w-md">
                      {m.descricao || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={
                            m.status === 'analisado'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-amber-300 bg-amber-50 text-amber-800'
                          }
                        >
                          {statusLabel(m.status)}
                        </Badge>
                        <TooltipProvider delayDuration={200}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-primary"
                                aria-label={`Atualizar ocorrência de ${m.nome_usuario || 'usuário'}`}
                                onClick={() => abrirDialogoAtualizacao(m)}
                              >
                                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Atualizar ocorrência</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs whitespace-pre-wrap max-w-md">
                      {m.solucao_aplicada ? (
                        m.solucao_aplicada
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={dialogoAberto} onOpenChange={(o) => !o && fecharDialogo()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Atualizar ocorrência</DialogTitle>
            <DialogDescription>
              Registre a solução aplicada; a ocorrência será marcada como analisada.
            </DialogDescription>
          </DialogHeader>

          {ocorrenciaEmEdicao && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                      Usuário
                    </p>
                    <p className="font-medium">{ocorrenciaEmEdicao.nome_usuario || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                      Assunto
                    </p>
                    <p>{ocorrenciaEmEdicao.assunto || '-'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Descrição
                  </p>
                  <p className="whitespace-pre-wrap">{ocorrenciaEmEdicao.descricao || '-'}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="suporte-solucao-aplicada">Solução aplicada</Label>
                <Textarea
                  id="suporte-solucao-aplicada"
                  value={solucaoTexto}
                  onChange={(e) => setSolucaoTexto(e.target.value)}
                  placeholder="Descreva a solução aplicada na ocorrência..."
                  rows={5}
                  className="resize-y"
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={fecharDialogo} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={salvarSolucao}
              disabled={salvando || solucaoTexto.trim() === ''}
            >
              {salvando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
