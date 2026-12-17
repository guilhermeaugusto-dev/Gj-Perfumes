import CategoryCard from '../CategoryCard/CategoryCard';

import styles from './Categories.module.css';

export default function Categories() {
  return (
    <section
      className={styles.section}
      aria-label="Categorias de perfumes"
    >
      <div className={`container ${styles.grid}`}>

        <CategoryCard
          title="Masculinos"
          category="masculino"
        />

        <CategoryCard
          title="Femininos"
          category="feminino"
        />

      </div>
    </section>
  );
}