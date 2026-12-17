import { useSearchParams } from 'react-router-dom';

import {
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import PerfumeCard from '../components/PerfumeCard/PerfumeCard';

import { perfumesMock } from '../../../mocks/perfumes.mock';

import { getPerfumeStatus } from '../utils/getPerfumeStatus';

import styles from './Catalog.module.css';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Parâmetros da URL

  const busca = searchParams.get('busca') ?? '';
  const categoria = searchParams.get('categoria') ?? '';
  const marca = searchParams.get('marca') ?? '';
  const status = searchParams.get('status') ?? '';
  const ordenacao = searchParams.get('ordenacao') ?? '';

  // Marcas disponíveis

  const marcas = [
    ...new Set(
      perfumesMock.map((perfume) => perfume.marca)
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  // Atualização dos filtros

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

  // Filtragem dos perfumes

  const filteredPerfumes = perfumesMock.filter((perfume) => {
    const searchTerm = normalizeText(busca);

    const matchesSearch =
      normalizeText(perfume.nome).includes(searchTerm) ||
      normalizeText(perfume.marca).includes(searchTerm);

    const matchesCategory =
      !categoria || perfume.categoria === categoria;

    const matchesBrand =
      !marca || perfume.marca === marca;

    const matchesStatus =
      !status || getPerfumeStatus(perfume) === status;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesBrand &&
      matchesStatus
    );
  });

  // Ordenação

  const sortedPerfumes = [...filteredPerfumes].sort(
    (a, b) => {
      switch (ordenacao) {
        case 'menor_preco':
          return a.preco - b.preco;

        case 'maior_preco':
          return b.preco - a.preco;

        case 'nome_az':
          return a.nome.localeCompare(b.nome, 'pt-BR');

        case 'nome_za':
          return b.nome.localeCompare(a.nome, 'pt-BR');

        default:
          return 0;
      }
    }
  );

  const hasFilters = Boolean(
    busca || categoria || marca || status || ordenacao
  );

  return (
    <section className={styles.catalog}>
      <div className="container">

        {/* Apresentação */}

        <div className={styles.heading}>
          <span className={styles.subtitle}>
            GJ PARFUMS
          </span>

          <h1 className={styles.title}>
            Catálogo de perfumes
          </h1>

          <p className={styles.description}>
            Encontre a fragrância que combina com você.
          </p>
        </div>

        {/* Pesquisa e filtros */}

        <div className={styles.filters}>

          <div className={styles.searchWrapper}>
            <Search size={20} strokeWidth={1.5} />

            <input
              type="search"
              placeholder="Pesquisar perfume ou marca..."
              aria-label="Pesquisar perfume ou marca"
              value={busca}
              maxLength={100}
              onChange={(event) =>
                updateFilter('busca', event.target.value)
              }
            />
          </div>

          <div className={styles.filterHeading}>
            <SlidersHorizontal size={18} />

            <span>Filtros</span>

            {hasFilters && (
              <button
                type="button"
                className={styles.clearButton}
                onClick={clearFilters}
              >
                <X size={16} />
                Limpar filtros
              </button>
            )}
          </div>

          <div className={styles.filterGrid}>

            {/* Categoria */}

            <div className={styles.field}>
              <label htmlFor="categoria">
                Categoria
              </label>

              <select
                id="categoria"
                value={categoria}
                onChange={(event) =>
                  updateFilter(
                    'categoria',
                    event.target.value
                  )
                }
              >
                <option value="">Todas</option>

                <option value="masculino">
                  Masculinos
                </option>

                <option value="feminino">
                  Femininos
                </option>
              </select>
            </div>

            {/* Marca */}

            <div className={styles.field}>
              <label htmlFor="marca">
                Marca
              </label>

              <select
                id="marca"
                value={marca}
                onChange={(event) =>
                  updateFilter('marca', event.target.value)
                }
              >
                <option value="">
                  Todas as marcas
                </option>

                {marcas.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Disponibilidade */}

            <div className={styles.field}>
              <label htmlFor="status">
                Disponibilidade
              </label>

              <select
                id="status"
                value={status}
                onChange={(event) =>
                  updateFilter('status', event.target.value)
                }
              >
                <option value="">Todos</option>

                <option value="disponivel">
                  Disponível
                </option>

                <option value="esgotado">
                  Esgotado
                </option>

                <option value="em_breve">
                  Em breve
                </option>
              </select>
            </div>

            {/* Ordenação */}

            <div className={styles.field}>
              <label htmlFor="ordenacao">
                Ordenar por
              </label>

              <select
                id="ordenacao"
                value={ordenacao}
                onChange={(event) =>
                  updateFilter(
                    'ordenacao',
                    event.target.value
                  )
                }
              >
                <option value="">Padrão</option>

                <option value="menor_preco">
                  Menor preço
                </option>

                <option value="maior_preco">
                  Maior preço
                </option>

                <option value="nome_az">
                  Nome: A-Z
                </option>

                <option value="nome_za">
                  Nome: Z-A
                </option>
              </select>
            </div>

          </div>
        </div>

        {/* Quantidade de resultados */}

        <div
          className={styles.results}
          aria-live="polite"
        >
          {sortedPerfumes.length}{' '}
          {sortedPerfumes.length === 1
            ? 'perfume encontrado'
            : 'perfumes encontrados'}
        </div>

        {/* Lista de perfumes */}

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
            <SearchX size={48} strokeWidth={1} />

            <h2>Nenhum perfume encontrado</h2>

            <p>
              Tente pesquisar outro nome ou alterar os filtros.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className={styles.emptyButton}
            >
              Limpar filtros
            </button>
          </div>
        )}

      </div>
    </section>
  );
}