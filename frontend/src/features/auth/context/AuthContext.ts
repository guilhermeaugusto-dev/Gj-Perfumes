import { createContext, useContext } from 'react';

import type {
  Administrador,
} from '../services/authApi';

export type EstadoAuth =
  | {
      status: 'verificando';
    }
  | {
      status: 'naoAutenticado';
    }
  | {
      status: 'erro';
    }
  | {
      status: 'autenticado';
      administrador: Administrador;
    };

interface AuthContextData {
  estado: EstadoAuth;

  entrar: (
    email: string,
    senha: string,
  ) => Promise<void>;

  sair: () => Promise<void>;

  verificarSessao: () => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextData | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth deve ser utilizado dentro do AuthProvider.',
    );
  }

  return context;
}