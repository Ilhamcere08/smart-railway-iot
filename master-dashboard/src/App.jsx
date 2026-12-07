import { lazy, Suspense, useState } from 'react';
import { getActiveSession, logoutSession } from './lib/auth';
import LoginPage from './pages/LoginPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));

export default function App() {
  const [session, setSession] = useState(() => getActiveSession());

  const handleLogout = () => {
    logoutSession();
    setSession(null);
  };

  if (!session) {
    return <LoginPage onLoginSuccess={(newSession) => setSession(newSession)} />;
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b0f14] text-xs font-semibold text-[#98aab9]">
          Memuat ruang kendali Smart Railway...
        </div>
      }
    >
      <DashboardPage session={session} onLogout={handleLogout} />
    </Suspense>
  );
}
