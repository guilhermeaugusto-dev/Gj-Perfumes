import { useState } from 'react';

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ImageOff,
  PackageSearch,
  X,
} from 'lucide-react';

import { perfumesMock } from '../../../../mocks/perfumes.mock';

import { formatCurrency } from '../../../../utils/formatCurrency';

import { getPerfumeStatus } from '../../../catalog/utils/getPerfumeStatus';

import styles from './AdminPerfumes.module.css';

const statusLabels = {
  disponivel: 'Disponível',
  em_breve: 'Em breve',
  esgotado: 'Esgotado',
};

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function AdminPerfumes() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [status, setStatus] = useState('');

  const perfumes = perfumesMock;

  /* Marcas disponíveis */

  const brands = [
    ...new Set(
      perfumes.map((perfume) => perfume.marca)
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  /* Filtragem dos perfumes */

  const filteredPerfumes = perfumes.filter((perfume) => {
    const normalizedSearch = normalizeText(search);

    const matchesSearch =
      normalizeText(perfume.nome).includes(normalizedSearch) ||
      normalizeText(perfume.marca).includes(normalizedSearch);

    const matchesCategory =
      !category || perfume.categoria === category;

    const matchesBrand =
      !brand || perfume.marca === brand;

    const matchesStatus =
      !status || getPerfumeStatus(perfume) === status;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesBrand &&
      matchesStatus
    );
  });

  const hasFilters = Boolean(
    search || category || brand || status
  );

  function clearFilters() {
    setSearch('');
    setCategory('');
    setBrand('');
    setStatus('');
  }

  return (
    <section className={styles.page}>

      {/* Cabeçalho */}

      <div className={styles.heading}>

        <div>
          <h2 className={styles.title}>
            Perfumes
          </h2>

          <p className={styles.description}>
            Gerencie os perfumes do seu catálogo.
          </p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          disabled
          title="Cadastro ainda não implementado"
        >
          <Plus size={19} />

          Novo perfume
        </button>

      </div>

      {/* Indicadores */}

      <div className={styles.summary}>

        <div className={styles.summaryItem}>
          <span>Total de perfumes</span>

          <strong>{perfumes.length}</strong>
        </div>

        <div className={styles.summaryItem}>
          <span>Masculinos</span>

          <strong>
            {
              perfumes.filter(
                (item) =>
                  item.categoria === 'masculino'
              ).length
            }
          </strong>
        </div>

        <div className={styles.summaryItem}>
          <span>Femininos</span>

          <strong>
            {
              perfumes.filter(
                (item) =>
                  item.categoria === 'feminino'
              ).length
            }
          </strong>
        </div>

      </div>

      {/* Painel principal */}

      <div className={styles.panel}>

        {/* Filtros */}

        <div className={styles.filters}>

          <div className={styles.searchInput}>
            <Search size={19} aria-hidden="true" />

            <input
              type="search"
              placeholder="Buscar perfume ou marca..."
              aria-label="Buscar perfume ou marca"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            className={styles.select}
            aria-label="Filtrar por categoria"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            <option value="">
              Todas as categorias
            </option>

            <option value="masculino">
              Masculinos
            </option>

            <option value="feminino">
              Femininos
            </option>
          </select>

          <select
            className={styles.select}
            aria-label="Filtrar por marca"
            value={brand}
            onChange={(event) =>
              setBrand(event.target.value)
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

          <select
            className={styles.select}
            aria-label="Filtrar por disponibilidade"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
          >
            <option value="">
              Todos os status
            </option>

            <option value="disponivel">
              Disponível
            </option>

            <option value="em_breve">
              Em breve
            </option>

            <option value="esgotado">
              Esgotado
            </option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearFilters}
            >
              <X size={16} />
              Limpar
            </button>
          )}

        </div>

        {/* Tabela */}

        <div className={styles.tableWrapper}>

          <table
            className={styles.table}
            aria-label="Perfumes cadastrados"
          >

            <thead>
              <tr>
                <th scope="col">Perfume</th>
                <th scope="col">Categoria</th>
                <th scope="col">Volume</th>
                <th scope="col">Preço</th>
                <th scope="col">Estoque</th>
                <th scope="col">A caminho</th>
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>

            <tbody>

              {filteredPerfumes.map((perfume) => {
                const perfumeStatus =
                  getPerfumeStatus(perfume);

                return (
                  <tr key={perfume.id}>

                    {/* Perfume */}

                    <td>
                      <div className={styles.product}>

                        <div className={styles.productImage}>

                          {perfume.imagemUrl ? (
                            <img
                              src={perfume.imagemUrl}
                              alt={perfume.nome}
                              loading="lazy"
                            />
                          ) : (
                            <ImageOff
                              size={20}
                              strokeWidth={1.4}
                            />
                          )}

                        </div>

                        <div className={styles.productInfo}>

                          <strong>
                            {perfume.nome}
                          </strong>

                          <span>
                            {perfume.marca}
                          </span>

                        </div>

                      </div>
                    </td>

                    {/* Categoria */}

                    <td>
                      {perfume.categoria === 'masculino'
                        ? 'Masculino'
                        : 'Feminino'}
                    </td>

                    {/* Volume */}

                    <td>
                      {perfume.volumeMl} ml
                    </td>

                    {/* Preço */}

                    <td className={styles.price}>
                      {formatCurrency(perfume.preco)}
                    </td>

                    {/* Estoque */}

                    <td>
                      <span
                        className={
                          perfume.quantidade === 0
                            ? styles.zeroStock
                            : styles.stock
                        }
                      >
                        {perfume.quantidade}
                      </span>
                    </td>

                    {/* Produtos a caminho */}

                    <td>
                      <span className={styles.incoming}>
                        {perfume.quantidadePrevista}
                      </span>
                    </td>

                    {/* Status */}

                    <td>
                      <span
                        className={`${styles.status} ${
                          styles[perfumeStatus]
                        }`}
                      >
                        {statusLabels[perfumeStatus]}
                      </span>
                    </td>

                    {/* Ações */}

                    <td>
                      <div className={styles.actions}>

                        <button
                          type="button"
                          className={styles.editButton}
                          aria-label={`Editar ${perfume.nome}`}
                          title="Edição ainda não implementada"
                          disabled
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className={styles.deleteButton}
                          aria-label={`Excluir ${perfume.nome}`}
                          title="Exclusão ainda não implementada"
                          disabled
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                );
              })}

              {/* Nenhum resultado */}

              {filteredPerfumes.length === 0 && (
                <tr>
                  <td colSpan={8}>

                    <div className={styles.empty}>

                      <PackageSearch
                        size={48}
                        strokeWidth={1.2}
                      />

                      <h3>
                        Nenhum perfume encontrado
                      </h3>

                      <p>
                        Tente alterar os filtros
                        ou o termo pesquisado.
                      </p>

                      {hasFilters && (
                        <button
                          type="button"
                          className={styles.clearButton}
                          onClick={clearFilters}
                        >
                          Limpar filtros
                        </button>
                      )}

                    </div>

                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        {/* Rodapé da tabela */}

        <div className={styles.tableFooter}>
          <span>
            Exibindo {filteredPerfumes.length} de{' '}
            {perfumes.length} perfumes
          </span>

          <span className={styles.previewLabel}>
            Dados de demonstração
          </span>
        </div>

      </div>

    </section>
  );
}