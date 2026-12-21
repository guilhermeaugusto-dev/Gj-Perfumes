import type {
  CriarPerfumeInput,
} from '../../services/adminPerfumesApi';

function validarValor(
  texto: string,
  campo: string,
): number {

  const valor = Number(texto);

  if (
    !texto ||
    !Number.isFinite(valor) ||
    valor < 0 ||
    valor > 99999999.99 ||
    Math.abs(valor * 100 - Math.round(valor * 100)) > 0.0001
  ) {
    throw new Error(`Informe ${campo} válido.`);
  }

  return valor;
}

export function lerDadosPerfume(
  formData: FormData,
  isEditing: boolean,
): CriarPerfumeInput {

  const texto = (campo: string) =>
    String(formData.get(campo) ?? '').trim();

  const nome = texto('nome');
  const marca = texto('marca');
  const descricao = texto('descricao');
  const categoria = texto('categoria');
  const codigo = texto('codigo').toUpperCase();
  const volumeMl = Number(texto('volumeMl'));

  const preco = validarValor(
    texto('preco'),
    'um preço',
  );

  const custoInformado = texto('custoUnitario');

  const custoUnitario = custoInformado
    ? validarValor(custoInformado, 'um custo')
    : null;

  const quantidadeInformada = texto('quantidade');
  const quantidade = isEditing
    ? 0
    : Number(quantidadeInformada);

  if (
    !nome ||
    nome.length > 150 ||
    !marca ||
    marca.length > 100
  ) {
    throw new Error('Informe um nome e uma marca válidos.');
  }

  if (descricao.length > 5000) {
    throw new Error('Descrição muito longa.');
  }

  if (
    codigo &&
    (
      codigo.length > 30 ||
      !/^[A-Z0-9][A-Z0-9_-]*$/.test(codigo)
    )
  ) {
    throw new Error('Informe um código válido.');
  }

  if (
    categoria !== 'masculino' &&
    categoria !== 'feminino'
  ) {
    throw new Error('Selecione uma categoria válida.');
  }

  if (
    !Number.isSafeInteger(volumeMl) ||
    volumeMl <= 0 ||
    volumeMl > 10000
  ) {
    throw new Error('Informe um volume válido.');
  }

  if (
    !isEditing &&
    (
      !quantidadeInformada ||
      !Number.isSafeInteger(quantidade) ||
      quantidade < 0 ||
      quantidade > 1000000
    )
  ) {
    throw new Error('Informe uma quantidade válida.');
  }

  return {
    codigo: codigo || null,
    nome,
    marca,
    descricao,
    categoria,
    volumeMl,
    custoUnitario,
    preco,
    quantidade,
  };
}