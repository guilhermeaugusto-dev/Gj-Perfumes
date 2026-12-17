import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  ImageOff,
  CheckCircle,
  Clock,
  XCircle,
  Package,
} from 'lucide-react';

import { FaWhatsapp } from 'react-icons/fa';

import { perfumesMock } from '../../../mocks/perfumes.mock';
import { siteConfig } from '../../../config/site.config';
import { formatCurrency } from '../../../utils/formatCurrency';

import { getPerfumeStatus } from '../utils/getPerfumeStatus';

import styles from './PerfumeDetails.module.css';

export default function PerfumeDetails() {
  const { id } = useParams<{ id: string }>();

  const perfume = perfumesMock.find(
    (item) => item.id === id
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!perfume) {
    return (
      <section className={styles.notFound}>
        <Package size={48} strokeWidth={1} />

        <h1>Perfume não encontrado</h1>

        <p>
          O perfume solicitado não está disponível
          em nosso catálogo.
        </p>

        <Link
          to="/catalogo"
          className={styles.primaryButton}
        >
          <ArrowLeft size={18} />
          Voltar ao catálogo
        </Link>
      </section>
    );
  }

  const status = getPerfumeStatus(perfume);

  const whatsapp = (
    siteConfig.contact.whatsapp || ''
  ).replace(/\D/g, '');

  const statusConfig = {
    disponivel: {
      label: 'Disponível em estoque',
      description: `${perfume.quantidade} ${
        perfume.quantidade === 1
          ? 'unidade disponível'
          : 'unidades disponíveis'
      }`,
      icon: CheckCircle,
      buttonLabel: 'Tenho interesse',
      message:
        `Olá! Tenho interesse no perfume ` +
        `${perfume.nome} da ${perfume.marca}, ` +
        `${perfume.volumeMl} ml.`,
    },

    em_breve: {
      label: 'Em breve',
      description: 'Estamos aguardando a reposição.',
      icon: Clock,
      buttonLabel: 'Consultar previsão de chegada',
      message:
        `Olá! Gostaria de saber quando o perfume ` +
        `${perfume.nome} da ${perfume.marca} ` +
        `estará disponível.`,
    },

    esgotado: {
      label: 'Esgotado',
      description: 'Produto temporariamente indisponível.',
      icon: XCircle,
      buttonLabel: 'Consultar reposição',
      message:
        `Olá! Gostaria de saber se haverá reposição ` +
        `do perfume ${perfume.nome} da ${perfume.marca}.`,
    },
  };

  const currentStatus = statusConfig[status];

  const StatusIcon = currentStatus.icon;

  const whatsappUrl = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        currentStatus.message
      )}`
    : '';

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.wrapper}>

          {/* Voltar ao catálogo */}

          <div className={styles.header}>
            <Link
              to="/catalogo"
              className={styles.backLink}
            >
              <ArrowLeft size={16} />

              Voltar ao catálogo
            </Link>
          </div>

          <div className={styles.layout}>

            {/* Fotografia */}

            <div className={styles.imageContainer}>
              {perfume.imagemUrl ? (
                <img
                  src={perfume.imagemUrl}
                  alt={`${perfume.nome} - ${perfume.marca}`}
                  className={styles.image}
                />
              ) : (
                <div className={styles.placeholder}>
                  <ImageOff size={28} strokeWidth={1.8} />

                  <span>Imagem indisponível</span>
                </div>
              )}
            </div>

            {/* Informações */}

            <div className={styles.details}>

              <span className={styles.brand}>
                {perfume.marca}
              </span>

              <h1 className={styles.name}>
                {perfume.nome}
              </h1>

              <p className={styles.metadata}>
                {perfume.categoria === 'masculino'
                  ? 'Masculino'
                  : 'Feminino'}

                <span>·</span>

                {perfume.volumeMl} ml
              </p>

              <div
                className={styles.divider}
                aria-hidden="true"
              />

              {/* Preço */}

              <strong className={styles.price}>
                {formatCurrency(perfume.preco)}
              </strong>

              {/* Disponibilidade */}

              <div className={styles.stockContainer}>
                <div
                  className={`${styles.status} ${styles[status]}`}
                >
                  <StatusIcon size={15} />

                  {currentStatus.label}
                </div>

                <p className={styles.stockDescription}>
                  {currentStatus.description}
                </p>
              </div>

              {/* Descrição */}

              <div className={styles.descriptionContainer}>
                <h2 className={styles.subtitle}>
                  Sobre a fragrância
                </h2>

                <p className={styles.description}>
                  {perfume.descricao ||
                    'Descrição ainda não cadastrada.'}
                </p>
              </div>

              {/* WhatsApp */}

              {whatsappUrl && (
                <div className={styles.actions}>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.primaryButton}
                  >
                    <FaWhatsapp size={18} />

                    {currentStatus.buttonLabel}
                  </a>

                  <p className={styles.contactText}>
                    Entre em contato pelo WhatsApp.
                  </p>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </section>
  );
}