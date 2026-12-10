import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { EmprestimosService, EmprestimoDetailed } from '@/services/emprestimos'
import type { LeitorWithStats } from '@/services/leitores'

interface ReaderOverdueModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  leitor: LeitorWithStats | null
}

interface AtrasoItem {
  id: number
  titulo: string
  dataPrevista: Date
  diasAtraso: number
}

const MS_POR_DIA = 1000 * 60 * 60 * 24

function formatarDataBR(data: Date): string {
  return data.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

/**
 * Lista os empréstimos em atraso de um leitor. Mesma regra do contador da
 * ficha e do popup de atrasos: status ATIVO, sem devolução e data prevista
 * vencida. Somente leitura.
 */
export function ReaderOverdueModal({ open, onOpenChange, leitor }: ReaderOverdueModalProps) {
  const [itens, setItens] = useState<AtrasoItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const leitorId = leitor?.id_leitor

  useEffect(() => {
    if (!open || leitorId === undefined) return
    let cancelled = false
    setLoading(true)
    setError(false)
    ;(async () => {
      try {
        const emprestimos = (await EmprestimosService.getByLeitor(leitorId)) as EmprestimoDetailed[]
        if (cancelled) return
        const agora = Date.now()
        const lista: AtrasoItem[] = emprestimos
          .filter(
            (e) =>
              (e.status || '').trim().toUpperCase() === 'ATIVO' &&
              !e.data_devolucao_real &&
              !!e.data_prevista_devolucao &&
              new Date(e.data_prevista_devolucao).getTime() < agora,
          )
          .map((e) => {
            const dataPrevista = new Date(e.data_prevista_devolucao)
            return {
              id: e.id_emprestimo,
              titulo:
                e.exemplar?.titulo?.titulo_de_livro ||
                e.exemplar?.id_exemplar ||
                'Livro sem título',
              dataPrevista,
              diasAtraso: Math.ceil((agora - dataPrevista.getTime()) / MS_POR_DIA),
            }
          })
          .sort((a, b) => a.dataPrevista.getTime() - b.dataPrevista.getTime())
        setItens(lista)
      } catch (e) {
        console.warn('Erro ao carregar atrasos do leitor:', e)
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, leitorId])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 text-left">
          <DialogTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            Empréstimos em atraso
          </DialogTitle>
          <DialogDescription className="text-sm">{leitor?.nome_do_leitor}</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-5 min-h-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              Carregando atrasos...
            </div>
          ) : error ? (
            <p className="py-8 text-center text-sm text-rose-600">
              Não foi possível carregar os atrasos deste leitor.
            </p>
          ) : itens.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Nenhum empréstimo em atraso.</p>
          ) : (
            <ul className="divide-y divide-slate-100 pb-2">
              {itens.map((item) => (
                <li key={item.id} className="py-3 space-y-1">
                  <p className="font-semibold text-sm text-slate-900 break-words">{item.titulo}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Devolução prevista: <strong>{formatarDataBR(item.dataPrevista)}</strong>
                    </span>
                    <span className="font-semibold text-rose-600">
                      {item.diasAtraso} {item.diasAtraso === 1 ? 'dia' : 'dias'} em atraso
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-3 sm:p-4 bg-muted/30 border-t border-border flex items-center justify-end shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs px-4"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
