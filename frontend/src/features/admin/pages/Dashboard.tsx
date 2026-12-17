import { Link } from 'react-router-dom';

import {
  Package,
  Boxes,
  PackageX,
  CheckCircle,
  AlertTriangle,
  Plus,
  ChevronRight,
} from 'lucide-react';

import { perfumesMock } from '../../../mocks/perfumes.mock';

import styles from './Dashboard.module.css';

const LOW_STOCK_LIMIT = 3;

export default function Dashboard() {
  const perfumes = perfumesMock;

  const totalPerfumes = perfumes.length;

  const totalEstoque = perfumes.reduce(
    (total, perfume) => total + perfume.quantidade,
    0
  );

  const disponiveis = perfumes.filter(
    (perfume) => perfume.quantidade > 0
  ).length;

  const esgotados = perfumes.filter(
    (perfume) => perfume.quantidade === 0
  ).length;

  const indicators = [
    {
      title: 'Perfumes cadastrados',
      value: totalPerfumes,
      description: 'Total de produtos no catálogo',
      icon: Package,
      color: styles.gold,
    },
    {
      title: 'Unidades em estoque',
      value: totalEstoque,
      description: 'Total de unidades disponíveis',
      icon: Boxes,
      color: styles.gold,
    },
    {
      title: 'Perfumes disponíveis',
      value: disponiveis,
      description: 'Produtos com estoque disponível',
      icon: CheckCircle,
      color: styles.green,
    },
    {
      title: 'Perfumes esgotados',
      value: esgotados,
      description: 'Produtos sem estoque',
      icon: PackageX,
      color: styles.red,
    },
  ];

  /* =========================
     GRÁFICO
  ========================= */

  const percentualDisponiveis = totalPerfumes
    ? (disponiveis / totalPerfumes) * 100
    : 0;

  const chartBackground = totalPerfumes
    ? `conic-gradient(
        #56752e 0% ${percentualDisponiveis}%,
        #943b2a ${percentualDisponiveis}% 100%
      )`
    : '#eee7de';

  /* =========================
     ALERTAS DE ESTOQUE
  ========================= */

  const stockAlerts = perfumes
    .filter(
      (perfume) =>
        perfume.quantidade <= LOW_STOCK_LIMIT
    )
    .sort(
      (a, b) => a.quantidade - b.quantidade
    );

  /* =========================
     AÇÕES RÁPIDAS
  ========================= */

  const quickActions = [
    {
      title: 'Cadastrar perfume',
      description: 'Adicionar um produto ao catálogo',
      path: '/admin/preview/perfumes/novo',
      icon: Plus,
    },
    {
      title: 'Gerenciar perfumes',
      description: 'Consultar e editar os produtos',
      path: '/admin/preview/perfumes',
      icon: Package,
    },
    {
      title: 'Atualizar estoque',
      description: 'Adicionar ou retirar unidades',
      path: '/admin/preview/estoque',
      icon: Boxes,
    },
  ];

  return (
    <section className={styles.dashboard}>

      {/* Cabeçalho */}

      <div className={styles.heading}>

        <div>
          <h2 className={styles.title}>
            Dashboard
          </h2>

          <p className={styles.description}>
            Acompanhe a situação do seu catálogo.
          </p>
        </div>

        <span className={styles.previewLabel}>
          Dados de demonstração
        </span>

      </div>

      {/* Indicadores */}

      <div className={styles.indicators}>

        {indicators.map((indicator) => {
          const Icon = indicator.icon;

          return (
            <article
              key={indicator.title}
              className={styles.indicatorCard}
            >

              <div className={styles.indicatorHeader}>

                <span className={styles.indicatorTitle}>
                  {indicator.title}
                </span>

                <div
                  className={`${styles.iconContainer} ${indicator.color}`}
                >
                  <Icon size={22} strokeWidth={1.8} />
                </div>

              </div>

              <strong className={styles.indicatorValue}>
                {indicator.value}
              </strong>

              <p className={styles.indicatorDescription}>
                {indicator.description}
              </p>

            </article>
          );
        })}

      </div>

      {/* Disponibilidade e ações rápidas */}

      <div className={styles.panels}>

        {/* Gráfico de disponibilidade */}

        <article className={styles.panel}>

          <div className={styles.panelHeader}>

            <h3 className={styles.panelTitle}>
              Situação do catálogo
            </h3>

            <p className={styles.panelDescription}>
              Distribuição dos perfumes por disponibilidade.
            </p>

          </div>

          <div className={styles.chartContent}>

            <div
              className={styles.chart}
              style={{ background: chartBackground }}
              aria-hidden="true"
            >

              <div className={styles.chartCenter}>
                <strong>{totalPerfumes}</strong>
                <span>Perfumes</span>
              </div>

            </div>

            <div className={styles.legend}>

              <div className={styles.legendItem}>

                <span
                  className={`${styles.dot} ${styles.availableDot}`}
                />

                <span>Disponíveis</span>

                <strong>{disponiveis}</strong>

              </div>

              <div className={styles.legendItem}>

                <span
                  className={`${styles.dot} ${styles.soldOutDot}`}
                />

                <span>Esgotados</span>

                <strong>{esgotados}</strong>

              </div>

            </div>

          </div>

        </article>

        {/* Ações rápidas */}

        <article className={styles.panel}>

          <div className={styles.panelHeader}>

            <h3 className={styles.panelTitle}>
              Ações rápidas
            </h3>

            <p className={styles.panelDescription}>
              Acesse as principais funcionalidades.
            </p>

          </div>

          <div className={styles.quickActions}>

            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.path}
                  to={action.path}
                  className={styles.actionLink}
                >

                  <div className={styles.actionIcon}>
                    <Icon size={21} strokeWidth={1.8} />
                  </div>

                  <div className={styles.actionInfo}>

                    <strong>{action.title}</strong>

                    <span>{action.description}</span>

                  </div>

                  <ChevronRight
                    size={19}
                    className={styles.actionArrow}
                  />

                </Link>
              );
            })}

          </div>

        </article>

      </div>

      {/* Alertas de estoque */}

      <article className={styles.panel}>

        <div className={styles.panelHeader}>

          <div className={styles.stockHeader}>

            <div>

              <h3 className={styles.panelTitle}>
                <AlertTriangle size={20} />

                Atenção ao estoque
              </h3>

              <p className={styles.panelDescription}>
                Perfumes esgotados ou com até{' '}
                {LOW_STOCK_LIMIT} unidades disponíveis.
              </p>

            </div>

            <Link
              to="/admin/preview/estoque"
              className={styles.viewStock}
            >
              Ver estoque

              <ChevronRight size={17} />
            </Link>

          </div>

        </div>

        <div className={styles.stockList}>

          {stockAlerts.length === 0 ? (

            <div className={styles.empty}>

              <CheckCircle size={36} strokeWidth={1.4} />

              <p>Nenhum alerta de estoque.</p>

              <span>
                {perfumes.length === 0
                  ? 'Nenhum perfume cadastrado.'
                  : 'Todos os perfumes possuem estoque suficiente.'}
              </span>

            </div>

          ) : (

            stockAlerts.map((perfume) => (

              <div
                key={perfume.id}
                className={styles.stockItem}
              >

                <div className={styles.stockIcon}>
                  <Package size={22} strokeWidth={1.6} />
                </div>

                <div className={styles.stockInfo}>

                  <strong>{perfume.nome}</strong>

                  <span>
                    {perfume.marca} · {perfume.volumeMl} ml
                  </span>

                </div>

                <span
                  className={`${styles.status} ${
                    perfume.quantidade === 0
                      ? styles.soldOut
                      : styles.lowStock
                  }`}
                >

                  {perfume.quantidade === 0
                    ? 'Esgotado'
                    : `${perfume.quantidade} ${
                        perfume.quantidade === 1
                          ? 'unidade'
                          : 'unidades'
                      }`}

                </span>

              </div>

            ))

          )}

        </div>

      </article>

    </section>
  );
}