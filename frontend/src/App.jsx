import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import Navbar from './Components/Navbar';
import HomepageDashboard from './Components/HomepageDashboard';
import AddEndpointPage from './Components/AddEndpointPage';
import EndpointDetailPage from './Components/EndpointDetailPage';
import AuthPage from './Components/AuthPage';
import { AuthProvider, useAuth } from './context/AuthContext';

function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const { mounted, loading } = useAuth();

  const isLoading = !mounted || loading;

  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen w-full mist-mesh dark:bg-[#090D16]">
          {isLoading ? (
            <div className="min-h-screen flex items-center justify-center bg-[#F1F5F9] dark:bg-[#090D16]">
              <div className="text-slate-900 dark:text-slate-100 text-sm font-medium">Loading…</div>
            </div>
          ) : (
            <>
              <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
              <Routes>
                <Route path="/login" element={<AuthPage />} />
                <Route path="/" element={<RequireAuth><HomepageDashboard searchQuery={searchQuery} /></RequireAuth>} />
                <Route path="/endpoints/new" element={<RequireAuth><AddEndpointPage /></RequireAuth>} />
                <Route path="/endpoints/:id" element={<RequireAuth><EndpointDetailPage /></RequireAuth>} />
              </Routes>
            </>
          )}
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default App;
