import { useRef } from 'react';

import type {
  ChangeEvent,
} from 'react';

import {
  ImagePlus,
  ImageOff,
  X,
} from 'lucide-react';

import type {
  ImagemSelecionada,
} from './usePerfumeForm';

import styles from './PerfumeForm.module.css';

interface Props {
  nome?: string | undefined;
  imagemPreview?: string | undefined;
  imagemSelecionada: ImagemSelecionada | null;
  destaque: boolean;
  disabled: boolean;

  onSelecionarImagem: (
    event: ChangeEvent<HTMLInputElement>,
  ) => void;

  onCancelarImagem: () => void;
  onDestaque: (valor: boolean) => void;
}

export default function PerfumeSidebar({
  nome,
  imagemPreview,
  imagemSelecionada,
  destaque,
  disabled,
  onSelecionarImagem,
  onCancelarImagem,
  onDestaque,
}: Props) {

  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.sideColumn}>

      {/* Fotografia */}

      <article className={styles.panel}>

        <div className={styles.panelHeader}>
          <h3>Fotografia</h3>
        </div>

        <div className={styles.imageContent}>

          <div className={styles.imagePreview}>

            {imagemPreview ? (

              <img
                src={imagemPreview}
                alt={nome ?? 'Fotografia do perfume'}
              />

            ) : (

              <div className={styles.imagePlaceholder}>
                <ImageOff size={48} strokeWidth={1.3} />
                <span>Nenhuma fotografia</span>
              </div>

            )}

          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onSelecionarImagem}
            disabled={disabled}
            hidden
          />

          <button
            type="button"
            className={styles.uploadButton}
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus size={21} />

            {imagemPreview
              ? 'Trocar fotografia'
              : 'Selecionar fotografia'}
          </button>

          {imagemSelecionada && (

            <>
              <p className={styles.selectedImageName}>
                {imagemSelecionada.arquivo.name}
              </p>

              <button
                type="button"
                className={styles.removeImageButton}
                onClick={onCancelarImagem}
                disabled={disabled}
              >
                <X size={17} />
                Cancelar seleção
              </button>
            </>

          )}

          <p className={styles.imageHint}>
            JPEG, PNG ou WebP. Até 5 MB.
          </p>

        </div>

      </article>

      {/* Destaque */}

      <article className={styles.panel}>

        <div className={styles.panelHeader}>
          <h3>Visibilidade</h3>
        </div>

        <div className={styles.visibilityContent}>

          <label className={styles.checkboxLabel}>

            <input
              type="checkbox"
              checked={destaque}
              disabled={disabled}
              onChange={(event) =>
                onDestaque(event.target.checked)
              }
            />

            <div>
              <strong>Exibir em destaque</strong>

              <p>
                Exibir na página inicial do catálogo.
              </p>
            </div>

          </label>

        </div>

      </article>

    </div>
  );
}