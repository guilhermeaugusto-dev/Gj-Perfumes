import { Link, NavLink, Outlet } from 'react-router-dom';

import {
  LayoutDashboard,
  Package,
  Boxes,
  Truck,
  ShoppingBag,
  History,
  ExternalLink,
  LogIn,
  UserRound,
} from 'lucide-react';

import styles from './AdminLayout.module.css';

const navigation = [
  {
    label: 'Dashboard',
    path: '',
    icon: LayoutDashboard,
    enabled: true,
  },
  {
    label: 'Perfumes',
    path: 'perfumes',
    icon: Package,
    enabled: true,
  },
  {
    label: 'Estoque',
    path: 'estoque',
    icon: Boxes,
    enabled: false,
  },
  {
    label: 'A caminho',
    path: 'reposicoes',
    icon: Truck,
    enabled: false,
  },
  {
    label: 'Vendas',
    path: 'vendas',
    icon: ShoppingBag,
    enabled: false,
  },
  {
    label: 'Histórico',
    path: 'historico',
    icon: History,
    enabled: false,
  },
];

export default function AdminLayout() {
  return (
    <div className={styles.layout}>

      {/* Menu lateral */}

      <aside className={styles.sidebar}>

        {/* Logo provisória */}

        <div className={styles.brand}>
          <span className={styles.logoTitle}>
            GJ
          </span>

          <span className={styles.logoSubtitle}>
            PARFUMS
          </span>

          <span className={styles.brandDescription}>
            ADMINISTRAÇÃO
          </span>
        </div>

        <div className={styles.divider} />

        {/* Navegação */}

        <nav
          className={styles.navigation}
          aria-label="Menu administrativo"
        >
          <span className={styles.navTitle}>
            Gerenciamento
          </span>

          {navigation.map((item) => {
            const Icon = item.icon;

            if (!item.enabled) {
              return (
                <span
                  key={item.label}
                  className={`${styles.navLink} ${styles.disabled}`}
                  aria-disabled="true"
                >
                  <Icon size={20} />
                  {item.label}
                </span>
              );
            }

            return (
              <NavLink
                key={item.label}
                to={
                  item.path
                    ? `/admin/preview/${item.path}`
                    : '/admin/preview'
                }
                end
                className={({ isActive }) =>
                  `${styles.navLink} ${
                    isActive ? styles.active : ''
                  }`
                }
              >
                <Icon size={20} />

                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Links inferiores */}

        <div className={styles.sidebarFooter}>

          <div className={styles.divider} />

          <Link
            to="/catalogo"
            className={styles.navLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={19} />

            <span>Ver catálogo</span>
          </Link>

          <Link
            to="/admin/login"
            className={styles.navLink}
          >
            <LogIn size={19} />

            <span>Voltar ao login</span>
          </Link>

        </div>

      </aside>

      {/* Área principal */}

      <div className={styles.main}>

        {/* Cabeçalho administrativo */}

        <header className={styles.header}>

          <div className={styles.headerInfo}>
            <h1 className={styles.headerTitle}>
              Painel administrativo
            </h1>

            <p className={styles.headerDescription}>
              Gerenciamento da GJ Parfums
            </p>
          </div>

          <div className={styles.profile}>

            <div className={styles.profileInfo}>
              <span className={styles.profileName}>
                Desenvolvimento
              </span>

              <span className={styles.profileRole}>
                Visualização da interface
              </span>
            </div>

            <div className={styles.avatar}>
              <UserRound size={22} />
            </div>

          </div>

        </header>

        {/* Conteúdo das páginas administrativas */}

        <main className={styles.content}>
          <Outlet />
        </main>

      </div>

    </div>
  );
}