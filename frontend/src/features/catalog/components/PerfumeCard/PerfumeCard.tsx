import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import type { Perfume } from '../../types/perfume';

import { formatCurrency } from '../../../../utils/formatCurrency';
import { siteConfig } from '../../../../config/site.config';
import AddToCartButton from '../../../cart/components/AddToCartButton';
import {
  formatarCondicoesDesconto,
} from '../../utils/discountConditions';

import styles from './PerfumeCard.module.css';

interface PerfumeCardProps {
  perfume: Perfume;
}

export default function PerfumeCard({
  perfume,
}: PerfumeCardProps) {
  const [indiceImagem, setIndiceImagem] = useState(0);
  const isAvailable = perfume.quantidade > 0;
  const imagens = perfume.imagensUrl?.length
    ? perfume.imagensUrl
    : perfume.imagemUrl
      ? [perfume.imagemUrl]
      : [];
  const imagemAtiva = imagens.length > 0
    ? imagens[indiceImagem % imagens.length]
    : perfume.imagemUrl;

  const whatsappNumber =
    siteConfig.contact.whatsapp.replace(/\D/g, '');

  const condicoesPromocao =
    perfume.precoPromocional !== null &&
    perfume.condicoesDesconto.length > 0
      ? ` (desconto válido em ${formatarCondicoesDesconto(
          perfume.condicoesDesconto,
        )})`
      : '';

  /* Mensagem de acordo com a disponibilidade */

  const whatsappMessage = isAvailable
    ? `Olá! Gostaria de reservar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml, no valor de ${formatCurrency(perfume.precoPromocional ?? perfume.preco)}${condicoesPromocao}. Podemos confirmar a reserva?`
    : `Olá! Gostaria de encomendar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml. Poderia verificar a disponibilidade para encomenda?`;

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        whatsappMessage
      )}`
    : '';

  const buttonLabel = isAvailable
    ? 'Reservar agora'
    : 'Encomendar';

  function moverImagem(direcao: -1 | 1) {
    if (imagens.length < 2) {
      return;
    }

    setIndiceImagem((indice) =>
      (indice + direcao + imagens.length) % imagens.length
    );
  }

  return (
    <article className={styles.card}>

      <div className={styles.imageGallery}>
        <Link
          to={`/perfumes/${encodeURIComponent(perfume.id)}`}
          className={styles.imageLink}
          aria-label={`Ver detalhes de ${perfume.nome}`}
        >

          {/* Fotografia */}

          <div className={styles.imageContainer}>

            {imagemAtiva ? (
              <img
                src={imagemAtiva}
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

            {perfume.precoPromocional !== null && (
              <span className={styles.promotionBadge}>
                Promoção
              </span>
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
        </Link>

        {imagens.length > 1 && (
          <>
            <button
              type="button"
              className={`${styles.galleryArrow} ${styles.galleryArrowPrevious}`}
              onClick={() => moverImagem(-1)}
              aria-label={`Fotografia anterior de ${perfume.nome}`}
            >
              <ChevronLeft size={21} />
            </button>
            <button
              type="button"
              className={`${styles.galleryArrow} ${styles.galleryArrowNext}`}
              onClick={() => moverImagem(1)}
              aria-label={`Próxima fotografia de ${perfume.nome}`}
            >
              <ChevronRight size={21} />
            </button>
          </>
        )}
      </div>

      <Link
        to={`/perfumes/${encodeURIComponent(perfume.id)}`}
        className={styles.cardLink}
      >
        {/* Informações do perfume */}

        <div className={styles.content}>

          <h3 className={styles.name}>
            {perfume.nome}
          </h3>

          <p className={styles.details}>
            {perfume.marca} · {perfume.volumeMl} ml
          </p>

          {perfume.precoPromocional !== null ? (
            <div className={styles.promotionPrice}>
              <del>{formatCurrency(perfume.preco)}</del>
              <strong className={styles.promoPrice}>
                {formatCurrency(perfume.precoPromocional)}
              </strong>
              {perfume.condicoesDesconto.length > 0 && (
                <span className={styles.promotionTerms}>
                  Válido em {formatarCondicoesDesconto(
                    perfume.condicoesDesconto,
                  )}
                </span>
              )}
            </div>
          ) : (
            <strong className={styles.price}>
              {formatCurrency(perfume.preco)}
            </strong>
          )}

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

        <AddToCartButton
          perfume={perfume}
          compact
        />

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