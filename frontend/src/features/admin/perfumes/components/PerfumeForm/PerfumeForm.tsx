import { Link } from 'react-router-dom';

import {
  ArrowLeft,
  Save,
  LoaderCircle,
} from 'lucide-react';

import type {
  PerfumeAdministrativo,
} from '../../services/adminPerfumesApi';

import PerfumeFields from './PerfumeFields';
import PerfumeSidebar from './PerfumeSidebar';

import { usePerfumeForm } from './usePerfumeForm';

import styles from './PerfumeForm.module.css';

interface PerfumeFormProps {
  perfume?: PerfumeAdministrativo;
}

export default function PerfumeForm({
  perfume,
}: PerfumeFormProps) {

  const form = usePerfumeForm(perfume);

  return (
    <section className={styles.page}>

      {!form.isSaving && (
        <Link
          to="/admin/perfumes"
          className={styles.backLink}
        >
          <ArrowLeft size={20} />
          Voltar para perfumes
        </Link>
      )}

      <div className={styles.heading}>

        <h2 className={styles.title}>
          {form.isEditing
            ? 'Editar perfume'
            : 'Novo perfume'}
        </h2>

      </div>

      <form
        className={styles.form}
        onSubmit={form.handleSubmit}
        aria-busy={form.isSaving}
      >

        {form.error && (
          <div
            className={styles.error}
            role="alert"
          >
            {form.error}
          </div>
        )}

        <div className={styles.formGrid}>

          <PerfumeFields
            perfume={perfume}
            disabled={form.isSaving}
          />

          <PerfumeSidebar
            nome={perfume?.nome}
            imagensPreview={form.imagensPreview}
            imagensSelecionadas={form.imagensSelecionadas}
            destaque={form.destaque}
            disabled={form.isSaving}
            onSelecionarImagem={form.handleSelecionarImagem}
            onCancelarImagem={form.cancelarImagem}
            onDestaque={form.setDestaque}
          />

        </div>

        <div className={styles.formFooter}>

          <span>* Campos obrigatórios</span>

          <div className={styles.footerActions}>

            {!form.isSaving && (

              <Link
                to="/admin/perfumes"
                className={styles.cancelButton}
              >
                Cancelar
              </Link>

            )}

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={form.isSaving}
            >

              {form.isSaving ? (
                <LoaderCircle
                  size={20}
                  className={styles.spinner}
                />
              ) : (
                <Save size={20} />
              )}

              {form.isUploading
                ? 'Enviando fotografia...'
                : form.isSaving
                  ? 'Salvando...'
                  : form.isEditing
                    ? 'Salvar alterações'
                    : 'Cadastrar perfume'}

            </button>

          </div>

        </div>

      </form>

    </section>
  );
}