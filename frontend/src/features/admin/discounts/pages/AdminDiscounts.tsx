import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  Tag,
} from 'lucide-react';

import {
  useCatalogPerfumes,
} from '../../../catalog/hooks/useCatalogPerfumes';

import type {
  CondicaoDesconto,
  Perfume,
} from '../../../catalog/types/perfume';

import {
  formatarCondicoesDesconto,
} from '../../../catalog/utils/discountConditions';

import {
  atualizarPerfume,
} from '../../perfumes/services/adminPerfumesApi';

import type {
  AtualizarPerfumeInput,
} from '../../perfumes/services/adminPerfumesApi';

import {
  formatCurrency,
} from '../../../../utils/formatCurrency';

import styles from './AdminDiscounts.module.css';

const CONDICOES: Array<{
  valor: CondicaoDesconto;
  rotulo: string;
}> = [
  { valor: 'pix', rotulo: 'PIX' },
  { valor: 'credito_1x', rotulo: 'Crédito em 1x' },
  { valor: 'dinheiro', rotulo: 'Dinheiro' },
];

export default function AdminDiscounts() {
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [perfumeSelecionado, setPerfumeSelecionado] =
    useState<Perfume | null>(null);
  const [mensagem, setMensagem] = useState('');

  const {
    perfumes,
    paginacao,
    carregando,
    erro,
    recarregar,
  } = useCatalogPerfumes({
    busca: busca.trim() || undefined,
    pagina,
    limite: 12,
  });

  function selecionarBusca(valor: string) {
    setBusca(valor);
    setPagina(1);
  }

  function finalizarEdicao(texto: string) {
    setPerfumeSelecionado(null);
    setMensagem(texto);
    recarregar();
  }

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div className={styles.titleIcon}>
          <Tag size={25} />
        </div>
        <div>
          <h2>Descontos</h2>
          <p>
            Configure o preço promocional e as formas de pagamento de cada perfume.
          </p>
        </div>
      </header>

      {mensagem && (
        <div className={styles.success} role="status">
          {mensagem}
        </div>
      )}

      {perfumeSelecionado && (
        <EditorDesconto
          key={perfumeSelecionado.id}
          perfume={perfumeSelecionado}
          onCancel={() => setPerfumeSelecionado(null)}
          onSaved={finalizarEdicao}
        />
      )}

      <div className={styles.search}>
        <Search size={20} />
        <input
          type="search"
          value={busca}
          onChange={(event) => selecionarBusca(event.target.value)}
          placeholder="Buscar perfume ou marca..."
          aria-label="Buscar perfume para configurar desconto"
        />
      </div>

      {erro && (
        <div className={styles.error} role="alert">
          <AlertCircle size={20} />
          <span>{erro}</span>
          <button type="button" onClick={recarregar}>
            Tentar novamente
          </button>
        </div>
      )}

      {carregando ? (
        <p className={styles.status} role="status">
          Carregando perfumes...
        </p>
      ) : perfumes.length === 0 ? (
        <div className={styles.empty}>
          <p>Nenhum perfume encontrado.</p>
        </div>
      ) : (
        <div className={styles.products}>
          {perfumes.map((perfume) => (
            <article
              className={styles.product}
              key={perfume.id}
            >
              <div className={styles.productInfo}>
                <strong>{perfume.nome}</strong>
                <span>{perfume.marca} · {perfume.volumeMl} ml</span>
                <div className={styles.prices}>
                  <span>Preço: {formatCurrency(perfume.preco)}</span>
                  {perfume.precoPromocional !== null ? (
                    <strong>
                      Promoção: {formatCurrency(perfume.precoPromocional)}
                    </strong>
                  ) : (
                    <span>Sem desconto</span>
                  )}
                </div>
                {perfume.condicoesDesconto.length > 0 && (
                  <span className={styles.conditionsSummary}>
                    Condições: {formatarCondicoesDesconto(
                      perfume.condicoesDesconto,
                    )}
                  </span>
                )}
                {perfume.promocaoDestaque && (
                  <span className={styles.featured}>
                    Em destaque na página inicial
                  </span>
                )}
              </div>
              <button
                type="button"
                className={styles.editButton}
                onClick={() => {
                  setMensagem('');
                  setPerfumeSelecionado(perfume);
                }}
              >
                {perfume.precoPromocional === null
                  ? 'Adicionar desconto'
                  : 'Editar desconto'}
              </button>
            </article>
          ))}
        </div>
      )}

      {paginacao && paginacao.totalPaginas > 1 && (
        <nav className={styles.pagination} aria-label="Paginação de perfumes">
          <button
            type="button"
            disabled={pagina <= 1 || carregando}
            onClick={() => setPagina((current) => current - 1)}
            aria-label="Página anterior"
          >
            <ChevronLeft size={20} />
          </button>
          <span>
            Página {paginacao.pagina} de {paginacao.totalPaginas}
          </span>
          <button
            type="button"
            disabled={
              pagina >= paginacao.totalPaginas ||
              carregando
            }
            onClick={() => setPagina((current) => current + 1)}
            aria-label="Próxima página"
          >
            <ChevronRight size={20} />
          </button>
        </nav>
      )}
    </section>
  );
}

