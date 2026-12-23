import { Link } from 'react-router-dom';

import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Undo2,
} from 'lucide-react';

import { useCash } from '../hooks/useCash';
import CashEntryForm from '../components/CashEntryForm';

import {
  tipoLabels,
  pagamentoLabels,
} from '../services/cashApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './AdminCash.module.css';

export default function AdminCash() {
  const {
    filtros,
    resultado,
    carregando,
    erro,
    atualizarFiltro,
    mudarPagina,
    recarregar,
  } = useCash();

  const resumo = resultado?.resumo;

  const indicadores = [
    {
      titulo: 'Entradas',
      valor: resumo?.entradas,
      icon: ArrowDownLeft,
      cor: styles.green,
    },
    {
      titulo: 'Saídas',
      valor: resumo?.saidas,
      icon: ArrowUpRight,
      cor: styles.red,
    },
    {
      titulo: 'Estornos',
      valor: resumo?.estornos,
      icon: Undo2,
      cor: styles.red,
    },
    {
      titulo: 'Saldo do período',
      valor: resumo?.saldo,
      icon: Wallet,
      cor: styles.gold,
    },
  ];

  return (
    <section className={styles.page}>

      {/* Cabeçalho */}

      <header>
        <h2>Controle de caixa</h2>
        <p>Acompanhe as movimentações financeiras.</p>
      </header>

      {/* Indicadores */}

      <div className={styles.indicators}>
        {indicadores.map(({ titulo, valor, icon: Icon, cor }) => (
          <article key={titulo} className={styles.card}>
            <div className={styles.cardHeader}>
              <span>{titulo}</span>
              <Icon size={22} className={cor} />
            </div>

            <strong className={cor}>
              {valor !== undefined
                ? formatCurrency(Number(valor))
                : '—'}
            </strong>
          </article>
        ))}
      </div>

      {/* Nova movimentação */}

      <CashEntryForm onSuccess={recarregar} />

      {/* Filtros */}

      <div className={styles.filters}>
        <label>
          Data inicial
          <input
            type="date"
            value={filtros.inicio}
            onChange={(e) =>
              atualizarFiltro('inicio', e.target.value)
            }
          />
        </label>

        <label>
          Data final
          <input
            type="date"
            value={filtros.fim}
            onChange={(e) =>
              atualizarFiltro('fim', e.target.value)
            }
          />
        </label>

        <label>
          Movimentação
          <select
            value={filtros.tipo}
            onChange={(e) =>
              atualizarFiltro('tipo', e.target.value)
            }
          >
            <option value="">Todas</option>

            {Object.entries(tipoLabels).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Pagamento
          <select
            value={filtros.formaPagamento}
            onChange={(e) =>
              atualizarFiltro('formaPagamento', e.target.value)
            }
          >
            <option value="">Todos</option>
            <option value="pix">Pix</option>
            <option value="dinheiro">Dinheiro</option>
            <option value="debito">Débito</option>
            <option value="credito">Crédito</option>
          </select>
        </label>
      </div>

      {/* Movimentações financeiras */}

      <article className={styles.panel}>
        <h3>Movimentações financeiras</h3>

        {carregando ? (
          <p role="status">
            Carregando movimentações...
          </p>
        ) : erro ? (
          <p role="alert" className={styles.red}>
            {erro}
          </p>
        ) : !resultado?.dados.length ? (
          <p className={styles.empty}>
            Nenhuma movimentação encontrada.
          </p>
        ) : (
          <>

            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Descrição</th>
                    <th>Tipo</th>
                    <th>Pagamento</th>
                    <th>Responsável</th>
                    <th>Valor</th>
                  </tr>
                </thead>

                <tbody>
                  {resultado.dados.map((item) => {
                   const entrada =
  item.tipo === 'entrada_venda' ||
  item.tipo === 'entrada_manual' ||
  item.tipo === 'recebimento_fiado';
                    return (
                      <tr key={item.id}>
                        <td>
                          {new Date(item.criadoEm).toLocaleString('pt-BR')}
                        </td>

                        <td>
                          {item.vendaId ? (
                            <Link
                              to={`/admin/vendas/historico/${item.vendaId}`}
                            >
                              {item.descricao}
                            </Link>
                          ) : (
                            item.descricao
                          )}
                        </td>

                        <td>{tipoLabels[item.tipo]}</td>

                        <td>
                          {pagamentoLabels[item.formaPagamento]}
                        </td>

                        <td>{item.administrador.nome}</td>

                        <td
                          className={
                            entrada ? styles.green : styles.red
                          }
                        >
                          {entrada ? '+ ' : '- '}
                          {formatCurrency(Number(item.valor))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Paginação */}

            <div className={styles.pagination}>
              <button
                type="button"
                disabled={filtros.pagina === 1}
                onClick={() => mudarPagina(filtros.pagina - 1)}
              >
                Anterior
              </button>

              <span>
                Página {filtros.pagina} de{' '}
                {resultado.paginacao.totalPaginas}
              </span>

              <button
                type="button"
                disabled={
                  filtros.pagina >= resultado.paginacao.totalPaginas
                }
                onClick={() => mudarPagina(filtros.pagina + 1)}
              >
                Próxima
              </button>
            </div>

          </>
        )}
      </article>

    </section>
  );
}