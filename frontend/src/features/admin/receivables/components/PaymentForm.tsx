import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  registrarRecebimento,
  RecebimentoApiError,
} from '../services/receivablesApi';

import type {
  ParcelaContaReceber,
  FormaPagamentoRecebimento,
  RegistrarRecebimentoInput,
} from '../services/receivablesApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from '../pages/Receivables.module.css';

interface Props {
  contaId: string;
  parcela: ParcelaContaReceber;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PaymentForm({
  contaId,
  parcela,
  onClose,
  onSuccess,
}: Props) {
  const [valor, setValor] = useState(parcela.saldoDevedor);

  const [pagamento, setPagamento] =
    useState<FormaPagamentoRecebimento>('pix');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const [pendente, setPendente] =
    useState<RegistrarRecebimentoInput | null>(null);

  const salvandoRef = useRef(false);

  const bloqueado = salvando || pendente !== null;
  const saldo = Number(parcela.saldoDevedor);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (salvandoRef.current) return;

    setErro('');

    const recebido = Number(valor);

    if (
      !pendente &&
      (
        !Number.isFinite(recebido) ||
        recebido <= 0 ||
        recebido > saldo ||
        recebido > 99999999.99 ||
        Math.abs(recebido * 100 - Math.round(recebido * 100)) >= 0.0001
      )
    ) {
      setErro('Informe um valor válido para o pagamento.');
      return;
    }

    const tentativaAnterior = pendente !== null;

    salvandoRef.current = true;
    setSalvando(true);

    let sucesso = false;

    try {
      const dados: RegistrarRecebimentoInput = pendente ?? {
        chaveOperacao: crypto.randomUUID(),
        parcelaId: parcela.id,
        valor: recebido,
        formaPagamento: pagamento,
      };

      setPendente(dados);

      await registrarRecebimento(contaId, dados);

      setPendente(null);
      sucesso = true;

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar o pagamento.',
      );

      if (
        !tentativaAnterior &&
        error instanceof RecebimentoApiError &&
        [400, 401, 403, 404, 409].includes(error.status)
      ) {
        setPendente(null);
      }

    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }

    if (sucesso) {
      onSuccess();
    }
  }

  return (
    <form
      className={styles.paymentForm}
      onSubmit={handleSubmit}
      aria-busy={salvando}
    >
      <h3>Receber {parcela.numero}ª parcela</h3>

      <p>Saldo atual: {formatCurrency(saldo)}</p>

      {erro && (
        <p className={styles.red} role="alert">
          {erro}
        </p>
      )}

      <div className={styles.filters}>
        <label>
          Valor recebido (R$)

          <input
            type="number"
            required
            min={0.01}
            max={Math.min(saldo, 99999999.99)}
            step={0.01}
            value={valor}
            disabled={bloqueado}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>

        <label>
          Forma de pagamento

          <select
            value={pagamento}
            disabled={bloqueado}
            onChange={(e) =>
              setPagamento(
                e.target.value as FormaPagamentoRecebimento,
              )
            }
          >
            <option value="pix">Pix</option>
            <option value="dinheiro">Dinheiro</option>
            <option value="debito">Débito</option>
            <option value="credito">Crédito</option>
          </select>
        </label>
      </div>

      {pendente && !salvando && (
        <p className={styles.red}>
          Confirmação pendente. Tente novamente sem sair da página.
        </p>
      )}

      <div className={styles.paymentActions}>
        <button
          type="button"
          className={styles.button}
          disabled={bloqueado}
          onClick={onClose}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className={styles.primaryButton}
          disabled={salvando}
        >
          {salvando
            ? 'Registrando...'
            : pendente
              ? 'Tentar novamente'
              : 'Confirmar pagamento'}
        </button>
      </div>
    </form>
  );
}