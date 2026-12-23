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
  FormaPagamentoEntrada,
} from '../services/salesApi';

interface ItemSelecionado {
  produto: ProdutoVenda;
  quantidade: number;
}

/* Validar valor monetário */

function valorMonetarioValido(valor: number) {
  return (
    Number.isFinite(valor) &&
    valor >= 0 &&
    valor <= 99999999.99 &&
    Math.abs(
      valor * 100 - Math.round(valor * 100),
    ) < 0.0001
  );
}

/* Calcular vencimento automático */

function calcularVencimento(
  data: string,
  indice: number,
): string {
  if (!data) return '';

  const vencimento = new Date(
    `${data}T00:00:00.000Z`,
  );

  if (Number.isNaN(vencimento.getTime())) {
    return '';
  }

  const dia = vencimento.getUTCDate();

  vencimento.setUTCDate(1);

  vencimento.setUTCMonth(
    vencimento.getUTCMonth() + indice + 1,
    0,
  );

  vencimento.setUTCDate(
    Math.min(dia, vencimento.getUTCDate()),
  );

  return vencimento.toISOString().slice(0, 10);
}

export function useSaleForm() {
  const [itens, setItens] =
    useState<ItemSelecionado[]>([]);

  const [cliente, setCliente] = useState('');

  const [pagamento, setPagamento] =
    useState<FormaPagamentoVenda>('pix');

  const [vencimento, setVencimento] = useState('');
  const [desconto, setDesconto] = useState('0');
  const [entrada, setEntrada] = useState('0');

  const [formaPagamentoEntrada, setFormaPagamentoEntrada] =
    useState<FormaPagamentoEntrada>('pix');

  const [quantidadeParcelas, setQuantidadeParcelas] =
    useState(1);

  const [datasPersonalizadas, setDatasPersonalizadas] =
    useState<Record<number, string>>({});

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [versao, setVersao] = useState(0);

  const [pendente, setPendente] =
    useState<RegistrarVendaInput | null>(null);

  const salvandoRef = useRef(false);

  const bloqueado = salvando || pendente !== null;
  const vendaPrazo = pagamento === 'fiado';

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
    valorMonetarioValido(valorDesconto);

  const descontoCentavos = descontoValido
    ? Math.round(valorDesconto * 100)
    : 0;

  const totalCentavos =
    subtotalCentavos - descontoCentavos;

  const total = totalCentavos / 100;

  const valorEntrada = Number(entrada);
  const entradaValida =
    valorMonetarioValido(valorEntrada);

  const entradaCentavos =
    vendaPrazo && entradaValida
      ? Math.round(valorEntrada * 100)
      : 0;

  const saldoCentavos =
    totalCentavos - entradaCentavos;

  const saldoDevedor =
    Math.max(0, saldoCentavos) / 100;

  const quantidadeValida =
    Number.isInteger(quantidadeParcelas) &&
    quantidadeParcelas >= 1 &&
    quantidadeParcelas <= 12;

  /* Datas das parcelas */

  const datasParcelas =
    quantidadeValida && vencimento
      ? Array.from(
          { length: quantidadeParcelas },
          (_, indice) =>
            indice === 0
              ? vencimento
              : datasPersonalizadas[indice + 1] ??
                calcularVencimento(vencimento, indice),
        )
      : [];

  const datasValidas =
    datasParcelas.length === quantidadeParcelas &&
    datasParcelas.every(
      (data, indice) =>
        /^\d{4}-\d{2}-\d{2}$/.test(data) &&
        (
          indice === 0 ||
          data > (datasParcelas[indice - 1] ?? '')
        ),
    );

  /* Gerar prévia do parcelamento */

  const parcelas =
    vendaPrazo &&
    descontoValido &&
    entradaValida &&
    quantidadeValida &&
    saldoCentavos >= quantidadeParcelas
      ? Array.from(
          { length: quantidadeParcelas },
          (_, indice) => ({
            numero: indice + 1,

            valor:
              (
                Math.floor(
                  saldoCentavos / quantidadeParcelas,
                ) +

                (indice < saldoCentavos % quantidadeParcelas
                  ? 1
                  : 0)
              ) / 100,

            vencimento: datasParcelas[indice] ?? '',
          }),
        )
      : [];

  /* Alterar primeiro vencimento */

  function atualizarVencimento(data: string) {
    if (bloqueado) return;

    setVencimento(data);
    setDatasPersonalizadas({});
  }

  /* Alterar quantidade de parcelas */

  function atualizarQuantidadeParcelas(
    quantidade: number,
  ) {
    if (
      bloqueado ||
      !Number.isInteger(quantidade) ||
      quantidade < 1 ||
      quantidade > 12
    ) {
      return;
    }

    setQuantidadeParcelas(quantidade);
    setDatasPersonalizadas({});
  }

  /* Alterar vencimento individual */

  function alterarVencimentoParcela(
    numero: number,
    data: string,
  ) {
    if (
      bloqueado ||
      numero < 1 ||
      numero > quantidadeParcelas
    ) {
      return;
    }

    if (numero === 1) {
      atualizarVencimento(data);
      return;
    }

    setDatasPersonalizadas((anteriores) => ({
      ...anteriores,
      [numero]: data,
    }));
  }

  /* Restaurar vencimentos automáticos */

  function restaurarVencimentos() {
    if (bloqueado) return;

    setDatasPersonalizadas({});
  }

  /* Adicionar produto */

  function adicionar(produto: ProdutoVenda) {
    if (bloqueado || produto.quantidade < 1) return;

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
    ) {
      return;
    }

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
        !Number.isSafeInteger(subtotalCentavos) ||
        !descontoValido ||
        descontoCentavos > subtotalCentavos
      )
    ) {
      setErro(
        'Confira os produtos e o desconto da venda.',
      );

      return;
    }

    /* Validar venda a prazo */

    if (!pendente && vendaPrazo) {
      if (!cliente.trim()) {
        setErro('Informe o nome do cliente.');
        return;
      }

      if (!vencimento) {
        setErro('Informe o primeiro vencimento.');
        return;
      }

      if (!entradaValida) {
        setErro('Informe um valor de entrada válido.');
        return;
      }

      if (
        !quantidadeValida ||
        saldoCentavos < quantidadeParcelas
      ) {
        setErro(
          'Confira a entrada e a quantidade de parcelas.',
        );

        return;
      }

      if (!datasValidas) {
        setErro(
          'Informe todos os vencimentos em ordem crescente.',
        );

        return;
      }
    }

    salvandoRef.current = true;
    setSalvando(true);

    try {
      const dados: RegistrarVendaInput = pendente ?? {
        chaveOperacao: crypto.randomUUID(),

        clienteNome: cliente.trim() || null,

        formaPagamento: pagamento,

        ...(vendaPrazo
          ? {
              vencimento,

              vencimentosParcelas: datasParcelas,

              valorEntrada: entradaCentavos / 100,

              quantidadeParcelas,

              ...(entradaCentavos > 0
                ? { formaPagamentoEntrada }
                : {}),
            }
          : {}),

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
          : dados.formaPagamento === 'fiado'
            ? 'Venda a prazo registrada com sucesso.'
            : resultado.message,
      );

      setItens([]);
      setCliente('');
      setVencimento('');
      setDesconto('0');
      setEntrada('0');
      setFormaPagamentoEntrada('pix');
      setQuantidadeParcelas(1);
      setDatasPersonalizadas({});
      setPendente(null);

      setVersao((anterior) => anterior + 1);

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível confirmar a venda.',
      );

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

    vendaPrazo,

    vencimento,
    setVencimento: atualizarVencimento,

    entrada,
    setEntrada,

    formaPagamentoEntrada,
    setFormaPagamentoEntrada,

    quantidadeParcelas,
    setQuantidadeParcelas: atualizarQuantidadeParcelas,

    alterarVencimentoParcela,
    restaurarVencimentos,
    datasValidas,

    desconto,
    setDesconto,

    subtotal: subtotalCentavos / 100,
    total,
    saldoDevedor,
    parcelas,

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