function EditorDesconto({
  perfume,
  onCancel,
  onSaved,
}: {
  perfume: Perfume;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [precoPromocional, setPrecoPromocional] = useState(
    perfume.precoPromocional === null
      ? ''
      : String(perfume.precoPromocional),
  );
  const [condicoes, setCondicoes] = useState<CondicaoDesconto[]>(
    perfume.condicoesDesconto.length > 0
      ? perfume.condicoesDesconto
      : ['pix', 'credito_1x', 'dinheiro'],
  );
  const [destaque, setDestaque] = useState(
    perfume.promocaoDestaque,
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  function alternarCondicao(condicao: CondicaoDesconto) {
    setCondicoes((atuais) =>
      atuais.includes(condicao)
        ? atuais.filter((item) => item !== condicao)
        : [...atuais, condicao],
    );
  }

  function validarPreco(): number {
    const texto = precoPromocional.trim();
    const valor = Number(texto);

    if (
      !texto ||
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor >= perfume.preco ||
      Math.abs(valor * 100 - Math.round(valor * 100)) > 0.0001
    ) {
      throw new Error(
        'Informe um preço promocional válido, menor que o preço atual.',
      );
    }

    return Math.round(valor * 100) / 100;
  }

  async function salvar(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setErro('');

    try {
      const preco = validarPreco();

      if (condicoes.length === 0) {
        throw new Error(
          'Selecione pelo menos uma condição de pagamento.',
        );
      }

      setSalvando(true);

      const dados: AtualizarPerfumeInput = {
        precoPromocional: preco,
        promocaoDestaque: destaque,
        condicoesDesconto: condicoes,
      };

      await atualizarPerfume(perfume.id, dados);
      onSaved(`Desconto de ${perfume.nome} salvo.`);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : 'Não foi possível salvar o desconto.');
    } finally {
      setSalvando(false);
    }
  }

  async function removerDesconto() {
    setErro('');
    setSalvando(true);

    try {
      await atualizarPerfume(perfume.id, {
        precoPromocional: null,
        promocaoDestaque: false,
        condicoesDesconto: [],
      });
      onSaved(`Desconto de ${perfume.nome} removido.`);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : 'Não foi possível remover o desconto.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className={styles.editor} onSubmit={salvar}>
      <div className={styles.editorHeading}>
        <div>
          <span className={styles.editorEyebrow}>CONFIGURAR PROMOÇÃO</span>
          <h3>{perfume.nome}</h3>
          <p>Preço atual: {formatCurrency(perfume.preco)}</p>
        </div>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={onCancel}
          disabled={salvando}
        >
          Fechar
        </button>
      </div>

      {erro && (
        <div className={styles.error} role="alert">
          <AlertCircle size={19} />
          {erro}
        </div>
      )}

      <div className={styles.editorGrid}>
        <div className={styles.field}>
          <label htmlFor="precoPromocional">
            Preço promocional (R$) *
          </label>
          <input
            id="precoPromocional"
            type="number"
            min="0.01"
            max={Math.max(
              0,
              Math.round((perfume.preco - 0.01) * 100) / 100,
            )}
            step="0.01"
            value={precoPromocional}
            onChange={(event) =>
              setPrecoPromocional(event.target.value)
            }
            disabled={salvando}
            required
          />
        </div>

        <fieldset className={styles.conditions}>
          <legend>Desconto válido para</legend>
          {CONDICOES.map((condicao) => (
            <label key={condicao.valor}>
              <input
                type="checkbox"
                checked={condicoes.includes(condicao.valor)}
                onChange={() => alternarCondicao(condicao.valor)}
                disabled={salvando}
              />
              {condicao.rotulo}
            </label>
          ))}
        </fieldset>
      </div>

      <label className={styles.highlightOption}>
        <input
          type="checkbox"
          checked={destaque}
          onChange={(event) => setDestaque(event.target.checked)}
          disabled={salvando}
        />
        <span>
          <strong>Mostrar na seção de promoções da página inicial</strong>
          <small>
            O produto continuará com desconto no catálogo mesmo sem destaque.
          </small>
        </span>
      </label>

      <div className={styles.editorActions}>
        {perfume.precoPromocional !== null && (
          <button
            type="button"
            className={styles.removeDiscount}
            onClick={removerDesconto}
            disabled={salvando}
          >
            Remover desconto
          </button>
        )}
        <button
          type="submit"
          className={styles.saveButton}
          disabled={salvando}
        >
          {salvando ? 'Salvando...' : 'Salvar desconto'}
        </button>
      </div>
    </form>
  );
}
