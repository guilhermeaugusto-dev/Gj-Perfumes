import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import type { Perfume } from '../../types/perfume';

import { formatCurrency } from '../../../../utils/formatCurrency';
import { siteConfig } from '../../../../config/site.config';

import styles from './PerfumeCard.module.css';

interface PerfumeCardProps {
  perfume: Perfume;
}

export default function PerfumeCard({
  perfume,
}: PerfumeCardProps) {
  const isAvailable = perfume.quantidade > 0;

  const whatsappNumber =
    siteConfig.contact.whatsapp.replace(/\D/g, '');

  /* Mensagem de acordo com a disponibilidade */

  const whatsappMessage = isAvailable
    ? `Olá! Gostaria de reservar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml, no valor de ${formatCurrency(perfume.preco)}. Podemos confirmar a reserva?`
    : `Olá! Gostaria de encomendar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml. Poderia verificar a disponibilidade para encomenda?`;

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        whatsappMessage
      )}`
    : '';

  const buttonLabel = isAvailable
    ? 'Reservar agora'
    : 'Encomendar';

  return (
    <article className={styles.card}>

      <Link
        to={`/perfumes/${encodeURIComponent(perfume.id)}`}
        className={styles.cardLink}
      >

        {/* Fotografia */}

        <div className={styles.imageContainer}>

          {perfume.imagemUrl ? (
            <img
              src={perfume.imagemUrl}
              alt={perfume.nome}
              className={styles.image}
              loading="lazy"
            />
          ) : (
            <div className={styles.placeholder}>
              <ImageOff size={48} strokeWidth={1.2} />

              <span>Sem fotografia</span>
            </div>
          )}

          {/* Disponibilidade */}

          <span
            className={`${styles.status} ${
              isAvailable
                ? styles.disponivel
                : styles.esgotado
            }`}
          >
            {isAvailable ? 'Disponível' : 'Esgotado'}
          </span>

        </div>

        {/* Informações do perfume */}

        <div className={styles.content}>

          <h3 className={styles.name}>
            {perfume.nome}
          </h3>

          <p className={styles.details}>
            {perfume.marca} · {perfume.volumeMl} ml
          </p>

          <strong className={styles.price}>
            {formatCurrency(perfume.preco)}
          </strong>

          {/* Estoque */}

          <div className={styles.footer}>

            <span
              className={`${styles.stock} ${
                isAvailable
                  ? styles.availableStock
                  : styles.emptyStock
              }`}
            >
              {isAvailable
                ? `${perfume.quantidade} ${
                    perfume.quantidade === 1
                      ? 'unidade disponível'
                      : 'unidades disponíveis'
                  }`
                : 'Sem unidades em estoque'}
            </span>

          </div>

        </div>

      </Link>

      {/* Reserva ou encomenda pelo WhatsApp */}

      <div className={styles.orderContainer}>

        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.orderButton}
            aria-label={`${buttonLabel}: ${perfume.nome} pelo WhatsApp`}
          >
            <FaWhatsapp size={21} />

            {buttonLabel}
          </a>
        ) : (
          <button
            type="button"
            className={styles.orderButton}
            disabled
            title="WhatsApp ainda não configurado"
          >
            <FaWhatsapp size={21} />

            {buttonLabel}
          </button>
        )}

      </div>

    </article>
  );
}