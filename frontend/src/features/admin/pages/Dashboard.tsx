import {
  Package,
  Boxes,
  Truck,
  PackageX,
  AlertTriangle,
  History,
  ShoppingBag,
} from 'lucide-react';

import { perfumesMock } from '../../../mocks/perfumes.mock';

import { getPerfumeStatus } from '../../catalog/utils/getPerfumeStatus';

import styles from './Dashboard.module.css';

export default function Dashboard() {
  const perfumes = perfumesMock;

  /* Indicadores */

  const totalPerfumes = perfumes.length;

  const totalEstoque = perfumes.reduce(
    (total, perfume) => total + perfume.quantidade,
    0
  );

  const totalPrevisto = perfumes.reduce(
    (total, perfume) => total + perfume.quantidadePrevista,
    0
  );

  const disponiveis = perfumes.filter(
    (perfume) =>
      getPerfumeStatus(perfume) === 'disponivel'
  ).length;

  const esgotados = perfumes.filter(
    (perfume) =>
      getPerfumeStatus(perfume) === 'esgotado'
  ).length;

  const emBreve = perfumes.filter(
    (perfume) =>
      getPerfumeStatus(perfume) === 'em_breve'
  ).length;

  /* Cards de indicadores */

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
      description: 'Unidades disponíveis para venda',
      icon: Boxes,
      color: styles.green,
    },
    {
      title: 'Unidades a caminho',
      value: totalPrevisto,
      description: 'Aguardando reposição',
      icon: Truck,
      color: styles.orange,
    },
    {
      title: 'Perfumes esgotados',
      value: esgotados,
      description: 'Sem estoque ou reposição prevista',
      icon: PackageX,
      color: styles.red,
    },
  ];

  /* Gráfico de disponibilidade */

  const percentualDisponiveis = totalPerfumes
    ? (disponiveis / totalPerfumes) * 100
    : 0;

  const percentualEmBreve = totalPerfumes
    ? (emBreve / totalPerfumes) * 100
    : 0;

  const chartBackground = totalPerfumes
    ? `conic-gradient(
        #56752e 0% ${percentualDisponiveis}%,
        #d6ad6e ${percentualDisponiveis}%
        ${percentualDisponiveis + percentualEmBreve}%,
        #943b2a ${percentualDisponiveis + percentualEmBreve}% 100%
      )`
    : '#eee7de';

  /* Perfumes que precisam de atenção */

  const stockAlerts = perfumes.filter(
    (perfume) => perfume.quantidade === 0
  );

  return (
    <section className={styles.dashboard}>

      {/* Cabeçalho */}

      <div className={styles.heading}>
        <div>
          <h2 className={styles.title}>
            Dashboard
          </h2>

          <p className={styles.description}>
            Acompanhe os principais indicadores
            da sua perfumaria.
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

      {/* Situação do catálogo e estoque */}

      <div className={styles.panels}>

        {/* Gráfico */}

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
                  className={`${styles.dot} ${styles.incomingDot}`}
                />

                <span>Em breve</span>

                <strong>{emBreve}</strong>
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

        {/* Alertas de estoque */}

        <article className={styles.panel}>

          <div className={styles.panelHeader}>

            <h3 className={styles.panelTitle}>
              <AlertTriangle
                size={20}
                className={styles.alertIcon}
              />

              Atenção ao estoque
            </h3>

            <p className={styles.panelDescription}>
              Perfumes que estão sem unidades disponíveis.
            </p>

          </div>

          <div className={styles.stockList}>

            {stockAlerts.length === 0 ? (
              <div className={styles.empty}>
                <Boxes size={32} strokeWidth={1.4} />

                <p>Nenhum alerta de estoque.</p>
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

                    <span>{perfume.marca}</span>
                  </div>

                  <span
                    className={`${styles.status} ${
                      perfume.quantidadePrevista > 0
                        ? styles.incoming
                        : styles.soldOut
                    }`}
                  >
                    {perfume.quantidadePrevista > 0
                      ? `${perfume.quantidadePrevista} a caminho`
                      : 'Esgotado'}
                  </span>

                </div>
              ))
            )}

          </div>

        </article>

      </div>

      {/* Vendas e histórico */}

      <div className={styles.panels}>

        <article className={styles.panel}>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>
              <ShoppingBag size={20} />
              Vendas recentes
            </h3>

            <p className={styles.panelDescription}>
              Acompanhe as últimas vendas registradas.
            </p>
          </div>

          <div className={styles.empty}>
            <ShoppingBag size={38} strokeWidth={1.2} />

            <p>Controle de vendas ainda não integrado.</p>

            <span>
              Os registros aparecerão aqui após a integração.
            </span>
          </div>

        </article>

        <article className={styles.panel}>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>
              <History size={20} />
              Movimentações recentes
            </h3>

            <p className={styles.panelDescription}>
              Histórico de entradas, saídas e alterações.
            </p>
          </div>

          <div className={styles.empty}>
            <History size={38} strokeWidth={1.2} />

            <p>Histórico ainda não integrado.</p>

            <span>
              As movimentações serão exibidas aqui.
            </span>
          </div>

        </article>

      </div>

    </section>
  );
}