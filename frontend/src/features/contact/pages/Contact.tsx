import { Link } from 'react-router-dom';

import {
  FaWhatsapp,
  FaInstagram,
} from 'react-icons/fa';

import { ChevronRight } from 'lucide-react';

import { siteConfig } from '../../../config/site.config';

import styles from './Contact.module.css';

export default function Contact() {
  const { contact } = siteConfig;

  const whatsapp = (contact.whatsapp || '')
    .replace(/\D/g, '');

  const instagram = (contact.instagram || '')
    .trim()
    .replace(/^@/, '');

  const message = encodeURIComponent(
    'Olá! Gostaria de saber mais sobre os perfumes da GJ Parfums.'
  );

  const whatsappUrl = whatsapp
    ? `https://wa.me/${whatsapp}?text=${message}`
    : '';

  const instagramUrl = instagram
    ? `https://www.instagram.com/${instagram}/`
    : '';

  return (
    <section className={styles.section}>
      <div className="container">

        {/* Apresentação */}

        <div className={styles.hero}>

          <span className={styles.eyebrow}>
            GJ PARFUMS
          </span>

          <h1 className={styles.title}>
            Entre em contato
          </h1>

          <div
            className={styles.divider}
            aria-hidden="true"
          />

          <p className={styles.introduction}>
            Estamos à disposição para ajudar você
            a encontrar sua próxima fragrância.
          </p>

        </div>

        {/* Canais de atendimento */}

        <div className={styles.grid}>

          {/* WhatsApp */}

          <article className={styles.card}>

            <FaWhatsapp
              className={styles.icon}
              aria-hidden="true"
            />

            <h2 className={styles.cardTitle}>
              WhatsApp
            </h2>

            <p className={styles.cardDescription}>
              Consulte preços, disponibilidade
              e tire suas dúvidas sobre nossos perfumes.
            </p>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primaryButton}
              >
                Iniciar conversa

                <ChevronRight size={18} />
              </a>
            ) : (
              <span className={styles.unavailable}>
                Contato ainda não cadastrado.
              </span>
            )}

          </article>

          {/* Instagram */}

          <article className={styles.card}>

            <FaInstagram
              className={styles.icon}
              aria-hidden="true"
            />

            <h2 className={styles.cardTitle}>
              Instagram
            </h2>

            <p className={styles.cardDescription}>
              Acompanhe nossas novidades, fragrâncias
              e futuras reposições.
            </p>

            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryButton}
              >
                Acessar Instagram

                <ChevronRight size={18} />
              </a>
            ) : (
              <span className={styles.unavailable}>
                Instagram ainda não cadastrado.
              </span>
            )}

          </article>

        </div>

        {/* Catálogo */}

        <div className={styles.cta}>

          <h2 className={styles.ctaTitle}>
            Já encontrou sua fragrância?
          </h2>

          <p className={styles.ctaDescription}>
            Explore nosso catálogo e consulte
            a disponibilidade dos perfumes.
          </p>

          <Link
            to="/catalogo"
            className={styles.catalogLink}
          >
            Explorar Catálogo

            <ChevronRight size={18} />
          </Link>

        </div>

      </div>
    </section>
  );
}