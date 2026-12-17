import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { Link } from 'react-router-dom';

import {
  ArrowLeft,
  Save,
  ImagePlus,
  ImageOff,
  Trash2,
  Info,
} from 'lucide-react';

import type { Perfume } from '../../../catalog/types/perfume';

import styles from './PerfumeForm.module.css';

interface PerfumeFormProps {
  perfume?: Perfume;
}

interface SelectedImage {
  file: File;
  url: string;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export default function PerfumeForm({
  perfume,
}: PerfumeFormProps) {
  const isEditing = Boolean(perfume);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedImage, setSelectedImage] =
    useState<SelectedImage | null>(null);

  const [removeOriginalImage, setRemoveOriginalImage] =
    useState(false);

  const [imageError, setImageError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const previewUrl =
    selectedImage?.url ??
    (removeOriginalImage ? undefined : perfume?.imagemUrl);

  /* Liberar a URL temporária da fotografia */

  useEffect(() => {
    return () => {
      if (selectedImage) {
        URL.revokeObjectURL(selectedImage.url);
      }
    };
  }, [selectedImage]);

  /* Selecionar fotografia */

  function handleImageChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    setImageError('');
    setMessage('');

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError('Selecione uma imagem JPG, PNG ou WebP.');
      event.target.value = '';
      setSelectedImage(null);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('A imagem deve possuir até 5 MB.');
      event.target.value = '';
      setSelectedImage(null);
      return;
    }

    setSelectedImage({
      file,
      url: URL.createObjectURL(file),
    });

