import { Toaster } from "@/components/ui/toaster"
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
import Login from './pages/Login'; // <-- Importe a nova tela de Login
import Register from './pages/Register';

// Simplificando o ProtectedRoute diretamente aqui ou no seu arquivo
const ProtectedWrapper = ({ children }) => {
  const { isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <Routes>
            {/* Rota pública */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Rotas Privadas (Envolvidas pelo ProtectedWrapper) */}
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
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App;