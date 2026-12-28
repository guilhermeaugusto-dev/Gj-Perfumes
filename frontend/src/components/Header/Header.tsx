import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { Search, Menu, X, ShoppingCart } from 'lucide-react';
import { FaInstagram } from 'react-icons/fa';

import logo from '../../assets/images/brand/oude-parfums.png';
import { siteConfig } from '../../config/site.config';
import { useCart } from '../../features/cart/context/CartContext';

import styles from './Header.module.css';

const navigation = siteConfig.navigation;

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { itemCount } = useCart();

  const { instagram } = siteConfig.contact;

  /* Pesquisa */

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    const params = new URLSearchParams({
      busca: query,
    });

    navigate(`/catalogo?${params.toString()}`);

    setMenuOpen(false);
    setSearch('');
  }

  /* Identificar página ativa */

  function isActive(path: string) {
    const [pathname, query] = path.split('?');

    if (location.pathname !== pathname) {
      return false;
    }

    const currentParams = new URLSearchParams(
      location.search,
    );

    const targetParams = new URLSearchParams(query);

    return (
      currentParams.get('categoria') ===
      targetParams.get('categoria')
    );
  }

  return (
    <header className={styles.header}>

      <div className={`container ${styles.content}`}>

        {/* Logo */}

        <Link
          to="/"
          className={styles.logo}
          aria-label="Oude Parfums - Página inicial"
          onClick={() => setMenuOpen(false)}
        >
          <img
            src={logo}
            alt="Oude Parfums"
            className={styles.logoImage}
          />
        </Link>

        {/* Menu mobile */}

        <button
          type="button"
          className={styles.menuButton}
          onClick={() =>
            setMenuOpen((anterior) => !anterior)
          }
          aria-label={
            menuOpen ? 'Fechar menu' : 'Abrir menu'
          }
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? (
            <X size={26} />
          ) : (
            <Menu size={26} />
          )}
        </button>

        {/* Navegação */}

        <nav
          id="main-navigation"
          aria-label="Menu principal"
          className={`${styles.navigation} ${
            menuOpen ? styles.navigationOpen : ''
          }`}
        >
          {navigation.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`${styles.navLink} ${
                isActive(item.path) ? styles.active : ''
              }`}
              aria-current={
                isActive(item.path) ? 'page' : undefined
              }
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Pesquisa e redes sociais */}

        <div className={styles.headerActions}>

          <form
            className={styles.searchForm}
            onSubmit={handleSearch}
            role="search"
          >
            <input
              type="search"
              placeholder="Buscar fragrância..."
              aria-label="Pesquisar perfumes"
              className={styles.searchInput}
              value={search}
              maxLength={100}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <button
              type="submit"
              className={styles.searchButton}
              aria-label="Pesquisar"
            >
              <Search size={20} strokeWidth={1.5} />
            </button>

          </form>

          <Link
            to="/carrinho"
            className={styles.cartLink}
            aria-label={`Carrinho, ${itemCount} ${
              itemCount === 1 ? 'item' : 'itens'
            }`}
          >
            <ShoppingCart size={23} />
            <span>Carrinho</span>
            {itemCount > 0 && (
              <span className={styles.cartCount}>
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {/* Instagram */}

          {instagram && (
            <a
              href={`https://www.instagram.com/${instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram da Oude Parfums"
              className={styles.instagramLink}
            >
              <FaInstagram size={24} />
            </a>
          )}

        </div>

      </div>

    </header>
  );
}