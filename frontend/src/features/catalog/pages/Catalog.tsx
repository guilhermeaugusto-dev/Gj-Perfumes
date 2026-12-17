import { useSearchParams } from 'react-router-dom';

import {
  Search,
  SlidersHorizontal,
  PackageSearch,
  X,
} from 'lucide-react';

import PerfumeCard from '../components/PerfumeCard/PerfumeCard';

import { perfumesMock } from '../../../mocks/perfumes.mock';

import styles from './Catalog.module.css';

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();

  const perfumes = perfumesMock;

  /* Parâmetros da URL */

  const search = searchParams.get('busca') ?? '';
  const category = searchParams.get('categoria') ?? '';
  const brand = searchParams.get('marca') ?? '';
  const availability = searchParams.get('disponibilidade') ?? '';
  const sort = searchParams.get('ordenacao') ?? '';

  /* Marcas disponíveis */

  const brands = [
    ...new Set(perfumes.map((perfume) => perfume.marca)),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  /* Atualizar filtros */

  function updateFilter(key: string, value: string) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);

        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }

        return params;
      },
      { replace: true }
    );
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  const hasFilters = Boolean(
    search || category || brand || availability || sort
  );

  /* Filtrar perfumes */

  const normalizedSearch = normalizeText(search);

  const filteredPerfumes = perfumes.filter((perfume) => {
    const matchesSearch =
      normalizeText(perfume.nome).includes(normalizedSearch) ||
      normalizeText(perfume.marca).includes(normalizedSearch);

    const matchesCategory =
      !category || perfume.categoria === category;

    const matchesBrand =
      !brand || perfume.marca === brand;

    const perfumeStatus =
      perfume.quantidade > 0
        ? 'disponivel'
        : 'esgotado';

    const matchesAvailability =
      !availability || perfumeStatus === availability;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesBrand &&
      matchesAvailability
    );
  });

  /* Ordenação */

  const sortedPerfumes = [...filteredPerfumes].sort((a, b) => {
    switch (sort) {
      case 'menor-preco':
        return a.preco - b.preco;

      case 'maior-preco':
        return b.preco - a.preco;

      case 'nome-az':
        return a.nome.localeCompare(b.nome, 'pt-BR');

      case 'nome-za':
        return b.nome.localeCompare(a.nome, 'pt-BR');

      default:
        return 0;
    }
  });

  return (
    <section className={styles.page}>

      {/* Cabeçalho do catálogo */}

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
              onChange={(event) =>
                updateFilter('busca', event.target.value)
              }
            />

            {search && (
              <button
                type="button"
                className={styles.clearSearch}
                aria-label="Limpar pesquisa"
                onClick={() => updateFilter('busca', '')}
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
                  updateFilter('categoria', event.target.value)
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
                  updateFilter('marca', event.target.value)
                }
              >

                <option value="">
                  Todas as marcas
                </option>

                {brands.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}

              </select>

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
                    event.target.value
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
                  updateFilter('ordenacao', event.target.value)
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

            <strong>{sortedPerfumes.length}</strong>

            {' '}

            {sortedPerfumes.length === 1
              ? 'perfume encontrado'
              : 'perfumes encontrados'}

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

        {/* Listagem de perfumes */}

        {sortedPerfumes.length > 0 ? (

          <div className={styles.grid}>

            {sortedPerfumes.map((perfume) => (
              <PerfumeCard
                key={perfume.id}
                perfume={perfume}
              />
            ))}

          </div>

        ) : (

          <div className={styles.empty}>

            <PackageSearch size={64} strokeWidth={1.2} />

            <h2>Nenhum perfume encontrado</h2>

            <p>
              Tente pesquisar por outro nome ou alterar
              os filtros selecionados.
            </p>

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

    </section>
  );
}