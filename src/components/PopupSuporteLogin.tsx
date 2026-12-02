import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import suporteIcone from '@/assets/suporteicone-97c7c.jpg'

/**
 * Popup exibido automaticamente uma vez por login, ao chegar à página inicial.
 * Recria visualmente (HTML/CSS) o card de referência: fundo azul bem claro,
 * card branco arredondado com sombra suave, imagem do balão de fala com lápis
 * (anexo do usuário) à esquerda do texto, divider e rodapé com ícone de documento.
 *
 * O checkbox "Não apresentar esta mensagem novamente." persiste por usuário na
 * coluna profiles.ocultar_popup_suporte (RLS: cada usuário grava só a própria linha).
 */

interface PopupSuporteLoginProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PopupSuporteLogin({ open, onOpenChange }: PopupSuporteLoginProps) {
  const { toast } = useToast()
  const [naoMostrarNovamente, setNaoMostrarNovamente] = useState(false)
  const [salvando, setSalvando] = useState(false)

  // Persiste a preferência do usuário (se marcada) quando o popup fecha.
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && naoMostrarNovamente && !salvando) {
      setSalvando(true)
      ;(async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          const { error } = await supabase
            .from('profiles')
            .update({ ocultar_popup_suporte: true })
            .eq('id', user.id)
          if (error) {
            console.error('Falha ao salvar preferência do popup:', error)
            toast({
              title: 'Preferência não salva',
              description:
                'Não foi possível registrar a preferência. A mensagem poderá aparecer no próximo login.',
              variant: 'destructive',
            })
          }
        }
        setSalvando(false)
      })()
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-[600px] w-[calc(100%-2rem)] rounded-2xl border-0 bg-white p-0 shadow-xl overflow-hidden focus:outline-none"
        onEscapeKeyDown={(e) => {
          // Garante fechamento por ESC mesmo durante o salvamento da preferência
          e.preventDefault()
          handleOpenChange(false)
        }}
        aria-describedby={undefined}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Aviso sobre suporte e melhorias</DialogTitle>
          <DialogDescription>
            Orientação sobre onde registrar erros ou sugestões de melhoria.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={() => handleOpenChange(false)}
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

        {/* Corpo do card recriado */}
        <div className="rounded-2xl bg-gradient-to-br from-sky-100/70 via-blue-50 to-sky-100/40 p-4 sm:p-6">
          <div className="rounded-xl bg-white shadow-md ring-1 ring-slate-100 px-5 py-6 sm:px-8 sm:py-8">
            {/* Cabeçalho: imagem do balão com lápis (à esquerda) + textos (à direita) */}
            <div className="flex items-start gap-4 sm:gap-5">
              {/* Balão de fala azul com lápis (imagem enviada pelo usuário) */}
              <img
                src={suporteIcone}
                alt=""
                width={96}
                height={96}
                className="shrink-0 mt-1 h-16 w-16 sm:h-24 sm:w-24 object-contain"
              />

              <div className="min-w-0">
                <h2 className="text-[20px] font-bold leading-snug tracking-tight text-[#123B70]">
                  Encontrou um erro ou tem uma sugestão de melhoria?
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  Faça seu registro no final da página &quot;Inicio&quot; do menu principal.
                </p>
              </div>
            </div>

            {/* Linha divisória */}
            <div className="my-5 sm:my-6 border-t border-slate-200" />

            {/* Rodapé: ícone de documento + texto em cinza */}
            <div className="flex items-start gap-4">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0 mt-0.5"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="16" y2="17" />
              </svg>
              <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
                Operadores também acessam pelo fim do manual, em &quot;Suporte e Melhorias&quot;.
              </p>
            </div>
          </div>
        </div>

        {/* Checkbox + botão de fechar */}
        <div className="border-t border-slate-100 bg-white px-4 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <label
            htmlFor="nao-mostrar-popup"
            className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none"
          >
            <Checkbox
              id="nao-mostrar-popup"
              checked={naoMostrarNovamente}
              onCheckedChange={(v) => setNaoMostrarNovamente(v === true)}
              disabled={salvando}
            />
            Não apresentar esta mensagem novamente.
          </label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="text-xs font-semibold"
            onClick={() => handleOpenChange(false)}
            disabled={salvando}
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
