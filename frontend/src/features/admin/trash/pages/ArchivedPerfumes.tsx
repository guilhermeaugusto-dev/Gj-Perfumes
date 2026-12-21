import { useEffect, useState } from 'react';

import {
  Archive,
  ArchiveRestore,
  ImageOff,
  Search,
} from 'lucide-react';

import {
  listarArquivados,
  restaurarPerfume,
  type PerfumeArquivado,
  type RespostaArquivados,
} from '../services/archivedPerfumesApi';

import {
  formatCurrency,
} from '../../../../utils/formatCurrency';

import styles from './ArchivedPerfumes.module.css';

export default function ArchivedPerfumes() {

  const [pesquisa, setPesquisa] = useState('');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);

  const [resultado, setResultado] =
    useState<RespostaArquivados | null>(null);

  const [carregando, setCarregando] =
    useState(true);

  const [restaurando, setRestaurando] =
    useState<string | null>(null);

  const [erro, setErro] = useState('');

  const [erroRestauracao, setErroRestauracao] =
    useState('');

  const [mensagem, setMensagem] = useState('');

  /* Consultar perfumes arquivados */

  useEffect(() => {

    const controller = new AbortController();

    setCarregando(true);
    setErro('');
    setResultado(null);

    async function carregar() {

      try {

        const dados = await listarArquivados(
          busca,
          pagina,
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
              : 'Não foi possível carregar a lixeira.',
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

  }, [busca, pagina, versao]);

  /* Restaurar perfume */

  async function handleRestaurar(
    perfume: PerfumeArquivado,
  ) {

    if (restaurando) {
      return;
    }

    const confirmado = window.confirm(
      `Restaurar ${perfume.nome}? O perfume voltará a aparecer no catálogo público.`,
    );

    if (!confirmado) {
      return;
    }

    setRestaurando(perfume.id);
    setErroRestauracao('');
    setMensagem('');

    try {

      await restaurarPerfume(perfume.id);

      setMensagem(
        `${perfume.nome} restaurado com sucesso.`,
      );

      setPagina(1);

      setVersao((anterior) => anterior + 1);

    } catch (error) {

      setErroRestauracao(
        error instanceof Error
          ? error.message
          : 'Não foi possível restaurar o perfume.',
      );

    } finally {

      setRestaurando(null);

    }

  }

  return (
    <section className={styles.page}>

      {/* Cabeçalho */}

      <header className={styles.heading}>

        <h2>Lixeira</h2>

        <p>
          Gerencie os perfumes arquivados no catálogo.
        </p>

      </header>

      {/* Mensagens */}

      {mensagem && (
        <div
          className={styles.success}
          role="status"
        >
          {mensagem}
        </div>
      )}

      {(erro || erroRestauracao) && (
        <div
          className={styles.error}
          role="alert"
        >
          {erro || erroRestauracao}
        </div>
      )}

      <div className={styles.panel}>

        {/* Pesquisa */}

        <form
          className={styles.searchForm}
          onSubmit={(event) => {
            event.preventDefault();
            setPagina(1);
            setBusca(pesquisa.trim());
          }}
        >

          <div className={styles.searchInput}>

            <Search size={19} />

            <input
              type="search"
              placeholder="Pesquisar perfume ou marca..."
              aria-label="Pesquisar perfumes arquivados"
              maxLength={100}
              value={pesquisa}
              onChange={(event) =>
                setPesquisa(event.target.value)
              }
            />

          </div>

          <button
            type="submit"
            className={styles.searchButton}
          >
            Buscar
          </button>

          {busca && (

            <button
              type="button"
              className={styles.clearButton}
              onClick={() => {
                setPesquisa('');
                setBusca('');
                setPagina(1);
              }}
            >
              Limpar
            </button>

          )}

        </form>

        {/* Listagem */}

        {carregando ? (

          <div
            className={styles.empty}
            role="status"
          >
            Carregando perfumes...
          </div>

        ) : !resultado ? (

          <div className={styles.empty}>
            Informações indisponíveis.
          </div>

        ) : (

          <>

            <div className={styles.results}>

              {resultado.paginacao.total}{' '}

              {resultado.paginacao.total === 1
                ? 'perfume arquivado'
                : 'perfumes arquivados'}

            </div>

            {resultado.dados.length === 0 ? (

              <div className={styles.empty}>

                <Archive
                  size={48}
                  strokeWidth={1.3}
                />

                <h3>
                  {busca
                    ? 'Nenhum perfume encontrado'
                    : 'A lixeira está vazia'}
                </h3>

                <p>
                  {busca
                    ? 'Pesquise por outro nome ou marca.'
                    : 'Os perfumes arquivados aparecerão aqui.'}
                </p>

              </div>

            ) : (

              <div className={styles.list}>

                {resultado.dados.map((perfume) => (

                  <article
                    key={perfume.id}
                    className={styles.productRow}
                  >

                    <div className={styles.product}>

                      <div className={styles.image}>

                        {perfume.imagemUrl ? (

                          <img
                            src={perfume.imagemUrl}
                            alt={perfume.nome}
                            loading="lazy"
                          />

                        ) : (

                          <ImageOff
                            size={25}
                            strokeWidth={1.5}
                          />

                        )}

                      </div>

                      <div className={styles.info}>

                        <strong>
                          {perfume.nome}
                        </strong>

                        <span>
                          {perfume.marca}
                          {' · '}
                          {perfume.volumeMl} ml
                        </span>

                        <span>
                          {perfume.quantidade} unidade(s)
                          {' · '}
                          {formatCurrency(perfume.preco)}
                        </span>

                        <small>
                          Arquivado em{' '}

                          {new Date(
                            perfume.arquivadoEm,
                          ).toLocaleString('pt-BR')}
                        </small>

                      </div>

                    </div>

                    <button
                      type="button"
                      className={styles.restoreButton}
                      disabled={restaurando !== null}
                      onClick={() =>
                        void handleRestaurar(perfume)
                      }
                    >

                      <ArchiveRestore size={19} />

                      {restaurando === perfume.id
                        ? 'Restaurando...'
                        : 'Restaurar'}

                    </button>

                  </article>

                ))}

              </div>

            )}

            {/* Paginação */}

            <div className={styles.pagination}>

              <span>
                Página {pagina} de{' '}
                {Math.max(
                  1,
                  resultado.paginacao.totalPaginas,
                )}
              </span>

              <div className={styles.paginationActions}>

                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() =>
                    setPagina(pagina - 1)
                  }
                >
                  Anterior
                </button>

                <button
                  type="button"
                  disabled={
                    pagina >=
                    resultado.paginacao.totalPaginas
                  }
                  onClick={() =>
                    setPagina(pagina + 1)
                  }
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