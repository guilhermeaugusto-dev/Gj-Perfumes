import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import { siteConfig } from '../../../../config/site.config';

import styles from './Hero.module.css';

export default function Hero() {
  const { whatsapp } = siteConfig.contact;

  return (
    <section className={styles.hero}>
      <div className={`container ${styles.container}`}>

        <div className={styles.content}>

          <h1 className={styles.title}>
            Uma curadoria de
            <span>fragrâncias.</span>
          </h1>

          <div
            className={styles.divider}
            aria-hidden="true"
          />

          <p className={styles.description}>
            Descubra perfumes selecionados, das fragrâncias
            mais icônicas aos lançamentos mais desejados.
          </p>

          <div className={styles.actions}>

            <Link
              to="/catalogo"
              className={styles.primaryButton}
            >
              Explorar Catálogo

              <ChevronRight size={18} />
            </Link>

            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappButton}
              >
                <FaWhatsapp size={20} />

                Falar no WhatsApp
              </a>
            )}

          </div>

        </div>

      </div>
    </section>
  );
}