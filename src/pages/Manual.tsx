import React, { useState, useEffect, useMemo } from 'react'
import { SuporteMelhoriasModal } from '@/components/SuporteMelhoriasModal'
import { LifeBuoy } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import {
  BookOpen,
  Users,
  Repeat,
  BookmarkCheck,
  Settings,
  Shield,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
  GraduationCap,
  Mail,
  KeyRound,
  FileSpreadsheet,
  Clock,
  ArrowRight,
  BookMarked,
  Briefcase,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Layers,
  Sparkles,
  UserCheck,
  Building2,
  History,
  Lock,
  Unlock,
  Trash2,
  UserPlus,
  Send,
  Eye,
  Printer,
  ImageOff,
  FileCode,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Link } from 'react-router-dom'
import { ManualResponseTemplate } from '@/components/ManualResponseTemplate'
import { getHorarioAtendimento } from '@/services/parametros'

interface StepItem {
  number: number
  title: string
  detail: string
  tip?: string
}

interface ExampleBox {
  title: string
  context: string
  action: string
  result: string
  type?: 'success' | 'warning' | 'info' | 'error'
}

interface ManualTopic {
  id: string
  title: string
  shortTitle: string
  profile: 'operador' | 'leitor'
  category: string
  icon: React.ElementType
  summary: string
  prerequisites?: string[]
  steps: StepItem[]
  systemMessages?: { text: string; meaning: string }[]
  example?: ExampleBox
  rules?: string[]
  screenUrl?: string
  screenButtonText?: string
  responseTemplate?: string
}

