import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateBR } from '@/lib/utils'
import type { EmprestimoDetailed } from '@/services/emprestimos'
import { AlertTriangle } from 'lucide-react'

/**
 * Popup exibido automaticamente uma vez por login, logo após o login e sobre
 * qualquer rota (gatilho global em PopupEmprestimosAtrasoGlobal), para
 * Administrador, Operador de Diretoria e Operador. Lista os empréstimos
 * em atraso (devolução prevista vencida e ainda não devolvidos), seguindo o
 * mesmo padrão visual e de sessão do popup "Suporte e Melhorias"
 * (PopupSuporteLogin). Sem checkbox de "não apresentar novamente" e sem reset
 * em Configurações.
 */

interface PopupEmprestimosAtrasoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  atrasos: EmprestimoDetailed[]
}

interface ItemEmprestimoAtraso {
  id_emprestimo: number
  nome_leitor: string
  titulo_livro: string
  data_prevista: string | null
  dias_atraso: number
}

function buildAtrasoItem(emp: EmprestimoDetailed): ItemEmprestimoAtraso | null {
  if (emp.data_devolucao_real) return null // já devolvido não é atraso em aberto
  const dias = emp.dias_atraso || 0
  if (dias <= 0) return null
  return {
    id_emprestimo: emp.id_emprestimo,
    nome_leitor: emp.leitor?.nome_do_leitor || `Leitor #${emp.id_leitor}`,
    titulo_livro: emp.exemplar?.titulo?.titulo_de_livro || emp.id_exemplar,
    data_prevista: emp.data_prevista_devolucao || null,
    dias_atraso: dias,
  }
}

export function PopupEmprestimosAtraso({
  open,
  onOpenChange,
  atrasos,
}: PopupEmprestimosAtrasoProps) {
  const items = useMemo<ItemEmprestimoAtraso[]>(
    () => (atrasos || []).map(buildAtrasoItem).filter((x): x is ItemEmprestimoAtraso => x !== null),
    [atrasos],
  )

  return (
    <Dialog open={open && items.length > 0} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-[600px] w-[calc(100%-2rem)] rounded-2xl border-0 bg-white p-0 shadow-xl overflow-hidden focus:outline-none"
        aria-describedby={undefined}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Empréstimos em atraso</DialogTitle>
          <DialogDescription>
            Lista de empréstimos com devolução prevista vencida e ainda não devolvidos.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Fechar popup"
          className="absolute right-3 top-3 z-10 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {/* Corpo do card, no mesmo estilo do popup de suporte */}
        <div className="rounded-2xl bg-gradient-to-br from-sky-100/70 via-blue-50 to-sky-100/40 p-4 sm:p-6">
          <div className="rounded-xl bg-white shadow-md ring-1 ring-slate-100 px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="mt-1 h-16 w-16 sm:h-24 sm:w-24 shrink-0 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-8 w-8 sm:h-12 sm:w-12" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-bold leading-snug tracking-tight text-[#123B70]">
                  Empréstimos em atraso
                </h2>
                <p className="mt-1 text-sm sm:text-base text-slate-600">
                  {items.length > 1
                    ? `Existem ${items.length} empréstimos com devolução prevista vencida:`
                    : 'Existe 1 empréstimo com devolução prevista vencida:'}
                </p>
              </div>
              <Badge className="bg-rose-100 text-rose-700 border-rose-200 font-semibold">
                {items.length}
              </Badge>
            </div>

            <ul className="mt-5 divide-y divide-slate-100">
              {items.map((item) => (
                <li
                  key={item.id_emprestimo}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-slate-900">{item.nome_leitor}</span>
                    <span className="text-sm text-slate-400">—</span>
                    <span className="text-sm text-slate-700 line-clamp-1">{item.titulo_livro}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">
                      Devolução prevista: {formatDateBR(item.data_prevista) || '—'}
                    </span>
                    <Badge
                      variant="outline"
                      className="bg-rose-50 text-rose-700 border-rose-200 font-semibold"
                    >
                      {item.dias_atraso} dia(s) de atraso
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 pt-4 border-t border-slate-100">
              <Link
                to="/emprestimos?status=atrasados"
                onClick={() => onOpenChange(false)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
              >
                Ver empréstimos em atraso no módulo de Empréstimos
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white px-4 py-3 sm:px-6 flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="text-xs font-semibold"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
