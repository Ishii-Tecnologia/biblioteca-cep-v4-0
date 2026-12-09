import { supabase } from '@/lib/supabase/client'

export type PreReservaStatus = 'PENDENTE_VALIDACAO' | 'APROVADO' | 'REJEITADO' | 'CANCELADO'

export interface PreReserva {
  id: number
  leitor_id: number
  livro_id: string
  status: PreReservaStatus
  motivo_rejeicao?: string | null
  operador_id?: string | null
  operador_nome?: string | null
  data_validacao?: string | null
  resultado_fluxo?: string | null
  lida_confirmada?: boolean | null
  lida_em?: string | null
  created_at: string
}

/**
 * Rejeição (ou cancelamento) de pré-reserva que vira mensagem para o leitor.
 * Depois de confirmada a leitura (lida_confirmada = true) a mensagem continua
 * listada no popup, sem nova confirmação, até o leitor excluí-la (DELETE).
 * Cancelamentos pedidos pelo próprio leitor (motivo padrão
 * "Cancelamento do leitor" gravado pela RPC cancelar_pre_reserva) NÃO viram
 * aviso: o leitor já sabe deles.
 */
export interface RejeicaoReserva {
  id: number
  tituloLivro: string
  motivo: string
  dataValidacao: string | null
  lidaConfirmada: boolean
  lidaEm?: string | null
}

export interface PreReservaDetailed extends PreReserva {
  leitor?: {
    id_leitor: number
    nome_do_leitor: string
    email: string
    telefone?: string | null
    status?: string
    bloqueado?: boolean
  }
  livro?: {
    id_titulo: string
    titulo_de_livro: string
    autor: string
    capa_url?: string | null
    categoria?: string | null
    colecao?: string | null
  }
  exemplares_disponiveis?: number
  total_exemplares?: number
  total_fila?: number
}

