import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { supabase } from '@/lib/supabase/client'
import { PopupSuporteLogin } from '@/components/PopupSuporteLogin'

/**
 * Gatilho global do popup "Encontrou um erro ou tem uma sugestão de melhoria?".
 * Montado uma única vez no nível da aplicação (App.tsx, dentro do AuthProvider),
 * abre o popup logo após o login sobre QUALQUER rota em que o usuário estiver —
 * não apenas na página Início.
 *
 * Regras preservadas do gatilho original (antes na Index):
 * - Vale para todos os papéis (Administrador, Operador de Diretoria, Operador
 *   e Leitor): qualquer usuário autenticado recebe o popup.
 * - Não abre para quem marcou "Não apresentar esta mensagem novamente."
 *   (flag persistida em profiles.ocultar_popup_suporte; o Administrador pode
 *   limpar essa escolha em Configurações → Parâmetros Gerais).
 * - Uma única exibição por login: marca em sessionStorage
 *   (`popup_suporte_visto:{user.id}:{last_sign_in_at}`) — navegação interna e
 *   recarga de página não reabrem; novo login (chave muda) reapresenta.
 * - Nenhuma escrita no banco aqui; em caso de falha na consulta, o popup
 *   simplesmente não abre.
 */
export function PopupSuporteGlobal() {
  const { user } = useAuth()
  const [popupSuporteOpen, setPopupSuporteOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    const chaveVisto = `popup_suporte_visto:${user.id}:${user.last_sign_in_at ?? ''}`
    let jaExibido = false
    try {
      jaExibido = sessionStorage.getItem(chaveVisto) === '1'
    } catch {
      jaExibido = false
    }
    if (jaExibido) return
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('ocultar_popup_suporte')
        .eq('id', user.id)
        .maybeSingle()
      if (cancelled) return
      if (!error && data && !data.ocultar_popup_suporte) {
        try {
          sessionStorage.setItem(chaveVisto, '1')
        } catch {
          // Sem sessionStorage o popup pode reaparecer na navegação interna
        }
        setPopupSuporteOpen(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user?.id, user?.last_sign_in_at])

  return <PopupSuporteLogin open={popupSuporteOpen} onOpenChange={setPopupSuporteOpen} />
}
