import {
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { createPortal } from 'react-dom';

import {
  Trash2,
  X,
  ImageOff,
  AlertTriangle,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import type {
  Perfume,
} from '../../../../catalog/types/perfume';

import {
  formatCurrency,
} from '../../../../../utils/formatCurrency';

import styles from './DeletePerfumeModal.module.css';

interface DeletePerfumeModalProps {
  perfume: Perfume;
  onClose: () => void;
  onConfirm: (perfume: Perfume) => Promise<void>;
}

export default function DeletePerfumeModal({
  perfume,
  onClose,
  onConfirm,
}: DeletePerfumeModalProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const cancelButtonRef =
    useRef<HTMLButtonElement>(null);

  const deletingRef = useRef(false);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const [error, setError] =
    useState('');

  /* Abrir modal */

  useLayoutEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    cancelButtonRef.current?.focus();

    return () => {

      if (dialog.open) {
        dialog.close();
      }

    };

  }, []);

  /* Fechar modal */

  function handleClose() {

    if (deletingRef.current) {
      return;
    }

    onClose();

  }

  /* Confirmar exclusão */

  async function handleConfirm() {

    if (deletingRef.current) {
      return;
    }

    deletingRef.current = true;

    setIsDeleting(true);
    setError('');

    try {

      await onConfirm(perfume);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir o perfume.'
      );

    } finally {

      deletingRef.current = false;

      setIsDeleting(false);

    }

  }

  return createPortal(

    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="delete-perfume-title"
      aria-describedby="delete-perfume-description"
      aria-busy={isDeleting}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >

      {/* Cabeçalho */}

      <div className={styles.header}>

        <div className={styles.iconContainer}>

          <Trash2
            size={28}
            strokeWidth={1.8}
          />

        </div>

        <button
          type="button"
          className={styles.closeButton}
          onClick={handleClose}
          disabled={isDeleting}
          aria-label="Fechar modal"
        >

          <X size={24} />

        </button>

      </div>

      {/* Título */}

      <h2
        id="delete-perfume-title"
        className={styles.title}
      >
        Excluir perfume?
      </h2>

      <p
        id="delete-perfume-description"
        className={styles.description}
      >

        Tem certeza de que deseja excluir este
        perfume do catálogo? Esta ação não poderá
        ser desfeita.

      </p>

      {/* Informações do perfume */}

      <div className={styles.product}>

        <div className={styles.productImage}>

          {perfume.imagemUrl ? (

            <img
              src={perfume.imagemUrl}
              alt={perfume.nome}
            />

          ) : (

            <ImageOff
              size={26}
              strokeWidth={1.4}
            />

          )}

        </div>

        <div className={styles.productInfo}>

          <strong className={styles.productName}>
            {perfume.nome}
          </strong>

          <span className={styles.productBrand}>
            {perfume.marca} · {perfume.volumeMl} ml
          </span>

          <span className={styles.productPrice}>
            {formatCurrency(perfume.preco)}
          </span>

        </div>

      </div>

      {/* Aviso de estoque */}

      {perfume.quantidade > 0 && (

        <div className={styles.stockWarning}>

          <AlertTriangle
            size={23}
            strokeWidth={1.8}
          />

          <div>

            <strong>Atenção ao estoque</strong>

            <p>

              Este perfume ainda possui{' '}

              {perfume.quantidade}{' '}

              {perfume.quantidade === 1
                ? 'unidade'
                : 'unidades'}{' '}

              em estoque.

            </p>

          </div>

        </div>

      )}

      {/* Mensagem de erro */}

      {error && (

        <div
          className={styles.error}
          role="alert"
        >

          <AlertCircle size={20} />

          <span>{error}</span>

        </div>

      )}

      {/* Botões */}

      <div className={styles.actions}>

        <button
          ref={cancelButtonRef}
          type="button"
          className={styles.cancelButton}
          onClick={handleClose}
          disabled={isDeleting}
        >
          Cancelar
        </button>

        <button
          type="button"
          className={styles.deleteButton}
          onClick={handleConfirm}
          disabled={isDeleting}
        >

          {isDeleting ? (

            <LoaderCircle
              size={20}
              className={styles.spinner}
            />

          ) : (

            <Trash2 size={20} />

          )}

          {isDeleting
            ? 'Excluindo...'
            : 'Excluir perfume'}

        </button>

      </div>

    </dialog>,

    document.body
  );
}