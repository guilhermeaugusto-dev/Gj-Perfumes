import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, XCircle, LoaderCircle } from 'lucide-react';

import {
  buscarVendaPorId,
  cancelarVenda,
  pagamentoLabels,
  type VendaDetalhes,
} from '../services/salesHistoryApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './SalesHistory.module.css';

export default function SaleDetails() {
  const { id } = useParams<{ id: string }>();

  const [venda, setVenda] = useState<VendaDetalhes | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [cancelando, setCancelando] = useState(false);
  const [erroCancelamento, setErroCancelamento] = useState('');

  useEffect(() => {
    setVenda(null);
    setErro('');
    setErroCancelamento('');

    if (!id) {
      setCarregando(false);
      return;
    }

    const controller = new AbortController();

    setCarregando(true);

    buscarVendaPorId(id, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          setVenda(dados);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Erro ao consultar venda.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  /* Cancelar venda */

  async function handleCancelar() {
    if (
      !venda ||
      venda.status === 'cancelada' ||
      venda.formaPagamento === 'fiado' ||
      cancelando
    ) {
      return;
    }

    const confirmado = window.confirm(
      'Deseja cancelar esta venda? Os produtos retornarão ao estoque. A devolução do pagamento deverá ser realizada separadamente.',
    );

    if (!confirmado) return;

    setCancelando(true);
    setErroCancelamento('');

    try {
      const resultado = await cancelarVenda(venda.id);

      setVenda((anterior) =>
        anterior?.id === venda.id
          ? {
              ...anterior,
              status: 'cancelada',
              canceladoEm: resultado.canceladoEm,
            }
          : anterior,
      );
    } catch (error) {
      setErroCancelamento(
        error instanceof Error
          ? error.message
          : 'Erro ao cancelar venda.',
      );
    } finally {
      setCancelando(false);
    }
  }

  return (
    <section className={styles.page}>
      <Link to="/admin/vendas/historico">
        <ArrowLeft size={18} />
        Voltar para histórico
      </Link>

      <header className={styles.heading}>
        <h2>Detalhes da venda</h2>

        <div className={styles.headerActions}>
          {venda && (
            <span
              className={
                venda.status === 'registrada'
                  ? styles.registered
                  : styles.cancelled
              }
            >
              {venda.status === 'registrada'
                ? 'Registrada'
                : 'Cancelada'}
            </span>
          )}

          {venda?.status === 'registrada' &&
            venda.formaPagamento !== 'fiado' && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleCancelar}
                disabled={cancelando}
                aria-busy={cancelando}
              >
                {cancelando ? (
                  <LoaderCircle
                    size={18}
                    className={styles.spinner}
                  />
                ) : (
                  <XCircle size={18} />
                )}

                {cancelando
                  ? 'Cancelando...'
                  : 'Cancelar venda'}
              </button>
            )}
        </div>
      </header>

      {erroCancelamento && (
        <p role="alert" className={styles.error}>
          {erroCancelamento}
        </p>
      )}

      {carregando ? (
        <p role="status">Carregando venda...</p>
      ) : erro ? (
        <p role="alert" className={styles.error}>
          {erro}
        </p>
      ) : !venda ? (
        <p>Venda não encontrada.</p>
      ) : (
        <>
          {/* Informações da venda */}

          <div className={styles.summary}>
            <div>
              <span>Cliente</span>
              <strong>
                {venda.clienteNome || 'Não informado'}
              </strong>
            </div>

            <div>
              <span>Pagamento</span>
              <strong>
                {pagamentoLabels[venda.formaPagamento]}
              </strong>
            </div>

            <div>
              <span>Responsável</span>
              <strong>{venda.administrador.nome}</strong>
            </div>

            <div>
              <span>Data da venda</span>
              <strong>
                {new Date(venda.vendidoEm).toLocaleString('pt-BR')}
              </strong>
            </div>

            {venda.canceladoEm && (
              <div>
                <span>Data do cancelamento</span>
                <strong>
                  {new Date(venda.canceladoEm).toLocaleString('pt-BR')}
                </strong>
              </div>
            )}
          </div>

          {/* Produtos vendidos */}

          <div className={styles.panel}>
            <div className={styles.message}>
              <h3>Produtos vendidos</h3>
            </div>

            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>Perfume</th>
                    <th>Quantidade</th>
                    <th>Custo unitário</th>
                    <th>Preço unitário</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {venda.itens.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.nomePerfume}</strong>

                        <small>
                          {item.marcaPerfume} · {item.volumeMl} ml
                        </small>
                      </td>

                      <td>{item.quantidade}</td>

                      <td>
                        {item.custoUnitario !== null
                          ? formatCurrency(Number(item.custoUnitario))
                          : 'Não informado'}
                      </td>

                      <td>
                        {formatCurrency(Number(item.precoUnitario))}
                      </td>

                      <td>
                        {formatCurrency(Number(item.subtotal))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Valores */}

          <div className={styles.summary}>
            <div>
              <span>Subtotal</span>
              <strong>
                {formatCurrency(Number(venda.totalBruto))}
              </strong>
            </div>

            <div>
              <span>Desconto</span>
              <strong>
                {formatCurrency(Number(venda.desconto))}
              </strong>
            </div>

            <div>
              <span>Total da venda</span>
              <strong>
                {formatCurrency(Number(venda.total))}
              </strong>
            </div>
          </div>
        </>
      )}
    </section>
  );
}