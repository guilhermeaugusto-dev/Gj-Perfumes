import { useEffect, useState } from 'react';

import { Search, Plus } from 'lucide-react';

import {
  buscarProdutosVenda,
  type ProdutoVenda,
} from '../services/salesApi';

import {
  formatCurrency,
} from '../../../../utils/formatCurrency';

import styles from './SalesProductSearch.module.css';

interface Props {
  onAdicionar: (produto: ProdutoVenda) => void;
  disabled: boolean;
  versao: number;
}

export default function SalesProductSearch({
  onAdicionar,
  disabled,
  versao,
}: Props) {

  const [busca, setBusca] = useState('');

  const [produtos, setProdutos] =
    useState<ProdutoVenda[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [temMais, setTemMais] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {

    const controller = new AbortController();

    setCarregando(true);
    setErro('');

    const timeout = window.setTimeout(async () => {

      try {

        const resultado = await buscarProdutosVenda(
          busca,
          controller.signal,
        );

        if (!controller.signal.aborted) {

          setProdutos(resultado.dados);
          setTemMais(resultado.temMais);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          setErro(
            error instanceof Error
              ? error.message
              : 'Erro ao buscar produtos.',
          );

          setProdutos([]);

        }

      } finally {

        if (!controller.signal.aborted) {
          setCarregando(false);
        }

      }

    }, busca ? 250 : 0);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };

  }, [busca, versao]);

  return (
    <section className={styles.panel}>

      <h3>Selecionar perfumes</h3>

      <div className={styles.search}>

        <Search size={19} />

        <input
          type="search"
          placeholder="Nome, marca ou código..."
          aria-label="Pesquisar produtos"
          maxLength={100}
          value={busca}
          disabled={disabled}
          onChange={(event) =>
            setBusca(event.target.value)
          }
        />

      </div>

      {carregando ? (

        <p role="status">Carregando perfumes...</p>

      ) : erro ? (

        <p role="alert">{erro}</p>

      ) : produtos.length === 0 ? (

        <p>Nenhum produto disponível.</p>

      ) : (

        <div className={styles.list}>

          {produtos.map((produto) => (

            <article
              className={styles.product}
              key={produto.id}
            >

              <div className={styles.info}>

                <strong>{produto.nome}</strong>

                <span>
                  {produto.marca} · {produto.volumeMl} ml
                </span>

                {produto.codigo && (
                  <small>{produto.codigo}</small>
                )}

                <strong>
                  {formatCurrency(produto.preco)}
                </strong>

                <small>
                  {produto.quantidade} disponíveis
                </small>

              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => onAdicionar(produto)}
                aria-label={`Adicionar ${produto.nome}`}
              >
                <Plus size={19} />
              </button>

            </article>

          ))}

          {temMais && (
            <small>
              Refine a pesquisa para encontrar outros perfumes.
            </small>
          )}

        </div>

      )}

    </section>
  );
}