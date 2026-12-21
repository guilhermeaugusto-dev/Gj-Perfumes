import { useEffect, useState } from 'react';

import {
  listarMovimentacoes,
} from '../services/stockMovementsApi';

import type {
  RespostaMovimentacoes,
  TipoMovimentacao,
} from '../services/stockMovementsApi';

import styles from './StockMovements.module.css';

const tipos: Record<TipoMovimentacao, string> = {
  saldo_inicial: 'Saldo inicial',
  reposicao: 'Reposição',
  ajuste: 'Ajuste',
  venda: 'Venda',
  estorno_venda: 'Estorno',
  fracionamento_entrada: 'Fracionamento: entrada',
  fracionamento_saida: 'Fracionamento: saída',
};

const filtrosIniciais = {
  busca: '',
  tipo: '',
  inicio: '',
  fim: '',
};

export default function StockMovements() {

  const [campos, setCampos] =
    useState(filtrosIniciais);

  const [filtros, setFiltros] =
    useState(filtrosIniciais);

  const [pagina, setPagina] = useState(1);

  const [resultado, setResultado] =
    useState<RespostaMovimentacoes | null>(null);

  const [carregando, setCarregando] =
    useState(true);

  const [erro, setErro] = useState('');

  useEffect(() => {

    const controller = new AbortController();

    setCarregando(true);
    setErro('');
    setResultado(null);

    async function carregar() {

      try {

        const params = new URLSearchParams({
          pagina: String(pagina),
          limite: '15',
        });

        if (filtros.busca.trim()) {
          params.set('busca', filtros.busca.trim());
        }

        if (filtros.tipo) {
          params.set('tipo', filtros.tipo);
        }

        if (filtros.inicio) {

          params.set(
            'inicio',
            new Date(
              `${filtros.inicio}T00:00:00`,
            ).toISOString(),
          );

        }

        if (filtros.fim) {

          const fim = new Date(
            `${filtros.fim}T00:00:00`,
          );

          fim.setDate(fim.getDate() + 1);

          params.set('fim', fim.toISOString());

        }

        const dados = await listarMovimentacoes(
          params,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResultado(dados);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          setErro(
            error instanceof Error
              ? error.message
              : 'Erro ao carregar movimentações.',
          );

        }

      } finally {

        if (!controller.signal.aborted) {
          setCarregando(false);
        }

      }

    }

    void carregar();

    return () => controller.abort();

  }, [filtros, pagina]);

  function aplicarFiltros() {

    if (
      campos.inicio &&
      campos.fim &&
      campos.inicio > campos.fim
    ) {

      setErro(
        'A data inicial não pode ser maior que a final.',
      );

      return;

    }

    setPagina(1);
    setFiltros({ ...campos });

  }

  function limparFiltros() {

    setCampos(filtrosIniciais);
    setFiltros({ ...filtrosIniciais });
    setPagina(1);

  }

  return (
    <section className={styles.page}>

      <header>
        <h2>Movimentações de estoque</h2>

        <p>
          Consulte as alterações realizadas no estoque.
        </p>
      </header>

      <form
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault();
          aplicarFiltros();
        }}
      >

        <label>
          Pesquisar

          <input
            type="search"
            placeholder="Perfume ou marca..."
            maxLength={100}
            value={campos.busca}
            onChange={(event) =>
              setCampos({
                ...campos,
                busca: event.target.value,
              })
            }
          />
        </label>

        <label>
          Tipo de movimentação

          <select
            value={campos.tipo}
            onChange={(event) =>
              setCampos({
                ...campos,
                tipo: event.target.value,
              })
            }
          >
            <option value="">Todos os tipos</option>

            {Object.entries(tipos).map(([valor, nome]) => (
              <option key={valor} value={valor}>
                {nome}
              </option>
            ))}
          </select>
        </label>

        <label>
          Data inicial

          <input
            type="date"
            value={campos.inicio}
            onChange={(event) =>
              setCampos({
                ...campos,
                inicio: event.target.value,
              })
            }
          />
        </label>

        <label>
          Data final

          <input
            type="date"
            value={campos.fim}
            onChange={(event) =>
              setCampos({
                ...campos,
                fim: event.target.value,
              })
            }
          />
        </label>

        <div className={styles.actions}>

          <button
            type="button"
            onClick={limparFiltros}
          >
            Limpar
          </button>

          <button
            type="submit"
            className={styles.primaryButton}
          >
            Filtrar
          </button>

        </div>

      </form>

      {erro && (
        <p className={styles.error} role="alert">
          {erro}
        </p>
      )}

      <div className={styles.panel}>

        {carregando ? (

          <p className={styles.message} role="status">
            Carregando movimentações...
          </p>

        ) : !resultado ? (

          <p className={styles.message}>
            Informações indisponíveis.
          </p>

        ) : (

          <>
            <div className={styles.results}>
              {resultado.paginacao.total} movimentações
              encontradas
            </div>

            {resultado.dados.length === 0 ? (

              <p className={styles.message}>
                Nenhuma movimentação encontrada.
              </p>

            ) : (

              <div className={styles.tableWrapper}>

                <table aria-label="Histórico de estoque">

                  <thead>
                    <tr>
                      <th>Data e hora</th>
                      <th>Perfume</th>
                      <th>Tipo</th>
                      <th>Anterior</th>
                      <th>Atual</th>
                      <th>Diferença</th>
                      <th>Responsável</th>
                    </tr>
                  </thead>

                  <tbody>

                    {resultado.dados.map((item) => (

                      <tr key={item.id}>

                        <td>
                          {new Date(
                            item.criadoEm,
                          ).toLocaleString('pt-BR')}
                        </td>

                        <td>
                          <strong>
                            {item.perfume.nome}
                          </strong>

                          <small>
                            {item.perfume.marca}
                            {' · '}
                            {item.perfume.volumeMl} ml
                          </small>
                        </td>

                        <td>{tipos[item.tipo]}</td>

                        <td>{item.quantidadeAnterior}</td>

                        <td>{item.quantidadePosterior}</td>

                        <td
                          className={
                            item.diferenca >= 0
                              ? styles.positive
                              : styles.negative
                          }
                        >
                          {item.diferenca > 0
                            ? '+'
                            : ''}

                          {item.diferenca}
                        </td>

                        <td>
                          {item.administrador.nome}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>
              </div>

            )}

            <div className={styles.pagination}>

              <span>
                Página {pagina} de{' '}
                {Math.max(
                  1,
                  resultado.paginacao.totalPaginas,
                )}
              </span>

              <div className={styles.actions}>

                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() => setPagina(pagina - 1)}
                >
                  Anterior
                </button>

                <button
                  type="button"
                  disabled={
                    pagina >=
                    resultado.paginacao.totalPaginas
                  }
                  onClick={() => setPagina(pagina + 1)}
                >
                  Próxima
                </button>

              </div>

            </div>

          </>

        )}

      </div>

    </section>
  );
}