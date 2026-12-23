import { Trash2 } from 'lucide-react';

import SalesProductSearch from '../components/SalesProductSearch';
import SaleInstallments from '../components/SaleInstallments';
import { useSaleForm } from '../hooks/useSaleForm';

import type { FormaPagamentoVenda } from '../services/salesApi';

import { formatCurrency } from '../../../../utils/formatCurrency';

import styles from './AdminSales.module.css';

export default function AdminSales() {
  const venda = useSaleForm();

  return (
    <section className={styles.page}>

      <header>
        <h2>Registrar venda</h2>
        <p>Selecione os perfumes vendidos.</p>
      </header>

      {venda.erro && (
        <p className={styles.error} role="alert">
          {venda.erro}
        </p>
      )}

      {venda.mensagem && (
        <p className={styles.success} role="status">
          {venda.mensagem}
        </p>
      )}

      <div className={styles.grid}>

        <SalesProductSearch
          onAdicionar={venda.adicionar}
          disabled={venda.bloqueado}
          versao={venda.versao}
        />

        <form
          className={styles.panel}
          onSubmit={venda.handleSubmit}
          aria-busy={venda.salvando}
        >

          <h3>Itens da venda</h3>

          {venda.itens.length === 0 ? (
            <p className={styles.empty}>
              Nenhum perfume selecionado.
            </p>
          ) : (
            <div className={styles.items}>
              {venda.itens.map((item) => (
                <div
                  className={styles.item}
                  key={item.produto.id}
                >
                  <div className={styles.productInfo}>
                    <strong>{item.produto.nome}</strong>

                    <span>
                      {formatCurrency(item.produto.preco)}
                    </span>
                  </div>

                  <input
                    type="number"
                    aria-label={`Quantidade de ${item.produto.nome}`}
                    min={1}
                    max={Math.min(item.produto.quantidade, 10000)}
                    value={item.quantidade}
                    disabled={venda.bloqueado}
                    onChange={(event) =>
                      venda.alterarQuantidade(
                        item.produto.id,
                        Number(event.target.value),
                      )
                    }
                  />

                  <strong>
                    {formatCurrency(
                      item.produto.preco * item.quantidade,
                    )}
                  </strong>

                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Remover ${item.produto.nome}`}
                    disabled={venda.bloqueado}
                    onClick={() => venda.remover(item.produto.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={styles.fields}>

            {/* Cliente */}

            <label>
              {venda.vendaPrazo
                ? 'Cliente *'
                : 'Cliente (opcional)'}

              <input
                value={venda.cliente}
                maxLength={150}
                required={venda.vendaPrazo}
                disabled={venda.bloqueado}
                onChange={(event) =>
                  venda.setCliente(event.target.value)
                }
              />
            </label>

            {/* Pagamento */}

            <label>
              Forma de pagamento

              <select
                value={venda.pagamento}
                disabled={venda.bloqueado}
                onChange={(event) =>
                  venda.setPagamento(
                    event.target.value as FormaPagamentoVenda,
                  )
                }
              >
                <option value="pix">Pix</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="debito">Cartão de débito</option>
                <option value="credito">Cartão de crédito</option>
                <option value="fiado">Fiado</option>
              </select>
            </label>

            {/* Desconto */}

            <label>
              Desconto (R$)

              <input
                type="number"
                min={0}
                step={0.01}
                max={Math.min(venda.subtotal, 99999999.99)}
                value={venda.desconto}
                disabled={venda.bloqueado}
                onChange={(event) =>
                  venda.setDesconto(event.target.value)
                }
              />
            </label>

          </div>

          {/* Entrada e parcelamento */}

          <SaleInstallments venda={venda} />

          {/* Valores */}

          <div className={styles.totals}>

            <div>
              <span>Subtotal</span>

              <strong>
                {formatCurrency(venda.subtotal)}
              </strong>
            </div>

            <div className={styles.total}>
              <span>Total da venda</span>

              <strong>
                {formatCurrency(venda.total)}
              </strong>
            </div>

          </div>

          {venda.pendente && !venda.salvando && (
            <p className={styles.error}>
              A confirmação está pendente. Reenvie a mesma
              operação sem recarregar a página.
            </p>
          )}

          <button
            type="submit"
            className={styles.saveButton}
            disabled={
              venda.salvando ||
              venda.itens.length === 0
            }
          >
            {venda.salvando
              ? 'Registrando...'
              : venda.pendente
                ? 'Tentar confirmar novamente'
                : venda.vendaPrazo
                  ? 'Registrar venda a prazo'
                  : 'Registrar venda'}
          </button>

        </form>

      </div>

    </section>
  );
}