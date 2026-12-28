import {
  Unzip,
  UnzipInflate,
  UnzipPassThrough,
} from 'fflate';

import type {
  ErroImportacaoPlanilha,
  FormaPagamentoPadraoImportacao,
} from './salesHistoryApi';

export interface LinhaPlanilhaVenda {
  numeroLinha: number;
  codigo: string;
  clienteNome: string | null;
  vendidoEm: string;
  quantidade: number;
  precoUnitario: number;
  total: number;
  custoUnitario: number | null;
  formaPagamento: Exclude<FormaPagamentoPadraoImportacao, ''>;
}

export interface PacotePlanilhaVendas {
  arquivoHash: string;
  linhas: LinhaPlanilhaVenda[];
}

type Celula = string | number | null;
type LinhaExcel = Map<number, Celula> & { numero: number };

const aliasesColunas = {
  data: ['data', 'data da venda', 'data venda'],
  codigo: ['codigo', 'codigo perfume', 'cod'],
  cliente: ['cliente', 'nome cliente'],
  quantidade: ['quantidade', 'qtd', 'qtde', 'qte'],
  precoUnitario: [
    'preco unitario',
    'preco unit',
    'preco venda',
    'valor unitario',
  ],
  total: ['total vend', 'total vendido', 'valor total'],
  custoUnitario: ['custo unitario', 'custo unit'],
  formaPagamento: ['pagamento', 'forma pagamento', 'forma de pg'],
};

const MAX_COMPRESSED_SIZE = 10 * 1024 * 1024;
const MAX_UNCOMPRESSED_SIZE = 20 * 1024 * 1024;
const MAX_ENTRIES = 100;

