import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { ConfirmModal } from '@/components/ConfirmModal'
import { useToast } from '@/hooks/use-toast'
import { PreReservasService, RejeicaoReserva } from '@/services/pre-reservas'
import { formatDateTime } from '@/lib/utils'

/**
 * Popup que apresenta ao leitor a mensagem de rejeição da sua reserva
 * (pré-reserva rejeitada pelo operador). Segue o padrão visual dos popups
 * existentes (PopupSuporteLogin / PopupEmprestimosAtraso): cartão branco
 * arredondado sobre fundo escurecido, título em destaque em azul-marinho
 * (#123B70) e Nunito herdada do app.
 *
 * O checkbox "Confirmo a leitura desta mensagem." grava a confirmação no
 * banco (pre_reserva.lida_confirmada / lida_em) — persiste entre logins. A
 * mensagem confirmada permanece listada (e apagável pela lixeira), mas NÃO
 * volta a pedir confirmação — aparece como "Leitura confirmada".
 *
 * O botão de lixeira exclui definitivamente a mensagem do leitor (DELETE na
 * pre_reserva, com confirmação prévia) — ela deixa de existir e nunca mais
 * reaparece.
 *
 * Quando a lista chega vazia (ex.: todas excluídas, ou corrida entre abrir o
 * popup e carregar), exibe o estado vazio "Nenhuma mensagem até o momento!".
 */

interface PopupReservaRejeitadaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rejeicoes: RejeicaoReserva[]
  onConfirmado?: () => void
  onExcluido?: () => void
}

