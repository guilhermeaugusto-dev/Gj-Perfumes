import { Link } from 'react-router-dom';

import masculinoImage from '../../../../assets/images/categories/masculino.webp';
import femininoImage from '../../../../assets/images/categories/feminino.webp';

import styles from './CategoryCard.module.css';

interface CategoryCardProps {
  title: string;
  category: 'masculino' | 'feminino';
}

const categoryImages = {
  masculino: masculinoImage,
  feminino: femininoImage,
};

export default function CategoryCard({
  title,
  category,
}: CategoryCardProps) {
  return (
    <Link
      to={`/catalogo?categoria=${category}`}
      className={styles.card}
    >
      <img
        src={categoryImages[category]}
        alt=""
        className={styles.backgroundImage}
        aria-hidden="true"
      />

      <h2 className={styles.title}>
        {title}
      </h2>
    </Link>
  );
}