function normalizarCabecalho(valor: unknown): string {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function ehXmlPlanilha(nome: string): boolean {
  return (
    nome === 'xl/workbook.xml' ||
    nome === 'xl/_rels/workbook.xml.rels' ||
    nome === 'xl/sharedStrings.xml' ||
    /^xl\/worksheets\/[^/]+\.xml$/i.test(nome)
  );
}

function extrairXmlPlanilha(arquivo: Uint8Array): Map<string, string> {
  const arquivos = new Map<string, string>();
  const decoder = new TextDecoder();
  let quantidadeEntradas = 0;
  let bytesDescompactados = 0;
  let erroLeitura = '';
  const unzip = new Unzip((entrada) => {
    quantidadeEntradas++;

    if (quantidadeEntradas > MAX_ENTRIES) {
      erroLeitura = 'A planilha contém arquivos demais.';
      entrada.terminate();
      return;
    }

    if (!ehXmlPlanilha(entrada.name)) return;

    if (
      entrada.originalSize !== undefined &&
      entrada.originalSize > MAX_UNCOMPRESSED_SIZE
    ) {
      erroLeitura = 'A planilha descompactada excede o limite permitido.';
      entrada.terminate();
      return;
    }

    const blocos: Uint8Array[] = [];
    let tamanhoArquivo = 0;

    entrada.ondata = (error, bloco, final) => {
      if (error) {
        erroLeitura = 'O arquivo Excel está danificado ou inválido.';
        return;
      }

      tamanhoArquivo += bloco.length;
      bytesDescompactados += bloco.length;

      if (
        tamanhoArquivo > MAX_UNCOMPRESSED_SIZE ||
        bytesDescompactados > MAX_UNCOMPRESSED_SIZE
      ) {
        erroLeitura = 'A planilha descompactada excede o limite permitido.';
        entrada.terminate();
        return;
      }

      blocos.push(bloco);

      if (final) {
        const combinado = new Uint8Array(tamanhoArquivo);
        let deslocamento = 0;

        for (const parte of blocos) {
          combinado.set(parte, deslocamento);
          deslocamento += parte.length;
        }

        arquivos.set(entrada.name.replace(/\\/g, '/'), decoder.decode(combinado));
      }
    };

    entrada.start();
  });

  unzip.register(UnzipInflate);
  unzip.register(UnzipPassThrough);

  try {
    unzip.push(arquivo, true);
  } catch {
    throw new Error('O arquivo Excel está danificado ou inválido.');
  }

  if (erroLeitura) {
    throw new Error(erroLeitura);
  }

  if (!arquivos.has('xl/workbook.xml')) {
    throw new Error('O arquivo não parece ser uma planilha .xlsx válida.');
  }

  return arquivos;
}

function parseXml(xml: string): XMLDocument {
  const documento = new DOMParser().parseFromString(xml, 'application/xml');

  if (documento.querySelector('parsererror')) {
    throw new Error('O arquivo Excel contém XML inválido.');
  }

  return documento;
}

function textosDescendentes(elemento: Element, nome: string): string {
  return [...elemento.getElementsByTagNameNS('*', nome)]
    .map((item) => item.textContent ?? '')
    .join('');
}

function resolverCaminhoAba(alvo: string): string {
  const normalizado = alvo.replace(/\\/g, '/');

  if (normalizado.startsWith('/')) {
    return normalizado.slice(1);
  }

  if (normalizado.startsWith('xl/')) {
    return normalizado;
  }

  return `xl/${normalizado.replace(/^\.?\//, '')}`;
}

function indiceColuna(referencia: string): number | null {
  const letras = referencia.match(/^[A-Z]+/i)?.[0];

  if (!letras) return null;

  let indice = 0;

  for (const letra of letras.toUpperCase()) {
    indice = indice * 26 + letra.charCodeAt(0) - 64;
  }

  return indice - 1;
}

function lerSharedStrings(xml: string | undefined): string[] {
  if (!xml) return [];

  const documento = parseXml(xml);

  return [...documento.getElementsByTagNameNS('*', 'si')]
    .map((item) => textosDescendentes(item, 't'));
}

function lerLinhasAba(xml: string, stringsCompartilhadas: string[]): LinhaExcel[] {
  const documento = parseXml(xml);
  const linhas: LinhaExcel[] = [];

  for (const row of documento.getElementsByTagNameNS('*', 'row')) {
    const linha = new Map<number, Celula>() as LinhaExcel;
    linha.numero = Number(row.getAttribute('r')) || linhas.length + 1;

    for (const cell of row.getElementsByTagNameNS('*', 'c')) {
      const indice = indiceColuna(cell.getAttribute('r') ?? '');

      if (indice === null) continue;

      const tipo = cell.getAttribute('t');
      let valor: Celula = null;

      if (tipo === 'inlineStr') {
        valor = textosDescendentes(cell, 't');
      } else {
        const texto = cell.getElementsByTagNameNS('*', 'v')[0]?.textContent ?? '';

        if (tipo === 's') {
          valor = stringsCompartilhadas[Number(texto)] ?? '';
        } else if (tipo === 'b') {
          valor = texto === '1' ? '1' : '0';
        } else if (texto !== '') {
          const numero = Number(texto);
          valor = Number.isFinite(numero) && tipo !== 'str'
            ? numero
            : texto;
        }
      }

      linha.set(indice, valor);
    }

    linhas.push(linha);
  }

  return linhas;
}

function selecionarAbaVendas(arquivos: Map<string, string>): string {
  const workbookXml = arquivos.get('xl/workbook.xml');
  const relacoesXml = arquivos.get('xl/_rels/workbook.xml.rels');

  if (!workbookXml || !relacoesXml) {
    throw new Error('A planilha não contém metadados válidos.');
  }

  const workbook = parseXml(workbookXml);
  const relacoes = parseXml(relacoesXml);
  const sheet = [...workbook.getElementsByTagNameNS('*', 'sheet')]
    .find((item) =>
      normalizarCabecalho(item.getAttribute('name')) === 'vendas',
    );

  if (!sheet) {
    throw new Error('A planilha precisa conter uma aba chamada Vendas.');
  }

  const relacaoId =
    sheet.getAttribute('r:id') ??
    sheet.getAttributeNS(
      'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
      'id',
    );
  const relacao = [...relacoes.getElementsByTagNameNS('*', 'Relationship')]
    .find((item) => item.getAttribute('Id') === relacaoId);
  const alvo = relacao?.getAttribute('Target');

  if (!alvo) {
    throw new Error('Não foi possível localizar a aba Vendas.');
  }

  const caminho = resolverCaminhoAba(alvo);
  const xmlAba = arquivos.get(caminho);

  if (!xmlAba) {
    throw new Error('O conteúdo da aba Vendas não pôde ser lido.');
  }

  return xmlAba;
}

function lerValorMonetario(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor * 100) / 100;
  }

  if (typeof valor !== 'string') return null;

  let texto = valor.trim().replace(/[^\d,.-]/g, '');

  if (!texto) return null;
  if (texto.includes(',')) {
    texto = texto.replace(/\./g, '').replace(',', '.');
  }

  const numero = Number(texto);

  return Number.isFinite(numero)
    ? Math.round(numero * 100) / 100
    : null;
}

