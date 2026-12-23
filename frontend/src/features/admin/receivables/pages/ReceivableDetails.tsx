import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

import PaymentForm from '../components/PaymentForm';

import {
  buscarContaPorId,
  alterarVencimentoParcela,
  estornarRecebimento,
  type ContaDetalhes,
  type Recebimento,
} from '../services/receivablesApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './Receivables.module.css';

const statusLabels = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  quitada: 'Quitada',
  cancelada: 'Cancelada',
};

const pagamentoLabels = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  debito: 'Débito',
  credito: 'Crédito',
};

export default function ReceivableDetails() {
  const { id } = useParams<{ id: string }>();

  const [resultado, setResultado] =
    useState<ContaDetalhes | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);

  const [parcelaId, setParcelaId] =
    useState<string | null>(null);

  const [edicao, setEdicao] = useState<{
    parcelaId: string;
    vencimento: string;
  } | null>(null);

  const [alterandoVencimento, setAlterandoVencimento] =
    useState(false);

  const [erroVencimento, setErroVencimento] = useState('');

  const [estornandoId, setEstornandoId] =
    useState<string | null>(null);

  const [erroEstorno, setErroEstorno] = useState('');

  /* Carregar conta */

  useEffect(() => {
    setResultado(null);
    setErro('');

    if (!id) {
      setCarregando(false);
      return;
    }

    const controller = new AbortController();

    setCarregando(true);

    buscarContaPorId(id, pagina, 15, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          setResultado(dados);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Erro ao consultar a conta.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();

  }, [id, pagina, versao]);

  const parcelaSelecionada = resultado?.parcelas.find(
    (parcela) => parcela.id === parcelaId,
  );

  const contaAberta =
    resultado?.conta.status === 'pendente' ||
    resultado?.conta.status === 'parcial';

  const operacaoAberta =
    Boolean(parcelaSelecionada) ||
    edicao !== null ||
    estornandoId !== null;

  /* Atualizar após pagamento */

  function handlePagamentoSuccess() {
    setParcelaId(null);
    setMensagem('Pagamento registrado com sucesso.');
    setPagina(1);
    setVersao((anterior) => anterior + 1);
  }

  /* Alterar vencimento */

  async function handleSalvarVencimento() {
    if (!resultado || !edicao || alterandoVencimento) return;

    if (!edicao.vencimento) {
      setErroVencimento('Informe a nova data de vencimento.');
      return;
    }

    setAlterandoVencimento(true);
    setErroVencimento('');

    try {
      await alterarVencimentoParcela(
        resultado.conta.id,
        edicao.parcelaId,
        edicao.vencimento,
      );

      setEdicao(null);
      setMensagem('Vencimento atualizado com sucesso.');
      setVersao((anterior) => anterior + 1);

    } catch (error) {
      setErroVencimento(
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar o vencimento.',
      );

    } finally {
      setAlterandoVencimento(false);
    }
  }

  /* Estornar recebimento */

  async function handleEstornar(item: Recebimento) {
    if (
      !resultado ||
      operacaoAberta ||
      item.estornadoEm ||
      !item.parcelaId ||
      resultado.conta.status === 'cancelada'
    ) {
      return;
    }

    const confirmado = window.confirm(
      `Deseja estornar o recebimento de ${
        formatCurrency(Number(item.valor))
      }? O saldo da parcela será reaberto. O sistema não realiza devoluções bancárias automaticamente.`,
    );

    if (!confirmado) return;

    setEstornandoId(item.id);
    setErroEstorno('');
    setMensagem('');

    try {
      await estornarRecebimento(
        resultado.conta.id,
        item.id,
      );

      setMensagem('Recebimento estornado com sucesso.');
      setVersao((anterior) => anterior + 1);

    } catch (error) {
      setErroEstorno(
        error instanceof Error
          ? error.message
          : 'Não foi possível estornar o recebimento.',
      );

    } finally {
      setEstornandoId(null);
    }
  }

  return (
    <section className={styles.page}>

      <Link to="/admin/recebimentos" className={styles.link}>
        <ArrowLeft size={18} />
        Voltar para contas a receber
      </Link>

      {mensagem && (
        <p role="status" className={styles.green}>
          {mensagem}
        </p>
      )}

      {carregando ? (
        <p role="status">Carregando conta...</p>

      ) : erro ? (
        <p role="alert" className={styles.red}>{erro}</p>

      ) : !resultado ? (
        <p>Conta não encontrada.</p>

      ) : (
        <>
          <header className={styles.heading}>
            <div>
              <h2>
                {resultado.conta.venda.clienteNome || 'Cliente não informado'}
              </h2>

              <p>
                Venda a prazo · {resultado.conta.quantidadeParcelas} parcelas
              </p>

              <Link
                className={styles.link}
                to={`/admin/vendas/historico/${resultado.conta.vendaId}`}
              >
                Consultar venda
              </Link>
            </div>

            <span
              className={styles.status}
              data-status={
                resultado.conta.vencida
                  ? 'vencida'
                  : resultado.conta.status
              }
            >
              {resultado.conta.vencida
                ? 'Vencida'
                : statusLabels[resultado.conta.status]}
            </span>
          </header>

          {/* Resumo financeiro */}

          <div className={styles.indicators}>

            <article className={styles.card}>
              <span>Valor da venda</span>
              <strong>
                {formatCurrency(Number(resultado.conta.valorOriginal))}
              </strong>
            </article>

            <article className={styles.card}>
              <span>Total recebido</span>
              <strong className={styles.green}>
                {formatCurrency(Number(resultado.conta.valorRecebido))}
              </strong>
            </article>

            <article className={styles.card}>
              <span>Saldo devedor</span>
              <strong className={styles.gold}>
                {formatCurrency(Number(resultado.conta.saldoDevedor))}
              </strong>
            </article>

          </div>

          {/* Parcelas */}

          <article className={styles.panel}>
            <h3>Parcelas</h3>

            <p>
              Entrada: {formatCurrency(Number(resultado.conta.valorEntrada))}
            </p>

            {erroVencimento && (
              <p role="alert" className={styles.red}>
                {erroVencimento}
              </p>
            )}

            {parcelaSelecionada && (
              <PaymentForm
                key={parcelaSelecionada.id}
                contaId={resultado.conta.id}
                parcela={parcelaSelecionada}
                onClose={() => setParcelaId(null)}
                onSuccess={handlePagamentoSuccess}
              />
            )}

            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>Parcela</th>
                    <th>Vencimento</th>
                    <th>Valor original</th>
                    <th>Recebido</th>
                    <th>Saldo</th>
                    <th>Situação</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {resultado.parcelas.map((parcela) => (
                    <tr key={parcela.id}>

                      <td>{parcela.numero}ª parcela</td>

                      <td>
                        {edicao?.parcelaId === parcela.id ? (
                          <input
                            type="date"
                            aria-label={`Vencimento da ${parcela.numero}ª parcela`}
                            className={styles.dateInput}
                            value={edicao.vencimento}
                            disabled={alterandoVencimento}
                            onChange={(event) =>
                              setEdicao({
                                ...edicao,
                                vencimento: event.target.value,
                              })
                            }
                          />
                        ) : (
                          parcela.vencimento.split('-').reverse().join('/')
                        )}
                      </td>

                      <td>
                        {formatCurrency(Number(parcela.valorOriginal))}
                      </td>

                      <td className={styles.green}>
                        {formatCurrency(Number(parcela.valorRecebido))}
                      </td>

                      <td>
                        {formatCurrency(Number(parcela.saldoDevedor))}
                      </td>

                      <td>
                        <span
                          className={styles.status}
                          data-status={
                            parcela.vencida ? 'vencida' : parcela.status
                          }
                        >
                          {parcela.vencida
                            ? 'Vencida'
                            : statusLabels[parcela.status]}
                        </span>
                      </td>

                      {/* Ações das parcelas */}

                      <td>
                        {edicao?.parcelaId === parcela.id ? (

                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={styles.button}
                              disabled={alterandoVencimento}
                              onClick={handleSalvarVencimento}
                            >
                              {alterandoVencimento ? 'Salvando...' : 'Salvar'}
                            </button>

                            <button
                              type="button"
                              className={styles.button}
                              disabled={alterandoVencimento}
                              onClick={() => {
                                setEdicao(null);
                                setErroVencimento('');
                              }}
                            >
                              Cancelar
                            </button>
                          </div>

                        ) : contaAberta &&
                          (
                            parcela.status === 'pendente' ||
                            parcela.status === 'parcial'
                          ) &&
                          Number(parcela.saldoDevedor) > 0 ? (

                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={styles.button}
                              disabled={operacaoAberta}
                              onClick={() => {
                                setMensagem('');
                                setErroVencimento('');
                                setErroEstorno('');
                                setParcelaId(parcela.id);
                              }}
                            >
                              Receber
                            </button>

                            <button
                              type="button"
                              className={styles.button}
                              disabled={operacaoAberta}
                              onClick={() => {
                                setMensagem('');
                                setErroVencimento('');
                                setErroEstorno('');

                                setEdicao({
                                  parcelaId: parcela.id,
                                  vencimento: parcela.vencimento,
                                });
                              }}
                            >
                              Editar vencimento
                            </button>
                          </div>

                        ) : (
                          '—'
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!resultado.parcelas.length && (
              <p>Nenhuma parcela cadastrada nesta conta.</p>
            )}

          </article>

          {/* Histórico de recebimentos */}

          <article className={styles.panel}>
            <h3>Histórico de recebimentos</h3>

            {erroEstorno && (
              <p role="alert" className={styles.red}>
                {erroEstorno}
              </p>
            )}

            {!resultado.recebimentos.dados.length ? (
              <p>Nenhum pagamento registrado.</p>
            ) : (
              <div className={styles.tableWrapper}>
                <table>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Parcela</th>
                      <th>Pagamento</th>
                      <th>Responsável</th>
                      <th>Valor</th>
                      <th>Situação</th>
                      <th>Ações</th>
                    </tr>
                  </thead>

                  <tbody>
                    {resultado.recebimentos.dados.map((item) => (
                      <tr key={item.id}>

                        <td>
                          {new Date(item.criadoEm).toLocaleString('pt-BR')}
                        </td>

                        <td>
                          {item.parcela
                            ? `${item.parcela.numero}ª parcela`
                            : 'Entrada / sem parcela'}
                        </td>

                        <td>{pagamentoLabels[item.formaPagamento]}</td>

                        <td>{item.administrador.nome}</td>

                        <td
                          className={
                            item.estornadoEm ? styles.red : styles.green
                          }
                        >
                          {formatCurrency(Number(item.valor))}
                        </td>

                        <td>
                          <span
                            className={styles.status}
                            data-status={
                              item.estornadoEm ? 'estornado' : 'quitada'
                            }
                          >
                            {item.estornadoEm ? 'Estornado' : 'Recebido'}
                          </span>
                        </td>

                        <td>
                          {!item.estornadoEm &&
                          item.parcelaId !== null &&
                          resultado.conta.status !== 'cancelada' ? (
                            <button
                              type="button"
                              className={styles.dangerButton}
                              disabled={operacaoAberta}
                              onClick={() => handleEstornar(item)}
                            >
                              {estornandoId === item.id
                                ? 'Estornando...'
                                : 'Estornar'}
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Paginação */}

            <div className={styles.pagination}>
              <button
                type="button"
                disabled={pagina === 1 || operacaoAberta}
                onClick={() => setPagina(pagina - 1)}
              >
                Anterior
              </button>

              <span>
                Página {pagina} de{' '}
                {Math.max(1, resultado.recebimentos.paginacao.totalPaginas)}
              </span>

              <button
                type="button"
                disabled={
                  operacaoAberta ||
                  pagina >= resultado.recebimentos.paginacao.totalPaginas
                }
                onClick={() => setPagina(pagina + 1)}
              >
                Próxima
              </button>
            </div>

          </article>
        </>
      )}
    </section>
  );
}