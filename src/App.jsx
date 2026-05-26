import { Toaster } from "sonner";
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RunScreen from './pages/RunScreen';
import History from './pages/History';
import WorkoutDetail from './pages/WorkoutDetail';
import Rankings from './pages/Rankings';
import Profile from './pages/Profile';
import ShareWorkout from './pages/ShareWorkout';
import Login from './pages/Login';
import Register from './pages/Register';

// Spinner de carregamento global elegante
const GlobalLoader = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
    <div className="w-10 h-10 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
  </div>
);

// Protege rotas fechadas (só entra se estiver logado)
const ProtectedWrapper = ({ children }) => {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  
  if (isLoadingAuth) return <GlobalLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  return children;
};

// Protege rotas de login (só entra se NÃO estiver logado)
const PublicWrapper = ({ children }) => {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  
  if (isLoadingAuth) return <GlobalLoader />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <Routes>
            {/* Rotas Públicas */}
            <Route path="/login" element={<PublicWrapper><Login /></PublicWrapper>} />
            <Route path="/register" element={<PublicWrapper><Register /></PublicWrapper>} />

            {/* Rotas Privadas */}
            <Route element={<ProtectedWrapper><Layout /></ProtectedWrapper>}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/run" element={<RunScreen />} />
              <Route path="/history" element={<History />} />
              <Route path="/history/:workoutId" element={<WorkoutDetail />} />
              <Route path="/rankings" element={<Rankings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/share/:workoutId" element={<ShareWorkout />} />
            </Route>

            {/* Rota 404 */}
            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </Router>
        <Toaster richColors position="top-center" closeButton duration={2500} />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App;