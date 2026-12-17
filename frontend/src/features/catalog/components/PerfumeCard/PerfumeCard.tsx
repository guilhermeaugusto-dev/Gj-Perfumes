import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';

import type {
  Perfume,
  PerfumeStatus,
} from '../../types/perfume';

import { getPerfumeStatus } from '../../utils/getPerfumeStatus';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './PerfumeCard.module.css';

interface PerfumeCardProps {
  perfume: Perfume;
}

const statusLabels: Record<PerfumeStatus, string> = {
  disponivel: 'Disponível',
  esgotado: 'Esgotado',
  em_breve: 'Em breve',
};

export default function PerfumeCard({
  perfume,
}: PerfumeCardProps) {
  const status = getPerfumeStatus(perfume);

  return (
    <article className={styles.card}>

      <Link
        to={`/perfumes/${encodeURIComponent(perfume.id)}`}
        className={styles.cardLink}
        aria-label={`Ver detalhes de ${perfume.nome}`}
      >

        {/* Imagem do perfume */}

        <div className={styles.imageContainer}>

          <span
            className={`${styles.status} ${styles[status]}`}
          >
            {statusLabels[status]}
          </span>

          {perfume.imagemUrl ? (
            <img
              src={perfume.imagemUrl}
              alt={`${perfume.nome} - ${perfume.marca}`}
              className={styles.image}
              loading="lazy"
            />
          ) : (
            <div className={styles.placeholder}>
              <ImageOff size={32} strokeWidth={1} />
              <span>Imagem indisponível</span>
            </div>
          )}

        </div>

        {/* Informações */}

        <div className={styles.content}>

          <h3 className={styles.name}>
            {perfume.nome}
          </h3>

          <p className={styles.brand}>
            {perfume.marca} · {perfume.volumeMl} ml
          </p>

          <strong className={styles.price}>
            {formatCurrency(perfume.preco)}
          </strong>

          <p className={styles.stock}>
            {status === 'em_breve'
              ? 'Reposição prevista'
              : `${perfume.quantidade} ${
                  perfume.quantidade === 1
                    ? 'unidade'
                    : 'unidades'
                } em estoque`}
          </p>

        </div>

      </Link>

    </article>
  );
}