import { useEffect, useState } from 'react';

import {
  listarCaixa,
  type RespostaCaixa,
} from '../services/cashApi';

function dataLocal(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${ano}-${mes}-${dia}`;
}

export function useCash() {
  const [filtros, setFiltros] = useState(() => {
    const hoje = new Date();

    return {
      inicio: dataLocal(
        new Date(hoje.getFullYear(), hoje.getMonth(), 1),
      ),
      fim: dataLocal(hoje),
      tipo: '',
      formaPagamento: '',
      pagina: 1,
    };
  });

  const [resultado, setResultado] =
    useState<RespostaCaixa | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setErro('');
    setResultado(null);

    if (
      filtros.inicio &&
      filtros.fim &&
      filtros.inicio > filtros.fim
    ) {
      setErro('O período selecionado é inválido.');
      setCarregando(false);
      return;
    }

    const controller = new AbortController();

    const params = new URLSearchParams({
      pagina: String(filtros.pagina),
      limite: '15',
    });

    if (filtros.inicio) {
      params.set(
        'inicio',
        new Date(`${filtros.inicio}T00:00:00`).toISOString(),
      );
    }

    if (filtros.fim) {
      const fim = new Date(`${filtros.fim}T00:00:00`);
      fim.setDate(fim.getDate() + 1);

      params.set('fim', fim.toISOString());
    }

    if (filtros.tipo) {
      params.set('tipo', filtros.tipo);
    }

    if (filtros.formaPagamento) {
      params.set('formaPagamento', filtros.formaPagamento);
    }

    setCarregando(true);

    listarCaixa(params, controller.signal)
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
              : 'Erro ao consultar caixa.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();
  }, [filtros]);

  function atualizarFiltro(
    campo: 'inicio' | 'fim' | 'tipo' | 'formaPagamento',
    valor: string,
  ) {
    setFiltros((anterior) => ({
      ...anterior,
      [campo]: valor,
      pagina: 1,
    }));
  }

  function mudarPagina(pagina: number) {
    setFiltros((anterior) => ({
      ...anterior,
      pagina,
    }));
  }
  function recarregar() {
  setFiltros((anterior) => ({
    ...anterior,
    pagina: 1,
  }));
}

  return {
    filtros,
    resultado,
    carregando,
    erro,
    atualizarFiltro,
    mudarPagina,
    recarregar
  };
}