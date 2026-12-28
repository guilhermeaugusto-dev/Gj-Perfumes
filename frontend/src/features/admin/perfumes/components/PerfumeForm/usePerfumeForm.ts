import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type {
  FormEvent,
  ChangeEvent,
} from 'react';

import {
  useNavigate,
  useLocation,
} from 'react-router-dom';

import {
  criarPerfume,
  atualizarPerfume,
  enviarImagensPerfume,
  atualizarDestaquePerfume,
} from '../../services/adminPerfumesApi';

import type {
  PerfumeAdministrativo,
} from '../../services/adminPerfumesApi';
import { lerDadosPerfume } from './perfumeForm.utils';

export interface ImagemSelecionada {
  arquivo: File;
  previewUrl: string;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

const FORMATOS_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export function usePerfumeForm(
  perfume?: PerfumeAdministrativo,
) {

  const navigate = useNavigate();
  const location = useLocation();

  const isEditing = Boolean(perfume);
  const salvandoRef = useRef(false);
  const imagemPreviewUrls = useRef(new Set<string>());

  const destaqueSalvo = useRef(
    perfume?.destaque ?? false,
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [destaque, setDestaque] = useState(
    perfume?.destaque ?? false,
  );

  const [imagensSalvas, setImagensSalvas] = useState(
    perfume?.imagensUrl ?? (perfume?.imagemUrl ? [perfume.imagemUrl] : []),
  );

  const [imagensSelecionadas, setImagensSelecionadas] =
    useState<ImagemSelecionada[]>([]);

  const [error, setError] = useState(() => {

    const estado = location.state as {
      erroParcial?: unknown;
      erroUpload?: unknown;
    } | null;

    const mensagem =
      estado?.erroParcial ?? estado?.erroUpload;

    return typeof mensagem === 'string'
      ? mensagem
      : '';
  });

  useEffect(() => {
    return () => {
      for (const previewUrl of imagemPreviewUrls.current) {
        URL.revokeObjectURL(previewUrl);
      }
      imagemPreviewUrls.current.clear();
    };
  }, []);

  /* Selecionar fotografia */

  function handleSelecionarImagem(
    event: ChangeEvent<HTMLInputElement>,
  ) {

    const arquivos = Array.from(event.target.files ?? []);

    event.target.value = '';

    if (arquivos.length === 0) return;

    setError('');

    if (arquivos.some((arquivo) =>
      !FORMATOS_PERMITIDOS.includes(arquivo.type)
    )) {
      setError('Selecione uma imagem JPEG, PNG ou WebP.');
      return;
    }

    if (arquivos.some((arquivo) =>
      arquivo.size === 0 || arquivo.size > MAX_IMAGE_SIZE
    )) {
      setError('Selecione uma fotografia válida de até 5 MB.');
      return;
    }

    if (imagensSalvas.length + imagensSelecionadas.length + arquivos.length > MAX_IMAGES) {
      setError(`O perfume pode ter até ${MAX_IMAGES} fotografias.`);
      return;
    }

    const novasImagens = arquivos.map((arquivo) => {
      const previewUrl = URL.createObjectURL(arquivo);
      imagemPreviewUrls.current.add(previewUrl);

      return {
        arquivo,
        previewUrl,
      };
    });

    setImagensSelecionadas((atuais) => [
      ...atuais,
      ...novasImagens,
    ]);

  }

  function cancelarImagem(index: number) {
    const imagemRemovida = imagensSelecionadas[index];

    if (imagemRemovida) {
      URL.revokeObjectURL(imagemRemovida.previewUrl);
      imagemPreviewUrls.current.delete(imagemRemovida.previewUrl);
    }

    setImagensSelecionadas((atuais) =>
      atuais.filter((_, indice) => indice !== index)
    );
    setError('');
  }

  /* Salvar formulário */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (salvandoRef.current) return;

    setError('');

    let perfumeId = perfume?.id;

    let etapa:
      | 'dados'
      | 'fotografia'
      | 'destaque' = 'dados';

    try {

      const dados = lerDadosPerfume(
        new FormData(event.currentTarget),
        isEditing,
      );

      salvandoRef.current = true;
      setIsSaving(true);

      /* Cadastrar ou atualizar */

      if (perfume) {

        const {
          quantidade: _quantidade,
          ...campos
        } = dados;

        await atualizarPerfume(perfume.id, campos);

      } else {

        const novoPerfume = await criarPerfume(dados);

        perfumeId = novoPerfume.id;

      }

      if (!perfumeId) {
        throw new Error('Identificador não encontrado.');
      }

      /* Fotografia */

      etapa = 'fotografia';

      if (imagensSelecionadas.length > 0) {

        setIsUploading(true);

        const resultado = await enviarImagensPerfume(
          perfumeId,
          imagensSelecionadas.map((imagem) => imagem.arquivo),
        );

        setImagensSalvas(resultado.imagensUrl);
        for (const imagem of imagensSelecionadas) {
          URL.revokeObjectURL(imagem.previewUrl);
          imagemPreviewUrls.current.delete(imagem.previewUrl);
        }
        setImagensSelecionadas([]);
        setIsUploading(false);

      }

      /* Destaque */

      etapa = 'destaque';

      if (destaque !== destaqueSalvo.current) {

        await atualizarDestaquePerfume(
          perfumeId,
          destaque,
        );

        destaqueSalvo.current = destaque;

      }

      /* Finalizar */

      navigate('/admin/perfumes', {

        replace: true,

        state: {
          message: isEditing
            ? 'Perfume atualizado com sucesso.'
            : 'Perfume cadastrado com sucesso.',
        },

      });

    } catch (erro) {

      const mensagem = erro instanceof Error
        ? erro.message
        : 'Não foi possível concluir a operação.';

      if (etapa === 'dados') {

        setError(mensagem);

      } else {

        const erroParcial =
          `Dados salvos, mas a etapa de ${etapa} não foi concluída. ${mensagem}`;

        if (!perfume && perfumeId) {

          navigate(

            `/admin/perfumes/${encodeURIComponent(perfumeId)}/editar`,

            {
              replace: true,
              state: {
                erroParcial,
              },
            },

          );

        } else {

          setError(erroParcial);

        }

      }

    } finally {

      salvandoRef.current = false;
      setIsSaving(false);
      setIsUploading(false);

    }

  }

  return {
    isEditing,
    isSaving,
    isUploading,
    error,
    destaque,
    setDestaque,
    imagensPreview: [
      ...imagensSalvas,
      ...imagensSelecionadas.map((imagem) => imagem.previewUrl),
    ],
    imagensSelecionadas,
    handleSelecionarImagem,
    cancelarImagem,
    handleSubmit,
  };

}