import { Link } from 'react-router-dom';
import { Wallet, Clock, AlertCircle, RefreshCw } from 'lucide-react';

import { useReceivables } from '../hooks/useReceivables';
import type { FiltroStatusConta } from '../hooks/useReceivables';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './Receivables.module.css';

const statusLabels = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  quitada: 'Quitada',
  cancelada: 'Cancelada',
};

export default function AdminReceivables() {
  const contas = useReceivables();
  const resumo = contas.resultado?.resumo;

  const indicadores = [
    {
      titulo: 'Total recebido',
      valor: resumo?.totalRecebido,
      icon: Wallet,
      cor: styles.green,
    },
    {
      titulo: 'Total pendente',
      valor: resumo?.totalPendente,
      icon: Clock,
      cor: styles.gold,
    },
    {
      titulo: 'Total vencido',
      valor: resumo?.totalVencido,
      icon: AlertCircle,
      cor: styles.red,
    },
  ];

  return (
    <section className={styles.page}>

      <header className={styles.heading}>
        <div>
          <h2>Contas a receber</h2>
          <p>Gerencie os pagamentos das vendas a prazo.</p>
        </div>

        <button
          type="button"
          onClick={contas.recarregar}
          disabled={contas.carregando}
          className={styles.button}
        >
          <RefreshCw size={18} />
          Atualizar
        </button>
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

      {/* Filtros */}

      <div className={styles.filters}>
        <label>
          Buscar cliente

          <input
            type="search"
            placeholder="Nome do cliente..."
            maxLength={150}
            value={contas.busca}
            onChange={(e) => contas.atualizarBusca(e.target.value)}
          />
        </label>

        <label>
          Situação

          <select
            value={contas.status}
            onChange={(e) =>
              contas.atualizarStatus(
                e.target.value as FiltroStatusConta,
              )
            }
          >
            <option value="todas">Todas</option>
            <option value="abertas">Em aberto</option>
            <option value="pendente">Pendentes</option>
            <option value="parcial">Parciais</option>
            <option value="vencidas">Vencidas</option>
            <option value="quitada">Quitadas</option>
            <option value="cancelada">Canceladas</option>
          </select>
        </label>
      </div>

      {/* Listagem */}

      <article className={styles.panel}>
        <h3>Contas dos clientes</h3>

        {contas.carregando ? (
          <p role="status">Carregando contas...</p>

        ) : contas.erro ? (
          <p role="alert" className={styles.red}>
            {contas.erro}
          </p>

        ) : !contas.resultado?.dados.length ? (
          <p>Nenhuma conta encontrada.</p>

        ) : (
          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Valor total</th>
                  <th>Recebido</th>
                  <th>Saldo devedor</th>
                  <th>Parcelas</th>
                  <th>Próximo vencimento</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {contas.resultado.dados.map((conta) => (
                  <tr key={conta.id}>
                    <td>{conta.venda.clienteNome || 'Não informado'}</td>

                    <td>{formatCurrency(Number(conta.valorOriginal))}</td>

                    <td className={styles.green}>
                      {formatCurrency(Number(conta.valorRecebido))}
                    </td>

                    <td className={styles.gold}>
                      {formatCurrency(Number(conta.saldoDevedor))}
                    </td>

                    <td>{conta.quantidadeParcelas}x</td>

                    <td>
                      {conta.proximoVencimento
                        ?.split('-').reverse().join('/') ?? '—'}
                    </td>

                    <td>
                      <span
                        className={styles.status}
                        data-status={
                          conta.vencida ? 'vencida' : conta.status
                        }
                      >
                        {conta.vencida
                          ? 'Vencida'
                          : statusLabels[conta.status]}
                      </span>
                    </td>

                    <td>
                      <Link
                        className={styles.link}
                        to={`/admin/recebimentos/${conta.id}`}
                      >
                        Detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {contas.resultado && (
          <div className={styles.pagination}>
            <button
              disabled={contas.pagina === 1}
              onClick={() => contas.mudarPagina(contas.pagina - 1)}
            >
              Anterior
            </button>

            <span>
              Página {contas.pagina} de{' '}
              {Math.max(1, contas.resultado.paginacao.totalPaginas)}
            </span>

            <button
              disabled={
                contas.pagina >= contas.resultado.paginacao.totalPaginas
              }
              onClick={() => contas.mudarPagina(contas.pagina + 1)}
            >
              Próxima
            </button>
          </div>
        )}
      </article>
    </section>
  );
}