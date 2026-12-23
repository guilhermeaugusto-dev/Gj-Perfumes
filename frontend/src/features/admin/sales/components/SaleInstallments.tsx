import type { useSaleForm } from '../hooks/useSaleForm';

import type {
  FormaPagamentoEntrada,
} from '../services/salesApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './SaleInstallments.module.css';

interface SaleInstallmentsProps {
  venda: ReturnType<typeof useSaleForm>;
}

export default function SaleInstallments({
  venda,
}: SaleInstallmentsProps) {
  if (!venda.vendaPrazo) {
    return null;
  }

  return (
    <fieldset
      className={styles.installments}
      disabled={venda.bloqueado}
    >
      <legend>Pagamento a prazo</legend>

      <div className={styles.fields}>
        <label>
          Valor da entrada (R$)

          <input
            type="number"
            min={0}
            step={0.01}
            value={venda.entrada}
            onChange={(event) =>
              venda.setEntrada(event.target.value)
            }
          />
        </label>

        {Number(venda.entrada) > 0 && (
          <label>
            Pagamento da entrada

            <select
              value={venda.formaPagamentoEntrada}
              onChange={(event) =>
                venda.setFormaPagamentoEntrada(
                  event.target.value as FormaPagamentoEntrada,
                )
              }
            >
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="debito">Cartão de débito</option>
              <option value="credito">Cartão de crédito</option>
            </select>
          </label>
        )}

        <label>
          Quantidade de parcelas

          <select
            value={venda.quantidadeParcelas}
            onChange={(event) =>
              venda.setQuantidadeParcelas(
                Number(event.target.value),
              )
            }
          >
            {Array.from({ length: 12 }, (_, indice) => (
              <option
                key={indice + 1}
                value={indice + 1}
              >
                {indice + 1}x
              </option>
            ))}
          </select>
        </label>

        <label>
          Primeiro vencimento *

          <input
            type="date"
            required
            value={venda.vencimento}
            onChange={(event) =>
              venda.setVencimento(event.target.value)
            }
          />
        </label>
      </div>

      <div className={styles.balance}>
        <span>Saldo a receber</span>

        <strong>
          {formatCurrency(venda.saldoDevedor)}
        </strong>
      </div>

      {/* Parcelas */}

      {venda.parcelas.length > 0 && venda.vencimento && (
        <div className={styles.preview}>

          <div className={styles.previewHeader}>
            <h4>Vencimento das parcelas</h4>

            {venda.quantidadeParcelas > 1 && (
              <button
                type="button"
                className={styles.resetButton}
                onClick={venda.restaurarVencimentos}
              >
                Restaurar datas
              </button>
            )}
          </div>

          {venda.parcelas.map((parcela) => (
            <div
              className={styles.parcel}
              key={parcela.numero}
            >
              <span>{parcela.numero}ª parcela</span>

              {parcela.numero === 1 ? (
                <span className={styles.firstDate}>
                  {parcela.vencimento
                    .split('-')
                    .reverse()
                    .join('/')}
                </span>
              ) : (
                <input
                  type="date"
                  required
                  aria-label={`Vencimento da parcela ${parcela.numero}`}
                  value={parcela.vencimento}
                  onChange={(event) =>
                    venda.alterarVencimentoParcela(
                      parcela.numero,
                      event.target.value,
                    )
                  }
                />
              )}

              <strong>
                {formatCurrency(parcela.valor)}
              </strong>
            </div>
          ))}

          {!venda.datasValidas && (
            <p className={styles.error} role="alert">
              Os vencimentos devem estar em ordem crescente.
            </p>
          )}

        </div>
      )}

    </fieldset>
  );
}