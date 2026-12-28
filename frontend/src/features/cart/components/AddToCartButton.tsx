import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';

import type { Perfume } from '../../catalog/types/perfume';
import { useCart } from '../context/CartContext';

import styles from './AddToCartButton.module.css';

export default function AddToCartButton({
  perfume,
  compact = false,
}: {
  perfume: Perfume;
  compact?: boolean;
}) {
  const { addItem, items } = useCart();
  const [adicionado, setAdicionado] = useState(false);
  const itemNoCarrinho = items.find(
    (item) => item.perfume.id === perfume.id,
  );
  const estoqueAtingido =
    perfume.quantidade > 0 &&
    (itemNoCarrinho?.quantidade ?? 0) >= perfume.quantidade;

  function handleAdd() {
    addItem(perfume);
    setAdicionado(true);
  }

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={`${styles.button} ${compact ? styles.compact : ''}`}
        onClick={handleAdd}
        disabled={estoqueAtingido}
      >
        <ShoppingCart size={19} />
        {estoqueAtingido
          ? 'Estoque máximo no carrinho'
          : adicionado
            ? 'Adicionar mais um'
            : 'Adicionar ao carrinho'}
      </button>
      {adicionado && (
        <span className={styles.confirmation} role="status">
          Adicionado ao carrinho.
        </span>
      )}
    </div>
  );
}
