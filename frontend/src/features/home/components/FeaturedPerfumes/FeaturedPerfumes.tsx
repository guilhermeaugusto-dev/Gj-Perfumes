import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import PerfumeCard from '../../../catalog/components/PerfumeCard/PerfumeCard';

import { perfumesMock } from '../../../../mocks/perfumes.mock';

import styles from './FeaturedPerfumes.module.css';

export default function FeaturedPerfumes() {
  const featuredPerfumes = perfumesMock
    .filter((perfume) => perfume.destaque)
    .slice(0, 4);

  return (
    <section className={styles.section}>
      <div className="container">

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

        <div className={styles.grid}>
          {featuredPerfumes.map((perfume) => (
            <PerfumeCard
              key={perfume.id}
              perfume={perfume}
            />
          ))}
        </div>

      </div>
    </section>
  );
}