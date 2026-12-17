import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import {
  Trash2,
  X,
  ImageOff,
  AlertTriangle,
} from 'lucide-react';

import type { Perfume } from '../../../catalog/types/perfume';
import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './DeletePerfumeModal.module.css';

interface DeletePerfumeModalProps {
  perfume: Perfume;
  onClose: () => void;
  onConfirm: (perfume: Perfume) => void;
}

export default function DeletePerfumeModal({
  perfume,
  onClose,
  onConfirm,
}: DeletePerfumeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const cancelButtonRef = useRef<HTMLButtonElement>(null);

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

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="delete-perfume-title"
      aria-describedby="delete-perfume-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >

      {/* Cabeçalho */}

      <div className={styles.header}>

        <div className={styles.iconContainer}>
          <Trash2 size={28} strokeWidth={1.8} />
        </div>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Fechar modal"
        >
          <X size={24} />
        </button>

      </div>

      {/* Título e descrição */}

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
        perfume do catálogo?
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
            <ImageOff size={26} strokeWidth={1.4} />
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

          <AlertTriangle size={23} strokeWidth={1.8} />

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

      {/* Botões */}

      <div className={styles.actions}>

        <button
          ref={cancelButtonRef}
          type="button"
          className={styles.cancelButton}
          onClick={onClose}
        >
          Cancelar
        </button>

        <button
          type="button"
          className={styles.deleteButton}
          onClick={() => onConfirm(perfume)}
        >
          <Trash2 size={20} />

          Excluir perfume
        </button>

      </div>

    </dialog>,

    document.body
  );
}