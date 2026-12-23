import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  XCircle,
  LoaderCircle,
  Undo2,
} from 'lucide-react';

import {
  buscarVendaPorId,
  cancelarVenda,
  pagamentoLabels,
  type VendaDetalhes,
  type CancelarVendaInput,
} from '../services/salesHistoryApi';

import { registrarEstorno } from '../../cash/services/cashApi';
import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './SalesHistory.module.css';

export default function SaleDetails() {
  const { id } = useParams<{ id: string }>();

  return <SaleDetailsContent key={id} id={id} />;
}

function SaleDetailsContent({
  id,
}: {
  id: string | undefined;
}) {
  const [venda, setVenda] =
    useState<VendaDetalhes | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [cancelando, setCancelando] = useState(false);
  const [estornando, setEstornando] = useState(false);
  const [erroOperacao, setErroOperacao] = useState('');

  const vendaPrazo = venda?.formaPagamento === 'fiado';

  /* Consultar venda */

  useEffect(() => {
    if (!id) {
      setCarregando(false);
      return;
    }

    const controller = new AbortController();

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
      venda.status !== 'registrada' ||
      cancelando ||
      estornando
    ) {
      return;
    }

    setErroOperacao('');

    const dados: CancelarVendaInput = {};

    let mensagemConfirmacao =
      'Deseja cancelar esta venda? Os produtos retornarão ao estoque. O estorno financeiro deverá ser registrado separadamente.';

    /* Cancelamento de venda a prazo */

    if (venda.formaPagamento === 'fiado') {
      const conta = venda.contaReceber;

      if (!conta) {
        setErroOperacao(
          'Conta a receber não encontrada.',
        );
        return;
      }

      const recebido = Number(conta.valorRecebido);

      dados.valorDevolucaoConfirmado =
        conta.valorRecebido;

      if (recebido > 0) {
        mensagemConfirmacao =
          `Esta venda possui ${formatCurrency(recebido)} em recebimentos. ` +
          'Confirma que esse valor já foi devolvido ao cliente? ' +
          'O cancelamento registrará os estornos financeiros, cancelará as parcelas e devolverá os produtos ao estoque.';

        dados.confirmarDevolucaoRecebimentos = true;

      } else {
        mensagemConfirmacao =
          'Deseja cancelar esta venda a prazo? As parcelas serão canceladas e os produtos retornarão ao estoque.';
      }
    }

    const confirmado = window.confirm(
      mensagemConfirmacao,
    );

    if (!confirmado) return;

    setCancelando(true);

    try {
      const resultado = await cancelarVenda(
        venda.id,
        dados,
      );

      setVenda((anterior) =>
        anterior?.id === venda.id
          ? {
              ...anterior,

              status: 'cancelada',
              canceladoEm: resultado.canceladoEm,

              lucroBruto: null,
              margemBruta: null,

              contaReceber: anterior.contaReceber
                ? {
                    ...anterior.contaReceber,
                    status: 'cancelada',
                    valorRecebido: '0.00',
                  }
                : null,
            }
          : anterior,
      );

    } catch (error) {
      setErroOperacao(
        error instanceof Error
          ? error.message
          : 'Erro ao cancelar venda.',
      );

    } finally {
      setCancelando(false);
    }
  }

  /* Estorno de venda à vista */

  async function handleEstorno() {
    if (
      !venda ||
      venda.formaPagamento === 'fiado' ||
      venda.status !== 'cancelada' ||
      !venda.entradaCaixa ||
      venda.estornadoEm ||
      estornando ||
      cancelando
    ) {
      return;
    }

    const confirmado = window.confirm(
      `Confirma que o valor de ${
        formatCurrency(Number(venda.total))
      } já foi devolvido ao cliente?`,
    );

    if (!confirmado) return;

    setEstornando(true);
    setErroOperacao('');

    try {
      const resultado = await registrarEstorno(
        venda.id,
      );

      setVenda((anterior) =>
        anterior?.id === venda.id
          ? {
              ...anterior,
              estornadoEm: resultado.estornadoEm,
            }
          : anterior,
      );

    } catch (error) {
      setErroOperacao(
        error instanceof Error
          ? error.message
          : 'Erro ao registrar estorno.',
      );

    } finally {
      setEstornando(false);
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

          {/* Cancelar venda */}

          {venda?.status === 'registrada' && (
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleCancelar}
              disabled={cancelando || estornando}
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

          {/* Estorno de vendas à vista */}

          {venda?.status === 'cancelada' &&
            !vendaPrazo &&
            venda.entradaCaixa &&
            !venda.estornadoEm && (

              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleEstorno}
                disabled={estornando || cancelando}
                aria-busy={estornando}
              >
                {estornando ? (
                  <LoaderCircle
                    size={18}
                    className={styles.spinner}
                  />
                ) : (
                  <Undo2 size={18} />
                )}

                {estornando
                  ? 'Registrando...'
                  : 'Registrar estorno financeiro'}
              </button>
            )}

        </div>
      </header>

      {erroOperacao && (
        <p role="alert" className={styles.error}>
          {erroOperacao}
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
                {new Date(venda.vendidoEm)
                  .toLocaleString('pt-BR')}
              </strong>
            </div>

            {venda.canceladoEm && (
              <div>
                <span>Data do cancelamento</span>

                <strong>
                  {new Date(venda.canceladoEm)
                    .toLocaleString('pt-BR')}
                </strong>
              </div>
            )}

            {/* Dados da venda a prazo */}

            {venda.contaReceber && (
              <>
                <div>
                  <span>Total recebido (líquido)</span>

                  <strong>
                    {formatCurrency(
                      Number(venda.contaReceber.valorRecebido),
                    )}
                  </strong>
                </div>

                <div>
                  <span>Conta a receber</span>

                  <Link
                    to={`/admin/recebimentos/${venda.contaReceber.id}`}
                  >
                    Consultar parcelas e pagamentos
                  </Link>
                </div>
              </>
            )}

            {venda.status === 'cancelada' && vendaPrazo && (
              <div>
                <span>Situação financeira</span>

                <strong>
                  {venda.contaReceber?.status === 'cancelada'
                    ? 'Conta a receber cancelada'
                    : 'Consulte a conta a receber'}
                </strong>
              </div>
            )}

            {/* Estorno de venda à vista */}

            {venda.status === 'cancelada' && !vendaPrazo && (
              <div>
                <span>Estorno financeiro</span>

                <strong>
                  {venda.estornadoEm
                    ? new Date(venda.estornadoEm)
                        .toLocaleString('pt-BR')
                    : venda.entradaCaixa
                      ? 'Pendente de confirmação'
                      : 'Sem entrada registrada no caixa'}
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
                          ? formatCurrency(
                              Number(item.custoUnitario),
                            )
                          : 'Não informado'}
                      </td>

                      <td>
                        {formatCurrency(
                          Number(item.precoUnitario),
                        )}
                      </td>

                      <td>
                        {formatCurrency(
                          Number(item.subtotal),
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          </div>

          {/* Valores da venda */}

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

          {/* Resultado financeiro */}

          <article className={styles.panel}>

            <div className={styles.message}>
              <h3>Resultado financeiro</h3>
            </div>

            <div className={styles.summary}>

              <div>
                <span>Custo dos produtos</span>

                <strong>
                  {venda.custoTotal != null
                    ? formatCurrency(
                        Number(venda.custoTotal),
                      )
                    : 'Não informado'}
                </strong>
              </div>

              <div>
                <span>Lucro bruto</span>

                <strong
                  className={
                    venda.status !== 'cancelada' &&
                    venda.lucroBruto != null
                      ? Number(venda.lucroBruto) >= 0
                        ? styles.profitPositive
                        : styles.profitNegative
                      : undefined
                  }
                >
                  {venda.status === 'cancelada'
                    ? 'Venda cancelada'
                    : venda.lucroBruto != null
                      ? formatCurrency(
                          Number(venda.lucroBruto),
                        )
                      : 'Indeterminado'}
                </strong>
              </div>

              <div>
                <span>Margem bruta</span>

                <strong>
                  {venda.status !== 'cancelada' &&
                  venda.margemBruta != null
                    ? Number(venda.margemBruta)
                        .toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }) + '%'
                    : '—'}
                </strong>
              </div>

            </div>

          </article>

        </>
      )}
    </section>
  );
}