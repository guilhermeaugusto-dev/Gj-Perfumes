import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  PackageSearch,
} from 'lucide-react';

import { perfumesMock } from '../../../../mocks/perfumes.mock';

import PerfumeForm from './PerfumeForm';

import styles from './PerfumeForm.module.css';

export default function EditPerfume() {
  const { id } = useParams<{ id: string }>();

  const perfume = perfumesMock.find(
    (item) => item.id === id
  );

  if (!perfume) {
    return (
      <section className={styles.notFound}>

        <PackageSearch
          size={56}
          strokeWidth={1.2}
        />

        <h2>Perfume não encontrado</h2>

        <p>
          O perfume solicitado não foi localizado.
        </p>

        <Link
          to="/admin/preview/perfumes"
          className={styles.primaryButton}
        >
          <ArrowLeft size={18} />
          Voltar para perfumes
        </Link>

      </section>
    );
  }

  return (
    <PerfumeForm
      key={perfume.id}
      perfume={perfume}
    />
  );
}