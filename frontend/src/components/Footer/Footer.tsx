import { Link } from 'react-router-dom';

import {
  FaWhatsapp,
  FaInstagram,
  FaFacebookF,
  FaTiktok,
} from 'react-icons/fa';

import { siteConfig } from '../../config/site.config';

import styles from './Footer.module.css';

const navigation = [
  { label: 'Início', path: '/' },
  { label: 'Catálogo', path: '/catalogo' },
  { label: 'Sobre', path: '/sobre' },
  { label: 'Contato', path: '/contato' },
];

function formatPhone(phone: string): string {
  return phone.replace(
    /^55(\d{2})(\d{5})(\d{4})$/,
    '($1) $2-$3'
  );
}

export default function Footer() {
  const { contact } = siteConfig;

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.content}`}>

        {/* Logo */}

        <Link
          to="/"
          className={styles.logo}
          aria-label="GJ Parfums - Página inicial"
        >
          <span className={styles.logoTitle}>
            GJ
          </span>

          <span className={styles.logoSubtitle}>
            PARFUMS
          </span>
        </Link>

        <div className={styles.divider} />

        {/* Menu de navegação */}

        <nav
          className={styles.navigation}
          aria-label="Menu do rodapé"
        >
          {navigation.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={styles.navLink}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.divider} />

        {/* WhatsApp */}

        <div className={styles.contact}>
          {contact.whatsapp && (
            <a
              href={`https://wa.me/${contact.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsapp}
            >
              <FaWhatsapp size={24} />

              <span>
                {formatPhone(contact.whatsapp)}
              </span>
            </a>
          )}
        </div>

        <div className={styles.divider} />

        {/* Redes sociais */}

        <div className={styles.social}>

          {contact.instagram && (
            <a
              href={`https://www.instagram.com/${contact.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className={styles.socialLink}
            >
              <FaInstagram />
            </a>
          )}

          {contact.facebook && (
            <a
              href={`https://www.facebook.com/${contact.facebook}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className={styles.socialLink}
            >
              <FaFacebookF />
            </a>
          )}

          {contact.tiktok && (
            <a
              href={`https://www.tiktok.com/@${contact.tiktok}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className={styles.socialLink}
            >
              <FaTiktok />
            </a>
          )}

        </div>

      </div>
    </footer>
  );
}