export async function verificarResposta(
  response: Response,
  mensagemPadrao: string,
): Promise<void> {

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.',
    );

  }

  if (response.status === 403) {

    throw new Error(
      'Você não tem permissão para realizar esta operação.',
    );

  }

  if (!response.ok) {

    const resultado: unknown = await response
      .json()
      .catch(() => null);

    const mensagem =
      typeof resultado === 'object' &&
      resultado !== null &&
      'message' in resultado &&
      typeof resultado.message === 'string'
        ? resultado.message
        : mensagemPadrao;

    throw new Error(mensagem);

  }

}