import { strToU8, zipSync } from 'fflate';

export type ValorCelula = string | number | Date | null;

export type DefinicaoAba = {
  nome: string;
  cabecalhos: string[];
  larguras: number[];
  linhas: ValorCelula[][];
};

function escaparXml(valor: string): string {
  return valor
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function nomeColuna(indice: number): string {
  let numero = indice + 1;
  let nome = '';

  while (numero > 0) {
    const resto = (numero - 1) % 26;
    nome = String.fromCharCode(65 + resto) + nome;
    numero = Math.floor((numero - 1) / 26);
  }

  return nome;
}

function serialData(data: Date): number {
  return (data.getTime() - Date.UTC(1899, 11, 30)) / 86400000;
}

function xmlCelula(
  valor: ValorCelula,
  indiceLinha: number,
  indiceColuna: number,
  estilo: number,
): string {
  if (valor === null || valor === undefined || valor === '') {
    return '';
  }

  const referencia = `${nomeColuna(indiceColuna)}${indiceLinha}`;

  if (valor instanceof Date) {
    return `<c r="${referencia}" s="3"><v>${serialData(valor)}</v></c>`;
  }

  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return `<c r="${referencia}"${estilo ? ` s="${estilo}"` : ''}><v>${valor}</v></c>`;
  }

  return `<c r="${referencia}"${estilo ? ` s="${estilo}"` : ''} t="inlineStr"><is><t xml:space="preserve">${escaparXml(String(valor))}</t></is></c>`;
}

function xmlAba(aba: DefinicaoAba): string {
  const linhas = [
    aba.cabecalhos,
    ...aba.linhas,
  ];
  const ultimaColuna = nomeColuna(aba.cabecalhos.length - 1);
  const linhasXml = linhas.map((linha, indiceLinha) => {
    const celulas = linha.map((valor, indiceColuna) => {
      const cabecalho = aba.cabecalhos[indiceColuna] ?? '';
      const estilo = indiceLinha === 0
        ? 1
        : /custo unit|preco unit|total vend|lucro|preco venda|margem unit|valor em estoque|^total$|^valor$|faturamento/i.test(cabecalho)
          ? 2
          : 0;

      return xmlCelula(
        valor,
        indiceLinha + 1,
        indiceColuna,
        estilo,
      );
    }).join('');

    return `<row r="${indiceLinha + 1}">${celulas}</row>`;
  }).join('');

  const colunasXml = aba.larguras.map((largura, indice) =>
    `<col min="${indice + 1}" max="${indice + 1}" width="${largura}" customWidth="1"/>`,
  ).join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${colunasXml}</cols>
<sheetData>${linhasXml}</sheetData>
<autoFilter ref="A1:${ultimaColuna}${linhas.length}"/>
</worksheet>`;
}

export function criarArquivoXlsx(abas: DefinicaoAba[]): Buffer {
  const arquivos: Record<string, Uint8Array> = {};
  const abasXml = abas.map((aba, indice) =>
    `<sheet name="${escaparXml(aba.nome)}" sheetId="${indice + 1}" r:id="rId${indice + 1}"/>`,
  ).join('');
  const relacoesAbas = abas.map((_aba, indice) =>
    `<Relationship Id="rId${indice + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${indice + 1}.xml"/>`,
  ).join('');
  const tiposConteudo = abas.map((_aba, indice) =>
    `<Override PartName="/xl/worksheets/sheet${indice + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join('');

  const escrever = (caminho: string, conteudo: string) => {
    arquivos[caminho] = strToU8(conteudo);
  };

  escrever('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${tiposConteudo}
</Types>`);

  escrever('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);

  escrever('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${abasXml}</sheets></workbook>`);

  escrever('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${relacoesAbas}
<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);

  escrever('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF6B432D"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`);

  abas.forEach((aba, indice) => {
    escrever(
      `xl/worksheets/sheet${indice + 1}.xml`,
      xmlAba(aba),
    );
  });

  return Buffer.from(zipSync(arquivos, { level: 6 }));
}
