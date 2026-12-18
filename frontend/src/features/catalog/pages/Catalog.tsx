import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  Search,
  SlidersHorizontal,
  PackageSearch,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import PerfumeCard from '../components/PerfumeCard/PerfumeCard';

import {
  useCatalogPerfumes,
} from '../hooks/useCatalogPerfumes';

import {
  listarMarcas,
} from '../services/catalogApi';

import styles from './Catalog.module.css';

export default function Catalog() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [brands, setBrands] =
    useState<string[]>([]);

  const [brandsError, setBrandsError] =
    useState('');

  /* Parâmetros da URL */

  const search = searchParams.get('busca') ?? '';

  const rawCategory = searchParams.get('categoria');

  const category =
    rawCategory === 'masculino' ||
    rawCategory === 'feminino'
      ? rawCategory
      : '';

  const brand = searchParams.get('marca') ?? '';

  const rawAvailability = searchParams.get(
    'disponibilidade',
  );

  const availability =
    rawAvailability === 'disponivel' ||
    rawAvailability === 'esgotado'
      ? rawAvailability
      : '';

  const sort = searchParams.get('ordenacao') ?? '';

  const rawPage = Number(
    searchParams.get('pagina') ?? 1,
  );

  const page =
    Number.isInteger(rawPage) &&
    rawPage >= 1 &&
    rawPage <= 10000
      ? rawPage
      : 1;

  /* Converter ordenação para o formato da API */

  const ordenacao =
    sort === 'menor-preco'
      ? 'menor_preco'
      : sort === 'maior-preco'
        ? 'maior_preco'
        : sort === 'nome-za'
          ? 'nome_desc'
          : 'nome';

  /* Consulta dos perfumes */

  const {
    perfumes,
    paginacao,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({
    busca: search,
    categoria: category || undefined,
    marca: brand || undefined,
    status: availability || undefined,
    ordenacao,
    pagina: page,
    limite: 12,
  });

  /* Consultar marcas disponíveis */

  useEffect(() => {
    const controller = new AbortController();

    listarMarcas(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          setBrands(dados);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setBrandsError(
            'Não foi possível carregar as marcas.',
          );
        }
      });

    return () => controller.abort();
  }, []);

  const availableBrands =
    brand && !brands.includes(brand)
      ? [brand, ...brands]
      : brands;

  /* Atualizar filtros */

  function updateFilter(
    key: string,
    value: string,
  ) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);

        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }

        // Toda pesquisa começa na primeira página
        params.delete('pagina');

        return params;
      },
      { replace: true },
    );
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  function changePage(newPage: number) {
    if (newPage < 1 || newPage > 10000) {
      return;
    }

    setSearchParams((previous) => {
      const params = new URLSearchParams(previous);

      if (newPage === 1) {
        params.delete('pagina');
      } else {
        params.set('pagina', String(newPage));
      }

      return params;
    });

    window.scrollTo({
      top: 0,
      behavior: 'auto',
    });
  }

  const hasFilters = Boolean(
    search ||
    category ||
    brand ||
    availability ||
    sort,
  );

  const total = paginacao?.total ?? 0;

  const totalPages =
    paginacao?.totalPaginas ?? 0;

  return (
    <section className={styles.page}>

      {/* Cabeçalho */}

      <div className={styles.hero}>
        <span className={styles.eyebrow}>
          GJ PARFUMS
        </span>

        <h1 className={styles.title}>
          Nosso catálogo
        </h1>

        <p className={styles.description}>
          Encontre a fragrância perfeita para você.
        </p>
      </div>

      <div className={styles.container}>

        {/* Filtros */}

        <div className={styles.filterPanel}>

          <div className={styles.filterHeader}>
            <SlidersHorizontal size={22} />

            <h2>Encontre seu perfume</h2>
          </div>

          {/* Pesquisa */}

          <div className={styles.searchInput}>
            <Search size={22} />

            <input
              type="search"
              placeholder="Buscar perfume ou marca..."
              aria-label="Buscar perfume ou marca"
              value={search}
              maxLength={100}
              onChange={(event) =>
                updateFilter(
                  'busca',
                  event.target.value,
                )
              }
            />

            {search && (
              <button
                type="button"
                className={styles.clearSearch}
                aria-label="Limpar pesquisa"
                onClick={() =>
                  updateFilter('busca', '')
                }
              >
                <X size={20} />
              </button>
            )}
          </div>

          {/* Seletores */}

          <div className={styles.filters}>

            {/* Categoria */}

            <div className={styles.field}>
              <label htmlFor="catalog-category">
                Categoria
              </label>

              <select
                id="catalog-category"
                value={category}
                onChange={(event) =>
                  updateFilter(
                    'categoria',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Todas as categorias
                </option>

                <option value="masculino">
                  Masculino
                </option>

                <option value="feminino">
                  Feminino
                </option>
              </select>
            </div>

            {/* Marca */}

            <div className={styles.field}>
              <label htmlFor="catalog-brand">
                Marca
              </label>

              <select
                id="catalog-brand"
                value={brand}
                onChange={(event) =>
                  updateFilter(
                    'marca',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Todas as marcas
                </option>

                {availableBrands.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              {brandsError && (
                <p className={styles.fieldError}>
                  {brandsError}
                </p>
              )}
            </div>

            {/* Disponibilidade */}

            <div className={styles.field}>
              <label htmlFor="catalog-availability">
                Disponibilidade
              </label>

              <select
                id="catalog-availability"
                value={availability}
                onChange={(event) =>
                  updateFilter(
                    'disponibilidade',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Todos os perfumes
                </option>

                <option value="disponivel">
                  Disponíveis
                </option>

                <option value="esgotado">
                  Esgotados
                </option>
              </select>
            </div>

            {/* Ordenação */}

            <div className={styles.field}>
              <label htmlFor="catalog-sort">
                Ordenar por
              </label>

              <select
                id="catalog-sort"
                value={sort}
                onChange={(event) =>
                  updateFilter(
                    'ordenacao',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Ordem padrão
                </option>

                <option value="menor-preco">
                  Menor preço
                </option>

                <option value="maior-preco">
                  Maior preço
                </option>

                <option value="nome-az">
                  Nome: A-Z
                </option>

                <option value="nome-za">
                  Nome: Z-A
                </option>
              </select>
            </div>

          </div>
        </div>

        {/* Quantidade de resultados */}

        <div className={styles.resultsHeader}>

          <p aria-live="polite">
            {carregando ? (
              'Buscando perfumes...'
            ) : erro ? (
              'Consulta indisponível'
            ) : (
              <>
                <strong>{total}</strong>{' '}

                {total === 1
                  ? 'perfume encontrado'
                  : 'perfumes encontrados'}
              </>
            )}
          </p>

          {hasFilters && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearFilters}
            >
              <X size={19} />
              Limpar filtros
            </button>
          )}

        </div>

        {/* Listagem */}

        <div aria-busy={carregando}>

          {erro ? (

            <div
              className={styles.empty}
              role="alert"
            >
              <AlertCircle
                size={52}
                strokeWidth={1.3}
              />

              <h2>Não foi possível carregar</h2>

              <p>{erro}</p>

              <button
                type="button"
                className={styles.primaryButton}
                onClick={recarregar}
              >
                Tentar novamente
              </button>
            </div>

          ) : perfumes.length > 0 ? (

            <div className={styles.grid}>
              {perfumes.map((perfume) => (
                <PerfumeCard
                  key={perfume.id}
                  perfume={perfume}
                />
              ))}
            </div>

          ) : carregando ? (

            <div className={styles.empty}>
              <LoaderCircle
                size={36}
                className={styles.loadingIcon}
              />

              <p>Carregando perfumes...</p>
            </div>

          ) : (

            <div className={styles.empty}>
              <PackageSearch
                size={64}
                strokeWidth={1.2}
              />

              <h2>Nenhum perfume encontrado</h2>

              <p>
                Tente pesquisar por outro nome ou
                alterar os filtros selecionados.
              </p>

              {page > 1 && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => changePage(1)}
                >
                  Voltar à primeira página
                </button>
              )}

              {hasFilters && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={clearFilters}
                >
                  Limpar filtros
                </button>
              )}
            </div>

          )}

        </div>

        {/* Paginação */}

        {!erro && totalPages > 1 && (
          <nav
            className={styles.pagination}
            aria-label="Paginação do catálogo"
          >

            <button
              type="button"
              className={styles.paginationButton}
              disabled={page === 1 || carregando}
              onClick={() =>
                changePage(
                  Math.min(page - 1, totalPages),
                )
              }
            >
              <ChevronLeft size={20} />
              Anterior
            </button>

            <span className={styles.pageInfo}>
              Página {page} de {totalPages}
            </span>

            <button
              type="button"
              className={styles.paginationButton}
              disabled={
                page >= totalPages ||
                page >= 10000 ||
                carregando
              }
              onClick={() => changePage(page + 1)}
            >
              Próxima
              <ChevronRight size={20} />
            </button>

          </nav>
        )}

      </div>
    </section>
  );
}