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
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import {
  ArrowLeft,
  Save,
  ImagePlus,
  ImageOff,
  Info,
  LoaderCircle,
  X,
} from 'lucide-react';

import type {
  Perfume,
} from '../../../catalog/types/perfume';

import {
  criarPerfume,
  atualizarPerfume,
  enviarImagemPerfume,
  atualizarDestaquePerfume,

} from '../../services/adminPerfumesApi';

import styles from './PerfumeForm.module.css';

interface PerfumeFormProps {
  perfume?: Perfume;
}

interface ImagemSelecionada {
  arquivo: File;
  previewUrl: string;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const FORMATOS_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export default function PerfumeForm({
  perfume,
}: PerfumeFormProps) {

  const navigate = useNavigate();
  const location = useLocation();

  const isEditing = Boolean(perfume);

  const inputImagemRef =
    useRef<HTMLInputElement>(null);

  const salvandoRef = useRef(false);
  const [destaque, setDestaque] = useState(
  perfume?.destaque ?? false,
)

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [error, setError] = useState(() => {

    const estado = location.state as {
      erroUpload?: unknown;
    } | null;

    return typeof estado?.erroUpload === 'string'
      ? estado.erroUpload
      : '';
  });

  const [imagemSelecionada, setImagemSelecionada] =
    useState<ImagemSelecionada | null>(null);

  const imagemPreview =
    imagemSelecionada?.previewUrl ??
    perfume?.imagemUrl;

  /* Liberar memória da pré-visualização */

  useEffect(() => {

    if (!imagemSelecionada) return;

    const url = imagemSelecionada.previewUrl;

    return () => {
      URL.revokeObjectURL(url);
    };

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

      setImagemSelecionada(null);

      setError(
        'Selecione uma fotografia JPEG, PNG ou WebP.'
      );

      return;
    }

    if (arquivo.size === 0) {

      setImagemSelecionada(null);
      setError('A fotografia está vazia.');

      return;
    }

    if (arquivo.size > MAX_IMAGE_SIZE) {

      setImagemSelecionada(null);

      setError(
        'A fotografia deve ter no máximo 5 MB.'
      );

      return;
    }

    setImagemSelecionada({
      arquivo,
      previewUrl: URL.createObjectURL(arquivo),
    });
  }

  /* Cancelar seleção */

  function cancelarImagem() {

    setImagemSelecionada(null);
    setError('');

  }

  /* Salvar perfume */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (salvandoRef.current) return;

    setError('');

    const formData = new FormData(
      event.currentTarget,
    );

    const nome = String(
      formData.get('nome') ?? '',
    ).trim();

    const marca = String(
      formData.get('marca') ?? '',
    ).trim();

    const descricao = String(
      formData.get('descricao') ?? '',
    ).trim();

    const categoria = String(
      formData.get('categoria') ?? '',
    );

    const volumeMl = Number(
      formData.get('volumeMl'),
    );

    const precoInformado = String(
      formData.get('preco') ?? '',
    ).trim();

    const quantidadeInformada = String(
      formData.get('quantidade') ?? '',
    ).trim();

    const preco = Number(precoInformado);
    const quantidade = Number(quantidadeInformada);

    /* Validações */

    if (!nome || !marca) {
      setError('Preencha o nome e a marca do perfume.');
      return;
    }

    if (
      categoria !== 'masculino' &&
      categoria !== 'feminino'
    ) {
      setError('Selecione uma categoria válida.');
      return;
    }

    if (
      !Number.isSafeInteger(volumeMl) ||
      volumeMl <= 0 ||
      volumeMl > 10000
    ) {
      setError('Informe um volume válido.');
      return;
    }

    if (
      !precoInformado ||
      !Number.isFinite(preco) ||
      preco < 0 ||
      preco > 99999999.99
    ) {
      setError('Informe um preço válido.');
      return;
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
      setError('Informe uma quantidade válida.');
      return;
    }

    salvandoRef.current = true;
    setIsSaving(true);

    try {

      let perfumeId: string;

      /* Editar perfume existente */

      if (perfume) {

        perfumeId = perfume.id;

        await atualizarPerfume(perfumeId, {
          nome,
          marca,
          descricao,
          categoria,
          volumeMl,
          preco,
        });

      } else {

        /* Cadastrar novo perfume */

        const novoPerfume = await criarPerfume({
          nome,
          marca,
          descricao,
          categoria,
          volumeMl,
          preco,
          quantidade,
        });

        perfumeId = novoPerfume.id;

      }

      /* Enviar fotografia */

      if (imagemSelecionada) {

        setIsUploading(true);

        try {

          await enviarImagemPerfume(
            perfumeId,
            imagemSelecionada.arquivo,
          );

        } catch (uploadError) {

          const mensagem =
            uploadError instanceof Error
              ? uploadError.message
              : 'Não foi possível enviar a fotografia.';

          if (!perfume) {

            navigate(
              `/admin/perfumes/${encodeURIComponent(
                perfumeId,
              )}/editar`,
              {
                replace: true,
                state: {
                  erroUpload:
                    `Perfume cadastrado, mas a fotografia não foi salva. ${mensagem} Selecione a fotografia novamente.`,
                },
              },
            );

            return;
          }

          setError(
            `Dados atualizados, mas a fotografia não foi salva. ${mensagem}`,
          );

          return;

        }

      }
      /* Atualizar destaque */

if (destaque !== (perfume?.destaque ?? false)) {

  try {

    await atualizarDestaquePerfume(
      perfumeId,
      destaque,
    );

  } catch (error) {

    const mensagem =
      error instanceof Error
        ? error.message
        : 'Não foi possível salvar o destaque.';

    if (!perfume) {

      navigate(
        `/admin/perfumes/${encodeURIComponent(perfumeId)}/editar`,
        {
          replace: true,

          state: {
            erroParcial:
              `Perfume cadastrado, mas o destaque não foi salvo. ${mensagem}`,
          },
        },
      );

      return;
    }

    setError(
      `Dados salvos, mas o destaque não foi atualizado. ${mensagem}`,
    );

    return;
  }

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

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o perfume.',
      );

    } finally {

      salvandoRef.current = false;

      setIsSaving(false);
      setIsUploading(false);

    }

  }

