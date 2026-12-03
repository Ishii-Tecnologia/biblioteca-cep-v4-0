import { supabase } from '@/lib/supabase/client'

export type SuporteStatus = 'pendente' | 'analisado'

export const SUPORTE_ASSUNTOS = [
  'Sugestão de melhoria',
  'Melhorias',
  'Erro/Falha',
  'Dúvida',
  'Outro',
] as const

export type SuporteAssunto = (typeof SUPORTE_ASSUNTOS)[number]

export interface SuporteMensagem {
  id: string
  id_usuario: string
  nome_usuario: string
  assunto: string
  descricao: string
  status: SuporteStatus
  criado_em: string
  analisado_em?: string | null
  solucao_aplicada?: string | null
}

export const SuporteService = {
  /** Registra uma ocorrência de suporte em nome do usuário logado. */
  async registrar(assunto: string, descricao: string): Promise<void> {
    const { error } = await supabase.rpc('app_registrar_suporte', {
      p_assunto: assunto,
      p_descricao: descricao,
    })

    if (error) throw error
  },

  /** Lista ocorrências (acesso restrito a administradores, via RLS). */
  async listar(filtro?: string, status?: SuporteStatus): Promise<SuporteMensagem[]> {
    let query = supabase
      .from('suporte_mensagens')
      .select('*')
      .order('criado_em', { ascending: false })
      .limit(300)

    if (status) {
      query = query.eq('status', status)
    }

    if (filtro && filtro.trim() !== '') {
      const termo = filtro.trim()
      query = query.or(
        `nome_usuario.ilike.%${termo}%,assunto.ilike.%${termo}%,descricao.ilike.%${termo}%`,
      )
    }

    const { data, error } = await query
    if (error) throw error
    return (data as SuporteMensagem[]) || []
  },

  /** Marca uma ocorrência como analisada (ou volta para pendente). */
  async marcarStatus(id: string, status: SuporteStatus): Promise<void> {
    const { error } = await supabase.from('suporte_mensagens').update({ status }).eq('id', id)

    if (error) throw error
  },

  /**
   * Registra a solução aplicada na ocorrência e a marca como analisada.
   * Somente Administrador (validado pela RPC + RLS); grava log no histórico.
   */
  async atualizarSolucao(id: string, solucao: string): Promise<void> {
    const { error } = await supabase.rpc('app_atualizar_suporte', {
      p_id: id,
      p_solucao: solucao,
    })

    if (error) throw error
  },

  /**
   * Exclui a ocorrência de forma definitiva (remove a linha de suporte_mensagens).
   * Somente Administrador (validado pela RPC security definer); grava log no histórico.
   */
  async excluir(id: string): Promise<void> {
    const { error } = await supabase.rpc('app_excluir_suporte', { p_id: id })

    if (error) throw error
  },
}