function lerData(valor: unknown): string | null {
  if (typeof valor === 'number' && valor > 0) {
    const data = new Date(Date.UTC(1899, 11, 30) + Math.floor(valor) * 86400000);
    return data.toISOString().slice(0, 10);
  }

  if (typeof valor !== 'string') return null;

  const texto = valor.trim();
  const brasileira = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (brasileira) {
    const dia = Number(brasileira[1]);
    const mes = Number(brasileira[2]);
    const ano = Number(brasileira[3]);
    const data = new Date(Date.UTC(ano, mes - 1, dia));

    if (
      data.getUTCFullYear() !== ano ||
      data.getUTCMonth() !== mes - 1 ||
      data.getUTCDate() !== dia
    ) {
      return null;
    }

    return `${ano.toString().padStart(4, '0')}-${mes.toString().padStart(2, '0')}-${dia.toString().padStart(2, '0')}`;
  }

  const data = new Date(texto);

  return Number.isNaN(data.getTime())
    ? null
    : data.toISOString().slice(0, 10);
}

function lerFormaPagamento(
  valor: unknown,
): Exclude<FormaPagamentoPadraoImportacao, ''> | null {
  const forma = normalizarCabecalho(valor);

  if (forma === 'pix') return 'pix';
  if (['dinheiro', 'especie'].includes(forma)) return 'dinheiro';
  if (['debito', 'cartao debito', 'cartao de debito'].includes(forma)) {
    return 'debito';
  }
  if (
    ['credito', 'cartao credito', 'cartao de credito', 'credito 1x']
      .includes(forma)
  ) {
    return 'credito';
  }

  return null;
}

function enderecoColunas(linhas: LinhaExcel[]): {
  indices: Record<keyof typeof aliasesColunas, number | undefined>;
  faltantes: string[];
} {
  const cabecalho = linhas[0];
  const mapa = new Map<string, number>();

  for (const [indice, valor] of cabecalho ?? []) {
    const nome = normalizarCabecalho(valor);
    if (nome) mapa.set(nome, indice);
  }

  const indices = Object.fromEntries(
    Object.entries(aliasesColunas).map(([nome, aliases]) => [
      nome,
      aliases
        .map((alias) => mapa.get(normalizarCabecalho(alias)))
        .find((indice) => indice !== undefined),
    ]),
  ) as Record<keyof typeof aliasesColunas, number | undefined>;

  const obrigatorias: (keyof typeof aliasesColunas)[] = [
    'data',
    'codigo',
    'quantidade',
    'precoUnitario',
  ];

  return {
    indices,
    faltantes: obrigatorias.filter((nome) => indices[nome] === undefined),
  };
}

function valorLinha(
  linha: LinhaExcel,
  coluna: number | undefined,
): Celula {
  return coluna === undefined ? null : linha.get(coluna) ?? null;
}

