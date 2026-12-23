import {
  FaWhatsapp,
  FaInstagram,
} from 'react-icons/fa';

import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';

import logo from '../../assets/images/brand/oude-parfums.png';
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
    '($1) $2-$3',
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
          aria-label="Oude Parfums - Página inicial"
        >
          <img
            src={logo}
            alt="Oude Parfums"
            className={styles.logoImage}
          />
        </Link>

        <div className={styles.divider} />

        {/* Navegação */}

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
        </div>

      </div>

      {/* Parte inferior */}

      <div className={`container ${styles.bottom}`}>

        <span className={styles.copyright}>
          © {new Date().getFullYear()} Oude Parfums.
          Todos os direitos reservados.
        </span>

        <Link
          to="/admin/login"
          className={styles.adminLink}
        >
          <LockKeyhole size={14} />
          Área administrativa
        </Link>

      </div>

    </footer>
  );
}