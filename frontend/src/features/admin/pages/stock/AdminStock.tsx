import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  Boxes,
  CheckCircle,
  PackageX,
  Search,
  ImageOff,
  Minus,
  Plus,
  Save,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

import type {
  Perfume,
  PerfumeStatus,
} from '../../../catalog/types/perfume';

import {
  useCatalogPerfumes,
} from '../../../catalog/hooks/useCatalogPerfumes';

import {
  atualizarEstoque,
  buscarResumoDashboard,
  ConflitoEstoqueError,
} from '../../services/adminPerfumesApi';

import type {
  ResumoDashboard,
} from '../../services/adminPerfumesApi';

import styles from './AdminStock.module.css';

const LOW_STOCK_LIMIT = 3;
const MAX_STOCK = 1000000;
const LIMITE = 12;

type StockFilter = PerfumeStatus | 'baixo' | '';

interface Notice {
  tipo: 'sucesso' | 'erro';
  texto: string;
}

interface Draft {
  valor: string;
  anterior: number;
}

/* =========================
   CONTROLE INDIVIDUAL
========================= */

interface StockItemProps {
  perfume: Perfume;
  blocked: boolean;
  onRefresh: () => void;
  onNotice: (notice: Notice | null) => void;
}

function StockItem({
  perfume,
  blocked,
  onRefresh,
  onNotice,
}: StockItemProps) {

  const [draft, setDraft] =
    useState<Draft | null>(null);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] = useState('');

  const savingRef = useRef(false);

  const currentQuantity = perfume.quantidade;

  const inputValue =
    draft?.valor ?? String(currentQuantity);

  const previousQuantity =
    draft?.anterior ?? currentQuantity;

  const newQuantity = Number(inputValue);

  const isValid =
    inputValue.trim() !== '' &&
    Number.isSafeInteger(newQuantity) &&
    newQuantity >= 0 &&
    newQuantity <= MAX_STOCK;

  const hasChanges =
    isValid &&
    draft !== null &&
    newQuantity !== previousQuantity;

  const disabled = blocked || isSaving;

  /* Situação do estoque */

  const status =
    currentQuantity === 0

      ? {
          label: 'Esgotado',
          className: styles.outOfStock,
        }

      : currentQuantity <= LOW_STOCK_LIMIT

        ? {
            label: 'Estoque baixo',
            className: styles.lowStock,
          }

        : {
            label: 'Disponível',
            className: styles.available,
          };

  /* Alterar quantidade */

  function handleQuantityChange(value: string) {

    setError('');

    setDraft((anterior) => {

      const quantidadeOriginal =
        anterior?.anterior ?? currentQuantity;

      if (value === String(quantidadeOriginal)) {
        return null;
      }

      return {
        valor: value,
        anterior: quantidadeOriginal,
      };

    });

  }

  /* Acrescentar unidade */

  function handleIncrease() {

    if (
      disabled ||
      !isValid ||
      newQuantity >= MAX_STOCK
    ) {
      return;
    }

    handleQuantityChange(
      String(newQuantity + 1)
    );

  }

  /* Retirar unidade */

  function handleDecrease() {

    if (
      disabled ||
      !isValid ||
      newQuantity <= 0
    ) {
      return;
    }

    handleQuantityChange(
      String(newQuantity - 1)
    );

  }

  /* Salvar alteração */

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (
      !hasChanges ||
      disabled ||
      savingRef.current
    ) {
      return;
    }

    savingRef.current = true;

    setIsSaving(true);
    setError('');
    onNotice(null);

    try {

      const resultado = await atualizarEstoque(
        perfume.id,
        previousQuantity,
        newQuantity
      );

      setDraft(null);

      onNotice({

        tipo: 'sucesso',

        texto:
          `Estoque de ${perfume.nome} atualizado para ${resultado.quantidade} unidades.`,

      });

      onRefresh();

    } catch (error) {

      if (error instanceof ConflitoEstoqueError) {

        setDraft(null);

        onNotice({

          tipo: 'erro',

          texto:
            `O estoque de ${perfume.nome} foi alterado para ${error.quantidadeAtual} unidades. Confira a quantidade e refaça a alteração.`,

        });

        onRefresh();

      } else {

        setError(

          error instanceof Error
            ? error.message
            : 'Não foi possível atualizar o estoque.'

        );

      }

    } finally {

      savingRef.current = false;

      setIsSaving(false);

    }

  }

  /* Cancelar alteração */

  function handleCancel() {

    setDraft(null);

    setError('');

  }

  return (

    <article className={styles.stockRow}>

      {/* Produto */}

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
              size={26}
              strokeWidth={1.5}
            />

          )}

        </div>

        <div className={styles.productInfo}>

          <strong>{perfume.nome}</strong>

          <span className={styles.productDescription}>

            {perfume.marca} · {perfume.volumeMl} ml

          </span>

          <span
            className={`${styles.status} ${status.className}`}
          >

            {status.label}

          </span>

        </div>

      </div>

      {/* Controle de quantidade */}

      <form
        className={styles.stockForm}
        onSubmit={handleSave}
        aria-busy={isSaving}
        noValidate
      >

        <div className={styles.controls}>

          <div className={styles.quantityControl}>

            {/* Diminuir quantidade */}

            <button
              type="button"
              className={styles.minusButton}
              disabled={
                disabled ||
                !isValid ||
                newQuantity <= 0
              }
              onClick={handleDecrease}
              aria-label={`Retirar uma unidade de ${perfume.nome}`}
              title="Retirar uma unidade"
            >

              <Minus size={20} />

            </button>

            {/* Campo de quantidade */}

            <input
              type="number"
              min={0}
              max={MAX_STOCK}
              step={1}
              inputMode="numeric"
              className={styles.quantityInput}
              value={inputValue}
              disabled={disabled}
              onChange={(event) =>
                handleQuantityChange(
                  event.target.value
                )
              }
              aria-label={`Quantidade de ${perfume.nome}`}
              aria-invalid={!isValid}
            />

            {/* Aumentar quantidade */}

            <button
              type="button"
              className={styles.plusButton}
              disabled={
                disabled ||
                !isValid ||
                newQuantity >= MAX_STOCK
              }
              onClick={handleIncrease}
              aria-label={`Adicionar uma unidade de ${perfume.nome}`}
              title="Adicionar uma unidade"
            >

              <Plus size={20} />

            </button>

          </div>

          {/* Salvar */}

          <button
            type="submit"
            className={styles.saveButton}
            disabled={!hasChanges || disabled}
          >

            {isSaving ? (

              <LoaderCircle
                size={18}
                className={styles.spinner}
              />

            ) : (

              <Save size={18} />

            )}

            {isSaving
              ? 'Salvando...'
              : 'Salvar'}

          </button>

        </div>

        {/* Alteração pendente */}

        {hasChanges && (

          <span
            className={styles.pendingChange}
            role="status"
          >

            Estoque: {previousQuantity} → {newQuantity}

          </span>

        )}

        {/* Cancelar alteração */}

        {draft !== null && (

          <button
            type="button"
            className={styles.cancelButton}
            onClick={handleCancel}
            disabled={isSaving}
          >

            Cancelar alteração

          </button>

        )}

        {/* Dados inválidos */}

        {!isValid && (

          <span
            className={styles.error}
            role="alert"
          >

            Informe uma quantidade inteira entre 0 e 1.000.000.

          </span>

        )}

        {/* Erro na requisição */}

        {error && (

          <span
            className={styles.error}
            role="alert"
          >

            {error}

          </span>

        )}

      </form>

    </article>

  );
}

