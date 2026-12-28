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

import styles from '../FeaturedPerfumes/FeaturedPerfumes.module.css';

export default function FeaturedPromotions() {
  const {
    perfumes,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({
    promocaoDestaque: true,
    limite: 4,
  });

  if (!carregando && !erro && perfumes.length === 0) {
    return null;
  }

  return (
    <section
      className={styles.section}
      aria-busy={carregando}
    >
      <div className="container">
        <div className={styles.header}>
          <h2 className={styles.title}>
            Promoções especiais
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

        {carregando && perfumes.length === 0 ? (
          <div className={styles.feedback} role="status">
            <LoaderCircle
              size={28}
              className={styles.loadingIcon}
            />
            <p>Carregando promoções...</p>
          </div>
        ) : erro ? (
          <div className={styles.feedback} role="alert">
            <AlertCircle size={26} />
            <p>Não foi possível carregar as promoções.</p>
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
