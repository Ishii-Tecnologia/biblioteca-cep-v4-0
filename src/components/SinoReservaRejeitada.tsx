import { useCallback, useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { PreReservasService, RejeicaoReserva } from '@/services/pre-reservas'
import { PopupReservaRejeitada } from '@/components/PopupReservaRejeitada'

/**
 * Sino de aviso do leitor (cabeçalho) + popup de reserva rejeitada.
 *
 * Busca todas as rejeições de pré-reserva NÃO EXCLUÍDAS do leitor logado
 * (pre_reserva.status = 'REJEITADO', lidas ou não, filtradas por leitor via
 * RLS) e mostra o sino enquanto houver mensagens; o badge vermelho com
 * contador aparece apenas quando há NÃO lidas. Ao clicar no sino — ou
 * automaticamente logo após o login (somente com não lidas), seguindo o
 * padrão dos popups globais (PopupSuporteGlobal / PopupEmprestimosAtrasoGlobal)
 * — abre o popup com a mensagem, o checkbox de confirmação de leitura (só
 * para não lidas) e o botão de lixeira.
 *
 * A confirmação grava no banco (lida_confirmada / lida_em): a mensagem
 * permanece gravada e acessível pelo sino, sem nova confirmação. O leitor
 * também pode excluir definitivamente a mensagem (botão de lixeira no
 * popup); ao excluir a última, o sino some.
 */
export function SinoReservaRejeitada() {
  const { user, profile, role } = useAuth()
  const [rejeicoes, setRejeicoes] = useState<RejeicaoReserva[]>([])
  const [popupOpen, setPopupOpen] = useState(false)
  const [abriuAuto, setAbriuAuto] = useState(false)

  const leitorVisivel = role === 'leitor' && !!profile?.id_leitor

  const carregar = useCallback(async () => {
    if (!leitorVisivel) {
      setRejeicoes([])
      return
    }
    try {
      const lista = await PreReservasService.getRejeicoesNaoLidas()
      setRejeicoes(lista)
    } catch (e) {
      console.warn('Erro ao carregar rejeições de reserva do leitor:', e)
      setRejeicoes([])
    }
  }, [leitorVisivel])

  useEffect(() => {
    carregar()
  }, [carregar, user?.id])

  // Abertura automática logo após o login: apenas quando há mensagens NÃO
  // lidas (padrão dos popups globais) — lidas não reabrem o popup sozinhas.
  useEffect(() => {
    const temNaoLidas = rejeicoes.some((r) => !r.lidaConfirmada)
    if (temNaoLidas && !abriuAuto) {
      setAbriuAuto(true)
      setPopupOpen(true)
    }
    if (!temNaoLidas) setAbriuAuto(false)
  }, [rejeicoes, abriuAuto])

  // Não mostra nada para operadores/admins (nem durante simulação de leitor)
  if (!leitorVisivel) return null

  // Sino aparece enquanto houver mensagens não excluídas (lidas ou não);
  // badge com contador só para as ainda não confirmadas.
  const naoLidas = rejeicoes.filter((r) => !r.lidaConfirmada).length

  return (
    <>
      <button
        type="button"
        onClick={() => setPopupOpen(true)}
        aria-label={
          naoLidas > 0
            ? `Notificações: ${naoLidas} mensagem(ns) de reserva rejeitada não lida(s)`
            : 'Notificações de reservas rejeitadas'
        }
        title="Notificações"
        className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-[#123B70] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123B70]"
      >
        <Bell className="w-5 h-5" aria-hidden="true" />
        {naoLidas > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {naoLidas > 9 ? '9+' : naoLidas}
          </span>
        )}
      </button>

      <PopupReservaRejeitada
        open={popupOpen}
        onOpenChange={setPopupOpen}
        rejeicoes={rejeicoes}
        onConfirmado={() => {
          // Recarrega do banco: a mensagem confirmada permanece na lista
          // (agora sem checkbox), o badge de não lidas zera.
          carregar()
          setPopupOpen(false)
        }}
        onExcluido={() => {
          // Recarrega do banco: mensagens restantes continuam visíveis,
          // a excluída some (badge e lista) imediatamente.
          carregar()
        }}
      />
    </>
  )
}
