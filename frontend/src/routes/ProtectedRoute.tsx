import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import {
  useAuth,
} from '../features/auth/context/AuthContext';

export default function ProtectedRoute() {
  const {
    estado,
    verificarSessao,
  } = useAuth();

  // Verificando sessão

  if (estado.status === 'verificando') {
    return (
      <main
        className="container"
        role="status"
        aria-live="polite"
      >
        Verificando sessão...
      </main>
    );
  }

  // Falha de comunicação

  if (estado.status === 'erro') {
    return (
      <main className="container">
        <h2>Não foi possível verificar a sessão</h2>

        <button
          type="button"
          onClick={() => {
            void verificarSessao();
          }}
        >
          Tentar novamente
        </button>
      </main>
    );
  }

  // Bloquear acesso sem autenticação

  if (estado.status !== 'autenticado') {
    return (
      <Navigate
        to="/admin/login"
        replace
      />
    );
  }

  // Permitir acesso

  return <Outlet />;
}