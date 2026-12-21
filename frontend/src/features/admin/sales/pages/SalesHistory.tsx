import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  listarVendas,
  pagamentoLabels,
} from '../services/salesHistoryApi';

import {
  formatCurrency,
} from '../../../../utils/formatCurrency';

import styles from './SalesHistory.module.css';

const filtrosIniciais = {
  busca: '',
  status: '',
  inicio: '',
  fim: '',
};

export default function SalesHistory() {

  const [campos, setCampos] =
    useState(filtrosIniciais);

  const [filtros, setFiltros] =
    useState(filtrosIniciais);

  const [pagina, setPagina] = useState(1);

  const [resultado, setResultado] =
    useState<Awaited<ReturnType<typeof listarVendas>> | null>(
      null,
    );

  const [carregando, setCarregando] = useState(true);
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

        if (filtros.status) {
          params.set('status', filtros.status);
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

        const dados = await listarVendas(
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
              : 'Erro ao consultar as vendas.',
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

  return (
    <section className={styles.page}>

      <header className={styles.heading}>

        <div>
          <h2>Histórico de vendas</h2>
          <p>Consulte as vendas registradas.</p>
        </div>

        <Link
          to="/admin/vendas"
          className={styles.primaryButton}
        >
          Nova venda
        </Link>

      </header>

      <form
        className={styles.filters}
        onSubmit={(event) => {

          event.preventDefault();

          if (
            campos.inicio &&
            campos.fim &&
            campos.inicio > campos.fim
          ) {

            setErro('Informe um período válido.');

            return;

          }

          setPagina(1);
          setFiltros({ ...campos });

        }}
      >

        <label>
          Pesquisar

          <input
            placeholder="Cliente ou perfume..."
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
          Situação

          <select
            value={campos.status}
            onChange={(event) =>
              setCampos({
                ...campos,
                status: event.target.value,
              })
            }
          >
            <option value="">Todas</option>
            <option value="registrada">Registradas</option>
            <option value="cancelada">Canceladas</option>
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
            onClick={() => {
              setCampos(filtrosIniciais);
              setFiltros({ ...filtrosIniciais });
              setPagina(1);
            }}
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
            Carregando vendas...
          </p>

        ) : resultado ? (

          <>

            <div className={styles.message}>
              {resultado.paginacao.total} vendas encontradas
            </div>

            <div className={styles.tableWrapper}>

              <table>

                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Cliente</th>
                    <th>Pagamento</th>
                    <th>Total</th>
                    <th>Situação</th>
                    <th>Responsável</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>

                  {resultado.dados.map((venda) => (

                    <tr key={venda.id}>

                      <td>
                        {new Date(
                          venda.vendidoEm,
                        ).toLocaleString('pt-BR')}
                      </td>

                      <td>
                        {venda.clienteNome || 'Não informado'}
                      </td>

                      <td>
                        {pagamentoLabels[venda.formaPagamento]}
                      </td>

                      <td>
                        <strong>
                          {formatCurrency(Number(venda.total))}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={
                            venda.status === 'registrada'
                              ? styles.registered
                              : styles.cancelled
                          }
                        >
                          {venda.status === 'registrada'
                            ? 'Registrada'
                            : 'Cancelada'}
                        </span>
                      </td>

                      <td>{venda.administrador.nome}</td>

                      <td>
                        <Link
                          to={`/admin/vendas/historico/${venda.id}`}
                        >
                          Detalhes
                        </Link>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

            {resultado.dados.length === 0 && (
              <p className={styles.message}>
                Nenhuma venda encontrada.
              </p>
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
                  disabled={pagina <= 1}
                  onClick={() => setPagina(pagina - 1)}
                >
                  Anterior
                </button>

                <button
                  disabled={
                    pagina >= resultado.paginacao.totalPaginas
                  }
                  onClick={() => setPagina(pagina + 1)}
                >
                  Próxima
                </button>

              </div>

            </div>

          </>

        ) : (

          <p className={styles.message}>
            Informações indisponíveis.
          </p>

        )}

      </div>

    </section>
  );
}