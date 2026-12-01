import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { SuporteService, SUPORTE_ASSUNTOS } from '@/services/suporte'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { LifeBuoy, Loader2, Send, User } from 'lucide-react'

interface SuporteMelhoriasModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SuporteMelhoriasModal({ open, onOpenChange }: SuporteMelhoriasModalProps) {
  const { profile, user } = useAuth()
  const { toast } = useToast()

  const [assunto, setAssunto] = useState<string>('')
  const [descricao, setDescricao] = useState('')
  const [salvando, setSalvando] = useState(false)

  const nomeUsuario = profile?.nome || profile?.full_name || user?.email || 'Usuário'

  function resetForm() {
    setAssunto('')
    setDescricao('')
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen && !salvando) resetForm()
    onOpenChange(nextOpen)
  }

  async function handleRegistrar(e: React.FormEvent) {
    e.preventDefault()

    const assuntoTrim = assunto.trim()
    const descricaoTrim = descricao.trim()

    if (!assuntoTrim) {
      toast({
        title: 'Assunto obrigatório',
        description: 'Selecione o assunto da ocorrência antes de registrar.',
        variant: 'destructive',
      })
      return
    }

    if (!descricaoTrim) {
      toast({
        title: 'Descrição obrigatória',
        description: 'Escreva a descrição do assunto antes de registrar.',
        variant: 'destructive',
      })
      return
    }

    try {
      setSalvando(true)
      await SuporteService.registrar(assuntoTrim, descricaoTrim)

      toast({
        title: 'Ocorrência registrada!',
        description: 'Sua mensagem foi enviada ao administrador para posterior análise. Obrigado!',
      })

      resetForm()
      onOpenChange(false)
    } catch (err: unknown) {
      toast({
        title: 'Erro ao registrar ocorrência',
        description:
          err instanceof Error && err.message ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
            <LifeBuoy className="w-5 h-5 text-emerald-600" />
            Suporte e Melhorias
          </DialogTitle>
          <DialogDescription>
            Reporte sua sugestão, erro ou dúvida ao administrador do sistema. A ocorrência fica
            registrada para posterior análise.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleRegistrar} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="suporte-usuario" className="text-sm font-medium">
              Usuário logado
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                id="suporte-usuario"
                value={nomeUsuario}
                readOnly
                disabled
                className="pl-9 bg-muted text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="suporte-assunto">
              Assunto <span aria-hidden="true">*</span>
            </Label>
            <Select value={assunto} onValueChange={setAssunto} required>
              <SelectTrigger id="suporte-assunto" aria-required="true" className="w-full">
                <SelectValue placeholder="Selecione o assunto" />
              </SelectTrigger>
              <SelectContent>
                {SUPORTE_ASSUNTOS.map((opcao) => (
                  <SelectItem key={opcao} value={opcao}>
                    {opcao}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="suporte-descricao">
              Descrição <span aria-hidden="true">*</span>
            </Label>
            <Textarea
              id="suporte-descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva aqui a ocorrência, sugestão ou dúvida..."
              rows={5}
              required
              aria-required="true"
              className="resize-y min-h-[110px]"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando} className="min-w-[120px]">
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" aria-hidden="true" />
                  Registrando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-1" aria-hidden="true" />
                  Registrar
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
