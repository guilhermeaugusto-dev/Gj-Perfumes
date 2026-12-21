import { useRef, useState } from 'react';

import type { FormEvent } from 'react';

import {
  registrarVenda,
  VendaApiError,
} from '../services/salesApi';

import type {
  ProdutoVenda,
  FormaPagamentoVenda,
  RegistrarVendaInput,
} from '../services/salesApi';

interface ItemSelecionado {
  produto: ProdutoVenda;
  quantidade: number;
}

export function useSaleForm() {

  const [itens, setItens] =
    useState<ItemSelecionado[]>([]);

  const [cliente, setCliente] = useState('');

  const [pagamento, setPagamento] =
    useState<FormaPagamentoVenda>('pix');

  const [desconto, setDesconto] = useState('0');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [versao, setVersao] = useState(0);

  const [pendente, setPendente] =
    useState<RegistrarVendaInput | null>(null);

  const salvandoRef = useRef(false);

  const bloqueado = salvando || pendente !== null;

  /* Calcular valores em centavos */

  const subtotalCentavos = itens.reduce(
    (total, item) =>
      total +
      Math.round(item.produto.preco * 100) *
        item.quantidade,
    0,
  );

  const valorDesconto = Number(desconto);

  const descontoValido =
    Number.isFinite(valorDesconto) &&
    valorDesconto >= 0 &&
    valorDesconto <= 99999999.99 &&
    Math.abs(
      valorDesconto * 100 -
      Math.round(valorDesconto * 100)
    ) < 0.0001;

  const descontoCentavos = descontoValido
    ? Math.round(valorDesconto * 100)
    : 0;

  const total =
    (subtotalCentavos - descontoCentavos) / 100;

  /* Adicionar produto */

  function adicionar(produto: ProdutoVenda) {

    if (bloqueado) return;

    setItens((anteriores) => {

      const existente = anteriores.find(
        (item) => item.produto.id === produto.id,
      );

      if (existente) {

        return anteriores.map((item) =>

          item.produto.id === produto.id
            ? {
                ...item,

                quantidade: Math.min(
                  item.quantidade + 1,
                  item.produto.quantidade,
                  10000,
                ),
              }
            : item,

        );

      }

      if (anteriores.length >= 50) {
        return anteriores;
      }

      return [
        ...anteriores,
        {
          produto,
          quantidade: 1,
        },
      ];

    });

  }

  /* Alterar quantidade */

  function alterarQuantidade(
    id: string,
    quantidade: number,
  ) {

    if (
      bloqueado ||
      !Number.isInteger(quantidade) ||
      quantidade < 1
    ) return;

    setItens((anteriores) =>
      anteriores.map((item) =>

        item.produto.id === id
          ? {
              ...item,
              quantidade: Math.min(
                quantidade,
                item.produto.quantidade,
                10000,
              ),
            }
          : item,

      ),
    );

  }

  /* Remover produto */

  function remover(id: string) {

    if (bloqueado) return;

    setItens((anteriores) =>
      anteriores.filter(
        (item) => item.produto.id !== id,
      ),
    );

  }

  /* Registrar venda */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (salvandoRef.current) return;

    setErro('');
    setMensagem('');

    const tentativaAnterior = pendente !== null;

    if (
      !pendente &&
      (
        itens.length === 0 ||
        !descontoValido ||
        descontoCentavos > subtotalCentavos
      )
    ) {

      setErro('Confira os produtos e o desconto da venda.');

      return;

    }

    salvandoRef.current = true;
    setSalvando(true);

    try {

      const dados: RegistrarVendaInput = pendente ?? {

        chaveOperacao: crypto.randomUUID(),

        clienteNome: cliente.trim() || null,

        formaPagamento: pagamento,

        desconto: descontoCentavos / 100,

        itens: itens.map((item) => ({
          perfumeId: item.produto.id,
          quantidade: item.quantidade,
          precoEsperado: item.produto.preco,
        })),

      };

      setPendente(dados);

      const resultado = await registrarVenda(dados);

      setMensagem(

        resultado.venda.status === 'cancelada'
          ? 'A venda encontrada já foi cancelada.'
          : resultado.message,

      );

      setItens([]);
      setCliente('');
      setDesconto('0');
      setPendente(null);

      setVersao((anterior) => anterior + 1);

    } catch (error) {

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível confirmar a venda.',
      );

      /* Rejeição conhecida na primeira tentativa */

      if (
        !tentativaAnterior &&
        error instanceof VendaApiError &&
        error.status >= 400 &&
        error.status < 500
      ) {

        setPendente(null);
        setVersao((anterior) => anterior + 1);

      }

    } finally {

      salvandoRef.current = false;
      setSalvando(false);

    }

  }

  return {
    itens,
    cliente,
    setCliente,
    pagamento,
    setPagamento,
    desconto,
    setDesconto,
    subtotal: subtotalCentavos / 100,
    total,
    salvando,
    bloqueado,
    pendente,
    erro,
    mensagem,
    versao,
    adicionar,
    alterarQuantidade,
    remover,
    handleSubmit,
  };

}