import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components';
import { AuthPage } from './components/Auth/AuthPage';
import { Home, NotFound, Projects } from './pages';
import { apiClient } from './api/client';

export function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ai_task_planner_user') || 'null');
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('ai_task_planner_token')));

  useEffect(() => {
    const token = localStorage.getItem('ai_task_planner_token');
    if (!token) return;
    apiClient('/api/auth/me')
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));

    const onExpired = () => setUser(null);
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  const logout = () => {
    localStorage.removeItem('ai_task_planner_token');
    localStorage.removeItem('ai_task_planner_user');
    setUser(null);
  };

  if (checking) return null;
  if (!user) return <AuthPage onAuthenticated={setUser} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout user={user} onLogout={logout} />}>
          <Route index element={<Home />} />
          <Route path="projects" element={<Projects />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