export async function lerPlanilhaVendas(
  file: File,
  formaPagamentoPadrao: FormaPagamentoPadraoImportacao,
): Promise<{
  pacote: PacotePlanilhaVendas;
  erros: ErroImportacaoPlanilha[];
}> {
  if (file.size > MAX_COMPRESSED_SIZE) {
    throw new Error('A planilha deve ter até 10 MB.');
  }

  const arquivo = new Uint8Array(await file.arrayBuffer());
  const arquivos = extrairXmlPlanilha(arquivo);
  const xmlVendas = selecionarAbaVendas(arquivos);
  const linhasExcel = lerLinhasAba(
    xmlVendas,
    lerSharedStrings(arquivos.get('xl/sharedStrings.xml')),
  );

  if (linhasExcel.length > 5001) {
    throw new Error('A aba Vendas pode conter no máximo 5.000 linhas.');
  }

  const { indices, faltantes } = enderecoColunas(linhasExcel);

  if (faltantes.length) {
    throw new Error(
      `Cabeçalhos obrigatórios ausentes na aba Vendas: ${faltantes.join(', ')}.`,
    );
  }

  const hashBuffer = await crypto.subtle.digest('SHA-256', arquivo);
  const arquivoHash = [...new Uint8Array(hashBuffer)]
    .map((valor) => valor.toString(16).padStart(2, '0'))
    .join('');
  const importaveis: LinhaPlanilhaVenda[] = [];
  const erros: ErroImportacaoPlanilha[] = [];

  for (const linha of linhasExcel) {
    if (linha.numero === 1) continue;

    if (!linha || linha.size === 0) continue;

    const obter = (nome: keyof typeof aliasesColunas) =>
      valorLinha(linha, indices[nome]);
    const codigo = String(obter('codigo') ?? '').trim();
    const adicionarErro = (mensagem: string) => {
      erros.push({
        linha: linha.numero,
        ...(codigo ? { codigo } : {}),
        mensagem,
      });
    };

    if (
      [...linha.values()].every(
        (valor) => valor === null || valor === '',
      )
    ) {
      continue;
    }

    const data = lerData(obter('data'));
    const quantidade = Number(obter('quantidade'));
    const precoUnitario = lerValorMonetario(obter('precoUnitario'));
    const custoBruto = obter('custoUnitario');
    const custoUnitario = custoBruto === null || custoBruto === ''
      ? null
      : lerValorMonetario(custoBruto);
    const pagamentoInformado = obter('formaPagamento');
    const textoPagamento = normalizarCabecalho(pagamentoInformado);
    const formaReconhecida = lerFormaPagamento(pagamentoInformado);
    const pagamentoStatusSemMetodo = [
      'pago',
      'paga',
      'recebido',
      'recebida',
      'quitado',
      'quitada',
    ].includes(textoPagamento);
    const formaPagamento = formaReconhecida ??
      (
        !textoPagamento || pagamentoStatusSemMetodo
          ? formaPagamentoPadrao || 'pix'
          : null
      );

    if (!codigo) {
      adicionarErro('Informe o código do perfume.');
      continue;
    }

    if (codigo.length > 30) {
      adicionarErro('O código do perfume deve ter até 30 caracteres.');
      continue;
    }

    if (!data) {
      adicionarErro('Data inválida; use o formato DD/MM/AAAA.');
      continue;
    }

    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10000) {
      adicionarErro('Quantidade inválida.');
      continue;
    }

    if (precoUnitario === null || precoUnitario <= 0) {
      adicionarErro('Preço unitário inválido.');
      continue;
    }

    if (
      custoBruto !== null &&
      custoBruto !== '' &&
      (custoUnitario === null || custoUnitario < 0)
    ) {
      adicionarErro('Custo unitário inválido.');
      continue;
    }

    if (!formaPagamento) {
      adicionarErro(
        textoPagamento === 'fiado' ||
        ['nao pago', 'pendente', 'em aberto'].includes(textoPagamento)
          ? 'Vendas fiadas precisam de dados de vencimento que não estão nesta planilha.'
          : 'Forma de pagamento ausente ou não reconhecida; selecione uma forma padrão.',
      );
      continue;
    }

    const totalBruto = Math.round(precoUnitario * quantidade * 100) / 100;
    const totalCell = obter('total');
    const total = totalCell === null || totalCell === ''
      ? totalBruto
      : lerValorMonetario(totalCell);

    if (total === null || total < 0 || total > totalBruto) {
      adicionarErro('Total vendido inválido ou maior que o total bruto.');
      continue;
    }

    const cliente = String(obter('cliente') ?? '').trim();

    if (cliente.length > 150) {
      adicionarErro('O nome do cliente deve ter até 150 caracteres.');
      continue;
    }

    importaveis.push({
      numeroLinha: linha.numero,
      codigo,
      clienteNome: cliente || null,
      vendidoEm: data,
      quantidade,
      precoUnitario,
      total,
      custoUnitario,
      formaPagamento,
    });
  }

  return {
    pacote: {
      arquivoHash,
      linhas: importaveis,
    },
    erros,
  };
}
