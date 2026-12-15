import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/hooks/use-auth'
import { useEffect } from 'react'
import { HeaderCountersProvider, useHeaderCounters } from '@/hooks/use-header-counters'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
import { PopupEmprestimosAtrasoGlobal } from './components/PopupEmprestimosAtrasoGlobal'
import { PopupSuporteGlobal } from './components/PopupSuporteGlobal'
import Index from './pages/Index'
import Acervo from './pages/Acervo'
import AcervoDiretoria from './pages/AcervoDiretoria'
import Emprestimos from './pages/Emprestimos'
import Leitores from './pages/Leitores'
import Reservas from './pages/Reservas'
import Historico from './pages/Historico'
import Configuracoes from './pages/Configuracoes'
import Usuarios from './pages/Usuarios'
import Login from './pages/Login'
import RedefinirSenha from './pages/RedefinirSenha'
import Manual from './pages/Manual'
import PrimeirosPassos from './pages/PrimeirosPassos'
import EspecificacoesTecnicas from './pages/EspecificacoesTecnicas'
import PoliticaPrivacidade from './pages/PoliticaPrivacidade'
import NotFound from './pages/NotFound'

// Atualiza os contadores do cabeçalho quando a janela recupera o foco.
// Precisa ficar dentro do HeaderCountersProvider para acessar o contexto.
function HeaderCountersFocusRefresh() {
  const { refreshHeaderCounters } = useHeaderCounters()

  useEffect(() => {
    const handleFocus = () => {
      void refreshHeaderCounters()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [refreshHeaderCounters])

  return null
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <HeaderCountersProvider>
        <HeaderCountersFocusRefresh />
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <PopupEmprestimosAtrasoGlobal />
          <PopupSuporteGlobal />
          <Layout>
            <ErrorBoundary>
              <Routes>
                {/* Rotas Públicas */}
                <Route path="/" element={<Index />} />
                <Route path="/acervo" element={<Acervo />} />
                <Route
                  path="/acervo-diretoria"
                  element={
                    <ProtectedRoute requireDiretoria>
                      <AcervoDiretoria />
                    </ProtectedRoute>
                  }
                />
                <Route path="/login" element={<Login />} />
                <Route path="/redefinir-senha" element={<RedefinirSenha />} />
                <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />

                {/* Rotas Autenticadas */}
                <Route
                  path="/emprestimos"
                  element={
                    <ProtectedRoute>
                      <Emprestimos />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reservas"
                  element={
                    <ProtectedRoute>
                      <Reservas />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/leitores"
                  element={
                    <ProtectedRoute>
                      <Leitores />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/historico"
                  element={
                    <ProtectedRoute requireOperator>
                      <Historico />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/logs"
                  element={
                    <ProtectedRoute requireOperator>
                      <Historico />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/usuarios"
                  element={
                    <ProtectedRoute requireAdmin>
                      <Usuarios />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/configuracoes"
                  element={
                    <ProtectedRoute requireAdmin>
                      <Configuracoes />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manual"
                  element={
                    <ProtectedRoute requireOperator>
                      <Manual />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/primeiros-passos"
                  element={
                    <ProtectedRoute requireOperator>
                      <PrimeirosPassos />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/especificacoes-tecnicas"
                  element={
                    <ProtectedRoute requireOperator>
                      <EspecificacoesTecnicas />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
          </Layout>
        </TooltipProvider>
      </HeaderCountersProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
