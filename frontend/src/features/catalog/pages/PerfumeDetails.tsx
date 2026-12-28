import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  ImageOff,
  CheckCircle,
  PackageX,
  Info,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { FaWhatsapp } from 'react-icons/fa';

import {
  buscarPerfumePorId,
} from '../services/catalogApi';

import type { Perfume } from '../types/perfume';

import {
  formatCurrency,
} from '../../../utils/formatCurrency';

import {
  siteConfig,
} from '../../../config/site.config';

import AddToCartButton from '../../cart/components/AddToCartButton';
import {
  formatarCondicoesDesconto,
} from '../utils/discountConditions';

import styles from './PerfumeDetails.module.css';

type EstadoConsulta =
  | {
      id: string | undefined;
      status: 'carregando';
    }
  | {
      id: string | undefined;
      status: 'naoEncontrado';
    }
  | {
      id: string | undefined;
      status: 'erro';
    }
  | {
      id: string | undefined;
      status: 'sucesso';
      perfume: Perfume;
    };

export default function PerfumeDetails() {
  const { id } = useParams<{ id: string }>();

  const [consulta, setConsulta] =
    useState<EstadoConsulta>({
      id,
      status: 'carregando',
    });

  const [tentativa, setTentativa] = useState(0);
  const [imagemAtiva, setImagemAtiva] = useState<string | null>(null);

  /* Posicionar página no topo */

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  /* Consultar perfume na API */

  useEffect(() => {
    const controller = new AbortController();

    async function carregarPerfume() {
      if (!id) {
        setConsulta({
          id,
          status: 'naoEncontrado',
        });

        return;
      }

      setConsulta({
        id,
        status: 'carregando',
      });

      try {
        const resultado = await buscarPerfumePorId(
          id,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        if (!resultado) {
          setConsulta({
            id,
            status: 'naoEncontrado',
          });

          return;
        }

        setConsulta({
          id,
          status: 'sucesso',
          perfume: resultado,
        });

      } catch {
        if (!controller.signal.aborted) {
          setConsulta({
            id,
            status: 'erro',
          });
        }
      }
    }

    void carregarPerfume();

    return () => {
      controller.abort();
    };

  }, [id, tentativa]);

  const estado: EstadoConsulta =
    consulta.id === id
      ? consulta
      : {
          id,
          status: 'carregando',
        };

  /* Carregamento */

  if (estado.status === 'carregando') {
    return (
      <section
        className={styles.notFound}
        aria-live="polite"
        aria-busy="true"
      >
        <LoaderCircle
          size={40}
          strokeWidth={1.5}
          className={styles.loadingIcon}
        />

        <h1>Carregando perfume</h1>

        <p>
          Aguarde enquanto buscamos as informações.
        </p>
      </section>
    );
  }

  /* Erro de comunicação */

  if (estado.status === 'erro') {
    return (
      <section
        className={styles.notFound}
        role="alert"
      >
        <AlertCircle
          size={64}
          strokeWidth={1.3}
        />

        <h1>Não foi possível carregar</h1>

        <p>
          Ocorreu um problema ao consultar o perfume.
          Tente novamente.
        </p>

        <button
          type="button"
          className={styles.retryButton}
          onClick={() => {
            setConsulta({
              id,
              status: 'carregando',
            });

            setTentativa(
              (anterior) => anterior + 1,
            );
          }}
        >
          Tentar novamente
        </button>

        <Link
          to="/catalogo"
          className={styles.backLink}
        >
          <ArrowLeft size={20} />
          Voltar ao catálogo
        </Link>
      </section>
    );
  }

  /* Perfume não encontrado */

  if (estado.status === 'naoEncontrado') {
    return (
      <section className={styles.notFound}>
        <PackageX size={64} strokeWidth={1.3} />

        <h1>Perfume não encontrado</h1>

        <p>
          Este perfume não está disponível no catálogo.
        </p>

        <Link
          to="/catalogo"
          className={styles.backLink}
        >
          <ArrowLeft size={20} />
          Voltar ao catálogo
        </Link>
      </section>
    );
  }

  const perfume = estado.perfume;
  const imagens = perfume.imagensUrl?.length
    ? perfume.imagensUrl
    : perfume.imagemUrl
      ? [perfume.imagemUrl]
      : [];
  const imagemExibida = imagemAtiva && imagens.includes(imagemAtiva)
    ? imagemAtiva
    : perfume.imagemUrl ?? imagens[0];
  const indiceImagemExibida = Math.max(
    0,
    imagens.indexOf(imagemExibida ?? ''),
  );

  function moverImagem(direcao: -1 | 1) {
    if (imagens.length < 2) {
      return;
    }

    const proximoIndice =
      (indiceImagemExibida + direcao + imagens.length) %
      imagens.length;

    setImagemAtiva(imagens[proximoIndice] ?? null);
  }

  /* Disponibilidade */

  const isAvailable = perfume.quantidade > 0;

  const categoryLabel =
    perfume.categoria === 'masculino'
      ? 'Masculino'
      : 'Feminino';

  const stockLabel =
    perfume.quantidade === 1
      ? '1 unidade disponível'
      : `${perfume.quantidade} unidades disponíveis`;

  /* Configuração do WhatsApp */

  const whatsappNumber =
    siteConfig.contact.whatsapp.replace(/\D/g, '');

  const condicoesPromocao =
    perfume.precoPromocional !== null &&
    perfume.condicoesDesconto.length > 0
      ? ` (desconto válido em ${formatarCondicoesDesconto(
          perfume.condicoesDesconto,
        )})`
      : '';

  const whatsappMessage = isAvailable
    ? `Olá! Gostaria de reservar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml, no valor de ${formatCurrency(perfume.precoPromocional ?? perfume.preco)}${condicoesPromocao}. Podemos confirmar a reserva?`
    : `Olá! Gostaria de encomendar o perfume ${perfume.nome}, da marca ${perfume.marca}, de ${perfume.volumeMl} ml. Poderia verificar a disponibilidade para encomenda?`;

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        whatsappMessage,
      )}`
    : '';

  const buttonLabel = isAvailable
    ? 'Reservar agora'
    : 'Encomendar pelo WhatsApp';

  return (
    <section className={styles.page}>

      <div className={styles.container}>

        {/* Voltar */}

        <Link
          to="/catalogo"
          className={styles.backLink}
        >
          <ArrowLeft size={20} />

          Voltar ao catálogo
        </Link>

        {/* Informações principais */}

        <div className={styles.productGrid}>

          {/* Fotografia */}

          <div className={styles.productGallery}>

            <div className={styles.imageContainer}>
              {perfume.precoPromocional !== null && (
                <span className={styles.promotionBadge}>
                  Promoção
                </span>
              )}
              {imagemExibida ? (
                <img
                  src={imagemExibida}
                  alt={perfume.nome}
                  className={styles.image}
                  decoding="async"
                />
              ) : (
                <div className={styles.placeholder}>

                  <ImageOff
                    size={70}
                    strokeWidth={1.2}
                  />

                  <span>Sem fotografia</span>

                </div>
              )}
              {imagens.length > 1 && (
                <>
                  <button
                    type="button"
                    className={`${styles.galleryArrow} ${styles.galleryArrowPrevious}`}
                    onClick={() => moverImagem(-1)}
                    aria-label="Mostrar fotografia anterior"
                  >
                    <ChevronLeft size={25} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.galleryArrow} ${styles.galleryArrowNext}`}
                    onClick={() => moverImagem(1)}
                    aria-label="Mostrar próxima fotografia"
                  >
                    <ChevronRight size={25} />
                  </button>
                </>
              )}
            </div>

            {imagens.length > 1 && (
              <div
                className={styles.imageThumbnails}
                aria-label="Fotografias do perfume"
              >
                {imagens.map((imagem, index) => (
                  <button
                    type="button"
                    className={`${styles.imageThumbnail} ${
                      imagemExibida === imagem ? styles.imageThumbnailActive : ''
                    }`}
                    key={imagem}
                    onClick={() => setImagemAtiva(imagem)}
                    aria-label={`Mostrar fotografia ${index + 1}`}
                    aria-pressed={imagemExibida === imagem}
                  >
                    <img src={imagem} alt="" />
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* Informações do perfume */}

          <div className={styles.productInfo}>

            <span className={styles.brand}>
              {perfume.marca}
            </span>

            <h1 className={styles.name}>
              {perfume.nome}
            </h1>

            <div className={styles.metadata}>

              <span>{categoryLabel}</span>

              <span className={styles.separator} />

              <span>{perfume.volumeMl} ml</span>

            </div>

            {/* Preço */}

            {perfume.precoPromocional !== null ? (
              <div className={styles.promotionPrice}>
                <del>{formatCurrency(perfume.preco)}</del>
                <strong>
                  {formatCurrency(perfume.precoPromocional)}
                </strong>
                {perfume.condicoesDesconto.length > 0 && (
                  <span className={styles.promotionTerms}>
                    Desconto válido em{' '}
                    {formatarCondicoesDesconto(
                      perfume.condicoesDesconto,
                    )}
                  </span>
                )}
              </div>
            ) : (
              <strong className={styles.price}>
                {formatCurrency(perfume.preco)}
              </strong>
            )}

            <div className={styles.divider} />

            {/* Disponibilidade */}

            <div
              className={`${styles.availability} ${
                isAvailable
                  ? styles.available
                  : styles.soldOut
              }`}
            >

              <div className={styles.availabilityTitle}>

                {isAvailable ? (
                  <CheckCircle size={24} />
                ) : (
                  <PackageX size={24} />
                )}

                <strong>
                  {isAvailable
                    ? 'Disponível'
                    : 'Esgotado'}
                </strong>

              </div>

              <p>
                {isAvailable
                  ? stockLabel
                  : 'Este perfume está sem estoque. Consulte a possibilidade de encomenda pelo WhatsApp.'}
              </p>

            </div>

            {/* Reserva ou encomenda */}

            <div className={styles.contact}>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.whatsappButton}
                >
                  <FaWhatsapp size={25} />

                  {buttonLabel}
                </a>
              ) : (
                <button
                  type="button"
                  className={styles.whatsappButton}
                  disabled
                  title="WhatsApp ainda não configurado"
                >
                  <FaWhatsapp size={25} />

                  {buttonLabel}
                </button>
              )}

              <AddToCartButton perfume={perfume} />

              <div className={styles.contactNotice}>

                <Info size={19} />

                <span>
                  {isAvailable
                    ? 'A reserva será confirmada diretamente pela loja no WhatsApp.'
                    : 'A disponibilidade e o prazo da encomenda serão informados pela loja.'}
                </span>

              </div>

            </div>

          </div>

        </div>

        {/* Descrição */}

        <article className={styles.descriptionSection}>

          <h2>Sobre a fragrância</h2>

          <p>
            {perfume.descricao.trim() ||
              'Nenhuma descrição disponível para este perfume.'}
          </p>

        </article>

      </div>

    </section>
  );
}