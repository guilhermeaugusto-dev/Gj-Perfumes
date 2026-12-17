import { useState } from 'react';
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
} from 'lucide-react';

import type { Perfume } from '../../../../catalog/types/perfume';
import { perfumesMock } from '../../../../../mocks/perfumes.mock';

import styles from './AdminStock.module.css';

const LOW_STOCK_LIMIT = 3;

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/* Controle individual de estoque */

interface StockItemProps {
  perfume: Perfume;
  onUpdate: (id: string, quantity: number) => void;
}

function StockItem({
  perfume,
  onUpdate,
}: StockItemProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState('');

  const currentQuantity = perfume.quantidade;
  const inputValue = draft ?? String(currentQuantity);
  const newQuantity = Number(inputValue);

  const isEditing = draft !== null;

  const isValid =
    inputValue.trim() !== '' &&
    Number.isSafeInteger(newQuantity) &&
    newQuantity >= 0;

  const hasChanges =
    isValid && newQuantity !== currentQuantity;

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
    setSavedMessage('');

    setDraft(
      value === String(currentQuantity)
        ? null
        : value
    );
  }

  /* Aumentar quantidade */

  function handleIncrease() {
    if (
      !isValid ||
      newQuantity >= Number.MAX_SAFE_INTEGER
    ) {
      return;
    }

    handleQuantityChange(String(newQuantity + 1));
  }

  /* Diminuir quantidade */

  function handleDecrease() {
    if (!isValid || newQuantity <= 0) {
      return;
    }

    handleQuantityChange(String(newQuantity - 1));
  }

  /* Salvar alteração */

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasChanges) {
      return;
    }

    onUpdate(perfume.id, newQuantity);

    setDraft(null);

    setSavedMessage(
      'Estoque atualizado nesta sessão.'
    );
  }

  /* Cancelar alteração */

  function handleCancel() {
    setDraft(null);
    setSavedMessage('');
  }

  return (
    <article className={styles.stockRow}>

      {/* Informações do perfume */}

      <div className={styles.product}>

        <div className={styles.productImage}>
          {perfume.imagemUrl ? (
            <img
              src={perfume.imagemUrl}
              alt={perfume.nome}
              loading="lazy"
            />
          ) : (
            <ImageOff size={26} strokeWidth={1.5} />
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
        noValidate
      >

        <div className={styles.controls}>

          <div className={styles.quantityControl}>

            {/* Diminuir quantidade */}

            <button
              type="button"
              className={styles.minusButton}
              disabled={!isValid || newQuantity <= 0}
              onClick={handleDecrease}
              aria-label={`Retirar uma unidade de ${perfume.nome}`}
              title="Retirar uma unidade"
            >
              <Minus size={22} />
            </button>

            {/* Campo de quantidade */}

            <input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              className={styles.quantityInput}
              value={inputValue}
              onChange={(event) =>
                handleQuantityChange(event.target.value)
              }
              aria-label={`Quantidade de ${perfume.nome}`}
              aria-invalid={!isValid}
            />

            {/* Aumentar quantidade */}

            <button
              type="button"
              className={styles.plusButton}
              disabled={
                !isValid ||
                newQuantity >= Number.MAX_SAFE_INTEGER
              }
              onClick={handleIncrease}
              aria-label={`Adicionar uma unidade de ${perfume.nome}`}
              title="Adicionar uma unidade"
            >
              <Plus size={22} />
            </button>

          </div>

          {/* Salvar */}

          <button
            type="submit"
            className={styles.saveButton}
            disabled={!hasChanges}
          >
            <Save size={18} />

            Salvar
          </button>

        </div>

        {/* Alteração pendente */}

        {hasChanges && (
          <span
            className={styles.pendingChange}
            role="status"
          >
            Estoque: {currentQuantity} → {newQuantity}
          </span>
        )}

        {/* Cancelar alteração */}

        {isEditing && (
          <button
            type="button"
            className={styles.cancelButton}
            onClick={handleCancel}
          >
            Cancelar alteração
          </button>
        )}

        {/* Mensagem de erro */}

        {!isValid && (
          <span
            className={styles.error}
            role="alert"
          >
            Informe uma quantidade inteira e não negativa.
          </span>
        )}

        {/* Mensagem de sucesso */}

        {savedMessage && (
          <div
            className={styles.successMessage}
            role="status"
          >
            <CheckCircle size={17} />

            <span>{savedMessage}</span>
          </div>
        )}

      </form>

    </article>
  );
}

/* Página principal */

export default function AdminStock() {
  const [perfumes, setPerfumes] = useState<Perfume[]>(
    () => [...perfumesMock]
  );

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');

  /* Indicadores */

  const totalStock = perfumes.reduce(
    (total, perfume) => total + perfume.quantidade,
    0
  );

  const available = perfumes.filter(
    (perfume) => perfume.quantidade > 0
  ).length;

  const outOfStock = perfumes.filter(
    (perfume) => perfume.quantidade === 0
  ).length;

  const indicators = [
    {
      title: 'Unidades em estoque',
      value: totalStock,
      icon: Boxes,
      color: styles.gold,
    },
    {
      title: 'Perfumes disponíveis',
      value: available,
      icon: CheckCircle,
      color: styles.green,
    },
    {
      title: 'Perfumes esgotados',
      value: outOfStock,
      icon: PackageX,
      color: styles.red,
    },
  ];

  /* Pesquisa e filtros */

  const normalizedSearch = normalizeText(search);

  const filteredPerfumes = perfumes.filter((perfume) => {
    const matchesSearch =
      normalizeText(perfume.nome).includes(normalizedSearch) ||
      normalizeText(perfume.marca).includes(normalizedSearch);

    let matchesFilter = true;

    if (filter === 'disponivel') {
      matchesFilter = perfume.quantidade > 0;
    }

    if (filter === 'baixo') {
      matchesFilter =
        perfume.quantidade > 0 &&
        perfume.quantidade <= LOW_STOCK_LIMIT;
    }

    if (filter === 'esgotado') {
      matchesFilter = perfume.quantidade === 0;
    }

    return matchesSearch && matchesFilter;
  });

  /* Atualização do estoque */

  function updateQuantity(id: string, quantity: number) {
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      return;
    }

    setPerfumes((previousPerfumes) =>
      previousPerfumes.map((perfume) =>
        perfume.id === id
          ? {
              ...perfume,
              quantidade: quantity,
            }
          : perfume
      )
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

        <span className={styles.previewLabel}>
          Dados de demonstração
        </span>

      </div>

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
                  <Icon size={24} />
                </div>

              </div>

              <strong>{indicator.value}</strong>

            </article>
          );
        })}

      </div>

      {/* Painel de estoque */}

      <article className={styles.panel}>

        <div className={styles.panelHeader}>

          <h3>Estoque de perfumes</h3>

          <p>
            Utilize os botões de mais e menos ou informe
            a quantidade diretamente. Clique em Salvar
            para confirmar a alteração.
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
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

          </div>

          <select
            className={styles.select}
            aria-label="Filtrar estoque"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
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

        {/* Listagem de perfumes */}

        <div className={styles.stockList}>

          {filteredPerfumes.map((perfume) => (
            <StockItem
              key={perfume.id}
              perfume={perfume}
              onUpdate={updateQuantity}
            />
          ))}

          {filteredPerfumes.length === 0 && (
            <div className={styles.empty}>

              <PackageX size={42} strokeWidth={1.4} />

              <h3>Nenhum perfume encontrado</h3>

              <p>
                Tente alterar a pesquisa ou os filtros.
              </p>

            </div>
          )}

        </div>

        {/* Rodapé */}

        <div className={styles.footer}>
          Exibindo {filteredPerfumes.length} de{' '}
          {perfumes.length} perfumes
        </div>

      </article>

    </section>
  );
}