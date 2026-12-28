import {
  useEffect,
  useState,
} from 'react';

import {
  Link,
} from 'react-router-dom';

import {
  AlertCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';

import {
  buscarPerfumePorId,
} from '../../catalog/services/catalogApi';

import {
  formatCurrency,
} from '../../../utils/formatCurrency';

import {
  formatarCondicoesDesconto,
} from '../../catalog/utils/discountConditions';

import {
  siteConfig,
} from '../../../config/site.config';

import {
  useCart,
} from '../context/CartContext';

import styles from './CartPage.module.css';

export default function CartPage() {
  const {
    items,
    itemCount,
    setQuantity,
    removeItem,
    clearCart,
    updatePerfume,
  } = useCart();

  const [retry, setRetry] = useState(0);
  const [carregando, setCarregando] = useState(items.length > 0);
  const [erro, setErro] = useState('');
  const [indisponiveis, setIndisponiveis] = useState<string[]>([]);

  const idsCarrinho = items
    .map((item) => item.perfume.id)
    .join('|');

  useEffect(() => {
    if (!idsCarrinho) {
      setCarregando(false);
      setErro('');
      setIndisponiveis([]);
      return;
    }

    const controller = new AbortController();
    const ids = idsCarrinho.split('|');

    setCarregando(true);
    setErro('');

    Promise.all(ids.map((id) =>
      buscarPerfumePorId(id, controller.signal)
    ))
      .then((perfumes) => {
        if (controller.signal.aborted) {
          return;
        }

        const idsIndisponiveis: string[] = [];

        for (const [index, perfume] of perfumes.entries()) {
          if (perfume) {
            updatePerfume(perfume);
          } else {
            const id = ids[index];
            if (id) {
              idsIndisponiveis.push(id);
            }
          }
        }

        setIndisponiveis(idsIndisponiveis);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setErro(
            'Não foi possível atualizar os preços e o estoque do carrinho.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controller.abort();
  }, [idsCarrinho, retry, updatePerfume]);

  const subtotal = items.reduce((total, item) => {
    const preco = item.perfume.precoPromocional ??
      item.perfume.preco;
    return total + preco * item.quantidade;
  }, 0);

  const whatsappNumber =
    siteConfig.contact.whatsapp.replace(/\D/g, '');

  const mensagemPedido = [
    'Olá! Gostaria de fazer um pedido:',
    '',
    ...items.map((item) => {
      const { perfume, quantidade } = item;
      const preco = perfume.precoPromocional ?? perfume.preco;
      const observacao = indisponiveis.includes(perfume.id)
        ? ' (indisponível no catálogo; consultar)'
        : perfume.quantidade === 0
          ? ' (sem estoque; consultar encomenda)'
          : '';
      const condicoes = perfume.precoPromocional !== null &&
        perfume.condicoesDesconto.length > 0
        ? ` (desconto válido em ${formatarCondicoesDesconto(
            perfume.condicoesDesconto,
          )})`
        : '';

      return `• ${perfume.nome} — ${quantidade} un. × ${formatCurrency(preco)} = ${formatCurrency(preco * quantidade)}${condicoes}${observacao}`;
    }),
    '',
    `Total estimado: ${formatCurrency(subtotal)}`,
  ].join('\n');

  const whatsappUrl = whatsappNumber && items.length > 0
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(mensagemPedido)}`
    : '';

  const checkoutBloqueado =
    carregando ||
    Boolean(erro) ||
    indisponiveis.length > 0 ||
    items.length === 0 ||
    !whatsappUrl;

  return (
    <section className={styles.page}>
      <div className={styles.container}>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>SEU PEDIDO</p>
            <h1>Carrinho</h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearCart}
            >
              <Trash2 size={17} />
              Limpar carrinho
            </button>
          )}
        </div>

        {erro && (
          <div className={styles.error} role="alert">
            <AlertCircle size={20} />
            <span>{erro}</span>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && (
          <p className={styles.notice} role="status">
            Atualizando preços e disponibilidade...
          </p>
        )}

        {items.length === 0 ? (
          <div className={styles.empty}>
            <ShoppingBag size={44} strokeWidth={1.4} />
            <h2>Seu carrinho está vazio</h2>
            <p>Adicione perfumes do catálogo para montar seu pedido.</p>
            <Link to="/catalogo" className={styles.primaryLink}>
              Ver catálogo
            </Link>
          </div>
        ) : (
          <>
            <div className={styles.items}>
              {items.map(({ perfume, quantidade }) => {
                const preco = perfume.precoPromocional ??
                  perfume.preco;
                const indisponivel = indisponiveis.includes(perfume.id);

                return (
                  <article
                    className={styles.item}
                    key={perfume.id}
                  >
                    {perfume.imagemUrl ? (
                      <img
                        src={perfume.imagemUrl}
                        alt=""
                        className={styles.image}
                      />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <ShoppingBag size={28} />
                      </div>
                    )}

                    <div className={styles.itemInfo}>
                      <Link
                        to={`/perfumes/${encodeURIComponent(perfume.id)}`}
                        className={styles.itemName}
                      >
                        {perfume.nome}
                      </Link>
                      <span className={styles.brand}>
                        {perfume.marca} · {perfume.volumeMl} ml
                      </span>
                      <strong>{formatCurrency(preco)} cada</strong>
                      {perfume.precoPromocional !== null &&
                        perfume.condicoesDesconto.length > 0 && (
                          <span className={styles.itemConditions}>
                            Válido em {formatarCondicoesDesconto(
                              perfume.condicoesDesconto,
                            )}
                          </span>
                        )}
                      {indisponivel ? (
                        <span className={styles.unavailable}>
                          Este perfume não está mais disponível.
                        </span>
                      ) : perfume.quantidade === 0 ? (
                        <span className={styles.unavailable}>
                          Sem estoque; a loja confirmará a encomenda.
                        </span>
                      ) : null}
                    </div>

                    <div className={styles.itemActions}>
                      <div
                        className={styles.quantityControl}
                        role="group"
                        aria-label={`Quantidade de ${perfume.nome}`}
                      >
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${perfume.nome}`}
                          disabled={quantidade <= 1}
                          onClick={() =>
                            setQuantity(perfume.id, quantidade - 1)
                          }
                        >
                          <Minus size={16} />
                        </button>
                        <span>{quantidade}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${perfume.nome}`}
                          disabled={
                            perfume.quantidade > 0 &&
                            quantidade >= perfume.quantidade
                          }
                          onClick={() =>
                            setQuantity(perfume.id, quantidade + 1)
                          }
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <strong className={styles.lineTotal}>
                        {formatCurrency(preco * quantidade)}
                      </strong>
                      <button
                        type="button"
                        className={styles.removeButton}
                        onClick={() => removeItem(perfume.id)}
                        aria-label={`Remover ${perfume.nome} do carrinho`}
                      >
                        <Trash2 size={17} />
                        Remover
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className={styles.summary}>
              <h2>Resumo do pedido</h2>
              <div>
                <span>Itens</span>
                <span>{itemCount}</span>
              </div>
              <div className={styles.total}>
                <strong>Total estimado</strong>
                <strong>{formatCurrency(subtotal)}</strong>
              </div>
              <p>
                A disponibilidade e o valor final serão confirmados pela loja.
              </p>
              {whatsappUrl ? (
                <a
                  href={checkoutBloqueado ? undefined : whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={checkoutBloqueado}
                  className={`${styles.checkoutButton} ${
                    checkoutBloqueado ? styles.checkoutDisabled : ''
                  }`}
                >
                  Finalizar pelo WhatsApp
                </a>
              ) : (
                <p className={styles.unavailable}>
                  WhatsApp não está configurado para finalizar o pedido.
                </p>
              )}
            </aside>
          </>
        )}
      </div>
    </section>
  );
}
