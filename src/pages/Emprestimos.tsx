import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { useHeaderCounters } from '@/hooks/use-header-counters'
import { EmprestimosService, EmprestimoDetailed } from '@/services/emprestimos'
import { executarLiberacaoAutomatica } from '@/services/liberacao-automatica'
import { getPrazoRenovacaoDias } from '@/services/parametros'
import { PreReservasService } from '@/services/pre-reservas'
import { HighlightedText } from '@/components/HighlightedText'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Repeat,
  Search,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  CornerDownLeft,
  Loader2,
  Calendar,
  User,
  Book,
  XCircle,
  X,
} from 'lucide-react'
import { LoanModal } from '@/components/LoanModal'
import { ConfirmModal } from '@/components/ConfirmModal'
import { useToast } from '@/hooks/use-toast'
import { formatDate } from '@/lib/utils'

export default function Emprestimos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const validTabs = ['todos', 'ativos', 'atrasados', 'devolvidos', 'pendente_retirada']
  const paramTab = searchParams.get('status')
  const initialTab =
    paramTab && validTabs.includes(paramTab)
      ? (paramTab as 'todos' | 'ativos' | 'atrasados' | 'devolvidos' | 'pendente_retirada')
      : 'ativos'

  const { isOperadorOrAdmin, profile } = useAuth()
  const { toast } = useToast()
  const { refreshCounters } = useHeaderCounters()
  // Recarrega a lista e atualiza os contadores do cabeçalho após registrar um empréstimo
  const handleLoansChanged = async () => {
    await loadLoans()
    refreshCounters()
  }

  const [loans, setLoans] = useState<EmprestimoDetailed[]>([])
  const [loading, setLoading] = useState(true)
  // Contadores por aba (badges das tabs), carregados junto com os empréstimos
  const [counts, setCounts] = useState({
    emprestados: 0,
    pendenteRetirada: 0,
    atrasados: 0,
    devolvidos: 0,
  })
  const [statusTab, setStatusTab] = useState<
    'todos' | 'ativos' | 'atrasados' | 'devolvidos' | 'pendente_retirada'
  >(initialTab)
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery)
  const [prazoRenovacaoDias, setPrazoRenovacaoDias] = useState<number>(15)

  const [loanModalOpen, setLoanModalOpen] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)

  // Confirm modals state
  const [returnConfirmOpen, setReturnConfirmOpen] = useState(false)
  const [loanToReturn, setLoanToReturn] = useState<EmprestimoDetailed | null>(null)

  const [renewConfirmOpen, setRenewConfirmOpen] = useState(false)
  const [loanToRenew, setLoanToRenew] = useState<EmprestimoDetailed | null>(null)

  const [pickupConfirmOpen, setPickupConfirmOpen] = useState(false)
  const [loanToPickup, setLoanToPickup] = useState<EmprestimoDetailed | null>(null)

  // Pré-reservas do leitor (Solicitações aguardando liberação do operador)
  const [minhasPreReservas, setMinhasPreReservas] = useState<any[]>([])
  const [cancelPreReservaConfirmOpen, setCancelPreReservaConfirmOpen] = useState(false)
  const [preReservaToCancel, setPreReservaToCancel] = useState<any | null>(null)

  const loadMinhasPreReservas = async () => {
    if (profile?.id_leitor) {
      try {
        const data = await PreReservasService.getAll('PENDENTE_VALIDACAO', profile.id_leitor)
        setMinhasPreReservas(data)
      } catch (e) {
        console.warn('Erro ao carregar pré-reservas do leitor:', e)
      }
    } else {
      setMinhasPreReservas([])
    }
  }

  const updateFiltersUrl = (newQuery?: string, newTab?: string) => {
    const nextParams: Record<string, string> = {}
    const finalQ = newQuery !== undefined ? newQuery : searchQuery
    const finalTab = newTab !== undefined ? newTab : statusTab

    if (finalQ.trim()) nextParams.q = finalQ.trim()
    if (finalTab && finalTab !== 'ativos') nextParams.status = finalTab

    setSearchParams(nextParams, { replace: true })
  }

  // Debounce de ~300ms para busca automática enquanto o usuário digita.
  // Se o campo for limpo (searchQuery === ''), cancela o debounce e aplica imediatamente.
  useEffect(() => {
    if (!searchQuery.trim()) {
      setDebouncedQuery('')
      updateFiltersUrl('', undefined)
      return
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      updateFiltersUrl(searchQuery, undefined)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Sincronizar parâmetros de URL com os estados se mudarem externamente
  useEffect(() => {
    const q = searchParams.get('q') || ''
    const s = searchParams.get('status')
    if (q !== searchQuery) {
      setSearchQuery(q)
      setDebouncedQuery(q)
    }
    if (s && validTabs.includes(s) && s !== statusTab) {
      setStatusTab(s as any)
    }
  }, [searchParams])

  const loadLoans = async (queryToUse?: string) => {
    setLoading(true)
    try {
      const activeQuery = queryToUse !== undefined ? queryToUse : debouncedQuery
      const [data, prazoRenovacao, tabCounts] = await Promise.all([
        EmprestimosService.getAll(statusTab, activeQuery),
        getPrazoRenovacaoDias(),
        EmprestimosService.getTabCounts(),
        loadMinhasPreReservas(),
        isOperadorOrAdmin ? executarLiberacaoAutomatica() : Promise.resolve(null),
      ])
      setLoans(data)
      setCounts(tabCounts)
      setPrazoRenovacaoDias(prazoRenovacao)
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar empréstimos',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLoans(debouncedQuery)
  }, [statusTab, debouncedQuery, profile?.id_leitor])

  const handleStatusTabChange = (
    val: 'todos' | 'ativos' | 'atrasados' | 'devolvidos' | 'pendente_retirada',
  ) => {
    setStatusTab(val)
    updateFiltersUrl(undefined, val)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setDebouncedQuery(searchQuery)
    updateFiltersUrl(searchQuery, statusTab)
    loadLoans(searchQuery)
  }

  const handleClearSearchOnly = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    updateFiltersUrl('', undefined)
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    setStatusTab('ativos')
    setSearchParams({}, { replace: true })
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
        'Cancelado pelo próprio leitor através da tela de controle de empréstimos.',
      )
      toast({
        title: 'Solicitação cancelada com sucesso',
        description: `O pedido do livro "${preReservaToCancel.livro?.titulo_de_livro || 'Livro'}" foi cancelado.`,
      })
      setCancelPreReservaConfirmOpen(false)
      setPreReservaToCancel(null)
      await loadMinhasPreReservas()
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

  const handlePickup = (loan: EmprestimoDetailed) => {
    setLoanToPickup(loan)
    setPickupConfirmOpen(true)
  }

  const executePickup = async () => {
    if (!loanToPickup) return
    setActionLoadingId(loanToPickup.id_emprestimo)
    try {
      const operatorName = profile?.nome || profile?.full_name || 'Operador'
      const res = (await EmprestimosService.confirmPickup(
        loanToPickup.id_emprestimo,
        operatorName,
      )) as any
      toast({
        title: 'Retirada confirmada!',
        description:
          res?.mensagem ||
          (typeof res === 'object' && res?.mensagem) ||
          `Exemplar ${loanToPickup.id_exemplar} retirado pelo leitor. Empréstimo agora está ATIVO.`,
      })
      setPickupConfirmOpen(false)
      setLoanToPickup(null)
      await loadLoans()
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao confirmar retirada',
        description: err.message || 'Não foi possível confirmar a retirada.',
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleReturn = (loan: EmprestimoDetailed) => {
    setLoanToReturn(loan)
    setReturnConfirmOpen(true)
  }

  const executeReturn = async () => {
    if (!loanToReturn) return
    setActionLoadingId(loanToReturn.id_emprestimo)
    try {
      const operatorName = profile?.nome || profile?.full_name || 'Operador'
      const res = await EmprestimosService.returnLoan(loanToReturn.id_exemplar, operatorName)

      // Se o 1º da fila foi contemplado, destacar com toast específico
      if (res?.fila_contemplada || res?.primeiro_da_fila_notificado) {
        const leitorNome =
          res.leitor_nome || res.primeiro_da_fila_notificado?.leitor || 'Primeiro da fila'
        toast({
          title: 'Exemplar devolvido e 1º da Fila Contemplado!',
          description: `Livro devolvido. O leitor ${leitorNome} foi contemplado e notificado com prazo de 4 dias úteis para retirada.`,
        })
      } else {
        toast({
          title: 'Devolução registrada',
          description:
            res?.mensagem || `Exemplar ${loanToReturn.id_exemplar} devolvido com sucesso!`,
        })
      }

      setReturnConfirmOpen(false)
      setLoanToReturn(null)
      await loadLoans()
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Erro ao registrar devolução',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleRenew = (loan: EmprestimoDetailed) => {
    if (loan.numero_renovacoes >= 1) {
      toast({
        title: 'Limite atingido',
        description: 'Este empréstimo já atingiu o limite de 1 renovação permitida.',
        variant: 'destructive',
      })
      return
    }
    setLoanToRenew(loan)
    setRenewConfirmOpen(true)
  }

  const executeRenew = async () => {
    if (!loanToRenew) return
    setActionLoadingId(loanToRenew.id_emprestimo)
    try {
      const operatorName = profile?.full_name || 'Operador'
      const res = await EmprestimosService.renewLoan(loanToRenew.id_emprestimo, operatorName)
      toast({
        title: 'Empréstimo renovado',
        description: `Prazo estendido com sucesso! Nova data: ${formatDate(res.nova_data_prevista)}`,
      })
      setRenewConfirmOpen(false)
      setLoanToRenew(null)
      await loadLoans()
      refreshCounters()
    } catch (err: any) {
      toast({
        title: 'Não foi possível renovar',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Repeat className="w-6 h-6 text-emerald-600" />
            Controle de Empréstimos e Devoluções
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Acompanhamento de prazos, histórico de renovações (+{prazoRenovacaoDias}d) e registro de
            devoluções. Itens não retirados são liberados automaticamente 1 dia útil após a data
            limite de retirada.
          </p>
        </div>

        {isOperadorOrAdmin && (
          <Button
            onClick={() => setLoanModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            Novo Empréstimo
          </Button>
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
                Livros que você solicitou e que estão sob validação do operador da biblioteca.
              </p>
            </div>
            <Badge className="bg-blue-600 text-white font-semibold text-xs px-2 py-0.5">
              Aguardando Liberação
            </Badge>
          </div>

          <div className="grid gap-3 pt-1">
            {minhasPreReservas.map((pr) => {
              const isDiretoria =
                pr.livro?.colecao === 'diretoria' || pr.livro_id?.toUpperCase().startsWith('DIR-')
              const isActionLoading = actionLoadingId === pr.id

              return (
                <Card
                  key={`emprestimos-pre-reserva-${pr.id}`}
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

      {/* Tabs & Search */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <Tabs
            value={statusTab}
            onValueChange={(val) => handleStatusTabChange(val as any)}
            className="w-full md:w-auto overflow-x-auto"
          >
            <TabsList className="grid grid-cols-5 min-w-[560px] md:w-auto bg-slate-100 p-1">
              <TabsTrigger value="ativos" className="text-xs font-semibold gap-1.5">
                Emprestados
                <Badge className="bg-emerald-600/90 text-white font-semibold text-[10px] px-1.5 h-4 min-w-4 justify-center items-center pointer-events-none">
                  {counts.emprestados}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="pendente_retirada"
                className="text-xs font-semibold text-blue-700 data-[state=active]:text-blue-700 gap-1.5"
              >
                Aguardando Retirada
                <Badge className="bg-blue-600/90 text-white font-semibold text-[10px] px-1.5 h-4 min-w-4 justify-center items-center pointer-events-none">
                  {counts.pendenteRetirada}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="atrasados"
                className="text-xs font-semibold text-rose-700 data-[state=active]:text-rose-700 gap-1.5"
              >
                Atrasados
                <Badge className="bg-rose-600/90 text-white font-semibold text-[10px] px-1.5 h-4 min-w-4 justify-center items-center pointer-events-none">
                  {counts.atrasados}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="devolvidos" className="text-xs font-semibold gap-1.5">
                Devolvidos
                <Badge className="bg-slate-500/80 text-white font-semibold text-[10px] px-1.5 h-4 min-w-4 justify-center items-center pointer-events-none">
                  {counts.devolvidos}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="todos" className="text-xs font-semibold">
                Todos
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 md:max-w-md min-w-0">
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
            {(searchQuery || statusTab !== 'ativos') && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleClearFilters}
                className="text-xs text-slate-500 hover:text-slate-900 h-9 px-3 shrink-0"
              >
                Limpar
              </Button>
            )}
          </form>
        </div>

        {/* Active search tag pill */}
        {debouncedQuery && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 font-medium text-[11px]">Filtro ativo:</span>
            <Badge
              variant="outline"
              className="bg-slate-100 text-slate-700 border-slate-200 gap-1 font-medium cursor-pointer"
              onClick={handleClearSearchOnly}
            >
              Busca: "{debouncedQuery}"
              <span className="ml-1 text-slate-400 font-bold hover:text-slate-900">×</span>
            </Badge>
          </div>
        )}
      </div>

      {/* Loans List */}
      {loading ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs text-slate-500 font-medium">
            Carregando registros de empréstimos...
          </p>
        </div>
      ) : loans.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 p-12 text-center bg-slate-50/50">
          <div className="max-w-md mx-auto space-y-3">
            <Repeat className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-semibold text-slate-800">Nenhum empréstimo encontrado</h3>
            <p className="text-xs text-slate-500">
              Não há registros para os filtros selecionados. Realize um novo empréstimo no botão
              acima.
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Registros "Liberado Automaticamente" (EXPIRADO não devolvido) ficam fora
              de todas as listas: aparecem apenas no relatório (/historico e no
              histórico do leitor). */}
          {loans
            .filter(
              (loan) =>
                !(
                  !loan.data_devolucao_real &&
                  (loan.status || '').trim().toUpperCase() === 'EXPIRADO'
                ),
            )
            .map((loan) => {
              const isReturned = !!loan.data_devolucao_real
              const isLiberadoAuto = loan.status === 'EXPIRADO' && !isReturned
              // O estado do cartão é derivado SEMPRE do campo status do empréstimo
              // (fonte da verdade). data_retirada_real é só informação exibida:
              // usá-lo para derivar o estado fazia um empréstimo confirmado no banco
              // (status ATIVO) continuar com botão "Confirmar Retirada" quando o
              // campo vinha NULL (ex.: empréstimo #46).
              const isPendenteRetirada =
                !isReturned &&
                !isLiberadoAuto &&
                (loan.status === 'PENDENTE_RETIRADA' || loan.status === 'AGENDADO')
              const isOverdue = !isReturned && !isPendenteRetirada && !isLiberadoAuto && loan.atraso
              const isLoadingThis = actionLoadingId === loan.id_emprestimo

              return (
                <Card
                  key={loan.id_emprestimo}
                  className={`overflow-hidden border transition-all ${
                    isLiberadoAuto
                      ? 'border-orange-300 bg-orange-50/20'
                      : isPendenteRetirada
                        ? 'border-blue-300 bg-blue-50/20'
                        : isOverdue
                          ? 'border-rose-300 bg-rose-50/20'
                          : isReturned
                            ? 'border-slate-200 bg-white opacity-80'
                            : 'border-slate-200 bg-white hover:border-emerald-300 shadow-sm'
                  }`}
                >
                  <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Book & Reader Details */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-800 rounded border">
                          <HighlightedText text={loan.id_exemplar} search={debouncedQuery} />
                        </span>
                        {(() => {
                          const isDiretoria =
                            loan.exemplar?.titulo?.colecao === 'diretoria' ||
                            loan.id_exemplar?.toUpperCase().startsWith('DIR-')
                          return isDiretoria ? (
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-900 border-amber-300 font-semibold text-[11px] shadow-none select-none"
                              title="Acervo da Diretoria"
                            >
                              Rino Curti
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-800 border-emerald-300 font-medium text-[11px] shadow-none select-none"
                              title="Acervo Geral"
                            >
                              Cecília Braga
                            </Badge>
                          )
                        })()}
                        {isReturned ? (
                          <Badge className="bg-slate-100 text-slate-700 border-slate-300 gap-1 text-[11px] shadow-none select-none">
                            <CheckCircle2 className="w-3 h-3 text-slate-500" />
                            Devolvido em {formatDate(loan.data_devolucao_real)}
                          </Badge>
                        ) : isLiberadoAuto ? (
                          <Badge className="bg-orange-100 text-orange-900 border-orange-300 gap-1 text-[11px] font-bold shadow-none select-none">
                            <XCircle className="w-3 h-3 text-orange-600" />
                            Liberado Automaticamente (não retirado no prazo)
                          </Badge>
                        ) : isPendenteRetirada ? (
                          <Badge className="bg-blue-100 text-blue-900 border-blue-300 gap-1 text-[11px] font-bold shadow-none select-none">
                            <Clock className="w-3 h-3 text-blue-700" />
                            Aguardando Retirada
                            {loan.data_limite_retirada && (
                              <span className="font-normal ml-1">
                                (Limite: {formatDate(loan.data_limite_retirada)})
                              </span>
                            )}
                          </Badge>
                        ) : isOverdue ? (
                          <Badge className="bg-rose-100 text-rose-800 border-rose-300 gap-1 text-[11px] shadow-none select-none">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            Atrasado ({loan.dias_atraso} dia(s))
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-[11px] shadow-none select-none">
                            <Clock className="w-3 h-3 text-emerald-600" />
                            Emprestado
                          </Badge>
                        )}

                        {loan.numero_renovacoes > 0 && (
                          <Badge
                            variant="outline"
                            className="text-[10px] text-teal-800 bg-teal-50 border-teal-200 shadow-none select-none"
                          >
                            {loan.numero_renovacoes}x Renovado
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div className="flex items-start gap-2">
                          <Book className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-slate-900 leading-snug">
                              <HighlightedText
                                text={
                                  loan.exemplar?.titulo?.titulo_de_livro || 'Livro não identificado'
                                }
                                search={debouncedQuery}
                              />
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {loan.exemplar?.titulo?.autor ? (
                                <HighlightedText
                                  text={loan.exemplar.titulo.autor}
                                  search={debouncedQuery}
                                />
                              ) : null}{' '}
                              • Cópia #{loan.exemplar?.seq}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <User className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-slate-900 leading-snug">
                              <HighlightedText
                                text={loan.leitor?.nome_do_leitor || 'Leitor'}
                                search={debouncedQuery}
                              />
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {loan.leitor?.email && (
                                <HighlightedText text={loan.leitor.email} search={debouncedQuery} />
                              )}
                              {loan.leitor?.telefone ? (
                                <>
                                  {' '}
                                  •{' '}
                                  <HighlightedText
                                    text={loan.leitor.telefone}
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

                    {/* Middle: Dates timeline */}
                    <div className="flex items-center gap-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 shrink-0">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Empréstimo
                        </span>
                        <p className="font-semibold text-slate-700">
                          {formatDate(loan.data_emprestimo)}
                        </p>
                      </div>

                      <div className="text-slate-300">→</div>

                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" />{' '}
                          {isLiberadoAuto
                            ? 'Data Limite Vencida'
                            : isPendenteRetirada
                              ? 'Limite Retirada'
                              : 'Previsão de Entrega'}
                        </span>
                        <p
                          className={`font-bold ${
                            isPendenteRetirada
                              ? 'text-blue-700'
                              : isOverdue
                                ? 'text-rose-600'
                                : 'text-slate-800'
                          }`}
                        >
                          {(() => {
                            const prazoIso =
                              isPendenteRetirada && loan.data_limite_retirada
                                ? loan.data_limite_retirada
                                : loan.data_prevista_devolucao
                            if (!prazoIso) return '-'
                            // Datas puras (YYYY-MM-DD) já são exibidas pelos próprios dígitos;
                            // timestamps são convertidos para o fuso de São Paulo para não
                            // deslocar o dia (ex.: meia-noite UTC aparecendo como dia anterior).
                            if (/^\d{4}-\d{2}-\d{2}$/.test(prazoIso)) return formatDate(prazoIso)
                            return new Intl.DateTimeFormat('pt-BR', {
                              timeZone: 'America/Sao_Paulo',
                              day: '2-digit',
                              month: '2-digit',
                              year: '2-digit',
                            }).format(new Date(prazoIso))
                          })()}
                        </p>
                      </div>
                    </div>

                    {/* Right Actions */}
                    {!isReturned && isOperadorOrAdmin && (
                      <div className="flex items-center gap-2 self-end lg:self-center shrink-0">
                        {isLiberadoAuto ? null : isPendenteRetirada ? (
                          <Button
                            size="sm"
                            disabled={isLoadingThis}
                            onClick={() => handlePickup(loan)}
                            className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium gap-1.5 shadow-sm"
                            title="Confirmar retirada física na biblioteca (PENDENTE_RETIRADA -> ATIVO)"
                          >
                            {isLoadingThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Confirmar Retirada
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              isLoadingThis ||
                              !!loan.data_devolucao_real ||
                              loan.numero_renovacoes >= 1 ||
                              (loan.dias_atraso ?? 0) > 0 ||
                              !!loan.atraso
                            }
                            onClick={() => handleRenew(loan)}
                            className="h-8 text-xs border-teal-300 text-teal-800 hover:bg-teal-50 gap-1.5"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            Renovar (+{prazoRenovacaoDias}d)
                          </Button>
                        )}

                        {!isLiberadoAuto && (
                          <Button
                            size="sm"
                            disabled={isLoadingThis}
                            onClick={() => handleReturn(loan)}
                            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-1.5 shadow-sm"
                          >
                            {isLoadingThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CornerDownLeft className="w-3.5 h-3.5" />
                            )}
                            Registrar Devolução
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
        </div>
      )}

      {/* Modals */}
      <LoanModal
        open={loanModalOpen}
        onOpenChange={setLoanModalOpen}
        onSuccess={handleLoansChanged}
      />

      <ConfirmModal
        open={pickupConfirmOpen}
        onOpenChange={setPickupConfirmOpen}
        title="Confirmar Retirada do Livro"
        description={
          loanToPickup ? (
            <div className="space-y-2 text-xs sm:text-sm">
              <p>Confirmar a entrega presencial do exemplar:</p>
              <p className="font-semibold text-blue-900">
                {loanToPickup.id_exemplar} — "
                {loanToPickup.exemplar?.titulo?.titulo_de_livro || 'Livro'}"
              </p>
              <p className="text-slate-600">
                Leitor: <strong>{loanToPickup.leitor?.nome_do_leitor}</strong>
              </p>
              <p className="text-slate-500">
                O empréstimo passará de <strong>Aguardando Retirada</strong> para{' '}
                <strong>ATIVO</strong> e o prazo de 15 dias para devolução começará a contar a
                partir de agora.
              </p>
            </div>
          ) : (
            'Confirmar retirada física do exemplar?'
          )
        }
        confirmLabel="Confirmar Retirada Física"
        variant="primary"
        loading={actionLoadingId === loanToPickup?.id_emprestimo}
        onConfirm={executePickup}
      />

      <ConfirmModal
        open={returnConfirmOpen}
        onOpenChange={setReturnConfirmOpen}
        title="Registrar Devolução"
        description={`Confirmar o recebimento e a devolução física do exemplar ${loanToReturn?.id_exemplar} ("${loanToReturn?.exemplar?.titulo?.titulo_de_livro}") emprestado para ${loanToReturn?.leitor?.nome_do_leitor}? Se houver leitores na fila de reservas, o primeiro será contemplado automaticamente.`}
        confirmLabel="Confirmar Devolução"
        variant="primary"
        loading={actionLoadingId === loanToReturn?.id_emprestimo}
        onConfirm={executeReturn}
      />

      <ConfirmModal
        open={renewConfirmOpen}
        onOpenChange={setRenewConfirmOpen}
        title="Renovar Prazo de Empréstimo"
        description={`Deseja renovar o empréstimo do exemplar ${loanToRenew?.id_exemplar} ("${loanToRenew?.exemplar?.titulo?.titulo_de_livro}") por mais ${prazoRenovacaoDias} dias corridos?`}
        confirmLabel={`Sim, Renovar (+${prazoRenovacaoDias} dias)`}
        variant="primary"
        loading={actionLoadingId === loanToRenew?.id_emprestimo}
        onConfirm={executeRenew}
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
    </div>
  )
}
