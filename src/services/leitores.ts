import { supabase } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/supabase/types'
import {
  isRateLimitError,
  getFriendlyAuthErrorMessage,
  RATE_LIMIT_USER_MESSAGE,
} from '@/lib/auth-errors'

export type Leitor = Tables<'leitor'>
export type LeitorInsert = TablesInsert<'leitor'>
export type LeitorUpdate = TablesUpdate<'leitor'>

export interface LeitorWithStats extends Leitor {
  emprestimos_ativos: number
  emprestimos_atrasados: number
  total_emprestimos: number
  cursos_nomes?: string[]
  cursos_ids?: string[]
}

/** Resultado da promoção de um leitor ao papel interno de operador. */
export interface PromocaoLeitorResult {
  success: boolean
  error?: string
  user_id?: string
  novo_papel?: string
}

export const LeitoresService = {
  async getAll(
    searchQuery?: string,
    filterStatus?: 'all' | 'ativos' | 'bloqueados' | 'pendentes',
    filterCursoId?: string,
  ) {
    let query = supabase
      .from('leitor')
      .select(`
        *,
        emprestimo(id_emprestimo, data_devolucao_real, atraso, data_prevista_devolucao, status),
        leitor_curso(id_curso, cursos:id_curso(id, nome))
      `)
      .order('nome_do_leitor', { ascending: true })

    if (filterStatus === 'ativos') {
      query = (query as any).eq('bloqueado', false).neq('status_cadastro', 'pendente')
    } else if (filterStatus === 'bloqueados') {
      query = query.eq('bloqueado', true)
    } else if (filterStatus === 'pendentes') {
      query = (query as any).eq('status_cadastro', 'pendente')
    }

    if (searchQuery && searchQuery.trim()) {
      const rawTerm = searchQuery.trim()
      const q = `%${rawTerm}%`
      const isNum = /^\d+$/.test(rawTerm)
      const numCond = isNum ? `,id_leitor.eq.${parseInt(rawTerm, 10)}` : ''
      query = query.or(
        `nome_do_leitor.ilike.${q},email.ilike.${q},telefone.ilike.${q},telefone_fixo.ilike.${q}${numCond}`,
      )
    }

    const { data, error } = await query
    if (error) throw error

    const now = new Date()
    let formatted: LeitorWithStats[] = (data || []).map((l: any) => {
      const loans = l.emprestimo || []
      const activeLoans = loans.filter((lo: any) => !lo.data_devolucao_real)
      // Atraso de devolução: somente empréstimo ATIVO (livro ainda com o leitor)
      // com data prevista vencida. EXPIRADO (liberado automaticamente) não conta.
      const overdueLoans = activeLoans.filter((lo: any) => {
        const ativo = (lo.status || '').trim().toUpperCase() === 'ATIVO'
        if (!ativo) return false
        if (lo.data_prevista_devolucao) {
          return new Date(lo.data_prevista_devolucao) < now
        }
        return false
      })

      // Extrair múltiplos cursos vinculados
      const rawCursos = l.leitor_curso || []
      const cursosNomes: string[] = []
      const cursosIds: string[] = []

      for (const item of rawCursos) {
        if (item.cursos && item.cursos.nome) {
          cursosNomes.push(item.cursos.nome)
          if (item.cursos.id) cursosIds.push(item.cursos.id)
        }
      }

      // Se não houver vínculos na tabela associativa mas houver o campo legado/direto l.curso
      if (cursosNomes.length === 0 && l.curso) {
        cursosNomes.push(l.curso)
      }

      return {
        id_leitor: l.id_leitor,
        id_auth: l.id_auth,
        nome_do_leitor: l.nome_do_leitor,
        email: l.email,
        telefone: l.telefone,
        telefone_fixo: l.telefone_fixo || null,
        status_cadastro: l.status_cadastro || 'ativo',
        status: l.status || (l.bloqueado ? 'BLOQUEADO' : 'ATIVO'),
        primeiro_acesso_pendente: Boolean(l.primeiro_acesso_pendente),
        senha_redefinida: Boolean(l.senha_redefinida),
        ultimo_envio_email_em: l.ultimo_envio_email_em || null,
        data_cadastro: l.data_cadastro,
        bloqueado: Boolean(l.bloqueado),
        curso: l.curso || null,
        acesso_diretoria: Boolean(l.acesso_diretoria),
        cursos_nomes: cursosNomes,
        cursos_ids: cursosIds,
        foto: l.foto || null,
        created_at: l.created_at,
        emprestimos_ativos: activeLoans.length,
        emprestimos_atrasados: overdueLoans.length,
        total_emprestimos: loans.length,
      }
    })

    // Filtro por curso selecionado (considerando IDs e compatibilidade com nome)
    if (filterCursoId && filterCursoId !== 'all') {
      formatted = formatted.filter((reader) => {
        // 1. Checa se o ID do curso está nos cursos_ids do relacionamento leitor_curso
        if (reader.cursos_ids && reader.cursos_ids.includes(filterCursoId)) {
          return true
        }
        // 2. Fallback caso a filtragem ocorra também pelo identificador legado ou correspondência
        if (
          reader.curso &&
          (reader.curso === filterCursoId || reader.cursos_nomes?.includes(filterCursoId))
        ) {
          return true
        }
        return false
      })
    }

    return formatted
  },

  async getById(id_leitor: number) {
    const { data, error } = await supabase
      .from('leitor')
      .select(`
        *,
        emprestimo(
          *,
          exemplar(*, titulo(*))
        ),
        reserva(
          *,
          titulo(*)
        ),
        leitor_curso(id_curso, cursos:id_curso(id, nome))
      `)
      .eq('id_leitor', id_leitor)
      .single()

    if (error) throw error
    return data
  },

  async checkEmailExists(email: string, excludeIdLeitor?: number): Promise<boolean> {
    const normalized = email.trim().toLowerCase()
    if (!normalized) return false

    // 1. Tentar verificar via RPC abrangente (auth.users, profiles, leitor)
    try {
      const { data: rpcExists, error: rpcError } = await (supabase.rpc as any)(
        'check_email_exists',
        {
          check_email: normalized,
        },
      )
      if (!rpcError && typeof rpcExists === 'boolean') {
        if (rpcExists) {
          // Se estamos excluindo o próprio leitor na edição, checar se o email é do próprio
          if (excludeIdLeitor) {
            const { data: ownData } = await supabase
              .from('leitor')
              .select('id_leitor, email')
              .eq('id_leitor', excludeIdLeitor)
              .maybeSingle()
            if (ownData && ownData.email?.trim().toLowerCase() === normalized) {
              return false
            }
          }
          return true
        }
        return false
      }
    } catch (e) {
      console.warn('Fallback para checagem direta de email:', e)
    }

    // 2. Fallback de verificação em leitor e profiles
    let leitorQuery = supabase.from('leitor').select('id_leitor').ilike('email', normalized)

    if (excludeIdLeitor) {
      leitorQuery = leitorQuery.neq('id_leitor', excludeIdLeitor)
    }

    const { data: leitorData } = await leitorQuery
    if (leitorData && leitorData.length > 0) return true

    const { data: profileData } = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', normalized)

    return (profileData && profileData.length > 0) || false
  },

  async create(leitor: LeitorInsert & { cursos_ids?: string[] }) {
    const { cursos_ids, ...rawLeitor } = leitor as any

    const { data, error } = await supabase
      .from('leitor')
      .insert({
        ...rawLeitor,
        data_cadastro: rawLeitor.data_cadastro || new Date().toISOString().split('T')[0],
        bloqueado: rawLeitor.bloqueado ?? false,
        status_cadastro: rawLeitor.status_cadastro || 'ativo',
      } as any)
      .select()
      .single()

    if (error) throw error

    // Sincronizar cursos_ids informados na inclusão de leitor
    if (data && data.id_leitor && Array.isArray(cursos_ids)) {
      try {
        const { CursosService } = await import('@/services/cursos')
        await CursosService.setCursosForLeitor(data.id_leitor, cursos_ids)
      } catch (cursoErr) {
        console.error('Erro ao salvar cursos do leitor na criação:', cursoErr)
        // Não quebra a criação mas avisa
      }
    }

    return data
  },

  /**
   * Auto-cadastro de leitor com status pendente de validação
   */
  async autoRegister(leitorData: {
    nome_do_leitor: string
    email: string
    telefone?: string | null
    telefone_fixo?: string | null
    foto?: string | null
    curso?: string | null
    cursos_ids?: string[]
  }) {
    const insertPayload: any = {
      nome_do_leitor: leitorData.nome_do_leitor.trim(),
      email: leitorData.email.trim().toLowerCase(),
      telefone: leitorData.telefone || null,
      telefone_fixo: leitorData.telefone_fixo || null,
      foto: leitorData.foto || null,
      curso: leitorData.curso || null,
      status_cadastro: 'pendente',
      bloqueado: false,
      acesso_diretoria: false,
      data_cadastro: new Date().toISOString().split('T')[0],
    }

    const { data, error } = await supabase.from('leitor').insert(insertPayload).select().single()

    if (error) throw error

    // Se foram informados cursos_ids no auto-cadastro, vincular na tabela leitor_curso
    if (
      data &&
      data.id_leitor &&
      Array.isArray(leitorData.cursos_ids) &&
      leitorData.cursos_ids.length > 0
    ) {
      try {
        const { CursosService } = await import('@/services/cursos')
        await CursosService.setCursosForLeitor(data.id_leitor, leitorData.cursos_ids)
      } catch (err) {
        console.warn('Aviso ao vincular cursos no autoRegister:', err)
      }
    } else if (data && data.id_leitor && leitorData.curso) {
      // Se não passou cursos_ids mas passou curso (nome), tentar resolver o id e vincular
      try {
        const { CursosService } = await import('@/services/cursos')
        const all = await CursosService.getAll()
        const match = all.find(
          (c) => c.nome.trim().toLowerCase() === leitorData.curso?.trim().toLowerCase(),
        )
        if (match) {
          await CursosService.setCursosForLeitor(data.id_leitor, [match.id])
        }
      } catch (matchErr) {
        console.warn('Aviso ao resolver ID do curso por nome no autoRegister:', matchErr)
      }
    }

    return data
  },

  /**
   * Verifica o status de cadastro do leitor pelo e-mail
   */
  async findByEmail(email: string): Promise<{ data: Leitor | null; error: any }> {
    const normalized = email.trim().toLowerCase()
    const { data, error } = await supabase
      .from('leitor')
      .select('*')
      .ilike('email', normalized)
      .maybeSingle()
    return { data, error }
  },

  async checkLeitorStatus(email: string): Promise<'ativo' | 'pendente' | 'inexistente'> {
    const normalized = email.trim().toLowerCase()
    if (!normalized) return 'inexistente'

    try {
      const { data, error } = await (supabase.rpc as any)('check_leitor_status', {
        p_email: normalized,
      })
      if (!error && data) {
        return data as 'ativo' | 'pendente' | 'inexistente'
      }
    } catch {
      // fallback
    }

    const { data: row } = await supabase
      .from('leitor')
      .select('status_cadastro')
      .ilike('email', normalized)
      .maybeSingle()

    if (!row) return 'inexistente'
    return ((row as any).status_cadastro || 'ativo') as 'ativo' | 'pendente'
  },

  /**
   * Aprova cadastro pendente: cria conta de auth, marca como ativo e dispara e-mail de primeiro acesso
   */
  async approveReader(
    id_leitor: number,
  ): Promise<{ success: boolean; emailSent: boolean; isRateLimit?: boolean; error?: string }> {
    try {
      // 1. Chamar RPC segura para criar o usuário auth e atualizar leitor
      const { data: rpcData, error: rpcError } = await (supabase.rpc as any)(
        'aprovar_cadastro_leitor',
        { p_id_leitor: id_leitor },
      )

      if (rpcError) {
        throw new Error(rpcError.message || 'Falha ao aprovar cadastro.')
      }

      const leitorEmail = rpcData?.email
      let emailSent = false
      let isRateLimit = false
      let sendError: string | undefined

      // 2. Disparar e-mail de primeiro acesso com link de definição de senha e identidade visual
      if (leitorEmail) {
        const resetRes = await LeitoresService.sendPasswordResetEmail(leitorEmail, {
          nome: rpcData?.nome,
          tipo: 'primeiro_acesso',
        })
        if (resetRes.success) {
          emailSent = true
        } else {
          isRateLimit = !!resetRes.isRateLimit
          sendError = resetRes.error
          console.warn('Aviso: cadastro aprovado mas o envio do e-mail falhou:', resetRes.error)
        }
      }

      return { success: true, emailSent, isRateLimit, error: sendError }
    } catch (err: any) {
      return { success: false, emailSent: false, error: err.message || 'Erro ao aprovar leitor.' }
    }
  },

  /**
   * Recusar/rejeitar e excluir cadastro pendente, removendo também eventuais
   * contas de autenticação vinculadas ou órfãs.
   */
  async rejectReader(id_leitor: number): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Chamar RPC delete_leitor para exclusão atômica e segura (inclui auth se houver)
      const { data: rpcData, error: rpcError } = await (supabase.rpc as any)('delete_leitor', {
        p_id_leitor: id_leitor,
      })

      if (!rpcError) {
        return { success: true }
      }

      console.warn('Fallback delete_leitor RPC:', rpcError)

      // 2. Fallback caso a RPC não esteja disponível
      await supabase.from('leitor_curso').delete().eq('id_leitor', id_leitor)
      const { error } = await supabase.from('leitor').delete().eq('id_leitor', id_leitor)
      if (error) throw error
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message || 'Erro ao recusar cadastro do leitor.' }
    }
  },

  async update(
    id_leitor: number,
    updates: LeitorUpdate & { telefone_fixo?: string | null; cursos_ids?: string[] },
  ) {
    const { cursos_ids, ...rawUpdates } = updates as any

    const { data, error } = await supabase
      .from('leitor')
      .update(rawUpdates)
      .eq('id_leitor', id_leitor)
      .select()
      .single()

    if (error) throw error

    // Sincronizar cursos na tabela leitor_curso se informados
    if (Array.isArray(cursos_ids)) {
      try {
        const { CursosService } = await import('@/services/cursos')
        await CursosService.setCursosForLeitor(id_leitor, cursos_ids)
      } catch (cursoErr) {
        console.error('Erro ao sincronizar cursos do leitor no update:', cursoErr)
        throw cursoErr
      }
    }

    // Sincronizar dados em public.profiles e user_metadata caso exista id_auth ou email vinculado
    try {
      const authId = data.id_auth
      const email = data.email
      const profileUpdates: any = {
        nome: data.nome_do_leitor,
        full_name: data.nome_do_leitor,
        telefone: data.telefone,
        telefone_fixo: (data as any).telefone_fixo || null,
        avatar_url: data.foto,
      }
      if (typeof updates.acesso_diretoria === 'boolean') {
        profileUpdates.acesso_diretoria = updates.acesso_diretoria
      }
      if (updates.curso !== undefined) {
        profileUpdates.curso = updates.curso
      }

      if (authId) {
        // Atualiza perfil no profiles
        await supabase.from('profiles').update(profileUpdates).eq('id', authId)
      } else if (email) {
        await supabase.from('profiles').update(profileUpdates).eq('email', email)
      }
    } catch (syncErr) {
      console.warn('Não foi possível sincronizar profiles:', syncErr)
    }

    return data
  },

  /**
   * Envia e-mail de primeiro acesso / definição de senha para o leitor com identidade visual da Biblioteca da Coligação Espírita Progressista (CEP).
   * Utiliza a Edge Function send_access_email com SMTP próprio e action_link gerado via Admin API,
   * suprimindo e-mails padrão e prevenindo rate-limits desnecessários.
   * Possui fallback resiliente com resetPasswordForEmail caso a função esteja indisponível.
   */
  async sendPasswordResetEmail(
    email: string,
    options?: { nome?: string; tipo?: 'primeiro_acesso' | 'reset_senha' },
  ): Promise<{ success: boolean; isRateLimit?: boolean; error?: string }> {
    const normalized = email.trim().toLowerCase()
    if (!normalized) {
      return { success: false, error: 'E-mail não informado.' }
    }

    const redirectUrl = `${window.location.origin}/redefinir-senha`

    try {
      // 1. Tentar envio personalizado via Edge Function send_access_email
      const { data: funcData, error: funcError } = await supabase.functions.invoke(
        'send_access_email',
        {
          body: {
            email: normalized,
            nome: options?.nome,
            redirectTo: redirectUrl,
            tipo: options?.tipo || 'primeiro_acesso',
          },
        },
      )

      if (!funcError && funcData && (funcData.success || !funcData.error)) {
        // Envio concluído via SMTP institucional
        return { success: true }
      }

      // Se a Edge Function retornou erro específico
      if (funcError || funcData?.error) {
        const errorMsg = funcError?.message || funcData?.error || ''
        const isRate = isRateLimitError(errorMsg)
        console.warn('Aviso no envio customizado via Edge Function:', errorMsg)

        // Se for erro de rate limit do Supabase na geração do link
        if (isRate) {
          return {
            success: false,
            isRateLimit: true,
            error: RATE_LIMIT_USER_MESSAGE,
          }
        }
      }

      // 2. Fallback resiliente: se a Edge Function falhar por conexão ou rede, utilizar o fluxo padrão
      try {
        await (supabase.rpc as any)('marcar_reset_senha_pendente', {
          p_email: normalized,
        })
      } catch (markErr) {
        console.warn('Aviso ao marcar reset pendente via RPC:', markErr)
      }

      const { error: fallbackError } = await supabase.auth.resetPasswordForEmail(normalized, {
        redirectTo: redirectUrl,
      })

      if (fallbackError) {
        const isRate = isRateLimitError(fallbackError)
        const friendlyMsg = getFriendlyAuthErrorMessage(
          fallbackError,
          'Falha ao enviar e-mail de primeiro acesso.',
        )
        return {
          success: false,
          isRateLimit: isRate,
          error: friendlyMsg,
        }
      }

      try {
        await (supabase.rpc as any)('registrar_envio_email_acesso', {
          p_email: normalized,
        })
      } catch (logErr) {
        console.warn('Aviso ao registrar timestamp de envio:', logErr)
      }

      return { success: true }
    } catch (err: any) {
      const isRate = isRateLimitError(err)
      const friendlyMsg = isRate
        ? RATE_LIMIT_USER_MESSAGE
        : err.message || 'Erro inesperado ao solicitar e-mail de primeiro acesso.'
      return {
        success: false,
        isRateLimit: isRate,
        error: friendlyMsg,
      }
    }
  },

  async toggleBlock(id_leitor: number, currentBlocked: boolean) {
    const nextBlocked = !currentBlocked
    const { data, error } = await supabase
      .from('leitor')
      .update({
        bloqueado: nextBlocked,
        status: nextBlocked ? 'BLOQUEADO' : 'ATIVO',
      })
      .eq('id_leitor', id_leitor)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Promove um leitor ao papel interno de operador (ação EXCLUSIVA do administrador).
   * Mantém a mesma conta de acesso Supabase (nunca cria usuário novo), atualiza o papel
   * em profiles/user_metadata e marca o cadastro de leitor como promovido, preservando
   * o histórico de empréstimos. Executada por edge function com validação de admin
   * no servidor; em caso de indisponibilidade, usa a RPC promover_leitor_para_operador.
   */
  async promoverParaOperador(
    id_leitor: number,
    nome_do_leitor?: string,
  ): Promise<PromocaoLeitorResult> {
    try {
      // 1. Caminho principal: edge function com guarda de admin + rate limit + auditoria
      const { data: funcData, error: funcError } = await supabase.functions.invoke(
        'promover_leitor_operador',
        { body: { id_leitor, nome_do_leitor } },
      )

      if (!funcError && funcData?.success) {
        return { success: true, user_id: funcData.user_id, novo_papel: funcData.novo_papel }
      }

      const funcMsg = funcError?.message || funcData?.error || ''
      console.warn('Aviso na promoção via edge function:', funcMsg)

      // 2. Fallback: RPC SECURITY DEFINER com validação de admin no servidor
      const { data: rpcData, error: rpcError } = await (supabase.rpc as any)(
        'promover_leitor_para_operador',
        { p_id_leitor: id_leitor, p_nome_do_leitor: nome_do_leitor ?? null },
      )

      if (rpcError) {
        return {
          success: false,
          error: rpcError.message || funcMsg || 'Erro ao promover o leitor a operador.',
        }
      }

      const result = (rpcData || {}) as PromocaoLeitorResult
      if (!result.success) {
        return { success: false, error: result.error || 'Não foi possível promover o leitor.' }
      }

      return {
        success: true,
        user_id: result.user_id,
        novo_papel: result.novo_papel || 'operador',
      }
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Erro inesperado ao promover o leitor a operador.',
      }
    }
  },

  async delete(id_leitor: number) {
    // 1. Contagem total de empréstimos vinculados ao leitor (ativos + históricos)
    const { count: totalCount, error: countError } = await supabase
      .from('emprestimo')
      .select('id_emprestimo', { count: 'exact', head: true })
      .eq('id_leitor', id_leitor)

    if (countError) throw countError

    if (totalCount !== null && totalCount > 0) {
      // Verificar se há empréstimos ativos pendentes
      const { data: activeLoans, error: activeError } = await supabase
        .from('emprestimo')
        .select('id_emprestimo')
        .eq('id_leitor', id_leitor)
        .is('data_devolucao_real', null)

      if (activeError) throw activeError

      if (activeLoans && activeLoans.length > 0) {
        throw new Error('Não é possível remover leitor com empréstimos ativos pendentes.')
      } else {
        throw new Error(
          'Este leitor possui histórico de empréstimos e não pode ser excluído. Considere bloqueá-lo para impedir novos empréstimos.',
        )
      }
    }

    // 2. Verificar se existem reservas ativas pendentes para este leitor
    const { count: activeReservationsCount, error: activeResError } = await supabase
      .from('reserva')
      .select('id_reserva', { count: 'exact', head: true })
      .eq('id_leitor', id_leitor)
      .eq('status_reserva', 'Ativa')

    if (activeResError) throw activeResError

    if (activeReservationsCount !== null && activeReservationsCount > 0) {
      throw new Error('Não é possível excluir leitor com reserva ativa pendente.')
    }

    // 3. Executar exclusão completa via RPC delete_leitor
    // Essa função exclui registros de leitor_curso, reservas não ativas, leitor E A CONTA DE AUTH associada
    const { data: rpcData, error: rpcError } = await (supabase.rpc as any)('delete_leitor', {
      p_id_leitor: id_leitor,
    })

    if (!rpcError) {
      return rpcData
    }

    console.warn('Aviso delete_leitor RPC falhou, tentando fallback:', rpcError)

    // 4. Fallback se RPC falhar por qualquer motivo
    const { error: deleteResError } = await supabase
      .from('reserva')
      .delete()
      .eq('id_leitor', id_leitor)
      .in('status_reserva', ['Cancelada', 'Atendida'])

    if (deleteResError) throw deleteResError

    await supabase.from('leitor_curso').delete().eq('id_leitor', id_leitor)
    const { error } = await supabase.from('leitor').delete().eq('id_leitor', id_leitor)
    if (error) throw error
  },
}
