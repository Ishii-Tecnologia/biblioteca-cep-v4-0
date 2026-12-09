import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { EmprestimosService, EmprestimoDetailed } from '@/services/emprestimos'
import { PopupEmprestimosAtraso } from '@/components/PopupEmprestimosAtraso'

/**
 * Gatilho global do popup "Empréstimos em atraso". Montado uma única vez no
 * nível da aplicação (App.tsx, dentro do AuthProvider), faz a checagem de
 * atrasos logo após o login e abre o popup sobre QUALQUER rota em que o
 * usuário estiver — não apenas na página Início.
 *
 * Regras preservadas do gatilho original (antes na Index):
 * - Somente para Administrador, Operador de Diretoria e Operador
 *   (isOperadorOrAdmin); Leitores não recebem o popup nem têm consulta
 *   disparada em nenhuma tela.
 * - Abre apenas se houver algum empréstimo não devolvido com data prevista
 *   vencida.
 * - Uma única exibição por login: marca em sessionStorage
 *   (`popup_atrasos_visto:{user.id}:{last_sign_in_at}`) — navegação interna e
 *   recarga de página não reabrem; novo login (chave muda) reapresenta.
 * - Nenhuma escrita no banco; em caso de falha na consulta, o popup
 *   simplesmente não abre.
 */
export function PopupEmprestimosAtrasoGlobal() {
  const { user, isOperadorOrAdmin } = useAuth()
  const [popupAtrasoOpen, setPopupAtrasoOpen] = useState(false)
  const [emprestimosAtrasados, setEmprestimosAtrasados] = useState<EmprestimoDetailed[]>([])

  useEffect(() => {
    if (!user || !isOperadorOrAdmin) return
    const chaveVisto = `popup_atrasos_visto:${user.id}:${user.last_sign_in_at ?? ''}`
    let jaExibido = false
    try {
      jaExibido = sessionStorage.getItem(chaveVisto) === '1'
    } catch {
      jaExibido = false
    }
    if (jaExibido) return
    let cancelled = false
    ;(async () => {
      try {
        const todosAtrasados = await EmprestimosService.getAll('atrasados')
        if (cancelled) return
        // Só livros ainda em poder do leitor (status ATIVO, tolerante a caixa).
        // EXPIRADO (liberado automaticamente) e DEVOLVIDO não entram no popup.
        const atrasados = (todosAtrasados || []).filter(
          (emp) => (emp.status || '').trim().toUpperCase() === 'ATIVO',
        )
        if (atrasados && atrasados.length > 0) {
          setEmprestimosAtrasados(atrasados)
          try {
            sessionStorage.setItem(chaveVisto, '1')
          } catch {
            // Sem sessionStorage o popup pode reaparecer na navegação interna
          }
          setPopupAtrasoOpen(true)
        }
      } catch (e) {
        console.warn('Erro ao carregar empréstimos em atraso para o popup:', e)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user?.id, user?.last_sign_in_at, isOperadorOrAdmin])

  return (
    <PopupEmprestimosAtraso
      open={popupAtrasoOpen}
      onOpenChange={setPopupAtrasoOpen}
      atrasos={emprestimosAtrasados}
    />
  )
}
