import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';

import type { ListarContasInput } from './recebimentos.schema.js';

/* Seleção da conta */

const contaSelect = {
  id: true,
  vendaId: true,
  valorOriginal: true,
  valorEntrada: true,
  valorRecebido: true,
  vencimento: true,
  proximoVencimento: true,
  status: true,
  criadoEm: true,

  _count: {
    select: { parcelas: true },
  },

  venda: {
    select: {
      clienteNome: true,
      vendidoEm: true,
    },
  },
} satisfies Prisma.ContaReceberSelect;

/* Seleção das parcelas */

const parcelaSelect = {
  id: true,
  numero: true,
  valorOriginal: true,
  valorRecebido: true,
  vencimento: true,
  status: true,
} satisfies Prisma.ParcelaContaReceberSelect;

type Conta = Prisma.ContaReceberGetPayload<{
  select: typeof contaSelect;
}>;

type Parcela = Prisma.ParcelaContaReceberGetPayload<{
  select: typeof parcelaSelect;
}>;

/* Data atual no Brasil */

function hojeBrasil() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const { year, month, day } = Object.fromEntries(
    partes.map(({ type, value }) => [type, value]),
  );

  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}

/* Serializar conta */

function serializarConta(conta: Conta, hoje: Date) {
  const aberta =
    conta.status === 'pendente' ||
    conta.status === 'parcial';

  const saldo = conta.status === 'cancelada'
    ? new Prisma.Decimal(0)
    : conta.valorOriginal.minus(conta.valorRecebido);

  const { _count, ...dados } = conta;

  return {
    ...dados,

    valorOriginal: conta.valorOriginal.toFixed(2),
    valorEntrada: conta.valorEntrada.toFixed(2),
    valorRecebido: conta.valorRecebido.toFixed(2),
    saldoDevedor: saldo.toFixed(2),

    quantidadeParcelas: _count.parcelas,

    vencimento: conta.vencimento.toISOString().slice(0, 10),

    proximoVencimento:
      conta.proximoVencimento?.toISOString().slice(0, 10) ?? null,

    vencida:
      aberta &&
      conta.proximoVencimento !== null &&
      conta.proximoVencimento < hoje,
  };
}

/* Serializar parcela */

function serializarParcela(parcela: Parcela, hoje: Date) {
  const aberta =
    parcela.status === 'pendente' ||
    parcela.status === 'parcial';

  const saldo = parcela.status === 'cancelada'
    ? new Prisma.Decimal(0)
    : parcela.valorOriginal.minus(parcela.valorRecebido);

  return {
    ...parcela,

    valorOriginal: parcela.valorOriginal.toFixed(2),
    valorRecebido: parcela.valorRecebido.toFixed(2),
    saldoDevedor: saldo.toFixed(2),

    vencimento: parcela.vencimento.toISOString().slice(0, 10),

    vencida: aberta && parcela.vencimento < hoje,
  };
}

/* Listar contas a receber */

export async function listarContas(filtros: ListarContasInput) {
  const { busca, status, pagina, limite } = filtros;
  const hoje = hojeBrasil();

  const termo = busca?.replace(/[\\%_]/g, '\\$&');

  const base: Prisma.ContaReceberWhereInput = termo
    ? {
        venda: {
          clienteNome: {
            contains: termo,
            mode: 'insensitive',
          },
        },
      }
    : {};

  const abertas: Prisma.ContaReceberWhereInput = {
    ...base,
    status: {
      in: ['pendente', 'parcial'],
    },
  };

  const where: Prisma.ContaReceberWhereInput = { ...base };

  if (status === 'abertas') {
    Object.assign(where, abertas);

  } else if (status === 'vencidas') {
    Object.assign(where, abertas, {
      proximoVencimento: { lt: hoje },
    });

  } else if (status !== 'todas') {
    where.status = status;
  }

  const [contas, total, resumo, vencidas] =
    await prisma.$transaction([

      prisma.contaReceber.findMany({
        where,
        skip: (pagina - 1) * limite,
        take: limite,

        orderBy: [
          {
            proximoVencimento: {
              sort: 'asc',
              nulls: 'last',
            },
          },
          { vencimento: 'asc' },
          { id: 'asc' },
        ],

        select: contaSelect,
      }),

      prisma.contaReceber.count({ where }),

      /* Resumo financeiro */

      prisma.contaReceber.aggregate({
        where: {
          ...base,
          status: { not: 'cancelada' },
        },

        _sum: {
          valorOriginal: true,
          valorRecebido: true,
        },
      }),

      /* Somente parcelas vencidas */

      prisma.parcelaContaReceber.aggregate({
        where: {
          status: {
            in: ['pendente', 'parcial'],
          },

          vencimento: { lt: hoje },

          conta: {
            is: abertas,
          },
        },

        _sum: {
          valorOriginal: true,
          valorRecebido: true,
        },
      }),

    ], {
      isolationLevel: 'RepeatableRead',
    });

  const original =
    resumo._sum.valorOriginal ?? new Prisma.Decimal(0);

  const recebido =
    resumo._sum.valorRecebido ?? new Prisma.Decimal(0);

  const valorVencido =
    vencidas._sum.valorOriginal ?? new Prisma.Decimal(0);

  const recebidoVencido =
    vencidas._sum.valorRecebido ?? new Prisma.Decimal(0);

  return {
    resumo: {
      totalRecebido: recebido.toFixed(2),

      totalPendente: original
        .minus(recebido)
        .toFixed(2),

      totalVencido: valorVencido
        .minus(recebidoVencido)
        .toFixed(2),
    },

    dados: contas.map((conta) =>
      serializarConta(conta, hoje),
    ),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },
  };
}

/* Consultar conta individual */

export async function buscarContaPorId(
  id: string,
  pagina: number,
  limite: number,
) {
  const [conta, recebimentos, total] =
    await prisma.$transaction([

      /* Conta e parcelas */

      prisma.contaReceber.findUnique({
        where: { id },

        select: {
          ...contaSelect,

          parcelas: {
            orderBy: { numero: 'asc' },
            select: parcelaSelect,
          },
        },
      }),

      /* Histórico de recebimentos */

      prisma.recebimentoConta.findMany({
        where: { contaId: id },

        skip: (pagina - 1) * limite,
        take: limite,

        orderBy: [
          { criadoEm: 'desc' },
          { id: 'desc' },
        ],

        select: {
          id: true,
          valor: true,
          formaPagamento: true,
          criadoEm: true,
          parcelaId: true,

          parcela: {
            select: { numero: true },
          },

          administrador: {
            select: { nome: true },
          },
        },
      }),

      prisma.recebimentoConta.count({
        where: { contaId: id },
      }),

    ], {
      isolationLevel: 'RepeatableRead',
    });

  if (!conta) {
    return null;
  }

  const hoje = hojeBrasil();
  const { parcelas, ...dadosConta } = conta;

  return {
    conta: serializarConta(dadosConta, hoje),

    parcelas: parcelas.map((parcela) =>
      serializarParcela(parcela, hoje),
    ),

    recebimentos: {
      dados: recebimentos.map((item) => ({
        ...item,
        valor: item.valor.toFixed(2),
      })),

      paginacao: {
        pagina,
        limite,
        total,
        totalPaginas: Math.ceil(total / limite),
      },
    },
  };
}