import { useEffect, useState } from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ImageOff,
  PackageSearch,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  CheckCircle,
} from 'lucide-react';

import type {
  Perfume,
  PerfumeCategory,
  PerfumeStatus,
} from '../../../catalog/types/perfume';

import {
  useCatalogPerfumes,
} from '../../../catalog/hooks/useCatalogPerfumes';

import {
  listarMarcas,
} from '../../../catalog/services/catalogApi';

import {
  excluirPerfume,
} from '../../services/adminPerfumesApi';

import DeletePerfumeModal from '../../components/DeletePerfumeModal/DeletePerfumeModal';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './AdminPerfumes.module.css';

const LIMITE = 12;

export default function AdminPerfumes() {

  const location = useLocation();
  const navigate = useNavigate();

  /* =========================
     FILTROS
  ========================= */

  const [search, setSearch] = useState('');

  const [category, setCategory] =
    useState<PerfumeCategory | ''>('');

  const [brand, setBrand] = useState('');

  const [status, setStatus] =
    useState<PerfumeStatus | ''>('');

  const [pagina, setPagina] = useState(1);

  /* =========================
     MARCAS
  ========================= */

  const [brands, setBrands] = useState<string[]>([]);

  const [brandsError, setBrandsError] =
    useState('');

  const [brandsVersion, setBrandsVersion] =
    useState(0);

  /* =========================
     MODAL E MENSAGENS
  ========================= */

  const [selectedPerfume, setSelectedPerfume] =
    useState<Perfume | null>(null);

  const [message, setMessage] = useState('');

  useEffect(() => {

    if (typeof location.state?.message === 'string') {

      setMessage(location.state.message);

      navigate(
        location.pathname + location.search,
        {
          replace: true,
          state: null,
        }
      );

    }

  }, [
    location.state,
    location.pathname,
    location.search,
    navigate,
  ]);

  /* =========================
     CONSULTAR PERFUMES
  ========================= */

  const {
    perfumes,
    paginacao,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({

    busca: search.trim() || undefined,
    categoria: category || undefined,
    marca: brand || undefined,
    status: status || undefined,

    ordenacao: 'nome',
    pagina,
    limite: LIMITE,

  });

  /* =========================
     INDICADORES
  ========================= */

  const masculinos = useCatalogPerfumes({
    categoria: 'masculino',
    limite: 1,
  });

  const femininos = useCatalogPerfumes({
    categoria: 'feminino',
    limite: 1,
  });

  const totalMasculinos =
    masculinos.erro
      ? undefined
      : masculinos.paginacao?.total;

  const totalFemininos =
    femininos.erro
      ? undefined
      : femininos.paginacao?.total;

  const totalPerfumes =
    totalMasculinos !== undefined &&
    totalFemininos !== undefined
      ? totalMasculinos + totalFemininos
      : undefined;

  /* =========================
     CARREGAR MARCAS
  ========================= */

  useEffect(() => {

    const controller = new AbortController();

    setBrandsError('');

    async function carregarMarcas() {

      try {

        const dados = await listarMarcas(
          controller.signal
        );

        if (!controller.signal.aborted) {

          setBrands(
            [...dados].sort(
              (a, b) => a.localeCompare(b, 'pt-BR')
            )
          );

          setBrand((anterior) =>
            anterior && !dados.includes(anterior)
              ? ''
              : anterior
          );

        }

      } catch {

        if (!controller.signal.aborted) {

          setBrandsError(
            'Não foi possível carregar as marcas.'
          );

        }

      }

    }

    void carregarMarcas();

    return () => controller.abort();

  }, [brandsVersion]);

  /* =========================
     PAGINAÇÃO
  ========================= */

  const totalPaginas = Math.max(
    1,
    paginacao?.totalPaginas ?? 1
  );

  const totalResultados =
    paginacao?.total ?? 0;

  const inicio =
    perfumes.length > 0
      ? (pagina - 1) * LIMITE + 1
      : 0;

  const fim =
    perfumes.length > 0
      ? Math.min(pagina * LIMITE, totalResultados)
      : 0;

  /* Corrigir página quando o total diminuir */

  useEffect(() => {

    if (
      !carregando &&
      !erro &&
      paginacao?.pagina === pagina &&
      pagina > totalPaginas
    ) {

      setPagina(totalPaginas);

    }

  }, [
    carregando,
    erro,
    paginacao,
    pagina,
    totalPaginas,
  ]);

  /* =========================
     LIMPAR FILTROS
  ========================= */

  const hasFilters = Boolean(
    search || category || brand || status
  );

  function clearFilters() {

    setSearch('');
    setCategory('');
    setBrand('');
    setStatus('');
    setPagina(1);

  }

  /* =========================
     ATUALIZAR DADOS
  ========================= */

  function atualizarTudo() {

    recarregar();

    masculinos.recarregar();

    femininos.recarregar();

    setBrandsVersion(
      (version) => version + 1
    );

  }

  /* =========================
     EXCLUSÃO
  ========================= */

  function handleOpenDeleteModal(
    perfume: Perfume
  ) {

    setMessage('');

    setSelectedPerfume(perfume);

  }

  function handleCloseDeleteModal() {

    setSelectedPerfume(null);

  }

  async function handleDeleteConfirm(
    perfume: Perfume
  ): Promise<void> {

    /* Excluir no banco de dados */

    await excluirPerfume(perfume.id);

    /* Fechar modal */

    setSelectedPerfume(null);

    /* Mensagem de sucesso */

    setMessage(
      `${perfume.nome} foi excluído com sucesso.`
    );

    /* Corrigir paginação */

    if (
      perfumes.length === 1 &&
      pagina > 1
    ) {

      setPagina(
        (atual) => atual - 1
      );

    }

    /* Atualizar os dados */

    atualizarTudo();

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

        <div className={styles.headerActions}>

          <button
            type="button"
            className={styles.refreshButton}
            onClick={atualizarTudo}
            disabled={carregando}
            aria-label="Atualizar perfumes"
            title="Atualizar perfumes"
          >

            <RefreshCw size={20} />

          </button>

          <Link
            to="/admin/perfumes/novo"
            className={styles.primaryButton}
          >

            <Plus size={22} />

            Novo perfume

          </Link>

        </div>

      </div>

      {/* Mensagem de sucesso */}

      {message && (

        <div
          className={styles.successMessage}
          role="status"
        >

          <CheckCircle size={21} />

          <span>{message}</span>

          <button
            type="button"
            onClick={() => setMessage('')}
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

          <strong>
            {totalPerfumes ?? '—'}
          </strong>

        </div>

        <div className={styles.summaryItem}>

          <span>Masculinos</span>

          <strong>
            {totalMasculinos ?? '—'}
          </strong>

        </div>

        <div className={styles.summaryItem}>

          <span>Femininos</span>

          <strong>
            {totalFemininos ?? '—'}
          </strong>

        </div>

      </div>

      {/* Painel principal */}

      <div
        className={styles.panel}
        aria-busy={carregando}
      >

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
              maxLength={100}
              onChange={(event) => {

                setSearch(event.target.value);

                setPagina(1);

              }}
            />

          </div>

          {/* Categoria */}

          <select
            className={styles.select}
            aria-label="Filtrar por categoria"
            value={category}
            onChange={(event) => {

              setCategory(
                event.target.value as PerfumeCategory | ''
              );

              setPagina(1);

            }}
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
            disabled={Boolean(brandsError)}
            onChange={(event) => {

              setBrand(event.target.value);

              setPagina(1);

            }}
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
            onChange={(event) => {

              setStatus(
                event.target.value as PerfumeStatus | ''
              );

              setPagina(1);

            }}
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

        {/* Erro nas marcas */}

        {brandsError && (

          <p
            className={styles.filterError}
            role="alert"
          >

            {brandsError}

          </p>

        )}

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

              {/* Carregamento */}

              {carregando ? (

                <tr>

                  <td colSpan={7}>

                    <div
                      className={styles.empty}
                      role="status"
                    >

                      <LoaderCircle
                        size={38}
                        className={styles.spinner}
                      />

                      <h3>
                        Carregando perfumes...
                      </h3>

                    </div>

                  </td>

                </tr>

              ) : erro ? (

                /* Erro */

                <tr>

                  <td colSpan={7}>

                    <div
                      className={styles.empty}
                      role="alert"
                    >

                      <AlertCircle size={42} />

                      <h3>Erro ao carregar</h3>

                      <p>{erro}</p>

                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={recarregar}
                      >

                        Tentar novamente

                      </button>

                    </div>

                  </td>

                </tr>

              ) : perfumes.length > 0 ? (

                /* Listagem */

                perfumes.map((perfume) => {

                  const isAvailable =
                    perfume.quantidade > 0;

                  return (

                    <tr key={perfume.id}>

                      {/* Produto */}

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
                                size={24}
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
                            to={`/admin/perfumes/${encodeURIComponent(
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

                })

              ) : (

                /* Nenhum resultado */

                <tr>

                  <td colSpan={7}>

                    <div className={styles.empty}>

                      <PackageSearch
                        size={48}
                        strokeWidth={1.2}
                      />

                      <h3>

                        {hasFilters
                          ? 'Nenhum perfume encontrado'
                          : 'Nenhum perfume cadastrado'}

                      </h3>

                      <p>

                        {hasFilters
                          ? 'Tente alterar os filtros selecionados.'
                          : 'Adicione um perfume ao catálogo.'}

                      </p>

                      {hasFilters ? (

                        <button
                          type="button"
                          className={styles.clearButton}
                          onClick={clearFilters}
                        >

                          Limpar filtros

                        </button>

                      ) : (

                        <Link
                          to="/admin/perfumes/novo"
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

          <span aria-live="polite">

            {carregando
              ? 'Atualizando resultados...'
              : erro
                ? 'Resultados indisponíveis'
                : `Exibindo ${inicio}–${fim} de ${totalResultados} perfumes`}

          </span>

          {/* Paginação */}

          <div className={styles.pagination}>

            <button
              type="button"
              className={styles.paginationButton}
              disabled={
                pagina <= 1 ||
                carregando ||
                Boolean(erro)
              }
              onClick={() =>
                setPagina((atual) => atual - 1)
              }
              aria-label="Página anterior"
            >

              <ChevronLeft size={20} />

            </button>

            <span className={styles.pageIndicator}>

              {pagina} de {totalPaginas}

            </span>

            <button
              type="button"
              className={styles.paginationButton}
              disabled={
                pagina >= totalPaginas ||
                carregando ||
                Boolean(erro)
              }
              onClick={() =>
                setPagina((atual) => atual + 1)
              }
              aria-label="Próxima página"
            >

              <ChevronRight size={20} />

            </button>

          </div>

        </div>

      </div>

      {selectedPerfume && (

        <DeletePerfumeModal
          key={selectedPerfume.id}
          perfume={selectedPerfume}
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteConfirm}
        />

      )}

    </section>
  );
}