/* =========================
   PÁGINA PRINCIPAL
========================= */

export default function AdminStock() {

  const [search, setSearch] = useState('');

  const [filter, setFilter] =
    useState<StockFilter>('');

  const [pagina, setPagina] = useState(1);

  const [notice, setNotice] =
    useState<Notice | null>(null);

  /* Resumo dos indicadores */

  const [resumo, setResumo] =
    useState<ResumoDashboard | null>(null);

  const [resumoErro, setResumoErro] =
    useState('');

  const [versaoResumo, setVersaoResumo] =
    useState(0);

  /* Consultar perfumes */

  const {
    perfumes,
    paginacao,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({

    busca: search.trim() || undefined,

    status: filter || undefined,

    ordenacao: 'nome',

    pagina,

    limite: LIMITE,

  });

  /* Consultar indicadores gerais */

  useEffect(() => {

    const controller = new AbortController();

    setResumoErro('');

    async function carregarResumo() {

      try {

        const dados = await buscarResumoDashboard(
          controller.signal
        );

        if (!controller.signal.aborted) {

          setResumo(dados);

        }

      } catch {

        if (!controller.signal.aborted) {

          setResumoErro(
            'Não foi possível atualizar os indicadores.'
          );

        }

      }

    }

    void carregarResumo();

    return () => controller.abort();

  }, [versaoResumo]);

  /* Indicadores */

  const indicators = [
    {
      title: 'Unidades em estoque',
      value: resumo?.totalEstoque,
      icon: Boxes,
      color: styles.gold,
    },
    {
      title: 'Perfumes disponíveis',
      value: resumo?.disponiveis,
      icon: CheckCircle,
      color: styles.green,
    },
    {
      title: 'Perfumes esgotados',
      value: resumo?.esgotados,
      icon: PackageX,
      color: styles.red,
    },
  ];

  /* Paginação */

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
      ? Math.min(
          pagina * LIMITE,
          totalResultados
        )
      : 0;

  /* Ajustar página */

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

  /* Atualizar listagem e indicadores */

  function atualizarTudo() {

    recarregar();

    setVersaoResumo(
      (anterior) => anterior + 1
    );

  }

  return (

    <section className={styles.page}>

      {/* Cabeçalho */}

      <div className={styles.heading}>

        <div>

          <h2 className={styles.title}>

            Controle de estoque

          </h2>

          <p className={styles.description}>

            Atualize as quantidades disponíveis no catálogo.

          </p>

        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={atualizarTudo}
          disabled={carregando}
        >

          <RefreshCw
            size={18}
            className={
              carregando
                ? styles.spinner
                : undefined
            }
          />

          Atualizar

        </button>

      </div>

      {/* Mensagem de atualização */}

      {notice && (

        <div
          className={`${styles.pageMessage} ${
            notice.tipo === 'sucesso'
              ? styles.messageSuccess
              : styles.messageError
          }`}
          role={
            notice.tipo === 'sucesso'
              ? 'status'
              : 'alert'
          }
        >

          {notice.tipo === 'sucesso' ? (

            <CheckCircle size={20} />

          ) : (

            <AlertCircle size={20} />

          )}

          <span>{notice.texto}</span>

          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Fechar mensagem"
          >

            <X size={18} />

          </button>

        </div>

      )}

      {/* Indicadores */}

      <div className={styles.indicators}>

        {indicators.map((indicator) => {

          const Icon = indicator.icon;

          return (

            <article
              key={indicator.title}
              className={styles.indicatorCard}
            >

              <div className={styles.indicatorHeader}>

                <span>{indicator.title}</span>

                <div
                  className={`${styles.iconContainer} ${indicator.color}`}
                >

                  <Icon size={22} />

                </div>

              </div>

              <strong>

                {indicator.value?.toLocaleString('pt-BR')
                  ?? '—'}

              </strong>

            </article>

          );

        })}

      </div>

      {resumoErro && (

        <p
          className={styles.error}
          role="alert"
        >

          {resumoErro}

        </p>

      )}

      {/* Painel de estoque */}

      <article
        className={styles.panel}
        aria-busy={carregando}
      >

        <div className={styles.panelHeader}>

          <h3>Estoque de perfumes</h3>

          <p>

            Ajuste a quantidade e clique em Salvar
            para confirmar.

          </p>

        </div>

        {/* Pesquisa e filtros */}

        <div className={styles.filters}>

          <div className={styles.searchInput}>

            <Search size={21} />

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

          <select
            className={styles.select}
            aria-label="Filtrar estoque"
            value={filter}
            onChange={(event) => {

              setFilter(
                event.target.value as StockFilter
              );

              setPagina(1);

            }}
          >

            <option value="">
              Todas as situações
            </option>

            <option value="disponivel">
              Disponíveis
            </option>

            <option value="baixo">
              Estoque baixo
            </option>

            <option value="esgotado">
              Esgotados
            </option>

          </select>

        </div>

        {/* Listagem */}

        <div className={styles.stockList}>

          {carregando &&
            perfumes.length === 0 && (

            <div
              className={styles.empty}
              role="status"
            >

              <LoaderCircle
                size={38}
                className={styles.spinner}
              />

              <h3>Carregando perfumes...</h3>

            </div>

          )}

          {erro && (

            <div
              className={styles.empty}
              role="alert"
            >

              <AlertCircle size={38} />

              <h3>Erro ao carregar estoque</h3>

              <p>{erro}</p>

              <button
                type="button"
                className={styles.refreshButton}
                onClick={atualizarTudo}
              >

                Tentar novamente

              </button>

            </div>

          )}

          {perfumes.map((perfume) => (

            <StockItem
              key={perfume.id}
              perfume={perfume}
              blocked={carregando || Boolean(erro)}
              onRefresh={atualizarTudo}
              onNotice={setNotice}
            />

          ))}

          {!carregando &&
            !erro &&
            perfumes.length === 0 && (

            <div className={styles.empty}>

              <PackageX
                size={42}
                strokeWidth={1.4}
              />

              <h3>Nenhum perfume encontrado</h3>

              <p>

                Tente alterar a pesquisa ou os filtros.

              </p>

            </div>

          )}

        </div>

        {/* Rodapé e paginação */}

        <div className={styles.footer}>

          <span aria-live="polite">

            {carregando

              ? 'Atualizando estoque...'

              : erro

                ? 'Resultados indisponíveis'

                : `Exibindo ${inicio}–${fim} de ${totalResultados} perfumes`}

          </span>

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
                setPagina((anterior) => anterior - 1)
              }
              aria-label="Página anterior"
            >

              <ChevronLeft size={20} />

            </button>

            <span>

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
                setPagina((anterior) => anterior + 1)
              }
              aria-label="Próxima página"
            >

              <ChevronRight size={20} />

            </button>

          </div>

        </div>

      </article>

    </section>

  );
}