    setRemoveOriginalImage(false);
  }

  /* Remover fotografia */

  function handleRemoveImage() {
    setSelectedImage(null);
    setRemoveOriginalImage(true);
    setImageError('');
    setMessage('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  /* Restaurar fotografia original */

  function handleRestoreImage() {
    setSelectedImage(null);
    setRemoveOriginalImage(false);
    setImageError('');
    setMessage('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  /* Enviar formulário */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError('');
    setMessage('');

    const formData = new FormData(event.currentTarget);

    const nome = String(formData.get('nome') ?? '').trim();

    const marca = String(formData.get('marca') ?? '').trim();

    const categoria = String(formData.get('categoria') ?? '');

    const volumeMl = Number(formData.get('volumeMl'));

    const preco = Number(formData.get('preco'));

    const quantidade = Number(formData.get('quantidade'));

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

    if (!Number.isSafeInteger(volumeMl) || volumeMl <= 0) {
      setError('Informe um volume inteiro maior que zero.');
      return;
    }

    if (!Number.isFinite(preco) || preco <= 0) {
      setError('Informe um preço válido.');
      return;
    }

    if (
      !isEditing &&
      (!Number.isSafeInteger(quantidade) || quantidade < 0)
    ) {
      setError('Informe uma quantidade inteira e não negativa.');
      return;
    }

    if (imageError) {
      setError('Corrija ou descarte a fotografia inválida.');
      return;
    }

    if (selectedImage) {
      formData.set('imagem', selectedImage.file);
    }

    formData.set(
      'removerImagem',
      String(removeOriginalImage)
    );

    formData.set(
      'destaque',
      String(formData.has('destaque'))
    );

    /*
      Futuramente, o FormData será enviado
      para a API através do Axios.

      Cadastro: POST /perfumes
      Edição: PATCH /perfumes/:id

      A quantidade não será enviada na edição.
    */

    setMessage(
      isEditing
        ? 'Alterações validadas. O salvamento será habilitado após a integração com o servidor.'
        : 'Cadastro validado. O salvamento será habilitado após a integração com o servidor.'
    );
  }

  return (
    <section className={styles.page}>

      {/* Voltar */}

      <Link
        to="/admin/preview/perfumes"
        className={styles.backLink}
      >
        <ArrowLeft size={20} />

        Voltar para perfumes
      </Link>

      {/* Cabeçalho */}

      <div className={styles.heading}>

        <h2 className={styles.title}>
          {isEditing ? 'Editar perfume' : 'Novo perfume'}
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
      >

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className={styles.message} role="status">
            <Info size={21} />

            <span>{message}</span>
          </div>
        )}

        <div className={styles.formGrid}>

          {/* Informações do perfume */}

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
                <label htmlFor="nome">Nome do perfume *</label>

                <input
                  id="nome"
                  name="nome"
                  type="text"
                  placeholder="Ex.: Sauvage"
                  defaultValue={perfume?.nome ?? ''}
                  maxLength={120}
                  required
                />
              </div>

              {/* Marca */}

              <div className={styles.field}>
                <label htmlFor="marca">Marca *</label>

                <input
                  id="marca"
                  name="marca"
                  type="text"
                  placeholder="Ex.: Dior"
                  defaultValue={perfume?.marca ?? ''}
                  maxLength={100}
                  required
                />
              </div>

              <div className={styles.fieldsRow}>

                {/* Categoria */}

                <div className={styles.field}>
                  <label htmlFor="categoria">Categoria *</label>

                  <select
                    id="categoria"
                    name="categoria"
                    defaultValue={perfume?.categoria ?? ''}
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
                  <label htmlFor="volumeMl">Volume (ml) *</label>

                  <input
                    id="volumeMl"
                    name="volumeMl"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="100"
                    defaultValue={perfume?.volumeMl ?? ''}
                    required
                  />
                </div>

              </div>

              <div className={styles.fieldsRow}>

                {/* Preço */}

                <div className={styles.field}>
                  <label htmlFor="preco">Preço (R$) *</label>

                  <input
                    id="preco"
                    name="preco"
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="0,00"
                    defaultValue={perfume?.preco ?? ''}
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
                      step={1}
                      defaultValue={0}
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
                    <Link to="/admin/preview/estoque">
                      Controle de estoque
                    </Link>.
                  </span>
                </div>
              )}

              {/* Descrição */}

              <div className={styles.field}>
                <label htmlFor="descricao">Descrição</label>

                <textarea
                  id="descricao"
                  name="descricao"
                  rows={5}
                  maxLength={3000}
                  placeholder="Descreva a fragrância, suas características e notas..."
                  defaultValue={perfume?.descricao ?? ''}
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

                <p>
                  Imagem apresentada no catálogo.
                </p>
              </div>

              <div className={styles.imageContent}>

                <div className={styles.imagePreview}>

                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Prévia do perfume"
                    />
                  ) : (
                    <div className={styles.imagePlaceholder}>

                      <ImageOff size={48} strokeWidth={1.3} />

                      <span>Nenhuma fotografia</span>

                    </div>
                  )}

                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={styles.fileInput}
                  onChange={handleImageChange}
                  hidden
                />

                <button
                  type="button"
                  className={styles.uploadButton}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={21} />

                  {previewUrl
                    ? 'Alterar fotografia'
                    : 'Selecionar fotografia'}
                </button>

                {previewUrl && (
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={handleRemoveImage}
                  >
                    <Trash2 size={19} />

                    Remover fotografia
                  </button>
                )}

                {perfume?.imagemUrl &&
                  (selectedImage || removeOriginalImage) && (
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={handleRestoreImage}
                    >
                      Restaurar fotografia original
                    </button>
                  )}

                <p className={styles.imageHint}>
                  Formatos JPG, PNG ou WebP. Até 5 MB.
                </p>

                {imageError && (
                  <div className={styles.imageError} role="alert">
                    <span>{imageError}</span>

                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => setImageError('')}
                    >
                      Descartar arquivo inválido
                    </button>
                  </div>
                )}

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
                    name="destaque"
                    defaultChecked={perfume?.destaque ?? false}
                  />

                  <div>
                    <strong>Exibir em destaque</strong>

                    <p>
                      Apresentar este perfume na página inicial.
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

            <Link
              to="/admin/preview/perfumes"
              className={styles.cancelButton}
            >
              Cancelar
            </Link>

            <button
              type="submit"
              className={styles.primaryButton}
            >
              <Save size={20} />

              {isEditing
                ? 'Salvar alterações'
                : 'Cadastrar perfume'}
            </button>

          </div>

        </div>

      </form>

    </section>
  );
}