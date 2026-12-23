import { useEffect, useState } from 'react';

import {
  ShoppingBag,
  Package,
  TrendingUp,
  Percent,
} from 'lucide-react';

import {
  buscarResumoFinanceiro,
  type ResumoFinanceiro,
} from '../services/dashboardApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from '../pages/Dashboard.module.css';

interface FinancialIndicatorsProps {
  versao?: number;
}

interface ConsultaFinanceira {
  periodo: string;
  dados: ResumoFinanceiro | null;
  erro: string;
}

/* Data atual no horário de Brasília */

function hojeBrasil() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const { year, month, day } = Object.fromEntries(
    partes.map(({ type, value }) => [type, value]),
  );

  return `${year}-${month}-${day}`;
}

/* Converter data para consulta */

function converterData(
  data: string,
  diaSeguinte = false,
) {
  const resultado = new Date(
    `${data}T00:00:00-03:00`,
  );

  if (diaSeguinte) {
    resultado.setUTCDate(
      resultado.getUTCDate() + 1,
    );
  }

  return resultado.toISOString();
}

/* Indicadores financeiros */

export default function FinancialIndicators({
  versao = 0,
}: FinancialIndicatorsProps) {

  const [periodo, setPeriodo] = useState(() => {
    const hoje = hojeBrasil();

    return {
      inicio: `${hoje.slice(0, 7)}-01`,
      fim: hoje,
    };
  });

  const [consulta, setConsulta] =
    useState<ConsultaFinanceira | null>(null);

  const periodoValido =
    /^\d{4}-\d{2}-\d{2}$/.test(periodo.inicio) &&
    /^\d{4}-\d{2}-\d{2}$/.test(periodo.fim) &&
    periodo.inicio <= periodo.fim;

  const chavePeriodo =
    `${periodo.inicio}:${periodo.fim}:${versao}`;

  const consultaAtual =
    consulta?.periodo === chavePeriodo
      ? consulta
      : null;

  const resumo = consultaAtual?.dados;

  /* Consultar indicadores */

  useEffect(() => {
    if (!periodoValido) return;

    const controller = new AbortController();

    buscarResumoFinanceiro(
      converterData(periodo.inicio),
      converterData(periodo.fim, true),
      controller.signal,
    )
      .then((dados) => {
        if (!controller.signal.aborted) {
          setConsulta({
            periodo: chavePeriodo,
            dados,
            erro: '',
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setConsulta({
            periodo: chavePeriodo,
            dados: null,

            erro:
              error instanceof Error
                ? error.message
                : 'Erro ao consultar indicadores financeiros.',
          });
        }
      });

    return () => controller.abort();

  }, [
    periodo.inicio,
    periodo.fim,
    periodoValido,
    chavePeriodo,
  ]);

  /* Alterar filtros */

  function atualizarPeriodo(
    campo: 'inicio' | 'fim',
    valor: string,
  ) {
    setConsulta(null);

    setPeriodo((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  /* Indicadores */

  const indicadores = [
    {
      titulo: 'Faturamento',

      valor: resumo
        ? formatCurrency(Number(resumo.faturamento))
        : '—',

      icon: ShoppingBag,
      cor: styles.financialGold,
    },

    {
      titulo: 'Custo dos produtos vendidos',

      valor: resumo?.custoTotal != null
        ? formatCurrency(Number(resumo.custoTotal))
        : '—',

      icon: Package,
      cor: styles.financialRed,
    },

    {
      titulo: 'Lucro bruto',

      valor: resumo?.lucroBruto != null
        ? formatCurrency(Number(resumo.lucroBruto))
        : '—',

      icon: TrendingUp,

      cor:
        Number(resumo?.lucroBruto ?? 0) < 0
          ? styles.financialRed
          : styles.financialGreen,
    },

    {
      titulo: 'Margem bruta',

      valor: resumo?.margemBruta != null
        ? `${Number(resumo.margemBruta).toLocaleString(
            'pt-BR',
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            },
          )}%`
        : '—',

      icon: Percent,

      cor:
        Number(resumo?.margemBruta ?? 0) < 0
          ? styles.financialRed
          : styles.financialGreen,
    },
  ];

  return (
    <section className={styles.financialSection}>

      {/* Cabeçalho e filtros */}

      <div className={styles.financialHeader}>

        <div>
          <h3>Desempenho financeiro</h3>

          <p>Faturamento e lucratividade das vendas.</p>
        </div>

        <div className={styles.financialFilters}>

          <label>
            Data inicial

            <input
              type="date"
              value={periodo.inicio}
              max={periodo.fim || undefined}
              onChange={(event) =>
                atualizarPeriodo(
                  'inicio',
                  event.target.value,
                )
              }
            />
          </label>

          <label>
            Data final

            <input
              type="date"
              value={periodo.fim}
              min={periodo.inicio || undefined}
              onChange={(event) =>
                atualizarPeriodo(
                  'fim',
                  event.target.value,
                )
              }
            />
          </label>

        </div>
      </div>

      {/* Resultado da consulta */}

      {!periodoValido ? (

        <p role="alert" className={styles.financialRed}>
          Selecione um período válido.
        </p>

      ) : consultaAtual?.erro ? (

        <p role="alert" className={styles.financialRed}>
          {consultaAtual.erro}
        </p>

      ) : (

        <>
          <div
            className={styles.financialGrid}
            aria-busy={!consultaAtual}
          >

            {indicadores.map(
              ({ titulo, valor, icon: Icon, cor }) => (
                <article
                  key={titulo}
                  className={styles.financialCard}
                >

                  <div className={styles.financialCardHeader}>
                    <span>{titulo}</span>

                    <Icon
                      size={22}
                      className={cor}
                    />
                  </div>

                  <strong className={cor}>
                    {valor}
                  </strong>

                </article>
              ),
            )}

          </div>

          {!consultaAtual && (
            <p role="status">
              Carregando indicadores financeiros...
            </p>
          )}

          {resumo && (
            <p className={styles.financialInfo}>
              {resumo.totalVendas}{' '}
              {resumo.totalVendas === 1
                ? 'venda registrada'
                : 'vendas registradas'}{' '}
              no período.
            </p>
          )}

          {/* Aviso de custos ausentes */}

          {resumo && resumo.vendasSemCusto > 0 && (
            <div
              className={styles.financialWarning}
              role="status"
            >
              Existem {resumo.vendasSemCusto} vendas
              com produtos sem custo informado.

              O custo total, lucro bruto e margem
              não podem ser calculados com precisão.
            </div>
          )}

        </>

      )}

    </section>
  );
}