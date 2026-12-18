export interface Administrador {
  id: string;
  nome: string;
  email: string;
}

interface RespostaAuth {
  administrador: Administrador;
}

// Realizar login

export async function realizarLogin(
  email: string,
  senha: string,
): Promise<Administrador> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',

    credentials: 'same-origin',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify({
      email,
      senha,
    }),
  });

  if (response.status === 401) {
    throw new Error('E-mail ou senha inválidos.');
  }

  if (response.status === 429) {
    throw new Error(
      'Muitas tentativas de login. Tente novamente mais tarde.',
    );
  }

  if (!response.ok) {
    throw new Error(
      'Não foi possível realizar o login.',
    );
  }

  const dados: RespostaAuth =
    await response.json();

  return dados.administrador;
}

// Verificar sessão existente

export async function consultarSessao(
  signal?: AbortSignal,
): Promise<Administrador | null> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',

    credentials: 'same-origin',

    cache: 'no-store',

    ...(signal ? { signal } : {}),
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      'Não foi possível verificar a sessão.',
    );
  }

  const dados: RespostaAuth =
    await response.json();

  return dados.administrador;
}

// Encerrar sessão

export async function realizarLogout(): Promise<void> {
  const response = await fetch(
    '/api/auth/logout',
    {
      method: 'POST',

      credentials: 'same-origin',
    },
  );

  if (!response.ok) {
    throw new Error(
      'Não foi possível encerrar a sessão.',
    );
  }
}