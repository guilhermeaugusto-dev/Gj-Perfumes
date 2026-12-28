import { useState } from 'react';

import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
} from 'react-router-dom';

import {
  LayoutDashboard,
  Package,
  Boxes,
  ExternalLink,
  ReceiptText,
  LogOut,
  UserRound,
  History,
  HandCoins,
  Trash2,
  ShoppingBag,
  Wallet,
  AlertCircle,
  Tag,
} from 'lucide-react';

import logo from '../assets/images/brand/oude-parfums.png';

import { useAuth } from '../features/auth/hooks/useAuth';

import styles from './AdminLayout.module.css';

const navigation = [
  {
    label: 'Dashboard',
    path: '/admin',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Perfumes',
    path: '/admin/perfumes',
    icon: Package,
    end: false,
  },
  {
    label: 'Descontos',
    path: '/admin/descontos',
    icon: Tag,
    end: true,
  },
  {
    label: 'Estoque',
    path: '/admin/estoque',
    icon: Boxes,
    end: true,
  },
  {
    label: 'Movimentações',
    path: '/admin/estoque/movimentacoes',
    icon: History,
    end: true,
  },
  {
    label: 'Contas a receber',
    path: '/admin/recebimentos',
    icon: HandCoins,
    end: false,
  },
  {
    label: 'Lixeira',
    path: '/admin/lixeira',
    icon: Trash2,
    end: true,
  },
  {
    label: 'Vendas',
    path: '/admin/vendas',
    icon: ShoppingBag,
    end: true,
  },
  {
    label: 'Histórico de vendas',
    path: '/admin/vendas/historico',
    icon: ReceiptText,
    end: false,
  },
  {
    label: 'Caixa',
    path: '/admin/caixa',
    icon: Wallet,
    end: true,
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const { estado, sair } = useAuth();

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState('');

  /* Encerrar sessão */

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError('');

    try {
      await sair();

      navigate('/admin/login', {
        replace: true,
      });
    } catch {
      setLogoutError(
        'Não foi possível sair da conta. Tente novamente.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  /* Verificar administrador */

  if (estado.status !== 'autenticado') {
    return null;
  }

  const { administrador } = estado;

  return (
    <div className={styles.layout}>

      {/* Menu lateral */}

      <aside className={styles.sidebar}>

        {/* Identidade visual */}

        <div className={styles.brand}>

          <Link
            to="/admin"
            aria-label="Oude Parfums - Dashboard"
          >
            <img
              src={logo}
              alt="Oude Parfums"
              className={styles.logoImage}
            />
          </Link>

          <span className={styles.brandDescription}>
            ADMINISTRAÇÃO
          </span>

        </div>

        <div className={styles.divider} />

        {/* Navegação administrativa */}

        <nav
          className={styles.navigation}
          aria-label="Menu administrativo"
        >
          <span className={styles.navTitle}>
            Gerenciamento
          </span>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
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

          {/* Encerrar sessão */}

          <button
            type="button"
            className={`${styles.navLink} ${styles.logoutButton}`}
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
          >
            <LogOut size={19} />

            <span>
              {isLoggingOut
                ? 'Saindo...'
                : 'Sair da conta'}
            </span>
          </button>

          {/* Erro ao encerrar sessão */}

          {logoutError && (
            <div
              className={styles.logoutError}
              role="alert"
            >
              <AlertCircle size={17} />

              <span>{logoutError}</span>
            </div>
          )}

        </div>

      </aside>

      {/* Área principal */}

      <div className={styles.main}>

        {/* Cabeçalho */}

        <header className={styles.header}>

          <div className={styles.headerInfo}>

            <h1 className={styles.headerTitle}>
              Painel administrativo
            </h1>

            <p className={styles.headerDescription}>
              Gerenciamento da Oude Parfums
            </p>

          </div>

          {/* Perfil do administrador */}

          <div className={styles.profile}>

            <div className={styles.profileInfo}>

              <span className={styles.profileName}>
                {administrador.nome}
              </span>

              <span className={styles.profileRole}>
                Administrador
              </span>

            </div>

            <div className={styles.avatar}>
              <UserRound size={22} />
            </div>

          </div>

        </header>

        {/* Conteúdo das páginas */}

        <main className={styles.content}>
          <Outlet />
        </main>

      </div>

    </div>
  );
}