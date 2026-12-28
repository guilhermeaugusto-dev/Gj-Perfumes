import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';

import {
  analisarImportacaoVendas,
  exportarPlanilhaVendas,
  importarPlanilhaVendas,
  listarVendas,
  pagamentoLabels,
  type ErroImportacaoPlanilha,
  type FormaPagamentoPadraoImportacao,
  type PreviaImportacaoPlanilha,
  type ResultadoImportacaoPlanilha,
} from '../services/salesHistoryApi';
import {
  lerPlanilhaVendas,
  type PacotePlanilhaVendas,
} from '../services/salesSpreadsheet';

import {
  formatCurrency,
} from '../../../../utils/formatCurrency';

import styles from './SalesHistory.module.css';

const filtrosIniciais = {
  busca: '',
  status: '',
  inicio: '',
  fim: '',
};

export default function SalesHistory() {

  const [campos, setCampos] =
    useState(filtrosIniciais);

  const [filtros, setFiltros] =
    useState(filtrosIniciais);

  const [pagina, setPagina] = useState(1);

  const [resultado, setResultado] =
    useState<Awaited<ReturnType<typeof listarVendas>> | null>(
      null,
    );

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [pacoteImportacao, setPacoteImportacao] =
    useState<PacotePlanilhaVendas | null>(null);
  const [formaPagamentoPadrao, setFormaPagamentoPadrao] =
    useState<FormaPagamentoPadraoImportacao>('pix');
  const [previaImportacao, setPreviaImportacao] =
    useState<PreviaImportacaoPlanilha | null>(null);
  const [resultadoImportacao, setResultadoImportacao] =
    useState<ResultadoImportacaoPlanilha | null>(null);
  const [erroImportacao, setErroImportacao] = useState('');
  const [processandoPlanilha, setProcessandoPlanilha] = useState(false);
  const [atualizacao, setAtualizacao] = useState(0);
  const inputPlanilha = useRef<HTMLInputElement>(null);

  useEffect(() => {

    const controller = new AbortController();

    setCarregando(true);
    setErro('');
    setResultado(null);

    async function carregar() {

      try {

        const params = new URLSearchParams({
          pagina: String(pagina),
          limite: '15',
        });

        if (filtros.busca.trim()) {
          params.set('busca', filtros.busca.trim());
        }

        if (filtros.status) {
          params.set('status', filtros.status);
        }

        if (filtros.inicio) {

          params.set(
            'inicio',
            new Date(
              `${filtros.inicio}T00:00:00`,
            ).toISOString(),
          );

        }

        if (filtros.fim) {

          const fim = new Date(
            `${filtros.fim}T00:00:00`,
          );

          fim.setDate(fim.getDate() + 1);

          params.set('fim', fim.toISOString());

        }

        const dados = await listarVendas(
          params,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResultado(dados);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          setErro(
            error instanceof Error
              ? error.message
              : 'Erro ao consultar as vendas.',
          );

        }

      } finally {

        if (!controller.signal.aborted) {
          setCarregando(false);
        }

      }

    }

    void carregar();

    return () => controller.abort();

  }, [filtros, pagina, atualizacao]);

  function criarParametrosFiltro() {
    const params = new URLSearchParams();

    if (filtros.busca.trim()) {
      params.set('busca', filtros.busca.trim());
    }

    if (filtros.status) {
      params.set('status', filtros.status);
    }

    if (filtros.inicio) {
      params.set(
        'inicio',
        new Date(`${filtros.inicio}T00:00:00`).toISOString(),
      );
    }

    if (filtros.fim) {
      const fim = new Date(`${filtros.fim}T00:00:00`);
      fim.setDate(fim.getDate() + 1);
      params.set('fim', fim.toISOString());
    }

    return params;
  }

  async function analisarArquivo(
    arquivoSelecionado: File,
    pagamentoPadrao = formaPagamentoPadrao,
  ) {
    setProcessandoPlanilha(true);
    setErroImportacao('');
    setResultadoImportacao(null);

    try {
      const resultadoLeitura = await lerPlanilhaVendas(
        arquivoSelecionado,
        pagamentoPadrao,
      );
      const previaServidor = await analisarImportacaoVendas(
        resultadoLeitura.pacote,
      );

      setPacoteImportacao(resultadoLeitura.pacote);
      setPreviaImportacao({
        ...previaServidor,
        linhasComErro:
          previaServidor.linhasComErro + resultadoLeitura.erros.length,
        erros: [
          ...resultadoLeitura.erros,
          ...previaServidor.erros,
        ],
      });
    } catch (error) {
      setPacoteImportacao(null);
      setPreviaImportacao(null);
      setErroImportacao(
        error instanceof Error
          ? error.message
          : 'Não foi possível analisar a planilha.',
      );
    } finally {
      setProcessandoPlanilha(false);
    }
  }

  async function handleSelecionarPlanilha(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const selecionado = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!selecionado) return;

    setArquivo(selecionado);
    setPacoteImportacao(null);
    setPreviaImportacao(null);
    setResultadoImportacao(null);
    await analisarArquivo(selecionado);
  }

  async function handleImportarPlanilha() {
    if (!pacoteImportacao || !previaImportacao?.linhasValidas) return;

    setProcessandoPlanilha(true);
    setErroImportacao('');

    try {
      const resultado = await importarPlanilhaVendas(
        pacoteImportacao,
      );

      setResultadoImportacao(resultado);
      setAtualizacao((valor) => valor + 1);
    } catch (error) {
      setErroImportacao(
        error instanceof Error
          ? error.message
          : 'Não foi possível importar as vendas.',
      );
    } finally {
      setProcessandoPlanilha(false);
    }
  }

  async function handleExportarPlanilha() {
    setErro('');
    setProcessandoPlanilha(true);

    try {
      const arquivoExcel = await exportarPlanilhaVendas(
        criarParametrosFiltro(),
      );
      const url = URL.createObjectURL(arquivoExcel);
      const link = document.createElement('a');

      link.href = url;
      link.download = `vendas-gj-parfums-${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível exportar a planilha.',
      );
    } finally {
      setProcessandoPlanilha(false);
    }
  }

  return (
    <section className={styles.page}>

      <header className={styles.heading}>

        <div>
          <h2>Histórico de vendas</h2>
          <p>Consulte as vendas registradas.</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.transferButton}
            onClick={() => inputPlanilha.current?.click()}
            disabled={processandoPlanilha}
          >
            <Upload size={17} aria-hidden="true" />
            Importar Excel
          </button>

          <button
            type="button"
            className={styles.transferButton}
            onClick={() => void handleExportarPlanilha()}
            disabled={processandoPlanilha}
          >
            <Download size={17} aria-hidden="true" />
            Exportar Excel
          </button>

          <Link
            to="/admin/vendas"
            className={styles.primaryButton}
          >
            Nova venda
          </Link>
        </div>

      </header>

      <input
        ref={inputPlanilha}
        className={styles.fileInput}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(event) => void handleSelecionarPlanilha(event)}
      />

      {(arquivo || previaImportacao || resultadoImportacao) && (
        <section className={styles.transferPanel} aria-label="Importação da planilha">
          <div className={styles.transferHeading}>
            <FileSpreadsheet size={22} aria-hidden="true" />
            <div>
              <h3>Importar vendas da planilha</h3>
              <p>
                A aba Vendas será importada por código. Cada linha vira uma
                venda; a data e os valores são preservados e o estoque e o
                caixa recebem os movimentos correspondentes.
              </p>
              <p>
                Linhas sem forma de pagamento serão registradas como{' '}
                {formaPagamentoPadrao.toUpperCase()}.
              </p>
            </div>
          </div>

          {arquivo && (
            <p className={styles.fileName}>
              Arquivo selecionado: <strong>{arquivo.name}</strong>
            </p>
          )}

          <div className={styles.transferControls}>
            <label>
              Pagamento padrão para linhas sem forma informada
              <select
                value={formaPagamentoPadrao}
                onChange={(event) => {
                  const novoPadrao =
                    event.target.value as FormaPagamentoPadraoImportacao;

                  setFormaPagamentoPadrao(novoPadrao);
                  setPacoteImportacao(null);
                  setPreviaImportacao(null);
                  setResultadoImportacao(null);

                  if (arquivo) {
                    void analisarArquivo(arquivo, novoPadrao);
                  }
                }}
              >
                <option value="pix">PIX</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="debito">Débito</option>
                <option value="credito">Crédito</option>
              </select>
            </label>

            {arquivo && !previaImportacao && (
              <button
                type="button"
                className={styles.transferButton}
                onClick={() => void analisarArquivo(arquivo)}
                disabled={processandoPlanilha}
              >
                Analisar arquivo
              </button>
            )}
          </div>

          {processandoPlanilha && (
            <p className={styles.message} role="status">
              Processando planilha...
            </p>
          )}

          {erroImportacao && (
            <p className={styles.error} role="alert">
              {erroImportacao}
            </p>
          )}

          {previaImportacao && (
            <div className={styles.importSummary}>
              <p>
                <strong>{previaImportacao.linhasValidas}</strong> linhas prontas
                para importar · Total: <strong>
                  {formatCurrency(Number(previaImportacao.totalVendas))}
                </strong>
              </p>

              {previaImportacao.linhasComErro > 0 && (
                <p className={styles.error} role="alert">
                  {previaImportacao.linhasComErro} linhas serão ignoradas
                  (incluindo vendas Fiado sem vencimentos). Você ainda pode
                  importar as {previaImportacao.linhasValidas} linhas válidas.
                </p>
              )}

              <ListaErrosImportacao erros={previaImportacao.erros} />

              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => void handleImportarPlanilha()}
                disabled={
                  processandoPlanilha ||
                  previaImportacao.linhasValidas === 0
                }
              >
                Importar {previaImportacao.linhasValidas} linhas válidas
              </button>
            </div>
          )}

          {resultadoImportacao && (
            <div className={styles.importSummary} role="status">
              <p>
                Importadas: <strong>{resultadoImportacao.importadas}</strong> ·
                Já importadas: <strong>{resultadoImportacao.repetidas}</strong> ·
                Com erro: <strong>{resultadoImportacao.linhasComErro}</strong>
              </p>
              <ListaErrosImportacao erros={resultadoImportacao.erros} />
            </div>
          )}
        </section>
      )}

      <form
        className={styles.filters}
        onSubmit={(event) => {

          event.preventDefault();

          if (
            campos.inicio &&
            campos.fim &&
            campos.inicio > campos.fim
          ) {

            setErro('Informe um período válido.');

            return;

          }

          setPagina(1);
          setFiltros({ ...campos });

        }}
      >

        <label>
          Pesquisar

          <input
            placeholder="Cliente ou perfume..."
            maxLength={100}
            value={campos.busca}
            onChange={(event) =>
              setCampos({
                ...campos,
                busca: event.target.value,
              })
            }
          />
        </label>

        <label>
          Situação

          <select
            value={campos.status}
            onChange={(event) =>
              setCampos({
                ...campos,
                status: event.target.value,
              })
            }
          >
            <option value="">Todas</option>
            <option value="registrada">Registradas</option>
            <option value="cancelada">Canceladas</option>
          </select>
        </label>

        <label>
          Data inicial

          <input
            type="date"
            value={campos.inicio}
            onChange={(event) =>
              setCampos({
                ...campos,
                inicio: event.target.value,
              })
            }
          />
        </label>

        <label>
          Data final

          <input
            type="date"
            value={campos.fim}
            onChange={(event) =>
              setCampos({
                ...campos,
                fim: event.target.value,
              })
            }
          />
        </label>

        <div className={styles.actions}>

          <button
            type="button"
            onClick={() => {
              setCampos(filtrosIniciais);
              setFiltros({ ...filtrosIniciais });
              setPagina(1);
            }}
          >
            Limpar
          </button>

          <button
            type="submit"
            className={styles.primaryButton}
          >
            Filtrar
          </button>

        </div>

      </form>

      {erro && (
        <p className={styles.error} role="alert">
          {erro}
        </p>
      )}

      <div className={styles.panel}>

        {carregando ? (

          <p className={styles.message} role="status">
            Carregando vendas...
          </p>

        ) : resultado ? (

          <>

            <div className={styles.message}>
              {resultado.paginacao.total} vendas encontradas
            </div>

            <div className={styles.tableWrapper}>

              <table>

                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Cliente</th>
                    <th>Pagamento</th>
                    <th>Total</th>
                    <th>Situação</th>
                    <th>Responsável</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>

                  {resultado.dados.map((venda) => (

                    <tr key={venda.id}>

                      <td>
                        {new Date(
                          venda.vendidoEm,
                        ).toLocaleString('pt-BR')}
                      </td>

                      <td>
                        {venda.clienteNome || 'Não informado'}
                      </td>

                      <td>
                        {pagamentoLabels[venda.formaPagamento]}
                      </td>

                      <td>
                        <strong>
                          {formatCurrency(Number(venda.total))}
                        </strong>
                      </td>

                      <td>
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
                      </td>

                      <td>{venda.administrador.nome}</td>

                      <td>
                        <Link
                          to={`/admin/vendas/historico/${venda.id}`}
                        >
                          Detalhes
                        </Link>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

            {resultado.dados.length === 0 && (
              <p className={styles.message}>
                Nenhuma venda encontrada.
              </p>
            )}

            <div className={styles.pagination}>

              <span>
                Página {pagina} de{' '}
                {Math.max(
                  1,
                  resultado.paginacao.totalPaginas,
                )}
              </span>

              <div className={styles.actions}>

                <button
                  disabled={pagina <= 1}
                  onClick={() => setPagina(pagina - 1)}
                >
                  Anterior
                </button>

                <button
                  disabled={
                    pagina >= resultado.paginacao.totalPaginas
                  }
                  onClick={() => setPagina(pagina + 1)}
                >
                  Próxima
                </button>

              </div>

            </div>

          </>

        ) : (

          <p className={styles.message}>
            Informações indisponíveis.
          </p>

        )}

      </div>

    </section>
  );
}

function ListaErrosImportacao({
  erros,
}: {
  erros: ErroImportacaoPlanilha[];
}) {
  if (erros.length === 0) return null;

  return (
    <ul className={styles.importErrors}>
      {erros.slice(0, 10).map((erro) => (
        <li key={`${erro.linha}-${erro.codigo ?? ''}-${erro.mensagem}`}>
          Linha {erro.linha}
          {erro.codigo ? ` · Código ${erro.codigo}` : ''}: {erro.mensagem}
        </li>
      ))}
      {erros.length > 10 && (
        <li>Há outros erros; a resposta mostra até 10 detalhes.</li>
      )}
    </ul>
  );
}