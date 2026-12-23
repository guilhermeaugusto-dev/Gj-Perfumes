import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

import { gerarPlanoPrazo } from './vendas-parcelas.service.js';

import type {
  RegistrarVendaInput,
  BuscarProdutosVendaInput,
} from './vendas.schema.js';

const MAX_TENTATIVAS = 3;

/* Campos retornados */

const vendaSelect = {
  id: true,
  chaveOperacao: true,
  clienteNome: true,
  formaPagamento: true,
  status: true,
  totalBruto: true,
  desconto: true,
  total: true,
  vendidoEm: true,
  administradorId: true,

  contaReceber: {
    select: {
      id: true,
      vencimento: true,
      valorEntrada: true,

      _count: {
        select: {
          parcelas: true,
        },
      },

      parcelas: {
        orderBy: {
          numero: 'asc',
        },

        select: {
          numero: true,
          vencimentoOriginal: true,
        },
      },

      recebimentos: {
        where: {
          parcelaId: null,
        },

        select: {
          formaPagamento: true,
        },

        take: 1,
      },
    },
  },

  itens: {
    select: {
      perfumeId: true,
      nomePerfume: true,
      marcaPerfume: true,
      volumeMl: true,
      quantidade: true,
      precoUnitario: true,
      subtotal: true,
    },
  },
} satisfies Prisma.VendaSelect;

type VendaRegistrada = Prisma.VendaGetPayload<{
  select: typeof vendaSelect;
}>;

/* Serializar venda */

function serializarVenda(venda: VendaRegistrada) {
  return {
    ...venda,

    totalBruto: venda.totalBruto.toFixed(2),
    desconto: venda.desconto.toFixed(2),
    total: venda.total.toFixed(2),

    contaReceber: venda.contaReceber
      ? {
          id: venda.contaReceber.id,

          vencimento: venda.contaReceber.vencimento
            .toISOString()
            .slice(0, 10),

          valorEntrada:
            venda.contaReceber.valorEntrada.toFixed(2),

          quantidadeParcelas:
            venda.contaReceber._count.parcelas,
        }
      : null,

    itens: venda.itens.map((item) => ({
      ...item,
      precoUnitario: item.precoUnitario.toFixed(2),
      subtotal: item.subtotal.toFixed(2),
    })),
  };
}

/* Comparar parcelamento */

function mesmoPlanoPrazo(
  venda: VendaRegistrada,
  dados: RegistrarVendaInput,
): boolean {
  const conta = venda.contaReceber;

  if (dados.formaPagamento !== 'fiado') {
    return conta === null;
  }

  if (!conta) {
    return false;
  }

  const mesmoPlano =
    conta.vencimento.toISOString().slice(0, 10) ===
      dados.vencimento &&

    conta.valorEntrada.eq(
      dados.valorEntrada.toFixed(2),
    ) &&

    conta._count.parcelas ===
      (dados.quantidadeParcelas ?? 1) &&

    conta.recebimentos[0]?.formaPagamento ===
      dados.formaPagamentoEntrada;

  if (!mesmoPlano) {
    return false;
  }

  const plano = gerarPlanoPrazo(venda.total, dados);

  if (!plano) {
    return false;
  }

  if (conta.parcelas.length !== plano.parcelas.length) {
    return false;
  }

  return conta.parcelas.every((parcela, indice) => {
    const esperada = plano.parcelas[indice];

    if (!esperada || parcela.numero !== esperada.numero) {
      return false;
    }

    /* Compatibilidade com vendas antigas */

    if (!parcela.vencimentoOriginal) {
      return dados.vencimentosParcelas === undefined;
    }

    return (
      parcela.vencimentoOriginal
        .toISOString()
        .slice(0, 10) ===

      esperada.vencimento
        .toISOString()
        .slice(0, 10)
    );
  });
}

/* Verificar duplicação */

function mesmaVenda(
  venda: VendaRegistrada,
  dados: RegistrarVendaInput,
  administradorId: string,
): boolean {
  return (
    venda.administradorId === administradorId &&
    venda.formaPagamento === dados.formaPagamento &&
    venda.clienteNome === (dados.clienteNome || null) &&

    venda.desconto.eq(dados.desconto.toFixed(2)) &&
    venda.itens.length === dados.itens.length &&

    dados.itens.every((item) =>
      venda.itens.some((salvo) =>
        salvo.perfumeId === item.perfumeId &&
        salvo.quantidade === item.quantidade &&
        salvo.precoUnitario.eq(
          item.precoEsperado.toFixed(2),
        ),
      ),
    ) &&

    mesmoPlanoPrazo(venda, dados)
  );
}

