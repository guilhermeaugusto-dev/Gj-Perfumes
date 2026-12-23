import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  Package,
  Boxes,
  PackageX,
  CheckCircle,
  AlertTriangle,
  Plus,
  ChevronRight,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import {
  buscarResumoDashboard,
  type ResumoDashboard,
} from '../services/dashboardApi';

import FinancialIndicators from '../components/FinancialIndicators';

import styles from './Dashboard.module.css';

/* Ações rápidas */

const quickActions = [
  {
    title: 'Cadastrar perfume',
    description: 'Adicionar um produto ao catálogo',
    path: '/admin/perfumes/novo',
    icon: Plus,
  },
  {
    title: 'Gerenciar perfumes',
    description: 'Consultar e editar os produtos',
    path: '/admin/perfumes',
    icon: Package,
  },
  {
    title: 'Atualizar estoque',
    description: 'Adicionar ou retirar unidades',
    path: '/admin/estoque',
    icon: Boxes,
  },
];

export default function Dashboard() {
  const [resumo, setResumo] =
    useState<ResumoDashboard | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [versao, setVersao] = useState(0);

  /* Carregar informações */

  useEffect(() => {
    const controller = new AbortController();

    buscarResumoDashboard(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          setResumo(dados);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o dashboard.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();

  }, [versao]);

  /* Atualizar dashboard */

  function atualizarDashboard() {
    setCarregando(true);
    setErro('');
    setVersao((anterior) => anterior + 1);
  }

  /* Indicadores de estoque */

  const totalPerfumes = resumo?.totalPerfumes;
  const totalEstoque = resumo?.totalEstoque;
  const disponiveis = resumo?.disponiveis;
  const esgotados = resumo?.esgotados;

  const stockAlerts = resumo?.alertas ?? [];

  const indicators = [
    {
      title: 'Perfumes cadastrados',
      value: totalPerfumes,
      icon: Package,
      color: styles.gold,
    },
    {
      title: 'Unidades em estoque',
      value: totalEstoque,
      icon: Boxes,
      color: styles.gold,
    },
    {
      title: 'Perfumes disponíveis',
      value: disponiveis,
      icon: CheckCircle,
      color: styles.green,
    },
    {
      title: 'Perfumes esgotados',
      value: esgotados,
      icon: PackageX,
      color: styles.red,
    },
  ];

  /* Gráfico de disponibilidade */

  const percentualDisponiveis = resumo?.totalPerfumes
    ? (resumo.disponiveis / resumo.totalPerfumes) * 100
    : 0;

  const chartBackground = resumo?.totalPerfumes
    ? `conic-gradient(
        #56752e 0% ${percentualDisponiveis}%,
        #943b2a ${percentualDisponiveis}% 100%
      )`
    : '#eee7de';

  return (
    <section className={styles.dashboard}>

      {/* Cabeçalho */}

      <header className={styles.heading}>

        <div>
          <h2 className={styles.title}>
            Dashboard
          </h2>

          <p className={styles.description}>
            Acompanhe as vendas e a situação do seu catálogo.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={atualizarDashboard}
          disabled={carregando}
        >
          <RefreshCw
            size={17}
            className={
              carregando ? styles.spinner : undefined
            }
          />

          {carregando
            ? 'Atualizando...'
            : 'Atualizar'}
        </button>

      </header>

      {/* Indicadores financeiros */}

      <FinancialIndicators versao={versao} />

      {/* Erro de estoque */}

      {erro && (
        <div
          className={styles.errorMessage}
          role="alert"
        >
          <AlertCircle size={20} />

          <span>
            {erro}

            {resumo &&
              ' Exibindo os últimos dados carregados.'}
          </span>

          <button
            type="button"
            onClick={atualizarDashboard}
            disabled={carregando}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Indicadores de estoque */}

      <div
        className={styles.indicators}
        aria-busy={carregando}
      >
        {indicators.map(
          ({ title, value, icon: Icon, color }) => (
            <article
              key={title}
              className={styles.indicatorCard}
            >
              <div className={styles.indicatorHeader}>

                <span className={styles.indicatorTitle}>
                  {title}
                </span>

                <div
                  className={`${styles.iconContainer} ${color}`}
                >
                  <Icon size={21} strokeWidth={1.8} />
                </div>

              </div>

              <strong className={styles.indicatorValue}>
                {value?.toLocaleString('pt-BR') ?? '—'}
              </strong>

            </article>
          ),
        )}
      </div>

      {/* Disponibilidade e ações rápidas */}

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

                <strong>{totalPerfumes ?? '—'}</strong>

                <span>Perfumes</span>

              </div>
            </div>

            <div className={styles.legend}>

              <div className={styles.legendItem}>
                <span
                  className={`${styles.dot} ${styles.availableDot}`}
                />

                <span>Disponíveis</span>

                <strong>{disponiveis ?? '—'}</strong>
              </div>

              <div className={styles.legendItem}>
                <span
                  className={`${styles.dot} ${styles.soldOutDot}`}
                />

                <span>Esgotados</span>

                <strong>{esgotados ?? '—'}</strong>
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
          </div>

          <div className={styles.quickActions}>

            {quickActions.map(
              ({ title, description, path, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={styles.actionLink}
                >
                  <div className={styles.actionIcon}>
                    <Icon size={21} strokeWidth={1.8} />
                  </div>

                  <div className={styles.actionInfo}>
                    <strong>{title}</strong>
                    <span>{description}</span>
                  </div>

                  <ChevronRight
                    size={19}
                    className={styles.actionArrow}
                  />

                </Link>
              ),
            )}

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
                {resumo?.limiteEstoqueBaixo ?? 3}
                {' '}unidades disponíveis.
              </p>
            </div>

            <Link
              to="/admin/estoque"
              className={styles.viewStock}
            >
              Ver estoque
              <ChevronRight size={17} />
            </Link>

          </div>

        </div>

        <div className={styles.stockList}>

          {carregando && !resumo ? (

            <div className={styles.empty} role="status">
              <LoaderCircle
                size={32}
                className={styles.spinner}
              />

              <p>Carregando alertas...</p>
            </div>

          ) : !resumo ? (

            <div className={styles.empty}>
              <AlertCircle size={32} />

              <p>Informações indisponíveis.</p>
            </div>

          ) : stockAlerts.length === 0 ? (

            <div className={styles.empty}>
              <CheckCircle size={36} strokeWidth={1.4} />

              <p>Nenhum alerta de estoque.</p>

              <span>
                {totalPerfumes === 0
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

        {resumo &&
          resumo.totalAlertas > stockAlerts.length && (

            <div className={styles.stockFooter}>

              <span>
                Exibindo {stockAlerts.length} de{' '}
                {resumo.totalAlertas} alertas.
              </span>

              <Link
                to="/admin/estoque"
                className={styles.viewStock}
              >
                Ver todos
                <ChevronRight size={16} />
              </Link>

            </div>
          )}

      </article>

    </section>
  );
}