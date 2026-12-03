import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { SuporteService, SuporteMensagem } from '@/services/suporte'
import { Loader2 } from 'lucide-react'

export interface SuporteSolucaoModalProps {
  /** Ocorrência em análise; o modal fica aberto enquanto houver uma. */
  mensagem: SuporteMensagem | null
  onClose: () => void
  onSalvo: (id: string, solucao: string) => void
}

export function SuporteSolucaoModal({ mensagem, onClose, onSalvo }: SuporteSolucaoModalProps) {
  const { toast } = useToast()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const mensagemId = mensagem?.id ?? null
  const solucaoAtual = mensagem?.solucao_aplicada ?? ''

  useEffect(() => {
    setTexto(solucaoAtual)
    setErro(null)
  }, [mensagemId, solucaoAtual])

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!mensagem || salvando) return

    const solucao = texto.trim()
    if (solucao === '') {
      setErro('Informe a solução aplicada antes de salvar.')
      return
    }

    try {
      setSalvando(true)
      await SuporteService.atualizarSolucao(mensagem.id, solucao)
      onSalvo(mensagem.id, solucao)
    } catch (err: unknown) {
      toast({
        title: 'Erro ao salvar a solução',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={mensagem !== null}
      onOpenChange={(aberto) => {
        if (!aberto && !salvando) onClose()
      }}
    >
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={salvar} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Marcar como analisado</DialogTitle>
            <DialogDescription>
              Registre a solução aplicada para a ocorrência de {mensagem?.nome_usuario ?? ''} (
              {mensagem?.assunto ?? ''}). Ao salvar, a ocorrência fica como analisada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="suporte-solucao-texto">Solução aplicada</Label>
            <Textarea
              id="suporte-solucao-texto"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value)
                if (erro) setErro(null)
              }}
              rows={6}
              autoComplete="off"
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? 'suporte-solucao-erro' : undefined}
              placeholder="Descreva a solução aplicada..."
              className="text-sm"
            />
            {erro && (
              <p id="suporte-solucao-erro" role="alert" className="text-xs text-rose-600">
                {erro}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" className="text-xs" disabled={salvando}>
              {salvando && (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
              )}
              Salvar e marcar como analisado
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