  return (
    <section className={styles.page}>

      {/* Voltar */}

      {!isSaving && (
        <Link
          to="/admin/perfumes"
          className={styles.backLink}
        >
          <ArrowLeft size={20} />
          Voltar para perfumes
        </Link>
      )}

      {/* Cabeçalho */}

      <div className={styles.heading}>

        <h2 className={styles.title}>
          {isEditing
            ? 'Editar perfume'
            : 'Novo perfume'}
        </h2>

        <p className={styles.description}>
          {isEditing
            ? 'Atualize as informações do perfume.'
            : 'Adicione um novo perfume ao catálogo.'}
        </p>

      </div>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={isSaving}
      >

        {/* Erros */}

        {error && (
          <div
            className={styles.error}
            role="alert"
          >
            {error}
          </div>
        )}

        <div className={styles.formGrid}>

          {/* Informações */}

          <article className={styles.panel}>

            <div className={styles.panelHeader}>
              <h3>Informações do perfume</h3>

              <p>
                Preencha os dados que aparecerão no catálogo.
              </p>
            </div>

            <div className={styles.fields}>

              {/* Nome */}

              <div className={styles.field}>

                <label htmlFor="nome">
                  Nome do perfume *
                </label>

                <input
                  id="nome"
                  name="nome"
                  type="text"
                  placeholder="Ex.: Sauvage"
                  defaultValue={perfume?.nome ?? ''}
                  maxLength={150}
                  disabled={isSaving}
                  required
                />

              </div>

              {/* Marca */}

              <div className={styles.field}>

                <label htmlFor="marca">
                  Marca *
                </label>

                <input
                  id="marca"
                  name="marca"
                  type="text"
                  placeholder="Ex.: Dior"
                  defaultValue={perfume?.marca ?? ''}
                  maxLength={100}
                  disabled={isSaving}
                  required
                />

              </div>

              <div className={styles.fieldsRow}>

                {/* Categoria */}

                <div className={styles.field}>

                  <label htmlFor="categoria">
                    Categoria *
                  </label>

                  <select
                    id="categoria"
                    name="categoria"
                    defaultValue={perfume?.categoria ?? ''}
                    disabled={isSaving}
                    required
                  >
                    <option value="">
                      Selecione
                    </option>

                    <option value="masculino">
                      Masculino
                    </option>

                    <option value="feminino">
                      Feminino
                    </option>
                  </select>

                </div>

                {/* Volume */}

                <div className={styles.field}>

                  <label htmlFor="volumeMl">
                    Volume (ml) *
                  </label>

                  <input
                    id="volumeMl"
                    name="volumeMl"
                    type="number"
                    min={1}
                    max={10000}
                    step={1}
                    placeholder="100"
                    defaultValue={perfume?.volumeMl ?? ''}
                    disabled={isSaving}
                    required
                  />

                </div>

              </div>

              <div className={styles.fieldsRow}>

                {/* Preço */}

                <div className={styles.field}>

                  <label htmlFor="preco">
                    Preço (R$) *
                  </label>

                  <input
                    id="preco"
                    name="preco"
                    type="number"
                    min={0}
                    max={99999999.99}
                    step={0.01}
                    placeholder="0,00"
                    defaultValue={perfume?.preco ?? ''}
                    disabled={isSaving}
                    required
                  />

                </div>

                {/* Estoque */}

                <div className={styles.field}>

                  <label htmlFor="quantidade">

                    {isEditing
                      ? 'Estoque atual'
                      : 'Quantidade inicial *'}

                  </label>

                  {isEditing ? (

                    <input
                      id="quantidade"
                      type="number"
                      value={perfume?.quantidade ?? 0}
                      className={styles.readOnly}
                      readOnly
                    />

                  ) : (

                    <input
                      id="quantidade"
                      name="quantidade"
                      type="number"
                      min={0}
                      max={1000000}
                      step={1}
                      defaultValue={0}
                      disabled={isSaving}
                      required
                    />

                  )}

                </div>

              </div>

              {isEditing && (

                <div className={styles.stockNotice}>

                  <Info size={20} />

                  <span>
                    Para alterar a quantidade, acesse a página de{' '}

                    <Link to="/admin/estoque">
                      Controle de estoque
                    </Link>.

                  </span>

                </div>

              )}

              {/* Descrição */}

              <div className={styles.field}>

                <label htmlFor="descricao">
                  Descrição
                </label>

                <textarea
                  id="descricao"
                  name="descricao"
                  rows={5}
                  maxLength={5000}
                  placeholder="Descreva a fragrância, suas características e notas..."
                  defaultValue={perfume?.descricao ?? ''}
                  disabled={isSaving}
                />

              </div>

            </div>

          </article>

          {/* Coluna lateral */}

          <div className={styles.sideColumn}>

            {/* Fotografia */}

            <article className={styles.panel}>

              <div className={styles.panelHeader}>

                <h3>Fotografia</h3>

                <p>Imagem apresentada no catálogo.</p>

              </div>

              <div className={styles.imageContent}>

                {/* Pré-visualização */}

                <div className={styles.imagePreview}>

                  {imagemPreview ? (

                    <img
                      src={imagemPreview}
                      alt={perfume?.nome ?? 'Fotografia do perfume'}
                    />

                  ) : (

                    <div className={styles.imagePlaceholder}>

                      <ImageOff
                        size={48}
                        strokeWidth={1.3}
                      />

                      <span>Nenhuma fotografia</span>

                    </div>

                  )}

                </div>

                {/* Seletor de arquivo */}

                <input
                  ref={inputImagemRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSelecionarImagem}
                  disabled={isSaving}
                  hidden
                />

                <button
                  type="button"
                  className={styles.uploadButton}
                  disabled={isSaving}
                  onClick={() =>
                    inputImagemRef.current?.click()
                  }
                >

                  <ImagePlus size={21} />

                  {imagemPreview
                    ? 'Trocar fotografia'
                    : 'Selecionar fotografia'}

                </button>

                {/* Fotografia selecionada */}

                {imagemSelecionada && (

                  <>
                    <p className={styles.selectedImageName}>

                      {imagemSelecionada.arquivo.name}

                    </p>

                    <button
                      type="button"
                      className={styles.removeImageButton}
                      onClick={cancelarImagem}
                      disabled={isSaving}
                    >

                      <X size={17} />

                      Cancelar seleção

                    </button>
                  </>

                )}

                <p className={styles.imageHint}>
                  JPEG, PNG ou WebP. Até 5 MB.
                </p>

              </div>

            </article>

            {/* Destaque */}

            <article className={styles.panel}>

              <div className={styles.panelHeader}>
                <h3>Visibilidade</h3>
              </div>

              <div className={styles.visibilityContent}>

                <label className={styles.checkboxLabel}>

  <input
    type="checkbox"
    checked={destaque}
    onChange={(event) =>
      setDestaque(event.target.checked)
    }
    disabled={isSaving}
  />

  <div>

    <strong>Exibir em destaque</strong>

    <p>
      Exibir este perfume na página inicial.
      Caso existam quatro destaques, o último
      será substituído.
    </p>

  </div>

</label>

              </div>

            </article>

          </div>

        </div>

        {/* Rodapé */}

        <div className={styles.formFooter}>

          <span>* Campos obrigatórios</span>

          <div className={styles.footerActions}>

            {!isSaving && (

              <Link
                to="/admin/perfumes"
                className={styles.cancelButton}
              >
                Cancelar
              </Link>

            )}

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={isSaving}
            >

              {isSaving ? (

                <LoaderCircle
                  size={20}
                  className={styles.spinner}
                />

              ) : (

                <Save size={20} />

              )}

              {isUploading
                ? 'Enviando fotografia...'
                : isSaving
                  ? 'Salvando...'
                  : isEditing
                    ? 'Salvar alterações'
                    : 'Cadastrar perfume'}

            </button>

          </div>

        </div>

      </form>

    </section>
  );
}