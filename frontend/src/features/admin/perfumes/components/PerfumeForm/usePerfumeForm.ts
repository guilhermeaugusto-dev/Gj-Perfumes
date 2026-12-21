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
  enviarImagemPerfume,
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

  const destaqueSalvo = useRef(
    perfume?.destaque ?? false,
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [destaque, setDestaque] = useState(
    perfume?.destaque ?? false,
  );

  const [imagemSalva, setImagemSalva] =
    useState(perfume?.imagemUrl);

  const [imagemSelecionada, setImagemSelecionada] =
    useState<ImagemSelecionada | null>(null);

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

  const imagemPreview =
    imagemSelecionada?.previewUrl ?? imagemSalva;

  /* Liberar memória da pré-visualização */

  useEffect(() => {

    if (!imagemSelecionada) return;

    const url = imagemSelecionada.previewUrl;

    return () => URL.revokeObjectURL(url);

  }, [imagemSelecionada]);

  /* Selecionar fotografia */

  function handleSelecionarImagem(
    event: ChangeEvent<HTMLInputElement>,
  ) {

    const arquivo = event.target.files?.[0];

    event.target.value = '';

    if (!arquivo) return;

    setError('');

    if (!FORMATOS_PERMITIDOS.includes(arquivo.type)) {
      setError('Selecione uma imagem JPEG, PNG ou WebP.');
      return;
    }

    if (arquivo.size === 0 || arquivo.size > MAX_IMAGE_SIZE) {
      setError('Selecione uma fotografia válida de até 5 MB.');
      return;
    }

    setImagemSelecionada({
      arquivo,
      previewUrl: URL.createObjectURL(arquivo),
    });

  }

  function cancelarImagem() {
    setImagemSelecionada(null);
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

      if (imagemSelecionada) {

        setIsUploading(true);

        const imagemUrl = await enviarImagemPerfume(
          perfumeId,
          imagemSelecionada.arquivo,
        );

        setImagemSalva(imagemUrl);
        setImagemSelecionada(null);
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
    imagemPreview,
    imagemSelecionada,
    handleSelecionarImagem,
    cancelarImagem,
    handleSubmit,
  };

}