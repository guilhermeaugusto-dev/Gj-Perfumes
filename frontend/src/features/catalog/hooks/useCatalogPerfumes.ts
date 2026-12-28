import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  listarPerfumes,
} from '../services/catalogApi';

import type {
  FiltrosCatalogo,
  RespostaCatalogo,
} from '../services/catalogApi';

export function useCatalogPerfumes(
  filtros: FiltrosCatalogo = {},
) {
  const {
    busca,
    categoria,
    marca,
    status,
    destaque,
    promocaoDestaque,
    ordenacao,
    pagina = 1,
    limite = 12,
  } = filtros;

  const [resultado, setResultado] =
    useState<RespostaCatalogo | null>(null);

  const [carregando, setCarregando] =
    useState(true);

  const [erro, setErro] = useState('');

  const [versao, setVersao] = useState(0);

  const buscaAnterior = useRef(busca ?? '');

  useEffect(() => {
    const controller = new AbortController();

    const termoAtual = busca ?? '';

    const mudouBusca =
      buscaAnterior.current !== termoAtual;

    buscaAnterior.current = termoAtual;

    let timeout: number | undefined;

    setCarregando(true);
    setErro('');

    async function carregar() {
      try {
        const dados = await listarPerfumes(
          {
            busca,
            categoria,
            marca,
            status,
            destaque,
            promocaoDestaque,
            ordenacao,
            pagina,
            limite,
          },
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResultado(dados);
        }

      } catch {
        if (!controller.signal.aborted) {
          setErro(
            'Não foi possível carregar os perfumes.',
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      }
    }

    // Aplica debounce somente à pesquisa

    if (mudouBusca) {
      timeout = window.setTimeout(() => {
        void carregar();
      }, 300);

    } else {
      // Carregamento imediato

      void carregar();
    }

    // Cancela consultas anteriores

    return () => {
      if (timeout !== undefined) {
        window.clearTimeout(timeout);
      }

      controller.abort();
    };

  }, [
    busca,
    categoria,
    marca,
    status,
    destaque,
    promocaoDestaque,
    ordenacao,
    pagina,
    limite,
    versao,
  ]);

  function recarregar() {
    setVersao((anterior) => anterior + 1);
  }

  return {
    perfumes: resultado?.dados ?? [],
    paginacao: resultado?.paginacao,
    carregando,
    erro,
    recarregar,
  };
}