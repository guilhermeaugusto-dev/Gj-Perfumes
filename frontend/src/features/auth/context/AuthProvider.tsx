import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import { AuthContext } from './AuthContext';

import type { EstadoAuth } from './AuthContext';

import {
  realizarLogin,
  realizarLogout,
  consultarSessao,
} from '../services/authApi';

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({
  children,
}: AuthProviderProps) {
  const [estado, setEstado] =
    useState<EstadoAuth>({
      status: 'verificando',
    });

  const consultaRef =
    useRef<AbortController | null>(null);

  // Verificar sessão existente

  const verificarSessao = useCallback(
    async () => {
      consultaRef.current?.abort();

      const controller = new AbortController();

      consultaRef.current = controller;

      setEstado({
        status: 'verificando',
      });

      try {
        const administrador =
          await consultarSessao(
            controller.signal,
          );

        if (controller.signal.aborted) {
          return;
        }

        if (administrador) {
          setEstado({
            status: 'autenticado',
            administrador,
          });

        } else {
          setEstado({
            status: 'naoAutenticado',
          });
        }

      } catch {
        if (!controller.signal.aborted) {
          setEstado({
            status: 'erro',
          });
        }
      }

    },
    [],
  );

  // Verificar sessão ao iniciar

  useEffect(() => {
    void verificarSessao();

    return () => {
      consultaRef.current?.abort();
    };
  }, [verificarSessao]);

  // Login

  async function entrar(
    email: string,
    senha: string,
  ) {
    consultaRef.current?.abort();

    const administrador = await realizarLogin(
      email,
      senha,
    );

    setEstado({
      status: 'autenticado',
      administrador,
    });
  }

  // Logout

  async function sair() {
    consultaRef.current?.abort();

    await realizarLogout();

    setEstado({
      status: 'naoAutenticado',
    });
  }

  return (
    <AuthContext.Provider
      value={{
        estado,
        entrar,
        sair,
        verificarSessao,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}