export const PreReservasService = {
  /**
   * Leitor ou staff cancela pré-reserva pendente
   */
  async cancelar(id: number, motivo?: string): Promise<any> {
    const { data, error } = await (supabase.rpc as any)('cancelar_pre_reserva', {
      p_pre_reserva_id: id,
      p_motivo: motivo || 'Cancelado pelo usuário.',
    })

    if (error) throw error
    return data
  },

  /**
   * Leitor solicita livro -> cria pré-reserva (PENDENTE_VALIDACAO)
   */
  async solicitar(leitorId: number, livroId: string, solicitanteNome = 'Leitor'): Promise<any> {
    const { data, error } = await supabase.rpc('criar_pre_reserva', {
      p_leitor_id: leitorId,
      p_livro_id: livroId,
      p_operador_nome: solicitanteNome,
    })

    if (error) throw error
    return data
  },

  /**
   * Operador valida: APROVAR ou REJEITAR
   */
  async validar(
    id: number,
    acao: 'APROVAR' | 'REJEITAR',
    motivoRejeicao?: string,
    operadorId?: string,
    operadorNome = 'Operador',
  ): Promise<any> {
    const { data, error } = await supabase.rpc('validar_pre_reserva', {
      p_pre_reserva_id: id,
      p_acao: acao,
      p_motivo_rejeicao: motivoRejeicao || null,
      p_operador_id: operadorId || null,
      p_operador_nome: operadorNome,
    })

    if (error) throw error
    return data
  },

  /**
   * Lista pré-reservas com suporte a filtro de status e leitor
   */
  async getAll(
    status?: PreReservaStatus | 'all',
    leitorId?: number,
  ): Promise<PreReservaDetailed[]> {
    let query = supabase.from('pre_reserva').select('*').order('created_at', { ascending: false })

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    if (leitorId) {
      query = query.eq('leitor_id', leitorId)
    }

    const { data: preReservas, error } = await query
    if (error) throw error

    if (!preReservas || preReservas.length === 0) return []

    const leitorIds = Array.from(new Set(preReservas.map((pr: any) => pr.leitor_id)))
    const livroIds = Array.from(new Set(preReservas.map((pr: any) => pr.livro_id)))

    const [{ data: leitores }, { data: livros }, { data: exemplares }, { data: reservas }] =
      await Promise.all([
        supabase
          .from('leitor')
          .select('id_leitor, nome_do_leitor, email, telefone, status, bloqueado')
          .in('id_leitor', leitorIds),
        supabase
          .from('titulo')
          .select('id_titulo, titulo_de_livro, autor, capa_url, categoria, colecao')
          .in('id_titulo', livroIds),
        supabase.from('exemplar').select('id_titulo, status').in('id_titulo', livroIds),
        supabase
          .from('reserva')
          .select('id_titulo, status_reserva, status')
          .in('id_titulo', livroIds),
      ])

    const leitorMap = new Map<number, any>()
    ;(leitores || []).forEach((l: any) => leitorMap.set(l.id_leitor, l))

    const livroMap = new Map<string, any>()
    ;(livros || []).forEach((lv: any) => livroMap.set(lv.id_titulo, lv))

    const totalExemplaresMap = new Map<string, number>()
    const dispExemplaresMap = new Map<string, number>()
    ;(exemplares || []).forEach((ex: any) => {
      totalExemplaresMap.set(ex.id_titulo, (totalExemplaresMap.get(ex.id_titulo) || 0) + 1)
      const st = (ex.status || '').toUpperCase()
      if (st === 'DISPONIVEL' || st === 'DISPONÍVEL') {
        dispExemplaresMap.set(ex.id_titulo, (dispExemplaresMap.get(ex.id_titulo) || 0) + 1)
      }
    })

    const filaCountMap = new Map<string, number>()
    ;(reservas || []).forEach((r: any) => {
      const st = (r.status || '').toUpperCase()
      const stR = r.status_reserva
      if (st === 'NA_FILA' || st === 'NOTIFICADO' || stR === 'Ativa') {
        filaCountMap.set(r.id_titulo, (filaCountMap.get(r.id_titulo) || 0) + 1)
      }
    })

    return preReservas.map((pr: any) => ({
      ...pr,
      leitor: leitorMap.get(pr.leitor_id),
      livro: livroMap.get(pr.livro_id),
      exemplares_disponiveis: dispExemplaresMap.get(pr.livro_id) || 0,
      total_exemplares: totalExemplaresMap.get(pr.livro_id) || 0,
      total_fila: filaCountMap.get(pr.livro_id) || 0,
    }))
  },

  /**
   * Rejeições não excluídas pelo leitor logado (sino de aviso + popup),
   * lidas ou não: a mensagem confirmada continua acessível e apagável
   * (lidaConfirmada indica se já foi lida). A RLS de pre_reserva garante
   * que o leitor vê somente as próprias linhas; a chamada é filtrada também
   * por leitor_id quando conhecido, por reforço.
   */
  async getRejeicoesNaoLidas(leitorId?: number): Promise<RejeicaoReserva[]> {
    try {
      let query = supabase
        .from('pre_reserva')
        .select(
          'id, livro_id, motivo_rejeicao, data_validacao, lida_confirmada, lida_em, titulo:titulo!pre_reserva_livro_id_fkey(titulo_de_livro)',
        )
        .eq('status', 'REJEITADO')
        .neq('motivo_rejeicao', 'Cancelamento do leitor')
        .order('data_validacao', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })

      if (leitorId) {
        query = query.eq('leitor_id', leitorId)
      }

      const { data, error } = await query
      if (error) {
        console.warn('Erro ao consultar rejeições de pré-reserva do leitor:', error)
        return []
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        tituloLivro: row.titulo?.titulo_de_livro || row.livro_id,
        motivo: row.motivo_rejeicao || 'Rejeitado pelo operador.',
        dataValidacao: row.data_validacao || null,
        lidaConfirmada: row.lida_confirmada === true,
        lidaEm: row.lida_em || null,
      }))
    } catch (e) {
      console.warn('Erro ao consultar rejeições de pré-reserva do leitor:', e)
      return []
    }
  },

  /**
   * Conta rejeições ainda não lidas (badge do sino).
   */
  async countRejeicoesNaoLidas(leitorId?: number): Promise<number> {
    try {
      let query = supabase
        .from('pre_reserva')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'REJEITADO')
        .eq('lida_confirmada', false)
        .neq('motivo_rejeicao', 'Cancelamento do leitor')

      if (leitorId) {
        query = query.eq('leitor_id', leitorId)
      }

      const { count, error } = await query
      if (error) return 0
      return count || 0
    } catch {
      return 0
    }
  },

  /**
   * Leitor confirma a leitura da mensagem de rejeição (persistido no banco:
   * lida_confirmada + lida_em). RLS: só a própria linha do leitor.
   */
  async confirmarLeitura(ids: number[]): Promise<boolean> {
    if (!ids.length) return true
    const { error } = await supabase
      .from('pre_reserva')
      .update({ lida_confirmada: true, lida_em: new Date().toISOString() })
      .in('id', ids)
      .eq('lida_confirmada', false)

    if (error) {
      console.error('Erro ao confirmar leitura da rejeição:', error)
      return false
    }
    return true
  },

  /**
   * Leitor exclui definitivamente a mensagem de rejeição (apaga a linha da
   * pre_reserva). RLS "Leitor exclui suas pré-reservas": só a própria linha
   * do leitor (leitor.id_auth = auth.uid()); staff também pode.
   */
  async excluirMensagem(id: number): Promise<boolean> {
    const { error, count } = await supabase
      .from('pre_reserva')
      .delete({ count: 'exact' })
      .eq('id', id)

    if (error) {
      console.error('Erro ao excluir mensagem de rejeição:', error)
      return false
    }
    // RLS pode esconder a linha: count 0 significa que nada foi apagado
    return (count ?? 0) > 0
  },

  /**
   * Conta pré-reservas pendentes de validação (geral ou por leitor)
   */
  async countPendentes(leitorId?: number): Promise<number> {
    let query = supabase
      .from('pre_reserva')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PENDENTE_VALIDACAO')

    if (leitorId) {
      query = query.eq('leitor_id', leitorId)
    }

    const { count, error } = await query

    if (error) return 0
    return count || 0
  },
}
