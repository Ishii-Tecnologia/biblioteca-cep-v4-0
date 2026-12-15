import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { useHeaderCounters } from '@/hooks/use-header-counters'
import { ReservasService, ReservaDetailed } from '@/services/reservas'
import { executarLiberacaoAutomatica } from '@/services/liberacao-automatica'
import { HighlightedText } from '@/components/HighlightedText'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BookmarkCheck,
  Check,
  XCircle,
  Clock,
  Loader2,
  Book,
  User,
  PlusCircle,
  Calendar,
  ListOrdered,
  Sparkles,
  Bell,
  Mail,
  Hourglass,
  Search,
  X,
} from 'lucide-react'
import { ReserveModal } from '@/components/ReserveModal'
import { ConfirmModal } from '@/components/ConfirmModal'
import { QueueManagementModal } from '@/components/QueueManagementModal'
import { ReadyForPickupModal } from '@/components/ReadyForPickupModal'
import { PreReservasQueueTab } from '@/components/PreReservasQueueTab'
import { PreReservasService } from '@/services/pre-reservas'
import { useToast } from '@/hooks/use-toast'
import { formatDate, formatDateBR } from '@/lib/utils'

export default function Reservas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') || 'Ativa'
  const filterMinhas = searchParams.get('minhas') === 'true'
  const initialQuery = searchParams.get('q') || ''

  const { isOperadorOrAdmin, user, profile } = useAuth()
  const { toast } = useToast()
  const { refreshCounters } = useHeaderCounters()
  // Recarrega as reservas e atualiza o badge de Reservas do cabeçalho após cada alteração
  const handleReservasChanged = async () => {
    await loadReservas()
    refreshCounters()
  }

  const [reservas, setReservas] = useState<ReservaDetailed[]>([])
  const [loading, setLoading] = useState(true)
  const [statusTab, setStatusTab] = useState<string>(initialStatus)
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery)
  const [activeMainTab, setActiveMainTab] = useState<'fila' | 'pre_reservas'>('fila')
  const [pendentesPreReservaCount, setPendentesPreReservaCount] = useState<number>(0)
  const [onlyMyReservas, setOnlyMyReservas] = useState<boolean>(filterMinhas || !isOperadorOrAdmin)
  const [reserveModalOpen, setReserveModalOpen] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)

  // Pré-reservas do leitor (Solicitações aguardando liberação do operador)
  const [minhasPreReservas, setMinhasPreReservas] = useState<any[]>([])
  const [loadingPreReservas, setLoadingPreReservas] = useState(false)
  const [cancelPreReservaConfirmOpen, setCancelPreReservaConfirmOpen] = useState(false)
  const [preReservaToCancel, setPreReservaToCancel] = useState<any | null>(null)

  // Confirm modals state
  const [fulfillConfirmOpen, setFulfillConfirmOpen] = useState(false)
  const [reservaToFulfill, setReservaToFulfill] = useState<ReservaDetailed | null>(null)

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const [reservaToCancel, setReservaToCancel] = useState<ReservaDetailed | null>(null)

  // Queue and Ready Modals
  const [queueModalOpen, setQueueModalOpen] = useState(false)
  const [queueBookInfo, setQueueBookInfo] = useState<{ id: string; title: string }>({
    id: '',
    title: '',
  })

  const [readyModalOpen, setReadyModalOpen] = useState(false)
  const [reservaToReady, setReservaToReady] = useState<ReservaDetailed | null>(null)

  const loadPendentesCount = async () => {
    if (isOperadorOrAdmin) {
      try {
        const count = await PreReservasService.countPendentes()
        setPendentesPreReservaCount(count)
      } catch (e) {
        console.warn('Erro ao contar pré-reservas pendentes:', e)
      }
    }
  }

  const loadMinhasPreReservas = async () => {
    if (profile?.id_leitor) {
      try {
        setLoadingPreReservas(true)
        const data = await PreReservasService.getAll('PENDENTE_VALIDACAO', profile.id_leitor)
        setMinhasPreReservas(data)
      } catch (e) {
        console.warn('Erro ao carregar pré-reservas do leitor:', e)
      } finally {
        setLoadingPreReservas(false)
      }
    } else {
      setMinhasPreReservas([])
    }
  }

  const updateFiltersUrl = (newQuery?: string, newStatus?: string, newMinhas?: boolean) => {
    const nextParams: Record<string, string> = {}
    const finalQ = newQuery !== undefined ? newQuery : searchQuery
    const finalS = newStatus !== undefined ? newStatus : statusTab
    const finalM = newMinhas !== undefined ? newMinhas : onlyMyReservas

    if (finalQ.trim()) nextParams.q = finalQ.trim()
    if (finalS && finalS !== 'Ativa') nextParams.status = finalS
    if (finalM) nextParams.minhas = 'true'

    setSearchParams(nextParams, { replace: true })
  }

  // Debounce de ~300ms para busca automática enquanto o usuário digita.
  // Se o campo for limpo (searchQuery === ''), cancela o debounce e aplica imediatamente.
  useEffect(() => {
    if (!searchQuery.trim()) {
      setDebouncedQuery('')
      updateFiltersUrl('', undefined, undefined)
      return
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      updateFiltersUrl(searchQuery, undefined, undefined)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Sincronizar parâmetros de URL com os estados se mudarem externamente
  useEffect(() => {
    const q = searchParams.get('q') || ''
    const s = searchParams.get('status') || 'Ativa'
    const m = searchParams.get('minhas') === 'true'

    if (q !== searchQuery) {
      setSearchQuery(q)
      setDebouncedQuery(q)
    }
    if (s !== statusTab) {
      setStatusTab(s)
    }
    if (m !== onlyMyReservas) {
      setOnlyMyReservas(m || !isOperadorOrAdmin)
    }
  }, [searchParams])

  const loadReservas = async (queryToUse?: string) => {
    setLoading(true)
    try {
      // 1. Liberar automaticamente empréstimos/reservas não retirados no prazo
      //    (data limite + 1 dia útil). Idempotente; registrado em public.historico.
      if (isOperadorOrAdmin) {
        try {
          await executarLiberacaoAutomatica(profile?.full_name || 'Sistema')
        } catch (libErr) {
          console.warn('Erro na liberação automática de itens não retirados:', libErr)
        }
      }

      const activeQuery = queryToUse !== undefined ? queryToUse : debouncedQuery
      let data: ReservaDetailed[] = []

      if (!isOperadorOrAdmin || onlyMyReservas) {
        if (profile?.id_leitor) {
          const raw = await ReservasService.getByLeitor(profile.id_leitor, statusTab)
          if (activeQuery && activeQuery.trim()) {
            const q = activeQuery.toLowerCase().trim()
            data = raw.filter((item) => {
              const bookTitle = item.titulo?.titulo_de_livro?.toLowerCase() || ''
              const author = item.titulo?.autor?.toLowerCase() || ''
              const category = item.titulo?.categoria?.toLowerCase() || ''
              const bookId = item.id_titulo?.toLowerCase() || ''
              const readerName = item.leitor?.nome_do_leitor?.toLowerCase() || ''
              const readerEmail = item.leitor?.email?.toLowerCase() || ''
              const readerPhone = item.leitor?.telefone?.toLowerCase() || ''
              const copyId = item.exemplar_reservado_id?.toLowerCase() || ''
              const reservationId = String(item.id_reserva)
              const readerId = String(item.id_leitor)
              return (
                bookTitle.includes(q) ||
                author.includes(q) ||
                category.includes(q) ||
                bookId.includes(q) ||
                readerName.includes(q) ||
                readerEmail.includes(q) ||
                readerPhone.includes(q) ||
                copyId.includes(q) ||
                reservationId === q ||
                readerId === q
              )
            })
          } else {
            data = raw
          }
        } else {
          // Fallback: carregar todas e filtrar por email/id_auth
          const all = await ReservasService.getAll(statusTab, activeQuery)
          data = all.filter(
            (r) =>
              r.leitor?.email?.toLowerCase() === user?.email?.toLowerCase() ||
              (profile?.id_leitor && r.id_leitor === profile.id_leitor),
          )
        }
      } else {
        data = await ReservasService.getAll(statusTab, activeQuery)
      }
      setReservas(data)
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar reservas',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPendentesCount()
    loadMinhasPreReservas()
  }, [isOperadorOrAdmin, activeMainTab, profile?.id_leitor])

  useEffect(() => {
    loadReservas(debouncedQuery)
  }, [statusTab, onlyMyReservas, profile?.id_leitor, isOperadorOrAdmin])

  const handleStatusChange = (val: string) => {
    setStatusTab(val)
    updateFiltersUrl(undefined, val, undefined)
  }

  const handleToggleMyReservas = () => {
    const next = !onlyMyReservas
    setOnlyMyReservas(next)
    updateFiltersUrl(undefined, undefined, next)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setDebouncedQuery(searchQuery)
    updateFiltersUrl(searchQuery, statusTab, onlyMyReservas)
    loadReservas(searchQuery)
  }

  const handleClearSearchOnly = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    updateFiltersUrl('', undefined, undefined)
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    setStatusTab('Ativa')
    setOnlyMyReservas(!isOperadorOrAdmin)
    setSearchParams({}, { replace: true })
  }

  const handleFulfill = (res: ReservaDetailed) => {
    setReservaToFulfill(res)
    setFulfillConfirmOpen(true)
  }

  const handleOpenQueueManagement = (res: ReservaDetailed) => {
    setQueueBookInfo({
      id: res.id_titulo,
      title: res.titulo?.titulo_de_livro || res.id_titulo,
    })
    setQueueModalOpen(true)
  }

  const handleOpenReadyForPickup = (res: ReservaDetailed) => {
    setReservaToReady(res)
    setReadyModalOpen(true)
  }

  const executeFulfill = async () => {
    if (!reservaToFulfill) return
    setActionLoadingId(reservaToFulfill.id_reserva)
    try {
      await ReservasService.fulfill(reservaToFulfill.id_reserva)
      toast({
        title: 'Reserva atendida',
        description: 'Empréstimo gerado e registrado no histórico com sucesso.',
      })
      setFulfillConfirmOpen(false)
      setReservaToFulfill(null)
      await loadReservas()
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao atender reserva',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleCancel = (res: ReservaDetailed) => {
    setReservaToCancel(res)
    setCancelConfirmOpen(true)
  }

  const executeCancel = async () => {
    if (!reservaToCancel) return
    setActionLoadingId(reservaToCancel.id_reserva)
    try {
      await ReservasService.cancel(reservaToCancel.id_reserva)
      toast({
        title: 'Reserva cancelada',
        description: 'A solicitação foi encerrada.',
      })
      setCancelConfirmOpen(false)
      setReservaToCancel(null)
      await loadReservas()
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao cancelar reserva',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleOpenCancelPreReserva = (pr: any) => {
    setPreReservaToCancel(pr)
    setCancelPreReservaConfirmOpen(true)
  }

  const executeCancelPreReserva = async () => {
    if (!preReservaToCancel) return
    setActionLoadingId(preReservaToCancel.id)
    try {
      await PreReservasService.cancelar(
        preReservaToCancel.id,
        'Cancelado pelo próprio leitor através da tela de reservas.',
      )
      toast({
        title: 'Solicitação cancelada com sucesso',
        description: `O pedido do livro "${preReservaToCancel.livro?.titulo_de_livro || 'Livro'}" foi cancelado.`,
      })
      setCancelPreReservaConfirmOpen(false)
      setPreReservaToCancel(null)
      await Promise.all([loadMinhasPreReservas(), loadPendentesCount()])
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao cancelar solicitação',
        description: err.message || 'Falha ao processar cancelamento.',
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookmarkCheck className="w-6 h-6 text-emerald-600" />
            Reservas e Fila de Espera
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Gerenciamento de solicitações de reserva para obras com todos os exemplares emprestados.
          </p>
        </div>

        <Button
          onClick={() => setReserveModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-2 shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Nova Reserva
        </Button>
      </div>

      {/* Alternância Principal: Fila de Reservas vs Pré-Reservas (Solicitações) */}
      {isOperadorOrAdmin && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <Button
            variant={activeMainTab === 'fila' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveMainTab('fila')}
            className={
              activeMainTab === 'fila'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5'
                : 'gap-1.5'
            }
          >
            <BookmarkCheck className="w-4 h-4" />
            Fila de Reservas (Convencional)
          </Button>

          <Button
            variant={activeMainTab === 'pre_reservas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setActiveMainTab('pre_reservas')
              loadPendentesCount()
            }}
            className={
              activeMainTab === 'pre_reservas'
                ? 'bg-blue-600 hover:bg-blue-700 text-white gap-1.5'
                : 'gap-1.5'
            }
          >
            <Clock className="w-4 h-4" />
            Pré-Reservas (Solicitações)
            {pendentesPreReservaCount > 0 && (
              <Badge
                variant="secondary"
                className={`ml-1 text-[11px] px-1.5 py-0 h-4 font-bold ${
                  activeMainTab === 'pre_reservas'
                    ? 'bg-white text-blue-700'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {pendentesPreReservaCount}
              </Badge>
            )}
          </Button>
        </div>
      )}

      {/* Visualização de Pré-Reservas */}
      {isOperadorOrAdmin && activeMainTab === 'pre_reservas' ? (
        <PreReservasQueueTab />
      ) : (
        <>
          {/* Tabs, Search and Filter */}
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <Tabs
                value={statusTab}
                onValueChange={handleStatusChange}
                className="w-full lg:w-auto overflow-x-auto"
              >
                <TabsList className="grid grid-cols-4 min-w-[340px] sm:w-96 bg-slate-100 p-1">
                  <TabsTrigger value="Ativa" className="text-xs font-semibold">
                    Ativas na Fila
                  </TabsTrigger>
                  <TabsTrigger value="Atendida" className="text-xs font-semibold">
                    Atendidas
                  </TabsTrigger>
                  <TabsTrigger value="Cancelada" className="text-xs font-semibold">
                    Canceladas
                  </TabsTrigger>
                  <TabsTrigger value="all" className="text-xs font-semibold">
                    Todas
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:justify-end min-w-0">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex gap-2 flex-1 lg:max-w-md min-w-0"
                >
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <Input
                      placeholder="Buscar por leitor, título, autor ou código…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-9 text-xs sm:text-sm h-9 bg-white"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={handleClearSearchOnly}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-100 transition-colors"
                        title="Limpar busca"
                        aria-label="Limpar busca"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </form>

                {isOperadorOrAdmin && (
                  <Button
                    size="sm"
                    variant={onlyMyReservas ? 'default' : 'outline'}
                    onClick={handleToggleMyReservas}
                    className={`h-9 text-xs shrink-0 ${
                      onlyMyReservas
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'text-slate-600 border-slate-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5 mr-1" />
                    {onlyMyReservas ? 'Minhas Reservas' : 'Filtrar Minhas'}
                  </Button>
                )}

                {(searchQuery ||
                  statusTab !== 'Ativa' ||
                  (isOperadorOrAdmin && onlyMyReservas)) && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleClearFilters}
                    className="text-xs text-slate-500 hover:text-slate-900 h-9 px-3 shrink-0"
                  >
                    Limpar
                  </Button>
                )}
              </div>
            </div>

            {/* Active search / filter tag pills */}
            {(debouncedQuery || statusTab !== 'Ativa' || (isOperadorOrAdmin && onlyMyReservas)) && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-slate-500 font-medium text-[11px]">Filtros ativos:</span>
                {debouncedQuery && (
                  <Badge
                    variant="outline"
                    className="bg-slate-100 text-slate-700 border-slate-200 gap-1 font-medium cursor-pointer"
                    onClick={handleClearSearchOnly}
                  >
                    Busca: "{debouncedQuery}"
                    <span className="ml-1 text-slate-400 font-bold hover:text-slate-900">×</span>
                  </Badge>
                )}
                {statusTab !== 'Ativa' && (
                  <Badge
                    variant="outline"
                    className="bg-emerald-50 text-emerald-800 border-emerald-200 gap-1 font-medium cursor-pointer"
                    onClick={() => handleStatusChange('Ativa')}
                  >
                    Status:{' '}
                    {statusTab === 'Atendida'
                      ? 'Atendidas'
                      : statusTab === 'Cancelada'
                        ? 'Canceladas'
                        : 'Todas'}
                    <span className="ml-1 text-emerald-600 font-bold hover:text-emerald-950">
                      ×
                    </span>
                  </Badge>
                )}
                {isOperadorOrAdmin && onlyMyReservas && (
                  <Badge
                    variant="outline"
                    className="bg-indigo-50 text-indigo-800 border-indigo-200 gap-1 font-medium cursor-pointer"
                    onClick={handleToggleMyReservas}
                  >
                    Somente minhas reservas
                    <span className="ml-1 text-indigo-600 font-bold hover:text-indigo-950">×</span>
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Seção do Leitor: Solicitações Aguardando Liberação / Validação do Operador */}
          {minhasPreReservas.length > 0 && (
            <div className="space-y-3 bg-blue-50/60 border border-blue-200 rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-blue-950 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    Solicitações Aguardando Liberação ({minhasPreReservas.length})
                  </h3>
                  <p className="text-xs text-blue-800">
                    Livros solicitados que estão sob validação do operador da biblioteca.
                  </p>
                </div>
                <Badge className="bg-blue-600 text-white font-semibold text-xs px-2 py-0.5">
                  Aguardando Liberação
                </Badge>
              </div>

              <div className="grid gap-3 pt-1">
                {minhasPreReservas.map((pr) => {
                  const isDiretoria =
                    pr.livro?.colecao === 'diretoria' ||
                    pr.livro_id?.toUpperCase().startsWith('DIR-')
                  const isActionLoading = actionLoadingId === pr.id

                  return (
                    <Card
                      key={`pre-reserva-${pr.id}`}
                      className="border-blue-200/90 bg-white shadow-xs overflow-hidden"
                    >
                      <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-blue-50 text-blue-800 rounded border border-blue-200">
                              Pedido #{pr.id}
                            </span>
                            <span className="inline-flex items-center rounded-full border border-blue-300 bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-900 gap-1 select-none pointer-events-none">
                              <Clock className="w-3 h-3 text-blue-700 animate-pulse" />
                              Aguardando Liberação
                            </span>
                            {isDiretoria ? (
                              <Badge
                                variant="outline"
                                className="bg-amber-50 text-amber-900 border-amber-300 font-semibold text-[10px]"
                              >
                                Biblioteca Rino Curti (Diretoria)
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-emerald-50 text-emerald-800 border-emerald-300 font-medium text-[10px]"
                              >
                                Biblioteca Cecília Braga (Geral)
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-start gap-2.5 pt-0.5">
                            <Book className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {pr.livro?.titulo_de_livro || `Livro #${pr.livro_id}`}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {pr.livro?.autor || 'Autor não informado'} • Cód: {pr.livro_id}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Data da Solicitação:{' '}
                              <strong className="text-slate-700 font-medium">
                                {formatDate(pr.created_at)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isActionLoading}
                            onClick={() => handleOpenCancelPreReserva(pr)}
                            className="h-8 text-xs text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30 gap-1.5 font-medium"
                          >
                            {isActionLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            Cancelar Solicitação
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {!isOperadorOrAdmin && minhasPreReservas.length === 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Você está acompanhando a fila de espera das suas reservas ativas. Quando um
                  exemplar for devolvido, a equipe da biblioteca atualizará seu pedido.
                </span>
              </div>
            </div>
          )}

          {/* List of reservations */}
          {loading ? (
            <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <p className="text-xs text-slate-500 font-medium">Buscando lista de reservas...</p>
            </div>
          ) : reservas.length === 0 ? (
            <Card className="border-dashed border-2 border-slate-200 p-12 text-center bg-slate-50/50">
              <div className="max-w-md mx-auto space-y-3">
                <BookmarkCheck className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-semibold text-slate-800">
                  Nenhuma reserva encontrada
                </h3>
                <p className="text-xs text-slate-500">
                  Não constam solicitações para a categoria selecionada.
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {reservas.map((res) => {
                const isLoadingThis = actionLoadingId === res.id_reserva
                return (
                  <Card
                    key={res.id_reserva}
                    className="border-slate-200 bg-white hover:border-emerald-300 transition-all shadow-sm"
                  >
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded border">
                            Reserva #
                            <HighlightedText
                              text={String(res.id_reserva)}
                              search={debouncedQuery}
                            />
                          </span>
                          {res.status_reserva === 'Pronta para Retirada' && (
                            <span className="inline-flex items-center rounded-full border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 gap-1 select-none pointer-events-none animate-pulse">
                              <Sparkles className="w-3 h-3 text-emerald-600" />
                              Pronto para Retirada (Reserva Garantida)
                            </span>
                          )}
                          {res.status_reserva === 'Ativa' && (
                            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 gap-1 select-none pointer-events-none">
                              <Clock className="w-3 h-3 text-amber-600" />
                              {res.posicao_fila ? (
                                <span>
                                  {res.posicao_fila}º lugar na fila
                                  {res.total_fila && res.total_fila > 1
                                    ? ` (de ${res.total_fila} leitores)`
                                    : ''}
                                </span>
                              ) : (
                                'Aguardando Disponibilidade'
                              )}
                            </span>
                          )}
                          {res.status_reserva === 'Atendida' && (
                            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 gap-1 select-none pointer-events-none">
                              <Check className="w-3 h-3 text-emerald-600" />
                              Atendida em {formatDateBR(res.data_atendimento)}
                            </span>
                          )}
                          {res.status_reserva === 'Cancelada' && (
                            <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 select-none pointer-events-none">
                              Cancelada
                            </span>
                          )}
                          {res.status_reserva === 'Expirada' && (
                            <span className="inline-flex items-center rounded-full border border-orange-400 bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-900 gap-1 select-none pointer-events-none">
                              <XCircle className="w-3 h-3 text-orange-600" />
                              Liberada Automaticamente (não retirada no prazo)
                            </span>
                          )}
                        </div>

                        {/* Bloco de Reserva Garantida (Pronta para Retirada) */}
                        {res.status_reserva === 'Pronta para Retirada' && (
                          <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3 text-xs text-emerald-950 flex items-start gap-2.5 mt-1 shadow-xs">
                            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center justify-between flex-wrap gap-1">
                                <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                                  Exemplar reservado aguardando sua retirada!
                                </p>
                                {res.data_limite_retirada && (
                                  <span className="text-[11px] font-semibold bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded border border-emerald-400">
                                    Reserva Garantida até: {formatDateBR(res.data_limite_retirada)}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-emerald-800 leading-relaxed">
                                O livro já está separado na recepção da biblioteca. Compareça dentro
                                do prazo de reserva garantida (
                                {res.horas_restantes_garantida
                                  ? `aprox. ${res.horas_restantes_garantida}h restantes`
                                  : '24 horas'}
                                ) para concluir a retirada física.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Bloco de Acompanhamento da Fila e Previsão de Devolução */}
                        {res.status_reserva === 'Ativa' && (
                          <div className="bg-amber-50/80 border border-amber-200/90 rounded-lg p-2.5 text-xs text-amber-900 flex items-start gap-2.5 mt-1">
                            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center justify-between flex-wrap gap-1">
                                <p className="font-semibold text-amber-950">
                                  {res.posicao_fila === 1
                                    ? 'Você é o próximo na fila de espera!'
                                    : `Posição na fila: ${res.posicao_fila}º lugar`}
                                </p>
                                {res.data_estimada_disponibilidade && (
                                  <span className="text-[11px] bg-amber-100 text-amber-900 font-medium px-2 py-0.5 rounded border border-amber-300/70 flex items-center gap-1">
                                    <Hourglass className="w-3 h-3 text-amber-700" />
                                    Previsão de disponibilidade:{' '}
                                    {formatDateBR(res.data_estimada_disponibilidade)}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-amber-800 leading-relaxed">
                                Estimativa calculada a partir do prazo de devolução dos exemplares
                                atualmente emprestados. Você será notificado por e-mail/push assim
                                que o livro for liberado.
                              </p>
                            </div>
                          </div>
                        )}

                        {res.status_reserva === 'Atendida' && (
                          <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-lg p-2.5 text-xs text-emerald-900 flex items-start gap-2.5 mt-1">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="font-semibold text-emerald-950">
                                Histórico do Atendimento:{' '}
                                <span className="font-normal text-emerald-800">
                                  Reserva atendida em {formatDateBR(res.data_atendimento)}
                                </span>
                              </p>
                              <p className="text-[11px] text-emerald-800 leading-relaxed">
                                {res.historico_evento?.descricao ||
                                  `A reserva #${res.id_reserva} foi atendida com sucesso e convertida em empréstimo para retirada na biblioteca.`}
                              </p>
                            </div>
                          </div>
                        )}

                        {res.status_reserva === 'Expirada' && (
                          <div className="bg-orange-50 border border-orange-200/90 rounded-lg p-2.5 text-xs text-orange-900 flex items-start gap-2.5 mt-1">
                            <XCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="font-semibold text-orange-950">
                                Liberada automaticamente por não retirada no prazo
                              </p>
                              <p className="text-[11px] text-orange-800 leading-relaxed">
                                O prazo "Reserva Garantida até" (
                                {formatDateBR(res.data_limite_retirada)}) venceu e a retirada não
                                foi concluída em até 1 dia útil. O livro voltou a ficar disponível
                                na biblioteca (ou foi oferecido ao próximo da fila).
                              </p>
                            </div>
                          </div>
                        )}

                        {res.status_reserva === 'Cancelada' && res.historico_evento && (
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 flex items-start gap-2.5 mt-1">
                            <XCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="font-semibold text-slate-900">
                                Histórico da Solicitação:
                              </p>
                              <p className="text-[11px] text-slate-600 leading-relaxed">
                                {res.historico_evento.descricao}
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="flex items-start gap-2">
                            <Book className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-slate-900 leading-snug">
                                <HighlightedText
                                  text={res.titulo?.titulo_de_livro || 'Título não identificado'}
                                  search={debouncedQuery}
                                />
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {res.titulo?.autor ? (
                                  <HighlightedText
                                    text={res.titulo.autor}
                                    search={debouncedQuery}
                                  />
                                ) : null}{' '}
                                • Código:{' '}
                                <HighlightedText text={res.id_titulo} search={debouncedQuery} />
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <User className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-slate-900 leading-snug">
                                <HighlightedText
                                  text={res.leitor?.nome_do_leitor || 'Leitor'}
                                  search={debouncedQuery}
                                />
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {res.leitor?.email ? (
                                  <HighlightedText
                                    text={res.leitor.email}
                                    search={debouncedQuery}
                                  />
                                ) : null}
                                {res.leitor?.telefone ? (
                                  <>
                                    {' '}
                                    •{' '}
                                    <HighlightedText
                                      text={res.leitor.telefone}
                                      search={debouncedQuery}
                                    />
                                  </>
                                ) : (
                                  ''
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Dates & Actions */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          Solicitado em:{' '}
                          <span className="font-semibold text-slate-700">
                            {formatDateBR(res.data_reserva)}
                          </span>
                        </div>

                        {(res.status_reserva === 'Ativa' ||
                          res.status_reserva === 'Pronta para Retirada') &&
                          isOperadorOrAdmin && (
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenQueueManagement(res)}
                                className="h-8 text-xs border-slate-200 text-slate-700 hover:bg-slate-100 gap-1 font-medium"
                                title="Ver e gerenciar a ordem de todos os leitores nesta fila"
                              >
                                <ListOrdered className="w-3.5 h-3.5 text-indigo-600" />
                                Ver Fila Completa
                              </Button>

                              {res.status_reserva === 'Ativa' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenReadyForPickup(res)}
                                  className="h-8 text-xs bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 gap-1 font-medium"
                                  title="Liberar livro com tempo garantido e notificar leitor"
                                >
                                  <Bell className="w-3.5 h-3.5 text-emerald-700" />
                                  Liberar p/ Retirada
                                </Button>
                              )}

                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isLoadingThis}
                                onClick={() => handleCancel(res)}
                                className="h-8 text-xs border-slate-200 text-slate-600 hover:bg-slate-100 gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancelar
                              </Button>

                              <Button
                                size="sm"
                                disabled={isLoadingThis}
                                onClick={() => handleFulfill(res)}
                                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-1 shadow-sm"
                              >
                                {isLoadingThis ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                Concluir Empréstimo
                              </Button>
                            </div>
                          )}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Modals */}
          <ReserveModal
            open={reserveModalOpen}
            onOpenChange={setReserveModalOpen}
            onSuccess={handleReservasChanged}
          />

          <ConfirmModal
            open={fulfillConfirmOpen}
            onOpenChange={setFulfillConfirmOpen}
            title="Atender Reserva"
            description={`Deseja marcar a reserva #${reservaToFulfill?.id_reserva} do livro "${reservaToFulfill?.titulo?.titulo_de_livro}" para o leitor ${reservaToFulfill?.leitor?.nome_do_leitor} como atendida?`}
            confirmLabel="Confirmar Atendimento"
            variant="primary"
            loading={actionLoadingId === reservaToFulfill?.id_reserva}
            onConfirm={executeFulfill}
          />

          {/* Modal de Gestão Completa de Fila e Reordenação (Admin) */}
          <QueueManagementModal
            open={queueModalOpen}
            onOpenChange={setQueueModalOpen}
            idTitulo={queueBookInfo.id}
            tituloNome={queueBookInfo.title}
            onQueueUpdated={handleReservasChanged}
          />

          {/* Modal de Liberar para Retirada (Reserva Garantida + Notificação) */}
          <ReadyForPickupModal
            open={readyModalOpen}
            onOpenChange={setReadyModalOpen}
            reserva={reservaToReady}
            onSuccess={handleReservasChanged}
          />

          <ConfirmModal
            open={cancelConfirmOpen}
            onOpenChange={setCancelConfirmOpen}
            title="Cancelar Reserva"
            description={
              reservaToCancel ? (
                <div className="space-y-1.5">
                  <p>Deseja realmente cancelar a reserva:</p>
                  <p className="text-rose-600 font-semibold break-words">
                    Reserva #{reservaToCancel.id_reserva} — "
                    {reservaToCancel.titulo?.titulo_de_livro || 'Livro'}" para{' '}
                    {reservaToCancel.leitor?.nome_do_leitor || 'Leitor'}
                  </p>
                  <p className="text-slate-500">Esta ação não pode ser desfeita.</p>
                </div>
              ) : (
                'Tem certeza que deseja cancelar esta reserva? Esta ação não pode ser desfeita.'
              )
            }
            confirmLabel="Sim, Cancelar Reserva"
            variant="destructive"
            loading={actionLoadingId === reservaToCancel?.id_reserva}
            onConfirm={executeCancel}
          />

          {/* Modal de Confirmação para Cancelar Solicitação de Pré-reserva */}
          <ConfirmModal
            open={cancelPreReservaConfirmOpen}
            onOpenChange={setCancelPreReservaConfirmOpen}
            title="Cancelar Solicitação"
            description={
              preReservaToCancel ? (
                <div className="space-y-2 text-xs sm:text-sm">
                  <p>Deseja realmente cancelar esta solicitação pendente?</p>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                    <p className="font-semibold text-slate-900">
                      {preReservaToCancel.livro?.titulo_de_livro || 'Livro solicitado'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Biblioteca de Origem:{' '}
                      {preReservaToCancel.livro?.colecao === 'diretoria'
                        ? 'Biblioteca Rino Curti (Diretoria)'
                        : 'Biblioteca Cecília Braga (Geral)'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Data da solicitação: {formatDate(preReservaToCancel.created_at)}
                    </p>
                  </div>
                  <p className="text-rose-600 text-xs">
                    O pedido será cancelado e o operador não precisará mais validá-lo.
                  </p>
                </div>
              ) : (
                'Tem certeza que deseja cancelar esta solicitação pendente?'
              )
            }
            confirmLabel="Sim, Cancelar Solicitação"
            variant="destructive"
            loading={actionLoadingId === preReservaToCancel?.id}
            onConfirm={executeCancelPreReserva}
          />
        </>
      )}
    </div>
  )
}