/* Registrar venda */

export async function registrarVenda(
  dados: RegistrarVendaInput,
  administradorId: string,
) {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await prisma.$transaction(
        async (tx) => {

          /* Evitar duplicação */

          const existente = await tx.venda.findUnique({
            where: {
              chaveOperacao: dados.chaveOperacao,
            },
            select: vendaSelect,
          });

          if (existente) {
            if (!mesmaVenda(existente, dados, administradorId)) {
              throw new AppError(
                'Esta chave de operação já foi utilizada.',
                409,
              );
            }

            return {
              venda: serializarVenda(existente),
              repetida: true,
            };
          }

          /* Buscar perfumes */

          const perfumes = await tx.perfume.findMany({
            where: {
              id: {
                in: dados.itens.map(
                  (item) => item.perfumeId,
                ),
              },
              arquivadoEm: null,
            },

            select: {
              id: true,
              nome: true,
              marca: true,
              volumeMl: true,
              preco: true,
              custoUnitario: true,
              quantidade: true,
              controlaEstoque: true,
            },
          });

          const mapaPerfumes = new Map(
            perfumes.map((perfume) => [
              perfume.id,
              perfume,
            ]),
          );

          /* Validar produtos */

          const itens = dados.itens.map((item) => {
            const perfume = mapaPerfumes.get(item.perfumeId);

            if (!perfume) {
              throw new AppError(
                'Um dos perfumes não está disponível.',
                404,
              );
            }

            if (!perfume.controlaEstoque) {
              throw new AppError(
                `${perfume.nome} não possui controle de estoque ativo.`,
                409,
              );
            }

            if (perfume.quantidade < item.quantidade) {
              throw new AppError(
                `Estoque insuficiente para ${perfume.nome}.`,
                409,
              );
            }

            if (
              !perfume.preco.eq(
                item.precoEsperado.toFixed(2),
              )
            ) {
              throw new AppError(
                `O preço de ${perfume.nome} foi alterado.`,
                409,
              );
            }

            return {
              perfume,
              quantidade: item.quantidade,
              subtotal: perfume.preco.mul(item.quantidade),
            };
          });

          /* Calcular valores */

          const totalBruto = itens.reduce(
            (total, item) => total.plus(item.subtotal),
            new Prisma.Decimal(0),
          );

          const desconto = new Prisma.Decimal(
            dados.desconto.toFixed(2),
          );

          if (desconto.gt(totalBruto)) {
            throw new AppError(
              'O desconto não pode ser maior que o total.',
              400,
            );
          }

          const total = totalBruto.minus(desconto);

          /* Gerar parcelamento */

          const plano = gerarPlanoPrazo(total, dados);

          /* Registrar venda */

          const venda = await tx.venda.create({
            data: {
              chaveOperacao: dados.chaveOperacao,
              clienteNome: dados.clienteNome || null,
              formaPagamento: dados.formaPagamento,
              totalBruto,
              desconto,
              total,

              ...(plano
                ? {
                    contaReceber: {
                      create: {
                        valorOriginal: total,
                        valorEntrada: plano.entrada,
                        valorRecebido: plano.entrada,

                        status: plano.entrada.gt(0)
                          ? ('parcial' as const)
                          : ('pendente' as const),

                        vencimento:
                          plano.primeiroVencimento,

                        proximoVencimento:
                          plano.primeiroVencimento,

                        parcelas: {
                          create: plano.parcelas,
                        },
                      },
                    },
                  }
                : {}),

              administrador: {
                connect: {
                  id: administradorId,
                },
              },

              itens: {
                create: itens.map((item) => ({
                  perfume: {
                    connect: {
                      id: item.perfume.id,
                    },
                  },

                  nomePerfume: item.perfume.nome,
                  marcaPerfume: item.perfume.marca,
                  volumeMl: item.perfume.volumeMl,
                  quantidade: item.quantidade,
                  precoUnitario: item.perfume.preco,
                  custoUnitario: item.perfume.custoUnitario,
                  subtotal: item.subtotal,
                })),
              },
            },

            select: vendaSelect,
          });

          /* Atualizar estoque */

          const itensOrdenados = [...itens].sort(
            (a, b) =>
              a.perfume.id.localeCompare(b.perfume.id),
          );

          for (const item of itensOrdenados) {
            const resultado = await tx.perfume.updateMany({
              where: {
                id: item.perfume.id,
                arquivadoEm: null,
                controlaEstoque: true,
                quantidade: item.perfume.quantidade,
              },

              data: {
                quantidade: {
                  decrement: item.quantidade,
                },
              },
            });

            if (resultado.count !== 1) {
              throw new AppError(
                'O estoque foi alterado. Atualize os dados.',
                409,
              );
            }

            await tx.movimentacaoEstoque.create({
              data: {
                tipo: 'venda',

                quantidadeAnterior:
                  item.perfume.quantidade,

                quantidadePosterior:
                  item.perfume.quantidade - item.quantidade,

                perfumeId: item.perfume.id,
                administradorId,
                operacaoId: venda.id,
              },
            });
          }

          /* Pagamento à vista */

          if (
            venda.total.gt(0) &&
            venda.formaPagamento !== 'fiado'
          ) {
            await tx.movimentacaoCaixa.create({
              data: {
                tipo: 'entrada_venda',
                descricao: 'Recebimento de venda',
                valor: venda.total,
                formaPagamento: venda.formaPagamento,
                vendaId: venda.id,
                administradorId,
              },
            });
          }

          /* Entrada de venda a prazo */

          if (plano && plano.entrada.gt(0)) {
            const formaPagamento =
              dados.formaPagamentoEntrada;

            if (!formaPagamento || !venda.contaReceber) {
              throw new AppError(
                'Dados da entrada inválidos.',
                400,
              );
            }

            const recebimento =
              await tx.recebimentoConta.create({
                data: {
                  chaveOperacao: dados.chaveOperacao,
                  valor: plano.entrada,
                  formaPagamento,
                  contaId: venda.contaReceber.id,
                  administradorId,
                },

                select: {
                  id: true,
                },
              });

            await tx.movimentacaoCaixa.create({
              data: {
                tipo: 'recebimento_fiado',
                descricao: 'Entrada de venda a prazo',
                valor: plano.entrada,
                formaPagamento,
                recebimentoId: recebimento.id,
                administradorId,
              },
            });
          }

          return {
            venda: serializarVenda(venda),
            repetida: false,
          };
        },

        {
          isolationLevel: 'Serializable',
        },
      );

    } catch (error) {
      const conflito =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (
          error.code === 'P2034' ||
          error.code === 'P2002'
        );

      if (!conflito) {
        throw error;
      }

      if (tentativa >= MAX_TENTATIVAS) {
        throw new AppError(
          'Não foi possível concluir a operação. Tente novamente com a mesma chave.',
          409,
        );
      }
    }
  }
}

/* Buscar produtos para venda */

export async function buscarProdutosVenda(
  filtros: BuscarProdutosVendaInput,
) {
  const where: Prisma.PerfumeWhereInput = {
    arquivadoEm: null,
    controlaEstoque: true,

    quantidade: {
      gt: 0,
    },
  };

  if (filtros.busca) {
    const termo = filtros.busca.replace(
      /[\\%_]/g,
      '\\$&',
    );

    where.OR = [
      {
        nome: {
          contains: termo,
          mode: 'insensitive',
        },
      },

      {
        marca: {
          contains: termo,
          mode: 'insensitive',
        },
      },

      {
        codigo: {
          contains: termo,
          mode: 'insensitive',
        },
      },
    ];
  }

  const perfumes = await prisma.perfume.findMany({
    where,

    take: 13,

    orderBy: [
      { nome: 'asc' },
      { id: 'asc' },
    ],

    select: {
      id: true,
      codigo: true,
      nome: true,
      marca: true,
      volumeMl: true,
      preco: true,
      quantidade: true,
    },
  });

  return {
    dados: perfumes.slice(0, 12).map((perfume) => ({
      ...perfume,
      preco: Number(perfume.preco),
    })),

    temMais: perfumes.length > 12,
  };
}