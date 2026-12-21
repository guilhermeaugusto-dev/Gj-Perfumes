import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';

import type {
  PerfumeAdministrativo,
} from '../../services/adminPerfumesApi';

import {
  formatCurrency,
} from '../../../../../utils/formatCurrency';

import styles from './PerfumeForm.module.css';

interface Props {
  perfume?: PerfumeAdministrativo | undefined;
  disabled: boolean;
}

export default function PerfumeFields({
  perfume,
  disabled,
}: Props) {

  const [preco, setPreco] = useState(
    String(perfume?.preco ?? ''),
  );

  const [custo, setCusto] = useState(
    String(perfume?.custoUnitario ?? ''),
  );

  const precoNumerico = Number(preco);
  const custoNumerico = Number(custo);

  const mostrarDiferenca =
    preco !== '' &&
    custo !== '' &&
    Number.isFinite(precoNumerico) &&
    Number.isFinite(custoNumerico) &&
    precoNumerico >= 0 &&
    custoNumerico >= 0;

  const diferenca =
    (
      Math.round(precoNumerico * 100) -
      Math.round(custoNumerico * 100)
    ) / 100;

  return (
    <article className={styles.panel}>

      <div className={styles.panelHeader}>
        <h3>Informações do perfume</h3>
      </div>

      <div className={styles.fields}>

        <div className={styles.field}>
          <label htmlFor="nome">Nome do perfume *</label>

          <input
            id="nome"
            name="nome"
            defaultValue={perfume?.nome ?? ''}
            maxLength={150}
            disabled={disabled}
            required
          />
        </div>

        <div className={styles.fieldsRow}>

          <div className={styles.field}>
            <label htmlFor="marca">Marca *</label>

            <input
              id="marca"
              name="marca"
              defaultValue={perfume?.marca ?? ''}
              maxLength={100}
              disabled={disabled}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="codigo">Código</label>

            <input
              id="codigo"
              name="codigo"
              placeholder="GJ-001"
              defaultValue={perfume?.codigo ?? ''}
              maxLength={30}
              disabled={disabled}
            />
          </div>

        </div>

        <div className={styles.fieldsRow}>

          <div className={styles.field}>
            <label htmlFor="categoria">Categoria *</label>

            <select
              id="categoria"
              name="categoria"
              defaultValue={perfume?.categoria ?? ''}
              disabled={disabled}
              required
            >
              <option value="">Selecione</option>
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="volumeMl">Volume (ml) *</label>

            <input
              id="volumeMl"
              name="volumeMl"
              type="number"
              min={1}
              max={10000}
              step={1}
              defaultValue={perfume?.volumeMl ?? ''}
              disabled={disabled}
              required
            />
          </div>

        </div>

        <div className={styles.fieldsRow}>

          <div className={styles.field}>
            <label htmlFor="custoUnitario">
              Custo unitário (R$)
            </label>

            <input
              id="custoUnitario"
              name="custoUnitario"
              type="number"
              min={0}
              max={99999999.99}
              step={0.01}
              value={custo}
              onChange={(event) =>
                setCusto(event.target.value)
              }
              disabled={disabled}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="preco">
              Preço de venda (R$) *
            </label>

            <input
              id="preco"
              name="preco"
              type="number"
              min={0}
              max={99999999.99}
              step={0.01}
              value={preco}
              onChange={(event) =>
                setPreco(event.target.value)
              }
              disabled={disabled}
              required
            />
          </div>

        </div>

        {mostrarDiferenca && (
          <div className={styles.stockNotice}>
            <Info size={18} />

            <span>
              Diferença bruta por unidade:{' '}
              <strong>
                {formatCurrency(diferenca)}
              </strong>
            </span>
          </div>
        )}

        <div className={styles.field}>

          <label htmlFor="quantidade">
            {perfume
              ? 'Estoque atual'
              : 'Quantidade inicial *'}
          </label>

          {perfume ? (

            <input
              id="quantidade"
              type="number"
              value={perfume.quantidade}
              className={styles.readOnly}
              readOnly
            />

          ) : (

            <input
              id="quantidade"
              name="quantidade"
              type="number"
              min={0}
              max={1000000}
              step={1}
              defaultValue={0}
              disabled={disabled}
              required
            />

          )}

        </div>

        {perfume && (
          <div className={styles.stockNotice}>
            <Info size={18} />

            <span>
              Para alterar a quantidade, acesse{' '}
              <Link to="/admin/estoque">
                Controle de estoque
              </Link>.
            </span>
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor="descricao">Descrição</label>

          <textarea
            id="descricao"
            name="descricao"
            rows={4}
            maxLength={5000}
            defaultValue={perfume?.descricao ?? ''}
            disabled={disabled}
          />
        </div>

      </div>

    </article>
  );
}