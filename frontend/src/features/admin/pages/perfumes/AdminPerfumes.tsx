import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ImageOff,
  PackageSearch,
  X,
} from 'lucide-react';

import type { Perfume } from '../../../catalog/types/perfume';

import DeletePerfumeModal from '../../components/DeletePerfumeModal/DeletePerfumeModal';

import { perfumesMock } from '../../../../mocks/perfumes.mock';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './AdminPerfumes.module.css';

/* =========================
   NORMALIZAR PESQUISA
========================= */

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function AdminPerfumes() {
  /* =========================
     ESTADOS
  ========================= */

  const [perfumes, setPerfumes] =
    useState<Perfume[]>(() => [...perfumesMock]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [status, setStatus] = useState('');

  const [selectedPerfume, setSelectedPerfume] =
    useState<Perfume | null>(null);

  const [deleteMessage, setDeleteMessage] =
    useState('');

  /* =========================
     INDICADORES
  ========================= */

  const totalMasculinos = perfumes.filter(
    (perfume) => perfume.categoria === 'masculino'
  ).length;

  const totalFemininos = perfumes.filter(
    (perfume) => perfume.categoria === 'feminino'
  ).length;

  /* =========================
     MARCAS
  ========================= */

  const brands = [
    ...new Set(
      perfumes.map((perfume) => perfume.marca)
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  /* =========================
     FILTROS
  ========================= */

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

    const matchesStatus =
      !status || perfumeStatus === status;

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

  /* =========================
     EXCLUSÃO
  ========================= */

  function handleOpenDeleteModal(perfume: Perfume) {
    setDeleteMessage('');
    setSelectedPerfume(perfume);
  }

  function handleCloseDeleteModal() {
    setSelectedPerfume(null);
  }

  function handleDeleteConfirm(perfume: Perfume) {
    /*
      Exclusão temporária.

      Posteriormente, a exclusão será
      realizada através do back-end.
    */

    const updatedPerfumes = perfumes.filter(
      (item) => item.id !== perfume.id
    );

    setPerfumes(updatedPerfumes);

    if (
      brand &&
      !updatedPerfumes.some(
        (item) => item.marca === brand
      )
    ) {
      setBrand('');
    }

    setDeleteMessage(
      `${perfume.nome} foi removido temporariamente da listagem.`
    );

    setSelectedPerfume(null);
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
            Gerencie os produtos do seu catálogo.
          </p>
        </div>

        <Link
          to="novo"
          className={styles.primaryButton}
        >
          <Plus size={22} />

          Novo perfume
        </Link>

      </div>

      {/* Mensagem de exclusão */}

      {deleteMessage && (
        <div
          className={styles.deleteMessage}
          role="status"
        >
          <span>{deleteMessage}</span>

          <button
            type="button"
            onClick={() => setDeleteMessage('')}
            aria-label="Fechar mensagem"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Indicadores */}

      <div className={styles.summary}>

        <div className={styles.summaryItem}>
          <span>Total de perfumes</span>

          <strong>{perfumes.length}</strong>
        </div>

        <div className={styles.summaryItem}>
          <span>Masculinos</span>

          <strong>{totalMasculinos}</strong>
        </div>

        <div className={styles.summaryItem}>
          <span>Femininos</span>

          <strong>{totalFemininos}</strong>
        </div>

      </div>

      {/* Painel principal */}

      <div className={styles.panel}>

        {/* Filtros */}

        <div className={styles.filters}>

          {/* Pesquisa */}

          <div className={styles.searchInput}>

            <Search
              size={21}
              aria-hidden="true"
            />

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

          {/* Categoria */}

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

          {/* Marca */}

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
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}

          </select>

          {/* Disponibilidade */}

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

            <option value="esgotado">
              Esgotado
            </option>

          </select>

          {/* Limpar filtros */}

          {hasFilters && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearFilters}
            >
              <X size={18} />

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
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>

            <tbody>

              {filteredPerfumes.map((perfume) => {
                const isAvailable =
                  perfume.quantidade > 0;

                return (
                  <tr key={perfume.id}>

                    {/* Produto */}

                    <td>

                      <div className={styles.product}>

                        {/* Fotografia */}

                        <div className={styles.productImage}>

                          {perfume.imagemUrl ? (
                            <img
                              src={perfume.imagemUrl}
                              alt={perfume.nome}
                              loading="lazy"
                            />
                          ) : (
                            <ImageOff
                              size={24}
                              strokeWidth={1.4}
                            />
                          )}

                        </div>

                        {/* Nome e marca */}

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
                          isAvailable
                            ? styles.stock
                            : styles.zeroStock
                        }
                      >
                        {perfume.quantidade}
                      </span>
                    </td>

                    {/* Status */}

                    <td>
                      <span
                        className={`${styles.status} ${
                          isAvailable
                            ? styles.disponivel
                            : styles.esgotado
                        }`}
                      >
                        {isAvailable
                          ? 'Disponível'
                          : 'Esgotado'}
                      </span>
                    </td>

                    {/* Ações */}

                    <td>

                      <div className={styles.actions}>

                        {/* Editar */}

                        <Link
                          to={`${encodeURIComponent(
                            perfume.id
                          )}/editar`}
                          className={styles.editButton}
                          aria-label={`Editar ${perfume.nome}`}
                          title="Editar perfume"
                        >
                          <Pencil size={20} />
                        </Link>

                        {/* Excluir */}

                        <button
                          type="button"
                          className={styles.deleteButton}
                          aria-label={`Excluir ${perfume.nome}`}
                          title="Excluir perfume"
                          onClick={() =>
                            handleOpenDeleteModal(perfume)
                          }
                        >
                          <Trash2 size={20} />
                        </button>

                      </div>

                    </td>

                  </tr>
                );
              })}

              {/* Nenhum resultado */}

              {filteredPerfumes.length === 0 && (
                <tr>

                  <td colSpan={7}>

                    <div className={styles.empty}>

                      <PackageSearch
                        size={48}
                        strokeWidth={1.2}
                      />

                      <h3>
                        {perfumes.length === 0
                          ? 'Nenhum perfume cadastrado'
                          : 'Nenhum perfume encontrado'}
                      </h3>

                      <p>
                        {perfumes.length === 0
                          ? 'Adicione um perfume ao catálogo.'
                          : 'Tente alterar os filtros ou o termo pesquisado.'}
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

                      {perfumes.length === 0 && (
                        <Link
                          to="novo"
                          className={styles.primaryButton}
                        >
                          <Plus size={19} />

                          Novo perfume
                        </Link>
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

      {/* Modal de exclusão */}

      {selectedPerfume && (
        <DeletePerfumeModal
          perfume={selectedPerfume}
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteConfirm}
        />
      )}

    </section>
  );
}