export function PopupReservaRejeitada({
  open,
  onOpenChange,
  rejeicoes,
  onConfirmado,
  onExcluido,
}: PopupReservaRejeitadaProps) {
  const { toast } = useToast()
  const [confirmouLeitura, setConfirmouLeitura] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [idParaExcluir, setIdParaExcluir] = useState<number | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  // Mensagens já confirmadas não pedem nova confirmação; só as não lidas
  // participam do checkbox "Confirmo a leitura desta mensagem."
  const naoLidas = rejeicoes.filter((r) => !r.lidaConfirmada)
  const mensagemParaExcluir = rejeicoes.find((r) => r.id === idParaExcluir) || null

  // Reinicia o checkbox a cada abertura
  useEffect(() => {
    if (open) setConfirmouLeitura(false)
  }, [open])

  const confirmarLeitura = async () => {
    if (!confirmouLeitura || salvando) return
    if (!naoLidas.length) return
    setSalvando(true)
    const ok = await PreReservasService.confirmarLeitura(naoLidas.map((r) => r.id))
    setSalvando(false)
    if (ok) {
      onOpenChange(false)
      onConfirmado?.()
    } else {
      toast({
        title: 'Confirmação não registrada',
        description: 'Não foi possível registrar a confirmação de leitura. Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  const excluirMensagem = async () => {
    if (idParaExcluir == null || excluindo) return
    setExcluindo(true)
    const ok = await PreReservasService.excluirMensagem(idParaExcluir)
    setExcluindo(false)
    if (ok) {
      setIdParaExcluir(null)
      toast({
        title: 'Mensagem excluída',
        description: 'A mensagem de rejeição foi excluída definitivamente.',
      })
      // Reavalia a lista: se não sobrou nenhuma, fecha o popup e zera o sino
      if (rejeicoes.length <= 1) {
        onOpenChange(false)
      }
      onExcluido?.()
    } else {
      setIdParaExcluir(null)
      toast({
        title: 'Exclusão não realizada',
        description: 'Não foi possível excluir a mensagem. Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Fecha sem gravar: a mensagem volta a ser apresentada nos próximos
        // logins até o leitor confirmar a leitura ou excluí-la.
        onOpenChange(next)
      }}
    >
      <DialogContent
        className="max-w-[600px] w-[calc(100%-2rem)] rounded-2xl border-0 bg-white p-0 shadow-xl overflow-hidden focus:outline-none"
        aria-describedby={undefined}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Reserva rejeitada</DialogTitle>
          <DialogDescription>
            Mensagem sobre a rejeição da sua solicitação de reserva.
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

        {/* Corpo do card, no padrão dos popups existentes */}
        <div className="rounded-2xl bg-gradient-to-br from-sky-100/70 via-blue-50 to-sky-100/40 p-4 sm:p-6">
          <div className="rounded-xl bg-white shadow-md ring-1 ring-slate-100 px-5 py-6 sm:px-8 sm:py-7">
            <div className="flex items-start gap-4">
              {/* Sino em azul-marinho, no lugar da imagem do popup de suporte */}
              <div
                className="shrink-0 mt-1 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-[#123B70]/10"
                aria-hidden="true"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-7 w-7 sm:h-8 sm:w-8 text-[#123B70]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              </div>

              <div className="min-w-0">
                <h2 className="text-[20px] font-bold leading-snug tracking-tight text-[#123B70]">
                  Sua reserva foi rejeitada
                </h2>

                {rejeicoes.length === 0 ? (
                  // Estado vazio (ex.: todas excluídas ou corrida entre abrir o
                  // popup e carregar a lista): mensagem amigável no lugar da lista.
                  <p className="mt-4 text-center text-sm italic text-slate-400">
                    Nenhuma mensagem até o momento!
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-sm sm:text-base text-slate-600">
                      {rejeicoes.length > 1
                        ? `${rejeicoes.length} solicitações de reserva foram rejeitadas:`
                        : 'A solicitação de reserva abaixo foi rejeitada:'}
                    </p>

                    <ul className="mt-3 space-y-3">
                      {rejeicoes.map((r) => (
                        <li
                          key={r.id}
                          className="rounded-lg bg-slate-50 ring-1 ring-slate-100 px-3 py-2.5 text-sm flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800">
                              Livro: <span className="font-normal">{r.tituloLivro}</span>
                            </p>
                            <p className="mt-0.5 text-slate-600">
                              <span className="font-semibold text-slate-800">Motivo:</span>{' '}
                              {r.motivo}
                            </p>
                            {r.dataValidacao && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                Rejeitada em {formatDateTime(r.dataValidacao)}
                              </p>
                            )}
                            {r.lidaConfirmada && (
                              <p className="mt-0.5 text-xs text-emerald-600 font-medium">
                                Leitura confirmada
                                {r.lidaEm ? ` em ${formatDateTime(r.lidaEm)}` : ''}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setIdParaExcluir(r.id)}
                            aria-label={`Excluir mensagem sobre ${r.tituloLivro}`}
                            title="Excluir mensagem"
                            disabled={salvando || excluindo}
                            className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Checkbox de confirmação de leitura + botão (apenas para não lidas;
            mensagem já confirmada não solicita nova confirmação) */}
        <div className="border-t border-slate-100 bg-white px-4 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {naoLidas.length > 0 ? (
            <>
              <label
                htmlFor="confirmar-leitura-rejeicao"
                className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none"
              >
                <Checkbox
                  id="confirmar-leitura-rejeicao"
                  checked={confirmouLeitura}
                  onCheckedChange={(v) => setConfirmouLeitura(v === true)}
                  disabled={salvando}
                />
                {rejeicoes.length > 1
                  ? `Confirmo a leitura das ${naoLidas.length} mensagem(ns) ainda não lida(s).`
                  : 'Confirmo a leitura desta mensagem.'}
              </label>
              <Button
                type="button"
                size="sm"
                className="bg-[#123B70] hover:bg-[#0e2f5a] text-white text-xs font-semibold"
                onClick={confirmarLeitura}
                disabled={!confirmouLeitura || salvando}
              >
                {salvando ? 'Registrando…' : 'Confirmar leitura'}
              </Button>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              Todas as mensagens já tiveram a leitura confirmada. Você pode excluí-las pela lixeira.
            </p>
          )}
        </div>

        {/* Confirmação simples antes de excluir (padrão das confirmações do app) */}
        <ConfirmModal
          open={idParaExcluir != null}
          onOpenChange={(next) => {
            if (!next) setIdParaExcluir(null)
          }}
          title="Excluir mensagem"
          description={
            mensagemParaExcluir
              ? `Excluir definitivamente a mensagem de rejeição sobre "${mensagemParaExcluir.tituloLivro}"? Esta ação não pode ser desfeita.`
              : 'Excluir definitivamente esta mensagem? Esta ação não pode ser desfeita.'
          }
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          variant="destructive"
          loading={excluindo}
          onConfirm={excluirMensagem}
        />
      </DialogContent>
    </Dialog>
  )
}
