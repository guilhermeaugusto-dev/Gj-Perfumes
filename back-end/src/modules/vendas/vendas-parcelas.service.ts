import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

import type { RegistrarVendaInput } from './vendas.schema.js';

/* Calcular vencimento automático */

function calcularVencimento(data: Date, indice: number) {
  if (indice === 0) {
    return new Date(data);
  }

  const vencimento = new Date(data);

  vencimento.setUTCDate(1);
  vencimento.setUTCMonth(data.getUTCMonth() + indice + 1, 0);

  vencimento.setUTCDate(
    Math.min(data.getUTCDate(), vencimento.getUTCDate()),
  );

  return vencimento;
}

/* Gerar parcelamento */

export function gerarPlanoPrazo(
  total: Prisma.Decimal,
  dados: RegistrarVendaInput,
) {
  if (dados.formaPagamento !== 'fiado') {
    return null;
  }

  const entrada = new Prisma.Decimal(
    dados.valorEntrada.toFixed(2),
  );

  const quantidade = dados.quantidadeParcelas ?? 1;

  if (!dados.clienteNome || !dados.vencimento) {
    throw new AppError(
      'Informe o cliente e o vencimento.',
      400,
    );
  }

  if (entrada.gte(total)) {
    throw new AppError(
      'A entrada deve ser menor que o total da venda.',
      400,
    );
  }

  const primeiroVencimento = new Date(
    `${dados.vencimento}T00:00:00.000Z`,
  );

  /* Calcular valores em centavos */

  const saldoCentavos = total.minus(entrada).mul(100);

  if (saldoCentavos.lt(quantidade)) {
    throw new AppError(
      'Valor insuficiente para dividir em parcelas.',
      400,
    );
  }

  const base = saldoCentavos.dividedToIntegerBy(quantidade);
  const resto = saldoCentavos.mod(quantidade).toNumber();

  /* Gerar parcelas */

  const parcelas = Array.from(
    { length: quantidade },
    (_, indice) => {
      const dataPersonalizada =
        dados.vencimentosParcelas?.[indice];

      const vencimento = dataPersonalizada
        ? new Date(`${dataPersonalizada}T00:00:00.000Z`)
        : calcularVencimento(primeiroVencimento, indice);

      return {
        numero: indice + 1,

        valorOriginal: base
          .plus(indice < resto ? 1 : 0)
          .div(100),

        vencimento,
        vencimentoOriginal: vencimento,
      };
    },
  );

  return {
    entrada,
    primeiroVencimento,
    parcelas,
  };
}