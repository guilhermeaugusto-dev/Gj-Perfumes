import sharp from 'sharp';

import { randomUUID } from 'node:crypto';
import { mkdir, writeFile,unlink} from 'node:fs/promises';
import path from 'node:path';

export const DIRETORIO_IMAGENS = path.resolve(
  process.cwd(),
  'uploads',
  'perfumes',
);
import { prisma } from '../../database/prisma.js';

export class ImagemInvalidaError extends Error {}


export async function salvarImagem(
  buffer: Buffer,
): Promise<string> {

  let imagemProcessada: Buffer;

  try {

    const imagem = sharp(buffer, {
      limitInputPixels: 20_000_000,
      failOn: 'warning',
    });

    const metadata = await imagem.metadata();

    const formatosPermitidos = [
      'jpeg',
      'png',
      'webp',
    ];

    if (
      !metadata.format ||
      !formatosPermitidos.includes(metadata.format) ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new ImagemInvalidaError(
        'Formato de fotografia inválido.',
      );
    }

    imagemProcessada = await imagem
      .rotate()
      .resize({
        width: 1200,
        height: 1200,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: 80,
      })
      .toBuffer();

  } catch {

    throw new ImagemInvalidaError(
      'Fotografia inválida ou resolução excedida.',
    );

  }

  await mkdir(DIRETORIO_IMAGENS, {
    recursive: true,
  });

  const nomeArquivo = `${randomUUID()}.webp`;

  const caminhoArquivo = path.join(
    DIRETORIO_IMAGENS,
    nomeArquivo,
  );

  await writeFile(
    caminhoArquivo,
    imagemProcessada,
    { flag: 'wx' },
  );

  return `/api/imagens/perfumes/${nomeArquivo}`;
}
export async function removerImagemSemReferencia(
  imagemUrl: string | null | undefined,
): Promise<void> {

  if (!imagemUrl) return;

  const formato =
    /^\/api\/imagens\/perfumes\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp)$/;

  const resultado = formato.exec(imagemUrl);

  const nomeArquivo = resultado?.[1];

  if (!nomeArquivo) return;

  try {

    const perfume = await prisma.perfume.findFirst({

      where: {
        OR: [
          { imagemUrl },
          { imagensUrl: { has: imagemUrl } },
        ],
      },

      select: {
        id: true,
      },

    });

    // Não excluir se outro perfume utilizar a imagem

    if (perfume) return;

    const caminhoArquivo = path.join(
      DIRETORIO_IMAGENS,
      nomeArquivo,
    );

    await unlink(caminhoArquivo);

  } catch (error) {

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return;
    }

    console.error(
      'Não foi possível remover a fotografia antiga.',
      error,
    );

  }
}