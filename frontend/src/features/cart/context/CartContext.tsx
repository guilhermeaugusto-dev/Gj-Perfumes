import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import type { Perfume } from '../../catalog/types/perfume';

const STORAGE_KEY = 'oude-parfums:cart';
const MAX_QUANTITY = 99;

export interface CartItem {
  perfume: Perfume;
  quantidade: number;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  addItem: (perfume: Perfume) => void;
  setQuantity: (perfumeId: string, quantidade: number) => void;
  removeItem: (perfumeId: string) => void;
  clearCart: () => void;
  updatePerfume: (perfume: Perfume) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function isPerfume(value: unknown): value is Perfume {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const perfume = value as Record<string, unknown>;

  return (
    typeof perfume.id === 'string' &&
    typeof perfume.nome === 'string' &&
    typeof perfume.marca === 'string' &&
    typeof perfume.descricao === 'string' &&
    (
      perfume.categoria === 'masculino' ||
      perfume.categoria === 'feminino'
    ) &&
    typeof perfume.volumeMl === 'number' &&
    typeof perfume.preco === 'number' &&
    (
      perfume.precoPromocional === null ||
      typeof perfume.precoPromocional === 'number'
    ) &&
    typeof perfume.quantidade === 'number' &&
    (
      Array.isArray(perfume.condicoesDesconto) &&
      perfume.condicoesDesconto.every(
        (condicao) =>
          condicao === 'pix' ||
          condicao === 'credito_1x' ||
          condicao === 'dinheiro',
      )
    ) &&
    (
      perfume.imagemUrl === undefined ||
      typeof perfume.imagemUrl === 'string'
    ) &&
    (
      perfume.imagensUrl === undefined ||
      (
        Array.isArray(perfume.imagensUrl) &&
        perfume.imagensUrl.every(
          (imagem) => typeof imagem === 'string',
        )
      )
    ) &&
    typeof perfume.destaque === 'boolean' &&
    typeof perfume.promocaoDestaque === 'boolean'
  );
}

function lerCarrinhoSalvo(): CartItem[] {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);

    if (!salvo) {
      return [];
    }

    const dados: unknown = JSON.parse(salvo);

    if (!Array.isArray(dados)) {
      return [];
    }

    return dados.flatMap((item): CartItem[] => {
      if (typeof item !== 'object' || item === null) {
        return [];
      }

      const carrinhoItem = item as Record<string, unknown>;

      const perfume = carrinhoItem.perfume;
      const perfumeComCondicoes =
        typeof perfume === 'object' &&
        perfume !== null &&
        !('condicoesDesconto' in perfume)
          ? {
              ...perfume,
              condicoesDesconto: [],
            }
          : perfume;

      const quantidadeValida =
        Number.isSafeInteger(carrinhoItem.quantidade) &&
        Number(carrinhoItem.quantidade) > 0 &&
        Number(carrinhoItem.quantidade) <= MAX_QUANTITY;

      if (!isPerfume(perfumeComCondicoes) || !quantidadeValida) {
        return [];
      }

      return [
        {
          perfume: perfumeComCondicoes,
          quantidade: Number(carrinhoItem.quantidade),
        },
      ];
    });
  } catch (error) {
    console.error('Não foi possível carregar o carrinho salvo.', error);
    return [];
  }
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>(lerCarrinhoSalvo);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Não foi possível salvar o carrinho.', error);
    }
  }, [items]);

  const addItem = useCallback((perfume: Perfume) => {
    setItems((atuais) => {
      const itemExistente = atuais.find(
        (item) => item.perfume.id === perfume.id,
      );

      const limite = perfume.quantidade > 0
        ? Math.min(perfume.quantidade, MAX_QUANTITY)
        : MAX_QUANTITY;

      if (itemExistente) {
        return atuais.map((item) =>
          item.perfume.id === perfume.id
            ? {
                perfume,
                quantidade: Math.min(item.quantidade + 1, limite),
              }
            : item,
        );
      }

      return [
        ...atuais,
        {
          perfume,
          quantidade: 1,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((
    perfumeId: string,
    quantidade: number,
  ) => {
    if (!Number.isFinite(quantidade) || quantidade < 1) {
      return;
    }

    setItems((atuais) =>
      atuais.map((item) => {
        if (item.perfume.id !== perfumeId) {
          return item;
        }

        const limite = item.perfume.quantidade > 0
          ? Math.min(item.perfume.quantidade, MAX_QUANTITY)
          : MAX_QUANTITY;

        return {
          ...item,
          quantidade: Math.min(
            Math.max(1, Math.floor(quantidade)),
            limite,
          ),
        };
      }),
    );
  }, []);

  const removeItem = useCallback((perfumeId: string) => {
    setItems((atuais) =>
      atuais.filter((item) => item.perfume.id !== perfumeId),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const updatePerfume = useCallback((perfume: Perfume) => {
    setItems((atuais) =>
      atuais.map((item) =>
        item.perfume.id === perfume.id
          ? { ...item, perfume }
          : item,
      ),
    );
  }, []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce(
      (total, item) => total + item.quantidade,
      0,
    ),
    addItem,
    setQuantity,
    removeItem,
    clearCart,
    updatePerfume,
  }), [
    items,
    addItem,
    setQuantity,
    removeItem,
    clearCart,
    updatePerfume,
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart deve ser usado dentro de CartProvider.');
  }

  return context;
}
