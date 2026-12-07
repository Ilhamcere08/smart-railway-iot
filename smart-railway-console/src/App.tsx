import { useState } from 'react';
import { getSession, logoutConsole, type AuthSession } from './lib/auth';
import Login from './pages/Login';
import Console from './pages/Console';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getSession());

  if (!session) {
    return <Login onSuccess={(s) => setSession(s)} />;
  }

  return (
    <Console
      session={session}
      onLogout={() => {
        logoutConsole();
        setSession(null);
      }}
    />
  );
}