export default function Manual() {
  const { isOperadorOrAdmin, isAdmin, profile } = useAuth()

  // Perfil padrão: operador (o acesso já é restrito a operadores/admin na rota e navegação)
  const [activeTab, setActiveTab] = useState<'operador' | 'leitor'>('operador')
  const [searchFilter, setSearchFilter] = useState('')
  const [activeSectionId, setActiveSectionId] = useState<string>('op-leitores')
  const [mobileTocOpen, setMobileTocOpen] = useState(false)
  const [suporteOpen, setSuporteOpen] = useState(false)
  const [horarioAtendimento, setHorarioAtendimento] = useState('')

  useEffect(() => {
    getHorarioAtendimento()
      .then(setHorarioAtendimento)
      .catch(() => setHorarioAtendimento(''))
  }, [])

  // Lista de tópicos operacionais
  const operatorTopics: ManualTopic[] = [
    {
      id: 'op-dashboard-privacidade',
      shortTitle: 'Tela Inicial e Privacidade',
      title: 'Tela Inicial (Dashboard): Métricas, Privacidade e Visão Pública',
      profile: 'operador',
      category: 'Administração e Sistema',
      icon: Eye,
      screenUrl: '/',
      screenButtonText: 'Ver Tela Inicial',
      summary:
        'Como funciona o painel de controle na página inicial: separação entre métricas públicas abertas a qualquer visitante e indicadores confidenciais reservados aos papéis internos.',
      prerequisites: [
        'Acesso público: visualização do acervo institucional, pesquisa rápida e títulos disponíveis.',
        'Acesso restrito: login com perfil interno (Administrador, Operador de Diretoria ou Operador) para visualizar estatísticas operacionais de leitores e circulação.',
      ],
      steps: [
        {
          number: 1,
          title: 'Visão Pública do Visitante Anônimo e do Leitor Comum',
          detail:
            'Ao acessar a raiz do sistema (/) sem autenticação de operador ou logado como leitor comum, a página inicial exibe apenas as informações institucionais abertas: banner de boas-vindas, cards das coleções públicas, barra de busca rápida no acervo, destaques recentes do catálogo e os dois cards de métricas gerais: "Títulos no Acervo" e "Disponíveis para Empréstimo".',
          tip: 'Visitantes anônimos e leitores nunca têm acesso à contagem total de usuários nem a dados de empréstimos em andamento na tela inicial.',
        },
        {
          number: 2,
          title: 'Proteção de Privacidade: Ocultação de Empréstimos e Leitores',
          detail:
            'Os cards "Empréstimos Ativos" (com contagem de atrasos), "Leitores Cadastrados" e o subtítulo informativo de "reserva(s) aguardando liberação" são omitidos por completo para quem não possui papel interno. Nenhuma consulta a essas métricas confidenciais é disparada no banco para visitantes deslogados.',
        },
        {
          number: 3,
          title: 'Visão Operacional Completa após Login Interno',
          detail:
            'Quando um Administrador, Operador de Diretoria ou Operador entra no sistema, o grid da tela inicial expande automaticamente para 4 cards, exibindo os dados operacionais em tempo real: Empréstimos Ativos (com alerta de atrasos), Leitores Cadastrados (com total de reservas aguardando liberação), além dos botões de ação rápida "Novo Empréstimo" e "Cadastrar Livro".',
        },
        {
          number: 4,
          title: 'Contadores do Cabeçalho Superior',
          detail:
            'Seguindo a mesma política rígida de privacidade, os badges numéricos do cabeçalho institucional (empréstimos ativos, reservas pendentes e alertas de atraso) não são consultados nem exibidos para visitantes deslogados, sendo carregados unicamente para usuários autenticados com papel interno.',
        },
      ],
      rules: [
        'Visitante anônimo e perfil Leitor veem apenas: Títulos no Acervo, Disponíveis para Empréstimo, busca e destaques.',
        'Cards de Empréstimos Ativos, atrasos, Leitores Cadastrados e reservas pendentes exigem papel interno (admin, operador ou operador_diretoria).',
        'Contadores de badge do menu de navegação superior só são carregados com usuário autenticado com papel interno.',
        'Membros com papel de Diretoria autenticados também visualizam o card exclusivo e estatísticas da Biblioteca Rino Curti.',
      ],
      example: {
        title: 'Exemplo: Visitante no celular vs Operador no balcão',
        context:
          'Um frequentador abre o link da biblioteca no celular durante a palestra dominical. Em paralelo, o voluntário abre o sistema no balcão.',
        action:
          'O frequentador acessa "/" sem login. O operador acessa "/" após autenticar seu e-mail e senha de operador.',
        result:
          'O frequentador visualiza 2 cards de métricas (títulos e disponibilidade) e pesquisa o acervo livremente sem ver dados da comunidade. O operador visualiza os 4 cards completos com empréstimos ativos, atrasos, leitores cadastrados e botões de atendimento imediato.',
        type: 'success',
      },
    },
    {
      id: 'op-leitores-cadastro',
      shortTitle: 'Cadastrar Leitor',
      title: 'Gestão de Leitores: Novo Cadastro Completo',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: UserPlus,
      screenUrl: '/leitores',
      screenButtonText: 'Abrir Gestão de Leitores',
      summary:
        'Como registrar um novo leitor presencialmente ou por demanda da secretaria, preenchendo dados pessoais, cursos na CEP e senha inicial.',
      prerequisites: [
        'Estar logado com perfil de Operador ou Administrador.',
        'Ter o e-mail válido do leitor (não pode ser domínio descartável nem duplicado).',
      ],
      steps: [
        {
          number: 1,
          title: 'Acessar o menu Leitores',
          detail: 'No menu principal superior (ou drawer lateral), clique em "Leitores".',
        },
        {
          number: 2,
          title: 'Acionar o botão de cadastro',
          detail: 'No canto superior direito da página, clique no botão "Cadastrar Novo Leitor".',
        },
        {
          number: 3,
          title: 'Preencher os Dados Pessoais (Coluna Única)',
          detail:
            'Preencha o Nome Completo (obrigatório, mín. 3 letras), E-mail de contato e o Telefone Celular com DDD (máscara automática: (99) 99999-9999). Se houver, informe também o Telefone Fixo.',
          tip: 'A janela abre em coluna única para facilitar a leitura e a conferência das informações.',
        },
        {
          number: 4,
          title: 'Vincular o(s) Curso(s) Frequentado(s) na CEP',
          detail:
            'No campo "Curso(s) que está frequentando na CEP", selecione os cursos dos quais o leitor participa (ex: Centro de Estudos, Curso Básico de Espiritismo, Educação Evangélica, Educação Mediúnica, Divulgador e Expositor) e clique em "Adicionar Curso". É possível vincular múltiplos cursos.',
        },
        {
          number: 5,
          title: 'Definir Senha Inicial e Permissão de Diretoria',
          detail:
            'Informe a senha provisória de primeiro acesso (mínimo 8 caracteres). Se o leitor for membro da Diretoria Executiva da CEP ou frequentador do Centro de Estudos da CEP, marque a caixa "Permitir empréstimos da Coleção Diretoria (Biblioteca Rino Curti)".',
        },
        {
          number: 6,
          title: 'Salvar e Concluir',
          detail:
            'Clique no botão "Cadastrar Leitor". O sistema criará o registro ativo imediatamente e enviará o e-mail de boas-vindas/primeiro acesso com a identidade da CEP.',
        },
      ],
      rules: [
        'O e-mail deve ser único na base; domínios descartáveis (ex: @tempmail, @guerrillamail) são rejeitados automaticamente.',
        'Ao salvar, o leitor já fica ativo e pode realizar empréstimos de imediato.',
      ],
      example: {
        title: 'Exemplo: Cadastro de Aluno do Centro de Estudos',
        context:
          'O leitor Carlos Eduardo deseja retirar livros do acervo e frequenta o curso de Terça-feira.',
        action:
          'O operador preenche Nome: Carlos Eduardo, Celular: (11) 98765-4321, E-mail: carlos.edu@gmail.com, seleciona o curso "Centro de Estudos" e clica em Cadastrar Leitor.',
        result:
          'O leitor é criado com ID gerado (ex: #42). Um e-mail com link de primeiro acesso é enviado para carlos.edu@gmail.com com validade de 1 hora.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'Leitor cadastrado com sucesso!',
          meaning: 'Conta criada e e-mail de boas-vindas disparado.',
        },
        {
          text: 'O e-mail informado já está cadastrado para outro leitor.',
          meaning: 'Já existe um cadastro com este mesmo e-mail na base.',
        },
      ],
    },
    {
      id: 'op-leitores-validacao',
      shortTitle: 'Aprovar Autocadastros',
      title: 'Aprovação de Cadastros "Pendentes de Validação"',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: CheckCircle2,
      screenUrl: '/leitores',
      screenButtonText: 'Ver Leitores Pendentes',
      summary:
        'Como o operador revisa, aprova ou recusa as solicitações de cadastro feitas pelos próprios leitores na tela inicial/login.',
      prerequisites: [
        'Existirem cadastros submetidos pelos leitores com status "Pendente de Validação".',
      ],
      steps: [
        {
          number: 1,
          title: 'Localizar a lista de pendentes',
          detail:
            'Na página "Leitores", use o botão de filtro "Pendentes de Validação" (selo em destaque âmbar).',
        },
        {
          number: 2,
          title: 'Revisar os dados do leitor',
          detail:
            'Observe o nome, foto enviada, e-mail institucional/pessoal e os cursos informados pelo interessado.',
        },
        {
          number: 3,
          title: 'Aprovar o cadastro',
          detail:
            'Clique no botão verde "Aprovar" no card do leitor. Confirme clicando em "Aprovar".',
        },
        {
          number: 4,
          title: 'Disparo do Link de Primeiro Acesso',
          detail:
            'O sistema ativa o cadastro do leitor e dispara automaticamente um e-mail com o link de definição de senha com remetente institucional "Biblioteca da Coligação Espírita Progressista (CEP)".',
          tip: 'O link enviado para o leitor expira em 1 hora.',
        },
        {
          number: 5,
          title: 'Recusar cadastro (se aplicável)',
          detail:
            'Se a solicitação for spam, inconsistente ou indevida, clique em "Recusar" e confirme a remoção. O registro temporário é excluído e o e-mail volta a ficar disponível.',
        },
      ],
      rules: [
        'Se o link de primeiro acesso já foi enviado há pouco tempo para este e-mail, o leitor é ativado normalmente, mas o sistema espera alguns minutos antes de permitir o envio de um novo e-mail — isso evita que o servidor de e-mail entenda como spam e bloqueie os envios.',
        'Após aprovação, o leitor migra de status "Pendente" para "Ativo".',
      ],
      example: {
        title: 'Exemplo: Leitora que se autocadastrou pelo celular',
        context:
          'Maria Souza solicitou cadastro na tela de login. O card dela exibe a etiqueta "Pendente de Validação".',
        action: 'O operador clica no botão "Aprovar" no card de Maria Souza e confirma.',
        result:
          'Maria recebe no e-mail dela o link institucional "Biblioteca da Coligação Espírita Progressista (CEP) — Defina sua Senha". Ela clica, define sua senha e acessa o acervo.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'Cadastro aprovado com sucesso!',
          meaning: 'Leitor ativado e e-mail de primeiro acesso despachado.',
        },
        {
          text: 'Você já enviou um e-mail para este leitor recentemente. Aguarde alguns minutos antes de reenviar.',
          meaning: 'Proteção contra spam de disparo ativo (cooldown).',
        },
      ],
    },
    {
      id: 'op-leitores-reenvio',
      shortTitle: 'Reenviar Link de Acesso',
      title: 'Reenvio de Link de Primeiro Acesso com Cooldown',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: Send,
      screenUrl: '/leitores',
      screenButtonText: 'Ir para Leitores',
      summary:
        'Como reenviar o link de ativação caso o leitor tenha deixado a hora limite expirar ou não tenha recebido.',
      steps: [
        {
          number: 1,
          title: 'Localizar o leitor com Busca em Tempo Real',
          detail:
            'Utilize o campo amplo de busca por nome, e-mail, telefone ou código (ID). O filtro é aplicado automaticamente em tempo real enquanto você digita (com debounce de 300 ms) e os termos correspondentes são destacados em amarelo na listagem. O botão "X" interno permite limpar a pesquisa instantaneamente.',
        },
        {
          number: 2,
          title: 'Verificar status do botão de reenvio',
          detail:
            'No corpo do card do leitor, logo abaixo de "empréstimo(s) ativo(s)", clique no botão "Reenviar Link de Acesso".',
          tip: 'Se o botão tiver sido clicado há menos de 60 segundos, ele exibirá um cronômetro regressivo: "Reenviar (45s)". O botão fica travado até o término.',
        },
        {
          number: 3,
          title: 'Notificar o leitor',
          detail:
            'Oriente o leitor a verificar a caixa de entrada, inclusive a pasta de lixo eletrônico/spam. O e-mail chega com o título de definição de senha da Biblioteca CEP e expira em 1 hora.',
        },
      ],
      rules: [
        'O link expira impreterivelmente em 1 hora por segurança de credenciais.',
        'O remetente exibe o nome institucional "Biblioteca da Coligação Espírita Progressista (CEP)".',
      ],
      example: {
        title: 'Exemplo: Leitor não encontrou o e-mail na hora',
        context:
          'O leitor João avisa no balcão que o e-mail não chegou ou que o link de ontem diz "expirado".',
        action: 'O operador localiza o card de João e clica em "Reenviar Link".',
        result:
          'Um novo token de 1 hora é gerado e o botão passa a exibir "Reenviar (60s)" em contagem regressiva.',
        type: 'info',
      },
    },
    {
      id: 'op-leitores-bloqueio-exclusao',
      shortTitle: 'Bloquear e Excluir Leitor',
      title: 'Bloqueio de Retirada e Exclusão Segura de Leitor',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: Lock,
      screenUrl: '/leitores',
      screenButtonText: 'Gerenciar Leitores',
      summary:
        'Regras e procedimentos para suspender temporariamente novos empréstimos ou remover definitivamente o cadastro de um leitor.',
      steps: [
        {
          number: 1,
          title: 'Bloquear / Desbloquear Leitor',
          detail:
            'Clique no botão "Bloquear" no card do leitor. Enquanto bloqueado, ele NÃO poderá realizar novos empréstimos nem retirar reservas contempladas.',
        },
        {
          number: 2,
          title: 'Desbloquear Leitor',
          detail:
            'Quando a situação for regularizada, clique em "Desbloquear" para restituir imediatamente a capacidade de retirada.',
        },
        {
          number: 3,
          title: 'Excluir Leitor (Somente Administrador)',
          detail:
            'Clique no ícone de lixeira (Trash) no canto inferior direito do card do leitor e confirme a exclusão.',
        },
      ],
      rules: [
        'O sistema BLOQUEIA a exclusão se houver empréstimo em aberto ou reserva ativa pendente. Primeiro é obrigatório devolver os livros ou cancelar as reservas.',
        'Se o impedimento for apenas o volume de registros antigos (empréstimos já devolvidos), o Administrador pode usar a limpeza do histórico no modal "Histórico de Empréstimos" da ficha — ver o tópico "Limpar Histórico do Leitor" — para liberar a exclusão do leitor.',
        'Ao excluir um leitor, o e-mail dele é totalmente desvinculado e liberado para novo uso futuro.',
      ],
      systemMessages: [
        {
          text: 'Não é possível excluir leitor com empréstimos ativos em andamento.',
          meaning: 'O leitor possui livros em sua posse que precisam ser devolvidos antes.',
        },
        {
          text: 'Não é possível excluir leitor com reserva ativa pendente.',
          meaning: 'Cancele a reserva na tela de Reservas antes de excluir o cadastro.',
        },
      ],
      example: {
        title: 'Exemplo: Tentativa de exclusão de leitor com livro emprestado',
        context:
          'Operador tenta excluir o leitor Paulo, que está com o livro "Nosso Lar" emprestado.',
        action:
          'Ao clicar no botão de excluir, o sistema exibe alerta vermelho impedindo a operação.',
        result: 'O leitor é mantido na base com integridade referencial protegida.',
        type: 'warning',
      },
    },
    {
      id: 'op-leitores-limpeza-historico',
      shortTitle: 'Limpar Histórico do Leitor',
      title: 'Limpeza do Histórico de Empréstimos do Leitor (Exclusiva do Administrador)',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: Trash2,
      screenUrl: '/leitores',
      screenButtonText: 'Abrir Leitores',
      summary:
        'Como o Administrador apaga o histórico de empréstimos já devolvidos de um leitor, pelo próprio modal "Histórico de Empréstimos" da ficha dele, para liberar a exclusão do cadastro que antes ficava bloqueada enquanto houvesse registros.',
      prerequisites: [
        'Estar conectado com o papel interno Administrador — operador, operador de diretoria e leitor não veem este botão.',
        'Abrir a ficha do leitor em Leitores (/leitores) e acessar o modal "Histórico de Empréstimos".',
      ],
      steps: [
        {
          number: 1,
          title: 'Abrir a ficha do leitor e o histórico de empréstimos',
          detail:
            'Na tela Leitores (/leitores), abra o cadastro do leitor e clique no botão de histórico para abrir o modal "Histórico de Empréstimos", que lista todos os empréstimos já realizados por ele.',
        },
        {
          number: 2,
          title: 'Localizar o botão discreto de lixeira abaixo da foto do leitor',
          detail:
            'No modal, logo abaixo da foto do leitor, há um botão discreto — apenas o ícone de lixeira, em cinza claro, sem texto ao lado. Ele é o comando de exclusão do histórico de empréstimos. Por ser discreto, passe o mouse (ou toque) sobre ele para se certificar de que é o comando certo antes de usar.',
          tip: 'O botão é intencionalmente discreto para evitar cliques acidentais: não há rótulo, somente o ícone de lixeira em cinza claro, posicionado abaixo da foto do leitor dentro do modal "Histórico de Empréstimos".',
        },
        {
          number: 3,
          title: 'Confirmar a limpeza do histórico',
          detail:
            'Ao clicar na lixeira, o sistema pede confirmação. Confirmando, todos os empréstimos JÁ DEVOLVIDOS do leitor são removidos definitivamente. Os empréstimos ATIVOS (ainda não devolvidos) são preservados e continuam aparecendo no histórico.',
        },
        {
          number: 4,
          title: 'Excluir o leitor pela própria ficha',
          detail:
            'Com o histórico limpo (e sem reservas ativas pendentes), volte à ficha do leitor e use o botão de exclusão para remover o cadastro. Antes deste recurso, a ficha não podia ser apagada enquanto houvesse registros de empréstimo — é exatamente essa a finalidade da limpeza: liberar a exclusão do leitor pela ficha dele.',
        },
      ],
      rules: [
        'OPERAÇÃO ADMINISTRATIVA: o botão de lixeira aparece SOMENTE para quem está conectado como Administrador. Operadores (e demais papéis) não o veem no modal — a opção simplesmente não existe para eles.',
        'A limpeza remove APENAS os empréstimos já devolvidos. Se o leitor tiver empréstimos ativos (não devolvidos), esses registros são preservados e o leitor CONTINUA BLOQUEADO para exclusão até que sejam devolvidos.',
        'A exclusão do histórico libera a exclusão do leitor pela ficha do leitor: enquanto houvesse registros, o sistema impedia a exclusão do cadastro.',
        'A operação é irreversível: os empréstimos devolvidos apagados não podem ser recuperados. Confira a lista antes de confirmar.',
      ],
      example: {
        title: 'Exemplo: Desligamento de um leitor antigo da comunidade',
        context:
          'Um leitor antigo pediu a remoção do cadastro, mas a ficha não podia ser apagada porque havia anos de registros de empréstimos já devolvidos.',
        action:
          'O Administrador abre o modal "Histórico de Empréstimos" da ficha, clica no ícone de lixeira abaixo da foto do leitor e confirma a limpeza. Em seguida, exclui o leitor pela própria ficha.',
        result:
          'Os empréstimos já devolvidos são apagados, a ficha fica livre para exclusão e o leitor é removido da base. Se houvesse um livro ainda não devolvido, o cadastro seguiria bloqueado até a devolução.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'Histórico de empréstimos excluído com sucesso.',
          meaning:
            'Os empréstimos já devolvidos foram removidos; se houver empréstimos ativos, eles continuam registrados e o leitor segue bloqueado para exclusão até a devolução.',
        },
        {
          text: 'Não é possível excluir leitor com empréstimos ativos em andamento.',
          meaning:
            'O leitor ainda possui livros não devolvidos — esses registros são preservados. Devolva-os antes de excluir o cadastro.',
        },
      ],
    },
    {
      id: 'op-leitores-limpeza-historico',
      shortTitle: 'Limpar Histórico do Leitor',
      title: 'Limpeza do Histórico de Empréstimos do Leitor (Exclusiva do Administrador)',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: Trash2,
      screenUrl: '/leitores',
      screenButtonText: 'Abrir Gestão de Leitores',
      summary:
        'Como remover, de forma definitiva, os empréstimos já devolvidos do histórico de um leitor para liberar a exclusão do cadastro dele pela própria ficha.',
      prerequisites: [
        'Estar conectado com o papel interno Administrador — operador e operador de diretoria não veem este recurso.',
        'Ter o leitor sem nenhum empréstimo ativo em andamento (todos os livros já devolvidos).',
      ],
      steps: [
        {
          number: 1,
          title: 'Abrir a ficha do leitor em Leitores (/leitores)',
          detail:
            'Na tela Leitores, localize o leitor e abra a ficha dele. Em seguida, acione o botão de histórico de empréstimos para abrir o modal "Histórico de Empréstimos", que lista todos os registros de empréstimos e devoluções daquele leitor.',
        },
        {
          number: 2,
          title: 'Localizar o botão de lixeira abaixo da foto do leitor',
          detail:
            'Dentro do modal "Histórico de Empréstimos", logo abaixo da foto do leitor, há um botão discreto — apenas o ícone de lixeira, em cinza claro, sem rótulo de texto.',
          tip: 'Por ser discreto, o botão é fácil de passar despercebido: ele fica posicionado exatamente sob a foto, na lateral do cabeçalho do modal.',
        },
        {
          number: 3,
          title: 'Acionar a limpeza e confirmar',
          detail:
            'Clique no ícone de lixeira e confirme a operação. O sistema exclui definitivamente todos os empréstimos já devolvidos daquele leitor e exibe a confirmação "Histórico de empréstimos limpo com sucesso".',
        },
        {
          number: 4,
          title: 'Excluir o leitor pela ficha',
          detail:
            'Com o histórico liberado, volte à tela Leitores e use o botão de exclusão na ficha do leitor. Se ainda assim o sistema apontar impedimento, verifique se restam empréstimos ativos ou reservas pendentes (ver tópico "Bloquear e Excluir Leitor").',
        },
      ],
      rules: [
        'OPERAÇÃO ADMINISTRATIVA: o botão de lixeira do histórico só aparece para usuários com papel de Administrador. Operadores e operadores de diretoria não o veem — nem o botão, nem a ação.',
        'A limpeza remove APENAS os empréstimos já devolvidos. São registros encerrados, sem pendência com o acervo.',
        'Empréstimos ATIVOS (ainda não devolvidos) são SEMPRE preservados: se o leitor estiver com algum livro em posse, esses registros permanecem e o leitor continua bloqueado para exclusão até que sejam devolvidos.',
        'A exclusão do histórico é definitiva e não pode ser desfeita — serve justamente para liberar a exclusão do leitor pela ficha dele, que antes não podia ser apagada enquanto houvesse registros de empréstimos.',
      ],
      example: {
        title: 'Exemplo: Cadastrando uma ex-frequentadora sem vínculo ativo',
        context:
          'A leitora Marta devolveu todos os livros, pediu a remoção do cadastro e possui dezenas de empréstimos antigos no histórico.',
        action:
          'O Administrador abre o modal "Histórico de Empréstimos" da ficha de Marta, clica no ícone de lixeira abaixo da foto e confirma a limpeza. Em seguida, exclui o cadastro pela ficha.',
        result:
          'O histórico antigo é apagado e a exclusão da leitora é concluída sem erros, pois não restou nenhum registro que impedisse a operação.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'Histórico de empréstimos limpo com sucesso.',
          meaning:
            'Os empréstimos já devolvidos do leitor foram excluídos; agora a exclusão do cadastro está liberada, desde que não existam empréstimos ativos nem reservas pendentes.',
        },
        {
          text: 'Não é possível excluir leitor com empréstimos ativos em andamento.',
          meaning:
            'O leitor ainda possui livros em sua posse. Devolva-os antes — empréstimos ativos nunca são removidos pela limpeza do histórico.',
        },
      ],
    },
    {
      id: 'op-leitores-promocao-operador',
      shortTitle: 'Promover Leitor a Operador',
      title: 'Promoção de Leitor para o Papel Interno de Operador (Exclusiva do Administrador)',
      profile: 'operador',
      category: 'Gestão de Leitores',
      icon: ShieldCheck,
      screenUrl: '/leitores',
      screenButtonText: 'Abrir Leitores',
      summary:
        'Como o Administrador transforma um cadastro de leitor no papel interno de operador, pelo próprio modal do leitor em Leitores, mantendo a mesma conta de acesso e preservando o histórico de empréstimos.',
      prerequisites: [
        'Estar conectado com o papel interno Administrador — operador, operador de diretoria e leitor não veem esta opção.',
        'Ter o cadastro do leitor aprovado e sem pendências (a conta de acesso do leitor já deve existir).',
      ],
      steps: [
        {
          number: 1,
          title: 'Abrir o cadastro do leitor em Leitores (/leitores)',
          detail:
            'Na tela Leitores, localize o leitor que será promovido e abra o modal de edição do cadastro (botão de edição do card). O bloco "Papel interno — Transformar em Operador" aparece no formulário apenas para o Administrador.',
        },
        {
          number: 2,
          title: 'Clicar em "Promover [nome] a Operador"',
          detail:
            'Dentro do bloco de papel interno do modal, clique no botão de promoção. O modal do leitor é fechado e uma janela de confirmação resume o que acontecerá: mesma conta de acesso (e-mail e senha), cadastro como leitor desativado e histórico de empréstimos preservado.',
        },
        {
          number: 3,
          title: 'Confirmar a promoção',
          detail:
            'Clique em "Sim, Promover a Operador". Ao concluir, o sistema exibe "Leitor promovido a operador": a pessoa passa a entrar com o mesmo e-mail e senha e passa a atuar no papel interno de operador, com acesso às rotinas de circulação e atendimento de balcão do acervo geral.',
          tip: 'A pessoa promovida deve recarregar a página (ou refazer o login) para que o novo papel e os menus internos apareçam.',
        },
        {
          number: 4,
          title: 'Conferir o novo papel interno',
          detail:
            'O novo operador passa a constar entre os papéis internos na Gestão de Usuários (/usuarios) e deixa de aparecer como leitor na listagem de Leitores. Se necessário, ajuste os detalhes do acesso na Gestão de Usuários.',
        },
      ],
      rules: [
        'A transformação leitor → operador é EXCLUSIVA do Administrador: operador, operador de diretoria e leitor não veem o botão nem o bloco de promoção no modal.',
        'A promoção NUNCA cria uma conta nova: o mesmo e-mail e a mesma senha do leitor continuam válidos.',
        'O histórico de empréstimos e reservas do cadastro é preservado; apenas o cadastro como leitor é desativado.',
        'A operação é registrada na trilha de auditoria com o administrador responsável, data/hora e os estados anterior e novo.',
      ],
      example: {
        title: 'Exemplo: Voluntária do balcão que já era leitora',
        context:
          'Ana participa da biblioteca como leitora e passa a ajudar no atendimento de sábado no balcão.',
        action:
          'O Administrador abre o cadastro de Ana em Leitores e usa o bloco "Papel interno — Transformar em Operador", confirmando a promoção.',
        result:
          'Ana entra com o mesmo e-mail e senha e passa a ver as telas internas de atendimento; seu histórico de leitura permanece registrado.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'Leitor promovido a operador',
          meaning:
            'A transformação foi concluída: a pessoa agora atua no papel interno de operador com a mesma conta de acesso.',
        },
        {
          text: 'Erro ao promover leitor',
          meaning:
            'A operação não foi concluída. Verifique sua conexão e tente novamente; se persistir, confirme com o Administrador — somente ele pode promover.',
        },
      ],
    },
    {
      id: 'op-acervo-busca-consulta',
      shortTitle: 'Busca e Consulta no Acervo',
      title: 'Busca Inteligente no Acervo (Busca Automática e Destaque Visual)',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: Search,
      screenUrl: '/acervo',
      screenButtonText: 'Abrir Acervo',
      summary:
        'Como funciona a pesquisa inteligente nas Bibliotecas Cecília Braga (/acervo) e Rino Curti (/acervo-diretoria): busca automática em tempo real enquanto digita, abrangendo título, autor, espírito, médium, código, ISBN e categoria/assunto, com realce visual dos termos encontrados.',
      steps: [
        {
          number: 1,
          title: 'Acessar o Campo de Busca do Acervo',
          detail:
            'Na barra superior de filtros de qualquer um dos acervos, localize o campo amplo com o placeholder "Buscar por título, autor ou código…".',
        },
        {
          number: 2,
          title: 'Digitar o Termo Desejado (Busca Automática em Tempo Real)',
          detail:
            'Não é necessário pressionar Enter nem clicar em botão de confirmação: a listagem filtra automaticamente após uma breve pausa de 300 ms enquanto você digita. Ao apagar ou limpar o campo, o resultado volta imediatamente.',
          tip: 'Você pode pesquisar por partes do título, nome do autor, espírito, médium psicógrafo, código do livro (ex: CX-EM001, AK-001, DIR-), ISBN ou categoria/assunto (ex: Doutrina, Filosofia, Romance).',
        },
        {
          number: 3,
          title: 'Visualizar o Destaque Visual nos Resultados',
          detail:
            'As ocorrências do termo digitado são destacadas em amarelo suave diretamente nos cards dos livros (título, autores, código do livro e categoria/assunto), facilitando a identificação imediata do motivo pelo qual a obra foi listada.',
        },
        {
          number: 4,
          title: 'Combinar com os Filtros Rápidos',
          detail:
            'A busca por texto funciona de forma integrada com todos os seletores: Categoria específica, Status (Disponíveis, Emprestados, Em Manutenção), Autoria (alerta de sem autor) e Foto de Capa (sem capa cadastrada).',
        },
      ],
      rules: [
        'O comportamento da busca em tempo real com destaque é idêntico na Biblioteca Cecília Braga (acervo geral) e na Biblioteca Rino Curti (acervo restrito da diretoria).',
        'A busca é insensível a maiúsculas/minúsculas e tolerante a acentuação.',
        'O botão "×" dentro do campo de busca ou o botão "Limpar" removem o termo imediatamente e restauram o catálogo completo.',
      ],
      example: {
        title: 'Exemplo: Localizar obras por categoria ou autor',
        context:
          'O operador precisa encontrar todos os livros cadastrados sob a categoria "Romance" ou psicografados por Chico Xavier.',
        action: 'Digita "romance" ou "chico" no campo de busca.',
        result:
          'Em menos de meio segundo os cards correspondentes são filtrados na tela, exibindo o termo destacado visualmente em amarelo na categoria e na autoria.',
        type: 'success',
      },
    },
    {
      id: 'op-acervo-cadastros',
      shortTitle: 'Cadastrar Livros e Exemplares',
      title: 'Gestão de Acervo: Bibliotecas Cecília Braga e Rino Curti',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: BookOpen,
      screenUrl: '/acervo',
      screenButtonText: 'Abrir Acervo',
      summary:
        'Como cadastrar novas obras, definir a biblioteca correta, adicionar múltiplos exemplares físicos e o sistema cria automaticamente os códigos de identificação dos exemplares.',
      steps: [
        {
          number: 1,
          title: 'Acessar o Acervo correspondente',
          detail:
            'Use o menu "Acervo": selecione "Biblioteca Cecília Braga" (acervo geral) ou "Biblioteca Rino Curti" (acervo especial, restrito à Diretoria).',
        },
        {
          number: 2,
          title: 'Clicar em "Novo Livro"',
          detail: 'Clique no botão verde "Novo Livro" no canto superior direito do acervo.',
        },
        {
          number: 3,
          title: 'Busca Automática por ISBN ou Código de Barras (Opcional)',
          detail:
            'Você pode digitar o ISBN ou escanear o código de barras com a câmera do celular/leitor óptico para preencher título, autor, editora e capa automaticamente via Google Books / OpenLibrary.',
        },
        {
          number: 4,
          title: 'Regra de Formação de Código de Livro (id_titulo)',
          detail:
            'O sistema gera o código automaticamente: para autores espíritas (médium + espírito), extrai as iniciais dos dois (ex: Chico Xavier + Emmanuel vira "CX-EM001"). Para autor convencional, usa as iniciais do autor (ex: Allan Kardec vira "AK-001"). Na coleção Diretoria, ganha o prefixo "DIR-" (ex: "DIR-CX-EM001").',
        },
        {
          number: 5,
          title: 'Definir Quantidade de Exemplares Iniciais',
          detail:
            'Informe a quantidade de cópias físicas (ex: 2 exemplares). O sistema gerará os códigos sequenciais de exemplar: "CX-EM001-1" e "CX-EM001-2".',
        },
        {
          number: 6,
          title: 'Gerenciar Exemplares Avulsos',
          detail:
            'Posteriormente, no card do livro no Acervo, clique no botão "Exemplares" para adicionar novas cópias, alterar status (Disponível, Em Manutenção, Danificado), ajustar a condição de conservação ou excluir cópias que não estejam emprestadas.',
        },
        {
          number: 7,
          title: 'Condição de Conservação do Exemplar',
          detail:
            'Cada exemplar físico possui sua própria condição de conservação, definida no modal "Gerenciar Exemplares". As opções são: Ótimo, Bom, Regular, Ruim e Péssimo — o padrão do sistema é "Bom". No formulário de inclusão de novos exemplares, escolha a condição antes de salvar; para alterar a condição de um exemplar existente, clique em "Alterar Status" e ajuste o seletor "Condição". A condição de cada exemplar aparece como uma etiqueta (badge) colorida na listagem do modal.',
        },
        {
          number: 8,
          title: 'Ficha de Exemplares abre automaticamente ao criar um livro novo',
          detail:
            'Ao finalizar a inclusão de um livro NOVO no Acervo, o modal "Gerenciar Exemplares" desse livro recém-criado abre automaticamente, com a condição "Bom" já aplicada por padrão — basta ajustar se necessário. Essa abertura automática acontece apenas na criação: ao EDITAR um livro existente, a ficha de exemplares não é aberta.',
        },
      ],
      rules: [
        'A Biblioteca Cecília Braga é de livre acesso a todos os leitores cadastrados.',
        'A Biblioteca Rino Curti é restrita: apenas leitores com a marcação "Acesso Diretoria" podem solicitar ou retirar livros dela.',
        'A condição de conservação é por exemplar: exemplares do mesmo livro podem ter condições diferentes (ex: um "Ótimo" e outro "Ruim").',
      ],
      example: {
        title: 'Exemplo: Adição de 3 exemplares de "O Evangelho Segundo o Espiritismo"',
        context: 'Livro de Allan Kardec código AK-002 para o acervo Cecília Braga.',
        action:
          'Operador cadastra a obra com 3 exemplares físicos e, na ficha aberta automaticamente, deixa a condição padrão "Bom".',
        result:
          'Criados os exemplares AK-002-1, AK-002-2 e AK-002-3 com status DISPONÍVEL e condição "Bom".',
        type: 'success',
      },
    },
    {
      id: 'op-acervo-csv',
      shortTitle: 'Importação em Lote via CSV',
      title: 'Importação de Acervo via Planilha CSV',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: FileSpreadsheet,
      screenUrl: '/acervo',
      screenButtonText: 'Ver Importação CSV no Acervo',
      summary:
        'Procedimento para cadastrar dezenas ou centenas de livros e seus exemplares a partir de um arquivo delimitado por ponto e vírgula.',
      steps: [
        {
          number: 1,
          title: 'Abrir a tela de importação',
          detail: 'No cabeçalho da tela de Acervo, clique no botão "Importar CSV".',
        },
        {
          number: 2,
          title: 'Baixar o Modelo CSV Oficial',
          detail:
            'Clique no botão "Baixar Modelo CSV" para garantir o cabeçalho exato e o caractere delimitador (padrão: ponto e vírgula ";").',
        },
        {
          number: 3,
          title: 'Preencher as Colunas Obrigatórias',
          detail:
            'Preencha: titulo, autor_convencional ou (autor_espirito + autor_medium), editora, ano, categoria, colecao (geral ou diretoria) e quantidade de exemplares.',
        },
        {
          number: 4,
          title: 'Carregar e Validar',
          detail:
            'Arraste o arquivo CSV. O sistema analisará linha a linha, validará ISBNs duplicados dentro do lote e exibirá a prévia com eventuais avisos.',
        },
        {
          number: 5,
          title: 'Executar Importação',
          detail:
            'Clique em "Processar Importação". Os livros e todos os exemplares derivados (ex: DIR-CX-EM005-1, DIR-CX-EM005-2) serão gerados com registro no log de auditoria.',
        },
      ],
      rules: [
        'O delimitador de campo deve seguir a configuração do sistema (ponto e vírgula).',
        'Livros com colecao="diretoria" são vinculados automaticamente à Biblioteca Rino Curti.',
      ],
      example: {
        title: 'Exemplo: Importação de 50 títulos com 75 exemplares',
        context: 'Secretaria preparou a planilha de doações recebidas no semestre.',
        action: 'Operador carrega "doacoes_2025.csv" e clica em Iniciar Importação.',
        result:
          'O relatório final informa: "50 títulos importados (75 exemplares gerados), 0 rejeitados". O registro é auditado em Relatórios / Histórico.',
        type: 'success',
      },
    },
    {
      id: 'op-relatorios-impressao-pdf',
      shortTitle: 'Relatórios e Impressão / PDF',
      title: 'Relatórios e Exportação de Dados (Imprimir / PDF)',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: Printer,
      screenUrl: '/historico',
      screenButtonText: 'Abrir Histórico e Relatórios',
      summary:
        'Como consultar os relatórios gerenciais e de auditoria do sistema, escolher exatamente quais colunas incluir ou ocultar e gerar o documento para impressão em papel ou arquivo PDF.',
      prerequisites: [
        'Estar conectado como Operador ou Administrador.',
        'Permitir abertura de janelas pop-up no navegador para visualização da impressão.',
      ],
      steps: [
        {
          number: 1,
          title: 'Acessar o Módulo de Relatórios e Histórico',
          detail:
            'No menu principal superior, clique no item "Histórico" (ou navegue até a tela Histórico e Auditoria). A página reúne seis relatórios completos organizados em abas.',
        },
        {
          number: 2,
          title: 'Selecionar a Aba do Relatório Desejado',
          detail:
            'Escolha a aba conforme o tipo de informação que precisa extrair: "Livros" (catálogo completo de obras do acervo, autor, editora, quantidade e códigos de exemplares físicos), "Auditoria (Logs)" (registro cronológico de todas as ações de operadores), "Leitores" (relação de pessoas cadastradas, telefones e empréstimos), "Usuários" (equipe com permissão de operador ou administrador), "Movimentações" (empréstimos e reservas filtrados por intervalo de datas) ou "Condição dos Livros" (listagem dos exemplares físicos agrupados pela condição de conservação: Ótimo, Bom, Regular, Ruim e Péssimo, com contagem por grupo) ou "Suporte" (ocorrências registradas pelo botão "Suporte e Melhorias", com nome do usuário, assunto, descrição, data/hora e status Analisado ou Não analisado; disponível somente para administradores).',
        },
        {
          number: 3,
          title: 'Aplicar os Filtros de Busca',
          detail:
            'Antes de imprimir, utilize os campos de filtro para delimitar o que deve sair na listagem: na aba de Livros, filtre por Acervo (Todos, Geral ou Diretoria), por Categoria ou digite termos no campo de busca (título, autor ou código). Na aba de Movimentações, use os seletores "De" e "Até" para definir o período desejado.',
        },
        {
          number: 4,
          title: 'Configurar as Colunas e a Ordenação na Janela "Colunas na Impressão"',
          detail:
            'Ao lado do botão de impressão, clique no botão "Colunas na Impressão". Uma janela se abrirá listando todas as colunas disponíveis para aquele relatório. Marque as caixas das colunas que deseja exibir e desmarque aquelas que preferir omitir na folha impressa. Ao lado de cada coluna, há a marcação de ordenação, que recebe um numeral sequencial começando em 1 até o número máximo de colunas, seguindo a sequência conforme cada coluna é escolhida; essa sequência define a ordenação do relatório impresso; se nenhuma coluna for marcada, vale a ordenação padrão.',
          tip: 'A seleção das colunas e a sequência de ordenação escolhida ficam gravadas automaticamente no seu navegador. Quando você voltar à tela, suas preferências estarão preservadas.',
        },
        {
          number: 5,
          title: 'Clicar no Botão "Imprimir / PDF"',
          detail:
            'Após definir os filtros e ajustar as colunas desejadas, clique no botão "Imprimir / PDF" (ícone de impressora). Uma nova janela limpa e formatada especificamente para impressão será aberta com o cabeçalho institucional da Coligação Espírita Progressista (CEP).',
        },
        {
          number: 6,
          title: 'Gerar o Arquivo PDF ou Imprimir em Papel',
          detail:
            'A janela de impressão do seu navegador abrirá de forma automática. No campo "Destino", escolha a impressora física para papel ou selecione "Salvar como PDF" para gerar um arquivo eletrônico no seu computador.',
        },
      ],
      rules: [
        'No relatório de Livros, as colunas de autor são separadas em "Autor (Médium/Psicografia)" e "Autor Espiritual": quando a obra possui autor espiritual cadastrado, o médium ou psicógrafo aparece em "Autor (Médium/Psicografia)" e o autor espiritual na própria coluna "Autor Espiritual"; quando se trata de obra convencional (sem autor espiritual), o autor convencional é apresentado na coluna "Autor (Médium/Psicografia)". As demais colunas configuráveis são: Código do Título, Título do Livro, Acervo, Categoria, Editora, Qtd. Exemplares e Códigos / Status.',
        'Na janela "Colunas na Impressão", ao lado de cada coluna há a marcação de ordenação, que recebe um numeral sequencial começando em 1 até o número máximo de colunas, seguindo a sequência conforme cada coluna é escolhida. Essa sequência define a ordenação do relatório impresso. Se nenhuma coluna for marcada, vale a ordenação padrão.',
        'No relatório de Movimentações por Período, é possível escolher: Tipo de Registro, Data do Evento, Livro / Título, Acervo, Exemplar, Leitor, Status e Detalhes / Previsão.',
        'Nos relatórios de Leitores, Usuários e Logs, cada aba possui sua própria seleção independente de colunas e prioridades de ordenação.',
        'A aba "Condição dos Livros" agrupa todos os exemplares físicos do acervo pela condição de conservação — Ótimo, Bom, Regular, Ruim e Péssimo — com o total de exemplares de cada grupo. É possível filtrar por condição, status (Disponível, Emprestado, Manutenção ou Outros) e Acervo (Geral ou Diretoria), além de buscar por código do exemplar, título, autor, categoria ou localização.',
        'No relatório de Condição dos Livros, as colunas configuráveis na impressão são: Condição, Código do Exemplar, Título do Livro, Acervo, Autor, Categoria, Localização e Status. Na impressão, os exemplares saem agrupados em blocos por condição, na ordem Ótimo → Péssimo, com o total de cada grupo; também está disponível o botão "Exportar CSV".',
        'A aba "Suporte" do Relatórios e Histórico lista as mensagens registradas pelo "Suporte e Melhorias" (assuntos: Sugestão de melhoria, Melhorias, Erro/Falha, Dúvida e Outro), com total de ocorrências e quantas ainda não foram analisadas. Permite buscar por nome, assunto ou descrição, filtrar por assunto e status, exportar CSV e imprimir/PDF. Por ser dado de suporte, a aba é restrita a administradores: para os demais perfis aparece o aviso de acesso restrito, da mesma forma que a aba de Suporte e Melhorias em Configurações.',
        'Caso a janela de impressão não abra, certifique-se de liberar o bloqueador de pop-ups do navegador para o endereço do sistema.',
      ],
      example: {
        title:
          'Exemplo: Emissão de catálogo sintético da Coleção Diretoria em PDF ordenado por autor espiritual e título',
        context:
          'A diretoria da CEP solicitou uma relação rápida com os títulos, autores e categorias cadastrados na Biblioteca Rino Curti, distinguindo médium e autor espiritual, ordenada primeiramente por Autor Espiritual e em seguida por Título.',
        action:
          'O operador entra na aba "Livros" do Histórico, filtra Acervo por "Acervo Diretoria", clica em "Colunas na Impressão", desmarca "Códigos / Status" e "Editora", marca a ordenação da coluna "Autor Espiritual" como 1 e da coluna "Título do Livro" como 2, e clica no botão "Imprimir / PDF".',
        result:
          'O navegador abre a prévia diagramada em folha A4 contendo as colunas escolhidas com a classificação desejada e o totalizador da coleção, permitindo salvar o PDF imediatamente.',
        type: 'success',
      },
    },
    {
      id: 'op-acervo-sem-capa',
      shortTitle: 'Localizar Livros Sem Foto de Capa',
      title: 'Filtro de Livros Sem Foto de Capa (Cecília Braga e Rino Curti)',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: ImageOff,
      screenUrl: '/acervo?capa_filtro=sem_capa',
      screenButtonText: 'Abrir Livros Sem Capa',
      summary:
        'Como identificar rapidamente no acervo (Biblioteca Cecília Braga e Biblioteca Rino Curti) os livros que ainda não possuem foto de capa cadastrada, facilitando a revisão e inclusão das capas faltantes.',
      prerequisites: [
        'Estar conectado como Operador ou Administrador (ou Operador de Diretoria para o acervo Rino Curti).',
      ],
      steps: [
        {
          number: 1,
          title: 'Acessar o Seletor de Foto de Capa no Acervo',
          detail:
            'Na barra de busca e filtros do acervo da Biblioteca Cecília Braga (/acervo) ou da Biblioteca Rino Curti (/acervo-diretoria), localize o seletor "Foto de Capa" (ao lado do seletor "Autoria").',
        },
        {
          number: 2,
          title: 'Selecionar a Opção "📷 Sem foto de capa"',
          detail:
            'Escolha a opção "📷 Sem foto de capa" para listar imediatamente todas as obras cujo cadastro ainda não possui capa anexada. A opção pode ser combinada normalmente com a busca por texto, categoria ou status.',
          tip: 'Você também pode acessar diretamente via URL adicionando o parâmetro ?capa_filtro=sem_capa na barra de endereços.',
        },
        {
          number: 3,
          title: 'Interpretar o Banner Informativo e a Contagem',
          detail:
            'Um banner âmbar no topo da listagem exibe a quantidade exata de livros encontrados sem foto de capa. Um pill ativo com o botão "×" permite limpar o filtro rapidamente.',
        },
        {
          number: 4,
          title: 'Editar o Livro e Incluir a Imagem da Capa',
          detail:
            'No card do livro selecionado, clique no botão de edição (ícone de lápis) para abrir o formulário. Você pode colar a imagem diretamente da área de transferência (Ctrl+V), carregar um arquivo ou buscar a capa automaticamente pelo código ISBN. A câmera para fotografar a capa dos livros deverá ser usada "Preferencialmente pelo celular".',
        },
      ],
      rules: [
        'O filtro funciona de maneira idêntica na Biblioteca Cecília Braga (acervo geral) e na Biblioteca Rino Curti (acervo da diretoria).',
        'Ao clicar em "Limpar" nos filtros, o seletor de foto de capa retorna para "Todas as Capas".',
        'Livros sem foto de capa exibem o ícone padrão de livro fechado no card e permitem ampliação (zoom) assim que a capa for cadastrada.',
      ],
      example: {
        title: 'Exemplo: Levantamento de capas pendentes na Biblioteca Rino Curti',
        context:
          'A equipe da diretoria deseja completar as capas das apostilas e livros da Biblioteca Rino Curti.',
        action:
          'O operador entra em /acervo-diretoria, seleciona "📷 Sem foto de capa" no seletor de capa e edita sucessivamente os títulos listados anexando as fotos correspondentes.',
        result:
          'Conforme cada capa é salva, o livro deixa de constar no filtro de pendências e passa a exibir a imagem no acervo e na busca.',
        type: 'success',
      },
    },
    {
      id: 'op-acervo-sem-autor',
      shortTitle: 'Localizar Livros Sem Autor',
      title: 'Localização de Títulos Sem Autor e Avisos na Exclusão',
      profile: 'operador',
      category: 'Acervo e Exemplares',
      icon: AlertTriangle,
      screenUrl: '/acervo?autor_filtro=sem_autor',
      screenButtonText: 'Abrir Livros Sem Autor',
      summary:
        'Como identificar rapidamente no Acervo livros que ficaram sem autoria por exclusão equivocada de autor em Configurações ou inconsistência de cadastro, além de entender a proteção preventiva e o atalho na confirmação de exclusão.',
      prerequisites: [
        'Estar conectado como Operador ou Administrador para editar ou reatribuir autores.',
      ],
      steps: [
        {
          number: 1,
          title: 'Acessar o Seletor de Autoria no Acervo',
          detail:
            'Na barra de busca e filtros do Acervo (/acervo), localize o seletor "Autoria" (ao lado do seletor "Todos os Status").',
        },
        {
          number: 2,
          title: 'Selecionar o Filtro Desejado',
          detail:
            'O seletor disponibiliza três opções de refinamento: "⚠️ Sem autor (alerta)" (localiza obras com ausência total de autor, espírito e médium), "Sem autor espiritual" (obras sem espírito psicográfico cadastrado) e "Sem médium (convencionais)" (obras sem médium vinculado, com nota explicativa de que livros convencionais de autor encarnado naturalmente não possuem médium psicógrafo).',
          tip: 'Você também pode abrir diretamente o filtro de alerta digitando ou salvando nos favoritos a URL /acervo?autor_filtro=sem_autor.',
        },
        {
          number: 3,
          title: 'Interpretar o Banner Informativo e a Contagem',
          detail:
            'Ao selecionar "⚠️ Sem autor (alerta)", um banner âmbar em destaque informa a quantidade exata de títulos encontrados com ausência total de autoria e explica a ação recomendada. Um pill de filtro ativo com o botão "×" permite limpar o filtro rapidamente.',
        },
        {
          number: 4,
          title: 'Identificar o Badge de Destaque no Card do Livro',
          detail:
            'Cada obra sem nenhuma autoria exibe nos cards o selo de destaque "Sem autor (revisar)" acompanhado de um ícone de alerta âmbar. Esse badge também permanece visível durante buscas normais fora do filtro, facilitando a identificação imediata.',
        },
        {
          number: 5,
          title: 'Editar a Obra e Vincular o Autor Correto',
          detail:
            'No card do livro identificado, clique no ícone de lápis ("Editar livro") para abrir o formulário. Selecione a estrutura de autoria desejada (Espírito + Médium ou Autor Convencional) e vincule o autor correspondente para regularizar o cadastro.',
        },
        {
          number: 6,
          title: 'Aviso Preventivo na Exclusão de Autores (Configurações)',
          detail:
            'Em Configurações → Autores e Médiuns, ao tentar excluir um autor ou espírito, o sistema realiza uma verificação prévia no acervo considerando apenas a vinculação EXATA do nome (ignorando maiúsculas/minúsculas e acentos) — nomes parecidos, mas diferentes, não são contabilizados. O modal de confirmação lista todos os livros afetados, o texto de alerta detalha quantos títulos ficarão sem autor e o botão de confirmação indica explicitamente o impacto: "Sim, Excluir Autor (X livro(s) afetado(s))". Se nenhum livro estiver vinculado, o modal informa "Nenhum livro no acervo está vinculado a este nome no momento (0 livros afetados)" e a exclusão é imediata.',
        },
        {
          number: 7,
          title: 'Atalho Direto para o Acervo no Toast de Confirmação',
          detail:
            'Se a exclusão for confirmada e houver livros afetados, a notificação (toast) informa a quantidade de obras que perderam o autor e exibe o botão de ação "Ver no Acervo". Ao clicar nesse botão, o sistema abre imediatamente a tela de Acervo já com o filtro /acervo?autor_filtro=sem_autor ativado.',
        },
      ],
      rules: [
        'A ausência total de autor ocorre principalmente quando um autor ou médium cadastrado em Configurações é excluído equivocadamente; os livros vinculados são preservados integralmente no catálogo, mas seus campos de autoria passam a ficar vazios.',
        'O filtro "Sem médium (convencionais)" exibe uma nota informativa destacando que livros de autor convencional (encarnado) naturalmente não contam com médium, o que representa um comportamento normal do acervo espírita.',
        'O badge "Sem autor (revisar)" nos cards é calculado em tempo real com base no preenchimento dos campos autor convencional, autor espiritual e médium psicográfico.',
        'O link direto /acervo?autor_filtro=sem_autor pode ser compartilhado entre operadores ou acionado diretamente pela notificação de exclusão de autores.',
      ],
      example: {
        title: 'Exemplo: Recuperação de obras após exclusão equivocada do autor Allan Kardec',
        context:
          'Um operador excluiu por engano o autor Allan Kardec da lista em Configurações. As obras da Codificação Espiritual continuaram cadastradas, porém sem autor atribuído.',
        action:
          'Na notificação de exclusão (ou acessando /acervo?autor_filtro=sem_autor), o operador clica no botão "Ver no Acervo". A listagem exibe todos os títulos sem autor com o badge "Sem autor (revisar)". O operador recadastra Allan Kardec em Configurações e clica em Editar em cada título afetado ("O Livro dos Espíritos", "O Livro dos Médiuns", etc.) para revincular o autor.',
        result:
          'Todas as obras da Codificação voltam a exibir Allan Kardec como autor convencional e o filtro "Sem autor" passa a indicar zero registros pendentes.',
        type: 'warning',
      },
      systemMessages: [
        {
          text: 'Sim, Excluir Autor (X livro(s) afetado(s))',
          meaning:
            'Rótulo do botão de confirmação informando com clareza o número exato de títulos do acervo que perderão a vinculação com este autor.',
        },
        {
          text: 'Autor excluído com sucesso — Ver no Acervo',
          meaning:
            'Notificação após exclusão com atalho que direciona imediatamente para o Acervo com o filtro de livros sem autor já aplicado.',
        },
      ],
    },
    {
      id: 'op-emprestimos-ciclo',
      shortTitle: 'Ciclo do Empréstimo e PENDENTE_RETIRADA',
      title: 'Ciclo Completo: Aguardando Retirada, Ativação e Devolução',
      profile: 'operador',
      category: 'Empréstimos e Devoluções',
      icon: Repeat,
      screenUrl: '/emprestimos',
      screenButtonText: 'Abrir Tela de Empréstimos',
      summary:
        'Roteiro passo a passo do fluxo de empréstimo: geração de reserva/retirada, prazo de 4 dias úteis, confirmação de retirada física e devolução com Avanço na Fila de Reserva.',
      steps: [
        {
          number: 1,
          title: 'Registrar Novo Empréstimo Presencial Direto e Busca em Tempo Real',
          detail:
            'Na página de Empréstimos, clique em "Registrar Novo Empréstimo" — o botão fica no topo direito da tela e é exibido apenas aos papéis internos (Administrador, Operador de Diretoria e Operador). Para localizar empréstimos já realizados, utilize a barra de busca em tempo real com debounce de 300 ms, pesquisando por nome do leitor, título da obra, autor ou código do exemplar, com destaque visual em amarelo dos termos encontrados e sincronização automática com a URL.',
        },
        {
          number: 2,
          title: 'Estado "Aguardando Retirada" (PENDENTE_RETIRADA)',
          detail:
            'Quando um empréstimo é gerado a partir de uma pré-reserva ou reserva atendida, ele entra com status PENDENTE_RETIRADA. O leitor tem um prazo de 4 dias úteis para comparecer à biblioteca física da CEP.',
          tip: 'O exemplar correspondente fica BLOQUEADO para que ninguém mais o retire.',
        },
        {
          number: 3,
          title: 'Confirmar Retirada Física na Biblioteca',
          detail:
            'Quando o leitor comparece ao balcão e retira o livro em mãos, o operador clica no botão "Confirmar Retirada" na aba "Aguardando Retirada" de Empréstimos.',
        },
        {
          number: 4,
          title: 'Transição para ATIVO e Início do Prazo de 15 Dias',
          detail:
            'Ao confirmar, o status é alterado para ATIVO e passa a contar o prazo regular do empréstimo (padrão: 15 dias corridos).',
        },
        {
          number: 5,
          title: 'Devolução do Exemplar',
          detail:
            'Na devolução do livro, o operador localiza o empréstimo ativo e clica no botão "Registrar Devolução". Confirma as condições do exemplar.',
        },
        {
          number: 6,
          title: 'Contemplação Automática da Fila de Reserva',
          detail:
            'Se houver outros leitores na fila de espera daquela obra, o sistema contempla automaticamente o 1º leitor da fila de reserva. A reserva dele é atendida, o exemplar permanece BLOQUEADO e gera um novo empréstimo PENDENTE_RETIRADA com 4 dias úteis para o novo contemplado.',
        },
        {
          number: 7,
          title: 'Liberação Automática por Não Retirada (1 dia útil após o limite)',
          detail:
            'Se o leitor não retirar o livro até a "data limite da retirada", o sistema aguarda mais 1 dia útil de tolerância. Passado esse prazo sem retirada, o empréstimo PENDENTE_RETIRADA é cancelado automaticamente, o exemplar volta a ficar DISPONÍVEL para empréstimo (ou é oferecido ao próximo da fila de reserva, quando houver) e a ocorrência é registrada no histórico com o motivo "não retirado no prazo — liberado automaticamente". A rotina é executada no carregamento das telas de Empréstimos e Reservas por operadores/administradores e é idempotente: rodar mais de uma vez não duplica a liberação nem o registro.',
        },
      ],
      rules: [
        'Limite por leitor: máximo de 4 livros distintos emprestados simultaneamente.',
        'Se o leitor tentar retirar um 5º livro, o sistema exibe erro: "O leitor atingiu o limite de 4 empréstimos".',
        'Cada empréstimo permite 1 renovação desde que não haja fila de espera para a obra.',
      ],
      example: {
        title: 'Exemplo: Devolução de obra concorrida',
        context:
          'O leitor André devolve o livro "Violetas na Janela", que possui Bia como 1ª da fila de espera.',
        action: 'O operador clica em "Devolver".',
        result:
          'O empréstimo de André é marcado como Devolvido. Imediatamente o sistema aloca o exemplar para Bia, gerando um registro "Aguardando Retirada" de 4 dias úteis e enviando notificação de disponibilidade.',
        type: 'success',
      },
      systemMessages: [
        {
          text: 'O leitor atingiu o limite de 4 empréstimos',
          meaning:
            'O leitor já possui 4 obras em aberto e precisa devolver ao menos uma antes de pegar outra.',
        },
        {
          text: 'Este empréstimo já atingiu o limite de 1 renovação permitida.',
          meaning: 'Não é possível renovar novamente o mesmo empréstimo.',
        },
      ],
    },
    {
      id: 'op-reservas-filas',
      shortTitle: 'Reservas, Pré-Reservas e Fila de Espera',
      title: 'Gestão de Fila de Reservas e Aprovação de Solicitações',
      profile: 'operador',
      category: 'Reservas e Fila',
      icon: BookmarkCheck,
      screenUrl: '/reservas',
      screenButtonText: 'Abrir Gestão de Reservas',
      summary:
        'Como gerenciar a fila máxima de 2 leitores por livro, aprovar pré-reservas digitais, atender reservas manualmente e entender expiração automática.',
      steps: [
        {
          number: 1,
          title: 'Visualizar a Fila de Reservas e Busca em Tempo Real',
          detail:
            'Na página "Reservas", a aba principal "Fila de Reservas" lista todos os livros com reservas ativas e a ordem de posicionamento dos leitores. O campo de busca em tempo real com debounce de 300 ms permite filtrar instantaneamente por leitor, título da obra, autor ou código de reserva/livro, destacando os termos em amarelo e sincronizando o filtro na URL.',
        },
        {
          number: 2,
          title: 'Acessar a aba "Pré-Reservas (Solicitações)"',
          detail:
            'Aba com selo numérico indicando pré-reservas pendentes de validação feitas pelos leitores pelo catálogo digital.',
        },
        {
          number: 3,
          title: 'Aprovar Solicitação de Pré-Reserva',
          detail:
            'O operador clica no botão "Aprovar". O sistema checa se o leitor não está bloqueado e valida se o leitor não estourou o limite de 4 empréstimos ou 4 reservas.',
        },
        {
          number: 4,
          title: 'Alocação Imediata vs Entrada na Fila',
          detail:
            'Se houver exemplar disponível no acervo, o exemplar vira BLOQUEADO e gera um empréstimo PENDENTE_RETIRADA de 4 dias úteis. Se todos estiverem emprestados e a fila tiver menos de 2 pessoas, o leitor entra na fila ordenada.',
        },
        {
          number: 5,
          title: 'Rejeitar Solicitação',
          detail:
            'Se não for possível atender, clique em "Rejeitar" e preencha a justificativa obrigatória na janela (ex: obra em restauração, leitor com pendência).',
        },
        {
          number: 6,
          title: 'Atender Reserva Manualmente',
          detail:
            'Quando um exemplar físico for localizado no acervo, o operador pode clicar em "Atender Reserva" para contemplar o leitor da vez imediatamente.',
        },
        {
          number: 7,
          title: 'Expiração Automática de Prazos (1 dia útil após o limite)',
          detail:
            'O sistema possui rotina que monitora as reservas prontas para retirada. Se passarem os 4 dias úteis e o leitor não comparecer, o status "Pronto para Retirada" é mantido até a "Reserva Garantida até" — e, após essa data limite, o sistema aguarda mais 1 dia útil de tolerância. Sem a retirada nesse período, a reserva é marcada como "Expirada" (liberada automaticamente), o exemplar volta a ficar disponível na biblioteca (ou é oferecido ao próximo leitor da fila) e a ocorrência é registrada no histórico com o motivo da liberação automática. A rotina roda no carregamento das telas de Reservas e Empréstimos por operadores/administradores e é idempotente.',
        },
      ],
      rules: [
        'Limite da fila de espera por livro: máximo de 2 leitores simultâneos na fila.',
        'Se um 3º leitor tentar reservar uma obra com 2 reservas ativas, o sistema rejeita com a mensagem: "Não há disponibilidade para mais reservas."',
        'Se o operador tentar atender uma reserva e nenhum exemplar estiver apto, o sistema informa: "Nenhum exemplar disponível para atender esta reserva no momento."',
      ],
      systemMessages: [
        {
          text: 'Não há disponibilidade para mais reservas.',
          meaning:
            'A fila daquela obra já atingiu o limite de 2 leitores configurado nos parâmetros.',
        },
        {
          text: 'Nenhum exemplar disponível para atender esta reserva no momento.',
          meaning: 'Todos os exemplares estão emprestados, perdidos ou em manutenção.',
        },
      ],
      example: {
        title: 'Exemplo: Terceiro leitor tentando reservar a mesma obra',
        context:
          'O livro "O Livro dos Espíritos" já possui Leitor 1 (posição 1) e Leitor 2 (posição 2) na fila.',
        action: 'Um terceiro leitor tenta solicitar a reserva.',
        result:
          'O sistema rejeita a operação com o aviso: "Não há disponibilidade para mais reservas."',
        type: 'warning',
      },
    },
    {
      id: 'op-config-parametros',
      shortTitle: 'Parâmetros Rígidos e Feriados',
      title: 'Configurações do Sistema: Parâmetros, Feriados e Auditoria',
      profile: 'operador',
      category: 'Administração e Sistema',
      icon: Settings,
      screenUrl: '/configuracoes',
      screenButtonText: 'Abrir Configurações',
      summary:
        'Módulo exclusivo para Administradores: ajuste de prazos úteis, limites rígidos, marcação de feriados nacionais e auditoria de transições de estado.',
      prerequisites: ['Acesso restrito ao perfil Administrador.'],
      steps: [
        {
          number: 1,
          title: 'Acessar o menu "Configurações"',
          detail: 'No menu principal, clique em "Configurações" (visível apenas para Admins).',
        },
        {
          number: 2,
          title: 'Aba "Parâmetros"',
          detail:
            'Visualize e ajuste os parâmetros institucionais: PRAZO_RETIRADA_DIAS_UTEIS (padrão: 4), LIMITE_FILA_RESERVAS (padrão: 2), LIMITE_EMPRESTIMOS_LEITOR (padrão: 4), LIMITE_RESERVAS_LEITOR (padrão: 4), PRAZO_EMPRESTIMO_DIAS (padrão: 15) e canais de notificação (E-mail / SMS).',
        },
        {
          number: 3,
          title: 'Aba "Feriados" (Cálculo de Dias Úteis)',
          detail:
            'Gerencie o calendário de feriados do ano. O botão "Programar Feriados" insere automaticamente todos os feriados nacionais do ano selecionado. Você também pode adicionar datas municipais ou feriados locais.',
          tip: 'Regra de dias úteis: Domingo NÃO conta; SÁBADO CONTA como dia útil na Biblioteca CEP.',
        },
        {
          number: 4,
          title: 'Aba "Auditoria de Transições"',
          detail:
            'Acompanhe o log com registro padronizado de quem, quando e de/para qual estado ocorreu cada movimentação de exemplar, empréstimo e reserva no sistema.',
        },
        {
          number: 5,
          title: 'Aba "Limpeza do Storage"',
          detail:
            'Organiza o armazenamento de capas de livros. Clique em "Verificar" para listar as capas órfãs (imagens que já não pertencem a nenhum título, como capas de livros excluídos ou versões antigas substituídas no upload), com a quantidade e o espaço que ocupam. A verificação não apaga nada. Para liberar o espaço, clique em "Limpar capas órfãs" e confirme no modal; a exclusão é definitiva. Capas em uso por qualquer título nunca são removidas.',
          tip: 'Execute a verificação antes da limpeza para conferir o que será excluído.',
        },
        {
          number: 6,
          title: 'Aba "Suporte e Melhorias"',
          detail:
            'Centraliza as ocorrências registradas pelos usuários no botão "Suporte e Melhorias" do Manual do Sistema. A lista exibe nome do usuário, assunto, descrição, data de registro, status (Pendente ou Analisado) e a solução aplicada, quando houver. Use a busca por nome/assunto/descrição e o filtro de status para localizar ocorrências, e o botão "Marcar como analisado" para encerrar cada uma (ou "Voltar para pendente" para reabri-la). Ao registrar a solução, ela fica gravada na ocorrência e visível nesta aba e no Relatório de Suporte do modal de Relatórios e Histórico, que também oferece o botão "Atualizar ocorrência" para o Administrador escrever a solução aplicada.',
          tip: 'Analise as ocorrências pendentes periodicamente: elas ficam visíveis apenas nesta aba, para Administradores. Ao resolver uma ocorrência, registre a solução aplicada pelo botão "Atualizar ocorrência" para manter o histórico de atendimento.',
        },
        {
          number: 7,
          title: 'Campo "Horário de atendimento"',
          detail:
            'Define o texto exibido após "Horário de atendimento:" no quadro de ajuda do fim da Página Inicial e do Manual do Sistema (por exemplo: "Sábados e Domingos durante as reuniões públicas"). O campo aceita texto livre e fica na aba "Parâmetros Gerais" das Configurações, no card "Configuração Geral da Biblioteca", logo abaixo do nome da biblioteca. Ao salvar, o novo texto aparece para todos os usuários no quadro de ajuda; se ficar vazio, o quadro exibe apenas o traço (—).',
          tip: 'Mantenha o texto curto (uma linha). Ele é carregado na Página Inicial de todos os perfis, inclusive leitores.',
        },
      ],
      rules: [
        'A alteração de parâmetros afeta imediatamente as novas transações no sistema.',
        'Sábado é dia normal de atendimento na CEP e é contabilizado no prazo de retirada de 4 dias úteis.',
        'O texto do campo "Horário de Atendimento" alimenta o quadro de ajuda da Página Inicial, que agora convida o usuário a usar o botão "Suporte e Melhorias" para enviar sugestões ou ocorrências de falhas.',
      ],
      example: {
        title: 'Exemplo: Início do ano novo e marcação de feriados',
        context:
          'Na virada de ano, a biblioteca precisa assegurar que feriados como Tiradentes, Páscoa e Natal sejam respeitados.',
        action:
          'O Admin acessa Configurações > Feriados, escolhe o novo ano e clica em "Programar Feriados".',
        result:
          'Todos os feriados federais são gravados e o cálculo de 4 dias úteis passa a pular automaticamente essas datas.',
        type: 'info',
      },
    },
    {
      id: 'op-seguranca-papeis-dados',
      shortTitle: 'Segurança e Papéis Internos',
      title: 'Segurança Operacional, Papéis Internos e Proteção de Dados',
      profile: 'operador',
      category: 'Administração e Sistema',
      icon: ShieldCheck,
      screenUrl: '/usuarios',
      screenButtonText: 'Abrir Gestão de Usuários',
      summary:
        'Como funciona a segurança do sistema na rotina diária: credenciais de acesso, estrutura de papéis internos e leitor, comandos administrativos sensíveis, requisitos de senha e boas práticas de dados pessoais.',
      prerequisites: [
        'Estar conectado com credenciais válidas de um dos papéis internos (Administrador, Operador de Diretoria ou Operador).',
      ],
      steps: [
        {
          number: 1,
          title: 'Acesso Protegido por Login e Senha',
          detail:
            'Todo acesso às áreas administrativas e aos registros da biblioteca exige login prévio com e-mail e senha. As sessões contam com autenticação criptografada e controle automático contra acessos indevidos.',
        },
        {
          number: 2,
          title: 'Estrutura dos 4 Papéis do Sistema (Papéis Internos vs. Leitor)',
          detail:
            'O sistema distingue claramente quem opera a biblioteca de quem a utiliza. Os papéis internos são três: (1) Administrador (admin): papel interno pleno, com acesso total a configurações, gestão de usuários/papéis, acervos e exclusões; (2) Operador de Diretoria (operador_diretoria): papel interno com acesso a todas as rotinas de circulação, acervo geral e ao acervo especial restrito da Biblioteca Rino Curti (Diretoria); (3) Operador (operador): papel interno padrão para circulação, atendimento de balcão e acervo geral da Biblioteca Cecília Braga, sem acesso aos acervos restritos de diretoria. O quarto papel é o Leitor (leitor): perfil do usuário comum para consultar o catálogo, fazer reservas e acompanhar seus empréstimos — não é um papel interno e não possui acesso a telas de gestão. A tela de Gestão de Usuários (/usuarios) lista e gerencia exclusivamente os papéis internos.',
          tip: 'Papéis internos = Administrador, Operador de Diretoria e Operador. Leitores são geridos exclusivamente em Leitores (/leitores).',
        },
        {
          number: 3,
          title: 'Proteção de Comandos Sensíveis (Exclusividade do Administrador)',
          detail:
            'Para preservar a integridade da casa e evitar alterações acidentais, comandos críticos são blindados e restritos ao Administrador: criação de novos operadores/usuários com papéis internos, promoção de um leitor ao papel interno de operador (pelo modal do leitor em Leitores), redefinição de senha de outro usuário no painel e rotinas manuais de expurgo de auditoria. Tentativas de disparar essas operações sem privilégio de administrador são rejeitadas pelo sistema com aviso de permissão negada.',
        },
        {
          number: 4,
          title: 'Política de Senha Segura (Mínimo de 8 Caracteres)',
          detail:
            'Todas as senhas cadastradas no sistema — seja na criação de novos usuários, cadastro de leitores, primeiro acesso ou redefinição pessoal de senha — exigem o comprimento mínimo obrigatório de 8 caracteres. Os botões de envio permanecem bloqueados enquanto a exigência de 8 caracteres não for satisfeita.',
        },
        {
          number: 5,
          title: 'Boas Práticas de Dados Pessoais e Privacidade',
          detail:
            'A Biblioteca CEP adota o princípio da minimização de dados: são coletados apenas Nome Completo, E-mail, Telefones (celular/fixo), cursos frequentados na CEP e foto voluntária de identificação. Número de CPF NÃO é coletado em nenhuma tela nem armazenado em banco de dados.',
          tip: 'A ausência intencional de CPF simplifica o atendimento no balcão e resguarda a privacidade dos frequentadores.',
        },
        {
          number: 6,
          title: 'Privacidade na Tela Inicial e Ocultação de Métricas Internas',
          detail:
            'Na página inicial do sistema (/), visitantes sem autenticação e leitores comuns visualizam apenas métricas institucionais do acervo (títulos catalogados e disponibilidade física) e a pesquisa rápida. Indicadores de circulação — "Empréstimos Ativos", contagem de atrasos, "Leitores Cadastrados", reservas aguardando liberação e os badges numéricos do cabeçalho — são estritamente ocultados para visitantes e leitores, sendo carregados e exibidos unicamente após login de um papel interno (admin, operador ou operador_diretoria).',
        },
        {
          number: 7,
          title: 'Trilha de Auditoria e Expurgo Mensal Automatizado',
          detail:
            'Todas as transições relevantes de estado (criação de usuários, alterações de papel, concessão de acesso à diretoria, movimentações de acervo e devoluções) registram uma trilha de auditoria contendo o operador responsável, data/hora e o estado anterior e novo do registro. Para evitar acúmulo desnecessário de dados históricos e manter a base leve, o sistema conta com uma rotina mensal automatizada de expurgo dos registros mais antigos.',
        },
      ],
      rules: [
        'Papéis internos são estritamente: Administrador, Operador e Operador de Diretoria.',
        'Na tela inicial (/), contadores de empréstimos, leitores e reservas pendentes só aparecem para papéis internos autenticados; visitantes veem somente acervo público.',
        'A listagem de Gestão de Usuários (/usuarios) exibe exclusivamente os papéis internos do sistema.',
        'O perfil de Leitor é gerido na tela de Leitores (/leitores) e não tem acesso às ferramentas operacionais ou telas de gestão.',
        'A criação de qualquer usuário com papel interno é permitida exclusivamente a administradores.',
        'A promoção de um leitor ao papel interno de operador é exclusiva do Administrador e mantém a mesma conta de acesso, preservando o histórico de empréstimos.',
        'CPF nunca é solicitado aos leitores ou à equipe em formulários do sistema.',
        'Todas as senhas sem exceção exigem comprimento mínimo de 8 caracteres.',
        'Registros da trilha de auditoria preservam quem realizou cada transição com histórico de estado anterior e novo.',
      ],
      example: {
        title: 'Exemplo: Operador tentando criar novo usuário interno',
        context:
          'Um voluntário logado como Operador acessa as configurações e tenta criar uma conta com papel Operador de Diretoria.',
        action:
          'O sistema bloqueia a ação e informa que a criação de papéis internos é exclusiva do Administrador.',
        result:
          'A tentativa não é processada, preservando a governança e o controle de acesso do centro espírita.',
        type: 'warning',
      },
      systemMessages: [
        {
          text: 'Acesso negado: a criação de usuários com papel interno é restrita exclusivamente ao papel Administrador.',
          meaning:
            'Apenas administradores podem conceder ou criar novos papéis internos no sistema.',
        },
        {
          text: 'A senha deve conter no mínimo 8 caracteres.',
          meaning:
            'A senha digitada não atende à política mínima de 8 dígitos/caracteres do sistema.',
        },
      ],
    },
    {
      id: 'op-direitos-titular-lgpd',
      shortTitle: 'Fluxo de Direitos do Titular (LGPD)',
      title: 'Fluxo de Direitos do Titular (LGPD)',
      profile: 'operador',
      category: 'Administração e Sistema',
      icon: ShieldCheck,
      screenUrl: '/leitores',
      screenButtonText: 'Abrir Leitores',
      summary:
        'Como a equipe atende um pedido do leitor (titular dos dados): identificar quem pede, localizar o cadastro, atender cada direito na tela certa do sistema, cumprir os prazos e registrar a demanda.',
      prerequisites: [
        'Estar conectado com um papel interno (Administrador, Operador de Diretoria ou Operador).',
        'Ter lido a Política de Privacidade publicada pela biblioteca.',
      ],
      steps: [
        {
          number: 1,
          title: 'Identificar o titular',
          detail:
            'Confirme quem está pedindo antes de mostrar ou alterar qualquer dado. Peça nome completo e o e-mail cadastrado, ou faça a conferência presencial com documento de identificação no balcão. Não solicite CPF: ele não é coletado pela biblioteca. Pedidos feitos por terceiros só são atendidos com procuração ou representação legal comprovada.',
        },
        {
          number: 2,
          title: 'Localizar o cadastro em Leitores',
          detail:
            'Abra a tela Leitores (/leitores) e busque pelo nome ou pelo e-mail. Confira se o cadastro encontrado é mesmo do titular (nome, e-mail e telefone). Havendo homônimos, use o e-mail para diferenciar.',
          tip: 'Nunca comente dados de um cadastro com quem não é o titular, nem por telefone ou balcão.',
        },
        {
          number: 3,
          title: 'Acesso: confirmar e entregar a cópia dos dados',
          detail:
            'Abra o cadastro do leitor para conferir os dados pessoais existentes (nome, e-mail, telefones, cursos e foto, se houver) e o histórico de empréstimos e reservas pelo botão de histórico do próprio leitor. Para uma cópia formal, use a exportação da base em Configurações, que gera o arquivo com os dados cadastrados, e entregue ao titular apenas as informações que dizem respeito a ele.',
        },
        {
          number: 4,
          title: 'Correção: editar o cadastro',
          detail:
            'Se o titular apontar dado incompleto, incorreto ou desatualizado, corrija-o na edição do cadastro em Leitores. Cada alteração fica registrada na trilha de auditoria com o responsável e a data. Confirme ao titular quais campos foram alterados.',
        },
        {
          number: 5,
          title: 'Informação sobre compartilhamento',
          detail:
            'Explique ao titular, com base na Política de Privacidade, que os dados não são vendidos nem cedidos para fins comerciais e que são tratados apenas pelos serviços técnicos de infraestrutura que mantêm o sistema e pelas equipes internas com papel no sistema.',
        },
        {
          number: 6,
          title: 'Eliminação: exclusão restrita ao administrador',
          detail:
            'Pedidos de eliminação são atendidos pelo Administrador, em Leitores, com a exclusão do cadastro. Operadores encaminham o pedido ao Administrador e não excluem cadastros. Antes de excluir, verifique se há registros que a lei exija manter; esses casos devem ser justificados no registro da demanda.',
          tip: 'Se houver empréstimo em aberto, resolva a devolução antes de concluir a eliminação.',
        },
        {
          number: 7,
          title: 'Revogação do consentimento',
          detail:
            'Se o titular revogar o consentimento dado no cadastro, registre o pedido e desative o cadastro de leitor em Leitores, sem perder o registro da revogação. Informe ao titular as consequências para empréstimos e reservas.',
        },
        {
          number: 8,
          title: 'Conferir movimentações em Histórico',
          detail:
            'A tela Histórico (/historico) mostra as movimentações registradas no sistema, como empréstimos, devoluções e alterações. Use-a para conferir o que já aconteceu com o cadastro antes de responder ao titular.',
        },
        {
          number: 9,
          title: 'Prazo e registro da demanda',
          detail:
            'Recomendamos responder em até 15 dias corridos a partir do recebimento do pedido. Registre o número do protocolo, a data de recebimento, a forma de confirmação de identidade, a ação tomada, a data da resposta e o responsável, em registro próprio da biblioteca. O sistema não possui módulo específico de pedidos do titular.',
          tip: 'Guarde o modelo de resposta enviado junto com o protocolo, para comprovar o atendimento.',
        },
      ],
      rules: [
        'O atendimento de um pedido começa pela identificação do titular; CPF não é solicitado.',
        'Dados de leitores são consultados e corrigidos somente na tela Leitores (/leitores).',
        'A exclusão de cadastro de leitor é exclusiva do Administrador.',
        'Toda correção fica registrada na trilha de auditoria com responsável e data.',
        'Pedidos devem ser respondidos em até 15 dias corridos, com protocolo e registro da demanda.',
      ],
      responseTemplate: `Assunto: Resposta ao seu pedido sobre dados pessoais - Biblioteca [Cecília Braga / Rino Curti]

Olá, [nome do titular].

Recebemos o seu pedido em [data] e confirmamos a sua identidade por [forma de confirmação]. O número do seu protocolo é [protocolo].

Segue a resposta a cada direito solicitado:

1. Confirmação e cópia dos seus dados: seus dados cadastrados foram localizados na biblioteca. A cópia é gerada pela exportação de dados do sistema e foi enviada por [forma de envio].

2. Correção de dados: os campos [lista de campos] foram corrigidos em [data], na ficha do seu cadastro.

3. Compartilhamento: seus dados não são vendidos nem cedidos a terceiros. São tratados apenas pelos serviços técnicos que mantêm o sistema da biblioteca e pelas pessoas com papel interno na biblioteca, conforme a Política de Privacidade.

4. Eliminação: o seu cadastro foi excluído em [data] pelo administrador do sistema. [Ou: o pedido de eliminação está em análise e será respondido até [data], pois há registros que devemos manter por exigência legal: (descrever).]

5. Revogação do consentimento: registrada em [data]. Seu cadastro de leitor foi desativado e os empréstimos e reservas em aberto foram informados a você.

Se tiver dúvidas, responda a este e-mail ou procure a equipe da biblioteca, citando o seu protocolo.

Atenciosamente,
[nome e função de quem responde]
Biblioteca [Cecília Braga / Rino Curti]
`,
    },
    {
      id: 'op-suporte-melhorias',
      shortTitle: 'Suporte e Melhorias',
      title: 'Suporte e Melhorias: Registro de Ocorrências e Análise pelo Administrador',
      profile: 'operador',
      category: 'Administração e Sistema',
      icon: LifeBuoy,
      screenUrl: '/configuracoes',
      screenButtonText: 'Abrir Configurações do Sistema',
      summary:
        'Como todo usuário logado registra sugestões, melhorias, erros/falhas e dúvidas, e como o Administrador analisa, registra a solução aplicada, exclui e consulta essas ocorrências.',
      prerequisites: [
        'Estar logado em qualquer perfil (Administrador, Operador, Operador de Diretoria ou Leitor) para registrar uma ocorrência.',
        'Estar logado como Administrador para analisar, excluir e consultar as ocorrências nas Configurações.',
      ],
      steps: [
        {
          number: 1,
          title: 'Abrir o botão "Suporte e Melhorias"',
          detail:
            'Use o botão "Suporte e Melhorias" no quadro "Pensou em algo ou encontrou uma falha?", ao final da Página Inicial ou do Manual do Sistema.',
        },
        {
          number: 2,
          title: 'Preencher a ocorrência',
          detail:
            'A janela mostra o nome do usuário logado (preenchido automaticamente). Escolha o assunto no seletor (inclui "Melhorias", "Erro/Falha", "Dúvida" e "Outro") e descreva a situação na caixa de texto.',
          tip: 'Assunto e descrição são obrigatórios: campos vazios não são aceitos.',
        },
        {
          number: 3,
          title: 'Registrar ou cancelar',
          detail:
            'Clique em "Registrar" para gravar a ocorrência, com a identificação de quem registrou e a data e hora do registro. Clique em "Cancelar" para fechar a janela sem gravar.',
        },
        {
          number: 4,
          title: 'Analisar a ocorrência (Administrador)',
          detail:
            'Em Configurações do Sistema, abra a aba "Suporte e Melhorias". Clique em "Marcar como analisado" para abrir a janela de "Solução aplicada", edite o texto e salve: a ocorrência é gravada com a solução e marcada como Analisado.',
        },
        {
          number: 5,
          title: 'Excluir uma ocorrência (Administrador)',
          detail:
            'Na mesma aba, use o botão de lixeira da ocorrência e confirme a exclusão na janela de confirmação.',
          tip: 'A aba "Suporte e Melhorias" fica visível somente para o Administrador, e a exclusão também é protegida no banco de dados.',
        },
        {
          number: 6,
          title: 'Consultar o relatório',
          detail:
            'Em Relatórios e Histórico (/historico), abra a aba "Suporte". O relatório é somente leitura: traz busca, filtros, totais, a coluna "Solução aplicada", exportação em CSV e impressão/PDF.',
        },
      ],
      rules: [
        'Qualquer usuário logado pode registrar ocorrências; visitantes deslogados não veem o botão.',
        'O relatório em /historico não permite editar nem excluir ocorrências: a análise é feita apenas pela aba das Configurações.',
        'Ao efetuar login, um popup lembra de usar o "Suporte e Melhorias". O usuário pode marcar "Não apresentar esta mensagem novamente", escolha gravada para o próprio usuário.',
        'O Administrador pode reexibir o popup para todos em Configurações → Parâmetros Gerais, card "Popup de Suporte e Melhorias", limpando a escolha de todos.',
        'O texto de horário de atendimento exibido no quadro da Página Inicial é configurado em Configurações → Parâmetros Gerais, card "Configuração Geral da Biblioteca", campo "Horário de atendimento".',
      ],
    },
  ]

  // Lista de tópicos para Leitores
  const readerTopics: ManualTopic[] = [
    {
      id: 'leitor-suporte-melhorias',
      shortTitle: 'Suporte e Melhorias',
      title: 'Reportar Sugestão, Erro ou Dúvida ao Administrador (Suporte e Melhorias)',
      profile: 'leitor',
      category: 'Conta e Acesso',
      icon: LifeBuoy,
      summary:
        'Como usar o botão "Suporte e Melhorias", no fim do Manual do Sistema, para enviar uma ocorrência (sugestão, erro/falha, dúvida ou outro assunto) ao administrador da biblioteca.',
      steps: [
        {
          number: 1,
          title: 'Abrir o Manual do Sistema',
          detail:
            'Abra o Manual do Sistema (ou o fim da Página Inicial) e localize o quadro de ajuda "Pensou em algo ou encontrou uma falha?".',
        },
        {
          number: 2,
          title: 'Clicar no botão "Suporte e Melhorias"',
          detail:
            'O botão abre uma janela com o seu nome de usuário já exibido (somente leitura), um seletor de "Assunto" e uma caixa de texto para a descrição.',
        },
        {
          number: 3,
          title: 'Escolher o assunto e descrever a ocorrência',
          detail:
            'Selecione o assunto entre: Sugestão de melhoria, Erro/Falha, Dúvida ou Outro. Em seguida, escreva a descrição detalhada do ocorrido ou da sua ideia.',
          tip: 'Assunto e descrição são obrigatórios: o sistema não registra a ocorrência sem eles.',
        },
        {
          number: 4,
          title: 'Registrar ou Cancelar',
          detail:
            'Clique em "Registrar" para gravar a ocorrência para análise do administrador, ou em "Cancelar" para fechar a janela sem gravar nada.',
        },
      ],
      rules: [
        'O nome do usuário exibido na janela é o da conta logada e não pode ser alterado.',
        'A ocorrência registrada é visualizada apenas pelo administrador, na aba "Suporte e Melhorias" das Configurações.',
      ],
      example: {
        title: 'Exemplo: sugerindo uma melhoria',
        context: 'Um leitor percebe que as capas demoram a carregar no celular.',
        action:
          'Ele abre o Manual, clica em "Suporte e Melhorias", escolhe o assunto "Sugestão de melhoria" e descreve a situação.',
        result:
          'Ao clicar em "Registrar", a janela confirma o envio e fecha. O administrador analisará a ocorrência nas Configurações.',
        type: 'success',
      },
    },
    {
      id: 'leitor-autocadastro',
      shortTitle: 'Criar Conta (Autocadastro)',
      title: 'Como se Cadastrar na Biblioteca pela Tela de Login',
      profile: 'leitor',
      category: 'Conta e Acesso',
      icon: UserPlus,
      screenUrl: '/login',
      screenButtonText: 'Ir para Tela de Login',
      summary:
        'Passo a passo para novos frequentadores solicitarem seu cadastro de leitor diretamente pelo navegador ou celular.',
      steps: [
        {
          number: 1,
          title: 'Acessar a tela de Login',
          detail: 'No canto superior direito da página inicial, clique no botão verde "Entrar".',
        },
        {
          number: 2,
          title: 'Clicar em "Cadastrar-se como Leitor"',
          detail:
            'Abaixo dos campos de e-mail e senha, clique no botão "Cadastrar-se como Leitor".',
        },
        {
          number: 3,
          title: 'Preencher seus dados de contato',
          detail:
            'Informe seu Nome Completo, Telefone Celular com WhatsApp e seu melhor E-mail para contato.',
        },
        {
          number: 4,
          title: 'Validação de E-mail em Tempo Real',
          detail:
            'O sistema verifica se o domínio do seu e-mail é real e ativo. E-mails temporários ou descartáveis (ex: @10minutemail, @tempmail) são bloqueados.',
          tip: 'Você pode usar qualquer provedor de e-mail autêntico (Gmail, Hotmail, Outlook, Yahoo, empresa, etc.).',
        },
        {
          number: 5,
          title: 'Adicionar Cursos Frequentados na CEP',
          detail:
            'Informe os cursos ou atividades que você frequenta na Coligação Espírita Progressista (ex: Centro de Estudos, Curso Básico de Espiritismo, Educação Evangélica).',
        },
        {
          number: 6,
          title: 'Foto de Perfil (Opcional)',
          detail:
            'Você pode enviar uma foto sua ou colar diretamente da área de transferência para facilitar sua identificação no balcão de empréstimos.',
        },
        {
          number: 7,
          title: 'Enviar Solicitação',
          detail:
            'Clique em "Enviar Solicitação de Cadastro". Não é necessário criar senha agora: a solicitação irá para validação dos operadores voluntários da CEP.',
        },
      ],
      rules: [
        'Cadastros duplicados com o mesmo e-mail não são permitidos.',
        'Após aprovação pela equipe, você receberá o e-mail de primeiro acesso.',
      ],
      example: {
        title: 'Exemplo: Autocadastro no domingo antes da palestra',
        context: 'Mariana acessa a biblioteca pelo celular antes de começar o estudo.',
        action:
          'Ela clica em "Cadastrar-se como Leitor", preenche nome, WhatsApp e e-mail e envia.',
        result:
          'A tela exibe a confirmação: "Solicitação enviada com sucesso! Aguarde a aprovação do operador para receber seu link de acesso."',
        type: 'success',
      },
    },
    {
      id: 'leitor-primeiro-acesso',
      shortTitle: 'Primeiro Acesso e Senha',
      title: 'Definição de Senha e Ativação do Primeiro Acesso',
      profile: 'leitor',
      category: 'Conta e Acesso',
      icon: KeyRound,
      screenUrl: '/login',
      screenButtonText: 'Ir para Login',
      summary: 'O que fazer ao receber a mensagem de boas-vindas com o link de definição de senha.',
      steps: [
        {
          number: 1,
          title: 'Abrir sua Caixa de Entrada',
          detail:
            'Procure pelo e-mail com remetente institucional "Biblioteca da Coligação Espírita Progressista (CEP)". Verifique também a pasta de Spam ou Lixo Eletrônico.',
        },
        {
          number: 2,
          title: 'Clicar no link recebido',
          detail:
            'Clique no botão ou link "Definir Minha Senha". Atenção: o link expira em exatamente 1 hora após o envio.',
        },
        {
          number: 3,
          title: 'Criar sua Senha Definitiva',
          detail:
            'Você será direcionado para a página "Primeiro Acesso — Defina sua Senha". Digite sua senha pessoal de no mínimo 8 caracteres e confirme.',
        },
        {
          number: 4,
          title: 'Login Automático',
          detail:
            'Após salvar sua senha, você será autenticado automaticamente e terá acesso completo para solicitar livros e consultar seus empréstimos.',
        },
      ],
      rules: [
        'Se o link expirar (passar de 1 hora), ao clicar você verá um aviso de "Link expirado". Nesse caso, basta solicitar ao operador que clique em "Reenviar Link" no balcão.',
      ],
      example: {
        title: 'Exemplo: Leitora ativando conta pelo celular',
        context: 'Camila recebe o e-mail às 15h. Às 15h20 ela abre o link no smartphone.',
        action: 'Camila digita sua senha pessoal de 8 caracteres e clica em "Salvar Nova Senha".',
        result:
          'O sistema confirma a redefinição e direciona Camila diretamente para a página inicial da Biblioteca CEP já conectada.',
        type: 'success',
      },
    },
    {
      id: 'leitor-minha-conta',
      shortTitle: 'Minha Conta e Reservas',
      title: 'Acompanhar Empréstimos Ativos, Prazos e Fila de Espera',
      profile: 'leitor',
      category: 'Conta e Acesso',
      icon: UserCheck,
      screenUrl: '/emprestimos',
      screenButtonText: 'Ver Meus Empréstimos',
      summary:
        'Como consultar os livros que estão emprestados, datas de devolução previstas, posição na fila e etiquetas da biblioteca de origem.',
      steps: [
        {
          number: 1,
          title: 'Acessar "Meus Dados" ou "Minha Conta"',
          detail:
            'Clique no seu nome/avatar no canto superior direito para abrir o menu do usuário e clique em "Empréstimos", "Reservas" ou "Meus Dados".',
        },
        {
          number: 2,
          title: 'Verificar Empréstimos Ativos e Prazos',
          detail:
            'Na tela de Empréstimos, veja os livros em sua posse e a data limite de devolução. Fique atento aos alertas coloridos para evitar atrasos.',
        },
        {
          number: 3,
          title: 'Identificar a Biblioteca de Origem',
          detail:
            'Cada item exibe a etiqueta da biblioteca correspondente: "Biblioteca Cecília Braga" (acervo geral) ou "Biblioteca Rino Curti" (Diretoria).',
        },
        {
          number: 4,
          title: 'Acompanhar Posição na Fila de Reservas',
          detail:
            'Na tela de Reservas, você vê sua posição na fila de espera (ex: 1º da fila). Assim que o exemplar for devolvido por quem o estava lendo, ele ficará reservado para você por 4 dias úteis.',
        },
        {
          number: 5,
          title: 'Atualizar Dados de Contato e Foto',
          detail:
            'Em "Meus Dados", você pode manter seu telefone WhatsApp atualizado e alterar sua foto de perfil.',
        },
      ],
      rules: [
        'Mantenha seu telefone com DDD e e-mail sempre em dia para receber avisos sobre a disponibilidade de reservas.',
      ],
      example: {
        title: 'Exemplo: Leitor verificando devolução',
        context: 'Lucas entra na conta para ver quando deve devolver seu livro.',
        action: 'Acessa o menu Empréstimos no cabeçalho.',
        result:
          'Visualiza o livro "Paulo e Estêvão" com a etiqueta "Biblioteca Cecília Braga" e a devolução prevista para a próxima quarta-feira.',
        type: 'info',
      },
    },
    {
      id: 'leitor-inicio-colecoes',
      shortTitle: 'Nossas Bibliotecas e Coleções',
      title: 'Página Inicial: Conhecendo as Bibliotecas Cecília Braga e Rino Curti',
      profile: 'leitor',
      category: 'Navegação no Catálogo',
      icon: Building2,
      screenUrl: '/',
      screenButtonText: 'Ver Página Inicial',
      summary:
        'Como navegar pela página inicial da biblioteca, entender os dados públicos do acervo e identificar as coleções disponíveis na CEP.',
      steps: [
        {
          number: 1,
          title: 'Acessar a Página Inicial e Métricas Abertas',
          detail:
            'Na página inicial, qualquer visitante ou leitor tem acesso aberto às informações da casa: banner institucional com prazo de empréstimos (15 dias), barra de pesquisa rápida no acervo, destaques recentes e aos indicadores públicos "Títulos no Acervo" e "Disponíveis para Empréstimo".',
        },
        {
          number: 2,
          title: 'Privacidade de Leitores e Empréstimos na Tela Inicial',
          detail:
            'Para proteger a privacidade da comunidade e dos frequentadores da CEP, as informações operacionais de circulação (empréstimos ativos, atrasos, leitores cadastrados e reservas aguardando liberação) não são exibidas publicamente na tela inicial nem para leitores comuns — esses cards aparecem exclusivamente para a equipe interna de atendimento (operadores e administradores) após efetuarem login.',
          tip: 'Seus próprios empréstimos e reservas particulares continuam visíveis na sua área pessoal em "Empréstimos" e "Reservas".',
        },
        {
          number: 3,
          title: 'Biblioteca Cecília Braga (Acervo Geral)',
          detail:
            'Reúne obras da Doutrina Espírita, romances, estudos, mediunidade, obras básicas de Allan Kardec, obras de Chico Xavier, Divaldo Franco e literatura infantojuvenil. Disponível para TODOS os leitores cadastrados.',
        },
        {
          number: 4,
          title: 'Biblioteca Rino Curti (Acervo Restrito)',
          detail:
            'Acervo especial de obras históricas, documentos da casa e títulos sob guarda da Diretoria Executiva da CEP. Acesso sinalizado por Etiqueta especial e permitido para membros autorizados.',
        },
      ],
      rules: [
        'Visitantes sem login e leitores comuns visualizam apenas as métricas públicas do acervo (títulos totais e exemplares disponíveis), além da busca e destaques.',
        'Dados globais de leitores cadastrados e empréstimos em andamento são reservados à equipe operacional.',
        'Leitores comuns podem visualizar os títulos de ambas as bibliotecas, mas a solicitação de obras da Coleção Diretoria requer permissão específica no cadastro.',
      ],
    },
    {
      id: 'leitor-acervo-solicitar',
      shortTitle: 'Buscar Livros e Pré-Reserva',
      title: 'Consultar Disponibilidade e "Solicitar Livro" (Pré-Reserva)',
      profile: 'leitor',
      category: 'Navegação no Catálogo',
      icon: Search,
      screenUrl: '/acervo',
      screenButtonText: 'Buscar no Acervo',
      summary:
        'Como pesquisar livros por título, autor ou código e enviar um pedido de reserva com um clique.',
      steps: [
        {
          number: 1,
          title: 'Navegar até a página Acervo',
          detail: 'Clique em "Acervo" no menu superior.',
        },
        {
          number: 2,
          title: 'Pesquisar a obra desejada',
          detail:
            'Use a barra de pesquisa para digitar o nome do livro, autor espírita, médium ou código da obra. Você também pode filtrar por categoria (ex: Filosofia, Romance, Infantojuvenil).',
        },
        {
          number: 3,
          title: 'Checar a Disponibilidade de Exemplares',
          detail:
            'No card do livro, veja o indicador de exemplares: se houver exemplares disponíveis (verde), você pode solicitá-lo para retirada. Se estiver emprestado, você pode entrar na fila de espera.',
        },
        {
          number: 4,
          title: 'Clicar em "Solicitar Livro"',
          detail:
            'Clique no botão "Solicitar Livro". Uma janela abrirá com os detalhes da solicitação.',
        },
        {
          number: 5,
          title: 'Confirmar a Pré-Reserva',
          detail:
            'Clique em "Confirmar Solicitação". O sistema registrará sua intenção e exibirá a confirmação oficial.',
        },
        {
          number: 6,
          title: 'Acompanhar ou Cancelar Solicitação',
          detail:
            'Na tela "Reservas e Fila de Espera" ou "Controle de Empréstimos e Devoluções", você pode visualizar todas as solicitações com o selo "Aguardando Liberação" e, se desistir ou não puder comparecer, clicar em "Cancelar Solicitação" a qualquer momento antes da validação do operador.',
        },
      ],
      systemMessages: [
        {
          text: 'Solicitação enviada, aguardando validação do operador',
          meaning:
            'Sua solicitação foi registrada no sistema. O operador da biblioteca irá processá-la e você receberá o aviso para retirar.',
        },
        {
          text: 'Solicitação cancelada com sucesso',
          meaning:
            'Sua solicitação pendente foi cancelada por você e não precisará mais ser validada pelo operador.',
        },
        {
          text: 'Não há disponibilidade para mais reservas.',
          meaning:
            'A fila máxima deste livro (2 leitores) já foi atingida. Aguarde a devolução dos exemplares.',
        },
      ],
      rules: [
        'Limite por leitor: você pode ter no máximo 4 empréstimos ativos e 4 reservas simultâneas.',
        'Se você já tiver 4 livros ou reservas ativas, precisará concluir ou cancelar alguma antes.',
        'Cancelamento de solicitações: o leitor pode cancelar seus próprios pedidos pendentes de liberação diretamente na tela de reservas ou de empréstimos.',
      ],
      example: {
        title: 'Exemplo: Solicitando e Acompanhando "Missionários da Luz"',
        context: 'O leitor Fernando deseja estudar a obra no próximo sábado.',
        action: 'Localiza o livro no acervo e clica no botão "Solicitar Livro".',
        result:
          'O sistema exibe o aviso: "Solicitação enviada, aguardando validação do operador". Na tela de Reservas, Fernando visualiza o pedido com selo "Aguardando Liberação" e a opção de "Cancelar Solicitação" caso necessário.',
        type: 'success',
      },
    },
  ]

  // Tópicos filtrados pela busca e pela aba ativa
  const currentTopics = useMemo(() => {
    const list = activeTab === 'operador' ? operatorTopics : readerTopics
    if (!searchFilter.trim()) return list
    const q = searchFilter.toLowerCase()
    return list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.shortTitle.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.steps.some(
          (s) => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q),
        ) ||
        (t.rules && t.rules.some((r) => r.toLowerCase().includes(q))) ||
        (t.systemMessages &&
          t.systemMessages.some(
            (m) => m.text.toLowerCase().includes(q) || m.meaning.toLowerCase().includes(q),
          )),
    )
  }, [activeTab, searchFilter])

  // Categorias únicas para agrupar o sumário
  const categories = useMemo(() => {
    const set = new Set<string>()
    currentTopics.forEach((t) => set.add(t.category))
    return Array.from(set)
  }, [currentTopics])

  const scrollToTopic = (id: string) => {
    setActiveSectionId(id)
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Cabeçalho Institucional do Manual */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 opacity-10 pointer-events-none">
          <BookOpen className="w-80 h-80" />
        </div>

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-100 text-xs font-semibold backdrop-blur-xs border border-white/20">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Documentação Oficial e Guia Operacional — Biblioteca CEP v4.0</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
            Manual do Sistema
          </h1>
          <p className="text-emerald-100 text-xs sm:text-sm md:text-base leading-relaxed">
            Roteiros passo a passo com exemplos concretos, regras institucionais e mensagens do
            sistema aplicados às coleções da Coligação Espírita Progressista (CEP) — Biblioteca
            Cecília Braga (Acervo Geral) e Biblioteca Rino Curti (Diretoria).
          </p>

          <div className="pt-2 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 bg-black/20 px-3 py-1 rounded-lg border border-white/10">
              <Clock className="w-3.5 h-3.5 text-emerald-300" />
              Retirada: 4 dias úteis (sábado conta)
            </span>
            <span className="inline-flex items-center gap-1.5 bg-black/20 px-3 py-1 rounded-lg border border-white/10">
              <BookmarkCheck className="w-3.5 h-3.5 text-emerald-300" />
              Fila máxima: 2 leitores por obra
            </span>
            <span className="inline-flex items-center gap-1.5 bg-black/20 px-3 py-1 rounded-lg border border-white/10">
              <Repeat className="w-3.5 h-3.5 text-emerald-300" />
              Limites: até 4 empréstimos e 4 reservas
            </span>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <Button
              asChild
              size="sm"
              className="bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs gap-1.5 shadow-sm"
            >
              <Link to="/primeiros-passos">
                <Sparkles className="w-3.5 h-3.5 text-amber-800" />
                <span>Novo Operador? Ver Guia de 1 Página (Primeiros Passos)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white font-semibold text-xs gap-1.5 shadow-sm"
            >
              <Link to="/especificacoes-tecnicas">
                <FileCode className="w-3.5 h-3.5" />
                <span>Especificações Técnicas e Segurança (LGPD)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Barra de Filtro e Alternância de Perfil */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        {/* Alternância de Abas por Perfil */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-full md:w-auto">
          <Button
            type="button"
            variant={activeTab === 'operador' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('operador')}
            className={`flex-1 md:flex-none text-xs font-semibold gap-1.5 ${
              activeTab === 'operador'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Perfil: Operador e Administrador</span>
            <Badge
              variant="secondary"
              className={`text-[10px] ml-1 px-1.5 py-0 ${
                activeTab === 'operador' ? 'bg-white/20 text-white' : 'bg-slate-200'
              }`}
            >
              {operatorTopics.length}
            </Badge>
          </Button>

          <Button
            type="button"
            variant={activeTab === 'leitor' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('leitor')}
            className={`flex-1 md:flex-none text-xs font-semibold gap-1.5 ${
              activeTab === 'leitor'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Perfil: Leitor</span>
            <Badge
              variant="secondary"
              className={`text-[10px] ml-1 px-1.5 py-0 ${
                activeTab === 'leitor' ? 'bg-white/20 text-white' : 'bg-slate-200'
              }`}
            >
              {readerTopics.length}
            </Badge>
          </Button>
        </div>

        {/* Campo de Busca Rápida de Tópicos */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar funcionalidade, botão, regra ou mensagem de erro..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="pl-9 text-xs sm:text-sm bg-slate-50 border-slate-200 focus:bg-white"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Botão de Sumário Mobile */}
      <div className="lg:hidden flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-200">
        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-emerald-600" />
          Navegação por Sumário
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs h-7 bg-white"
          onClick={() => setMobileTocOpen(!mobileTocOpen)}
        >
          {mobileTocOpen ? 'Recolher Sumário' : 'Expandir Sumário'}
        </Button>
      </div>

      {/* Banner de Destaque para Primeiros Passos no Perfil Operador */}
      {activeTab === 'operador' && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/70 border border-emerald-300 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-2xs shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                É seu primeiro dia como operador ou precisa de um resumo rápido?
                <Badge className="bg-emerald-200 text-emerald-900 border-emerald-300 text-[10px]">
                  1 Página
                </Badge>
              </h3>
              <p className="text-xs text-emerald-800 mt-0.5">
                Consulte o roteiro condensado com o fluxo de ponta a ponta: cadastros, aprovações,
                empréstimos e regras de ouro em 3 minutos.
              </p>
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shrink-0 gap-1.5 shadow-xs"
          >
            <Link to="/primeiros-passos">
              <span>Abrir Primeiros Passos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Layout Principal: Sumário Lateral + Conteúdo Central */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sumário Lateral Fixo (Desktop) e Colapsável (Mobile) */}{' '}
        <aside className={`lg:col-span-4 space-y-4 ${mobileTocOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="sticky top-20 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Índice de Tópicos
                </h2>
              </div>
              <Badge variant="outline" className="text-[10px] font-mono">
                {currentTopics.length} tópico(s)
              </Badge>
            </div>

            {/* Lista Agrupada por Categoria */}
            <div className="space-y-4">
              {categories.map((cat) => {
                const topicsInCat = currentTopics.filter((t) => t.category === cat)
                if (topicsInCat.length === 0) return null

                return (
                  <div key={cat} className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block px-2">
                      {cat}
                    </span>
                    <nav className="space-y-1">
                      {topicsInCat.map((topic) => {
                        const Icon = topic.icon
                        const isActive = activeSectionId === topic.id
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => {
                              scrollToTopic(topic.id)
                              setMobileTocOpen(false)
                            }}
                            className={`w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? 'text-emerald-600' : 'text-slate-400'
                                }`}
                              />
                              <span className="truncate">{topic.shortTitle}</span>
                            </span>
                            <ChevronRight
                              className={`w-3 h-3 shrink-0 ${
                                isActive ? 'text-emerald-600' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        )
                      })}
                    </nav>
                  </div>
                )
              })}
            </div>

            {/* Dica do Perfil no Rodapé do Sumário */}
            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg">
              <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {activeTab === 'operador'
                  ? 'Você está visualizando os procedimentos de retaguarda para operadores e administradores.'
                  : 'Você está visualizando o roteiro de autoatendimento, pesquisa e solicitação para os leitores.'}
              </span>
            </div>
          </div>
        </aside>
        {/* Área Central de Conteúdo dos Roteiros */}
        <main className="lg:col-span-8 space-y-6">
          {currentTopics.length === 0 ? (
            <Card className="border-dashed border-2 border-slate-200 p-12 text-center bg-white">
              <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">Nenhum tópico encontrado</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Não localizamos nenhuma instrução que coincida com a pesquisa "
                <strong>{searchFilter}</strong>". Tente buscar por palavras-chave como "empréstimo",
                "retirada", "reserva", "feriado" ou "senha".
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchFilter('')}
                className="mt-4 text-xs"
              >
                Limpar Busca
              </Button>
            </Card>
          ) : (
            currentTopics.map((topic) => {
              const Icon = topic.icon
              return (
                <article
                  key={topic.id}
                  id={topic.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden transition-all scroll-mt-20 hover:border-emerald-300"
                >
                  {/* Cabeçalho do Tópico */}
                  <div className="p-5 sm:p-6 border-b border-slate-100 space-y-3 bg-gradient-to-b from-slate-50/50 to-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
                          <Icon className="w-5 h-5" />
                        </span>
                        <div>
                          <Badge
                            variant="secondary"
                            className="text-[10px] uppercase tracking-wider font-semibold text-slate-600 mb-0.5"
                          >
                            {topic.category}
                          </Badge>
                          <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                            {topic.title}
                          </h2>
                        </div>
                      </div>

                      {topic.screenUrl && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="text-xs h-8 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 gap-1.5 shadow-2xs"
                        >
                          <Link to={topic.screenUrl}>
                            <span>{topic.screenButtonText || 'Abrir Tela'}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {topic.summary}
                    </p>

                    {/* Pré-requisitos se houver */}
                    {topic.prerequisites && topic.prerequisites.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Pré-requisito:</span>
                        {topic.prerequisites.map((req, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="text-[11px] bg-slate-50 text-slate-600 border-slate-200"
                          >
                            {req}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-5 sm:p-6 space-y-6">
                    {/* Roteiro Passo a Passo Numerado */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                        Roteiro Passo a Passo
                      </h3>

                      <ol className="space-y-3 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                        {topic.steps.map((step) => (
                          <li
                            key={step.number}
                            className="relative pl-9 flex flex-col gap-1 text-xs sm:text-sm"
                          >
                            <span className="absolute left-0 top-0.5 w-7 h-7 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shadow-xs ring-4 ring-white">
                              {step.number}
                            </span>
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                              <span className="font-bold text-slate-900 block">{step.title}</span>
                              <p className="text-slate-600 leading-relaxed text-xs sm:text-sm">
                                {step.detail}
                              </p>
                              {step.tip && (
                                <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200 font-medium">
                                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                  <span>
                                    <strong>Dica:</strong> {step.tip}
                                  </span>
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Exemplo Concreto Destacado */}
                    {topic.example && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded bg-emerald-600 text-white">
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-emerald-950 uppercase tracking-wide">
                            {topic.example.title}
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs space-y-1">
                            <span className="font-semibold text-slate-500 uppercase text-[10px]">
                              Contexto / Cenário
                            </span>
                            <p className="text-slate-800 leading-snug">{topic.example.context}</p>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs space-y-1">
                            <span className="font-semibold text-slate-500 uppercase text-[10px]">
                              Ação Realizada
                            </span>
                            <p className="text-slate-800 leading-snug">{topic.example.action}</p>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs space-y-1">
                            <span className="font-semibold text-emerald-700 uppercase text-[10px]">
                              Resultado Obtido
                            </span>
                            <p className="text-slate-600 font-normal leading-snug">
                              {topic.example.result}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {topic.responseTemplate && (
                      <ManualResponseTemplate text={topic.responseTemplate} />
                    )}

                    {/* Regras e Mensagens Reais do Sistema */}
                    {(topic.rules || topic.systemMessages) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {topic.rules && topic.rules.length > 0 && (
                          <div className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-2">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Info className="w-3.5 h-3.5 text-blue-600" />
                              Regras Aplicadas
                            </h4>
                            <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                              {topic.rules.map((rule, idx) => (
                                <li key={idx} className="leading-snug">
                                  {rule}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {topic.systemMessages && topic.systemMessages.length > 0 && (
                          <div className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-2">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              Mensagens Reais do Sistema
                            </h4>
                            <div className="space-y-2">
                              {topic.systemMessages.map((msg, idx) => (
                                <div
                                  key={idx}
                                  className="text-xs bg-slate-50 p-2 rounded border border-slate-100 space-y-0.5"
                                >
                                  <div className="font-mono font-semibold text-rose-700 text-[11px]">
                                    "{msg.text}"
                                  </div>
                                  <div className="text-slate-500 text-[11px] leading-tight">
                                    {msg.meaning}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              )
            })
          )}

          {/* Card de Ajuda Adicional no Fim */}
          <Card className="bg-gradient-to-r from-slate-900 to-slate-800 text-white border-0 shadow-sm">
            <SuporteMelhoriasModal open={suporteOpen} onOpenChange={setSuporteOpen} />
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-400" />
                Pensou em algo ou encontrou uma falha?
              </CardTitle>
              <CardDescription className="text-slate-300 text-xs sm:text-sm">
                A equipe voluntária da Biblioteca da Coligação Espírita Progressista (CEP) está à
                disposição para melhorar sua experiência na Biblioteca. Utilize o botão [Suporte e
                Melhorias] para mandar suas sugestões ou ocorrências de falhas.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
              <div className="text-xs text-slate-300">
                Horário de atendimento: {horarioAtendimento || '—'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  onClick={() => setSuporteOpen(true)}
                >
                  <LifeBuoy className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Suporte e Melhorias
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Link to="/">Voltar à Página Inicial</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
