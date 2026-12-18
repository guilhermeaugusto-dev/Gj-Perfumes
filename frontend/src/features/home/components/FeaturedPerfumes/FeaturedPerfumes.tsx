import { Link } from 'react-router-dom';

import {
  ArrowRight,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import PerfumeCard from '../../../catalog/components/PerfumeCard/PerfumeCard';

import {
  useCatalogPerfumes,
} from '../../../catalog/hooks/useCatalogPerfumes';

import styles from './FeaturedPerfumes.module.css';

export default function FeaturedPerfumes() {
  const {
    perfumes,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({
    destaque: true,
    limite: 4,
  });

  // Oculta a seção caso não existam destaques

  if (
    !carregando &&
    !erro &&
    perfumes.length === 0
  ) {
    return null;
  }

  return (
    <section
      className={styles.section}
      aria-busy={carregando}
    >
      <div className="container">

        {/* Cabeçalho */}

        <div className={styles.header}>

          <h2 className={styles.title}>
            Perfumes em destaque
          </h2>

          <div className={styles.divider} />

          <Link
            to="/catalogo"
            className={styles.viewAll}
          >
            Ver todos
            <ArrowRight size={18} />
          </Link>

        </div>

        {/* Carregamento */}

        {carregando && perfumes.length === 0 ? (

          <div
            className={styles.feedback}
            role="status"
          >
            <LoaderCircle
              size={28}
              className={styles.loadingIcon}
            />

            <p>Carregando perfumes...</p>
          </div>

        ) : erro ? (

          <div
            className={styles.feedback}
            role="alert"
          >
            <AlertCircle size={26} />

            <p>
              Não foi possível carregar os destaques.
            </p>

            <button
              type="button"
              className={styles.retryButton}
              onClick={recarregar}
            >
              Tentar novamente
            </button>
          </div>

        ) : (

          <div className={styles.grid}>

            {perfumes.map((perfume) => (
              <PerfumeCard
                key={perfume.id}
                perfume={perfume}
              />
            ))}

          </div>

        )}

      </div>
    </section>
  );
}