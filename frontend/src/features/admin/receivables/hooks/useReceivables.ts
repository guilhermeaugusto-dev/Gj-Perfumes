import { useEffect, useState } from 'react';

import { listarContas } from '../services/receivablesApi';

import type {
  RespostaContas,
  StatusConta,
} from '../services/receivablesApi';

export type FiltroStatusConta =
  | StatusConta
  | 'todas'
  | 'abertas'
  | 'vencidas';

const LIMITE = 15;

export function useReceivables() {
  const [busca, setBusca] = useState('');

  const [status, setStatus] =
    useState<FiltroStatusConta>('abertas');

  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);

  const [resultado, setResultado] =
    useState<RespostaContas | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      status,
      pagina: String(pagina),
      limite: String(LIMITE),
    });

    if (busca.trim()) {
      params.set('busca', busca.trim());
    }

    setCarregando(true);
    setErro('');
    setResultado(null);

    listarContas(params, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          setResultado(dados);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar as contas.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();

  }, [busca, status, pagina, versao]);

  function atualizarBusca(valor: string) {
    setBusca(valor);
    setPagina(1);
  }

  function atualizarStatus(valor: FiltroStatusConta) {
    setStatus(valor);
    setPagina(1);
  }

  function mudarPagina(valor: number) {
    if (Number.isInteger(valor) && valor >= 1) {
      setPagina(valor);
    }
  }

  function recarregar() {
    setVersao((anterior) => anterior + 1);
  }

  return {
    busca,
    status,
    pagina,
    resultado,
    carregando,
    erro,
    atualizarBusca,
    atualizarStatus,
    mudarPagina,
    recarregar,
  };
}