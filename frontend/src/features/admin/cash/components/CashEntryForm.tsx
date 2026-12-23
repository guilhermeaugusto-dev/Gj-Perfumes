import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  criarMovimentacao,
  MovimentacaoApiError,
  type CriarMovimentacaoInput,
} from '../services/cashApi';

import styles from '../pages/AdminCash.module.css';

interface Props {
  onSuccess: () => void;
}

export default function CashEntryForm({ onSuccess }: Props) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  const [pendente, setPendente] =
    useState<CriarMovimentacaoInput | null>(null);

  const enviando = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (enviando.current) return;

    const form = event.currentTarget;
    const campos = new FormData(form);

    const dados: CriarMovimentacaoInput = pendente ?? {
      chaveOperacao: crypto.randomUUID(),

      tipo: String(campos.get('tipo')) as
        CriarMovimentacaoInput['tipo'],

      descricao: String(campos.get('descricao')).trim(),
      valor: String(campos.get('valor')).trim(),

      formaPagamento: String(campos.get('formaPagamento')) as
        CriarMovimentacaoInput['formaPagamento'],
    };

    setErro('');
    setMensagem('');

    if (
      dados.descricao.length < 3 ||
      !/^\d{1,8}([.,]\d{1,2})?$/.test(dados.valor) ||
      Number(dados.valor.replace(',', '.')) <= 0
    ) {
      setErro('Informe uma descrição e um valor válido.');
      return;
    }

    enviando.current = true;
    setSalvando(true);
    setPendente(dados);

    try {
      await criarMovimentacao(dados);

      form.reset();

      setPendente(null);
      setMensagem('Movimentação registrada com sucesso.');

      onSuccess();

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Erro ao registrar movimentação.',
      );

      if (
        !pendente &&
        error instanceof MovimentacaoApiError &&
        [400, 401, 403, 409].includes(error.status)
      ) {
        setPendente(null);
      }

    } finally {
      enviando.current = false;
      setSalvando(false);
    }
  }

  return (
    <details className={styles.panel}>

      <summary className={styles.entryHeading}>
        Nova movimentação
      </summary>

      <form
        className={styles.entryForm}
        onSubmit={handleSubmit}
      >
        <fieldset
          className={styles.filters}
          disabled={salvando || pendente !== null}
        >
          <label>
            Tipo
            <select name="tipo" defaultValue="saida_manual">
              <option value="entrada_manual">Entrada</option>
              <option value="saida_manual">Saída</option>
            </select>
          </label>

          <label>
            Descrição
            <input
              name="descricao"
              placeholder="Ex.: Compra de embalagens"
              minLength={3}
              maxLength={250}
              required
            />
          </label>

          <label>
            Valor (R$)
            <input
              name="valor"
              inputMode="decimal"
              placeholder="0,00"
              required
            />
          </label>

          <label>
            Forma de pagamento
            <select name="formaPagamento">
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="debito">Débito</option>
              <option value="credito">Crédito</option>
            </select>
          </label>

        </fieldset>

        {erro && (
          <p role="alert" className={styles.red}>
            {erro}
          </p>
        )}

        {pendente && !salvando && (
          <p role="status">
            Operação pendente. Tente novamente sem alterar os dados.
          </p>
        )}

        {mensagem && (
          <p role="status" className={styles.green}>
            {mensagem}
          </p>
        )}

        <div className={styles.entryActions}>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={salvando}
          >
            {salvando
              ? 'Registrando...'
              : pendente
                ? 'Tentar novamente'
                : 'Registrar movimentação'}
          </button>
        </div>

      </form>

    </details>
  );
}