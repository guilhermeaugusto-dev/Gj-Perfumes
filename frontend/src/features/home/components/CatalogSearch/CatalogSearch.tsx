import {
  useEffect,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import { useNavigate } from 'react-router-dom';

import {
  Search,
  ChevronRight,
} from 'lucide-react';

import {
  listarMarcas,
} from '../../../catalog/services/catalogApi';

import styles from './CatalogSearch.module.css';

export default function CatalogSearch() {

  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('');

  const [brands, setBrands] = useState<string[]>([]);

  const [carregandoMarcas, setCarregandoMarcas] =
    useState(true);

  const [erroMarcas, setErroMarcas] =
    useState(false);

  /* Buscar marcas no banco de dados */

  useEffect(() => {

    const controller = new AbortController();

    async function carregarMarcas() {

      try {

        const dados = await listarMarcas(
          controller.signal,
        );

        if (!controller.signal.aborted) {

          setBrands(dados);

        }

      } catch {

        if (!controller.signal.aborted) {

          setErroMarcas(true);

        }

      } finally {

        if (!controller.signal.aborted) {

          setCarregandoMarcas(false);

        }

      }

    }

    void carregarMarcas();

    return () => {
      controller.abort();
    };

  }, []);

  /* Pesquisar no catálogo */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    const params = new URLSearchParams();

    if (search.trim()) {
      params.set('busca', search.trim());
    }

    if (brand) {
      params.set('marca', brand);
    }

    if (category) {
      params.set('categoria', category);
    }

    const query = params.toString();

    navigate(
      query ? `/catalogo?${query}` : '/catalogo',
    );

  }

  return (
    <section
      className={styles.section}
      aria-label="Pesquisa de perfumes"
    >

      <div className="container">

        <div className={styles.wrapper}>

          {/* Título */}

          <div className={styles.heading}>

            <h2 className={styles.title}>
              Encontre o perfume ideal
              em nosso catálogo.
            </h2>

          </div>

          <div
            className={styles.divider}
            aria-hidden="true"
          />

          {/* Formulário */}

          <form
            className={styles.form}
            onSubmit={handleSubmit}
            role="search"
            aria-label="Buscar no catálogo"
          >

            {/* Nome do perfume */}

            <div className={styles.field}>

              <label htmlFor="home-search">
                Nome do Perfume
              </label>

              <div className={styles.searchInput}>

                <Search
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <input
                  id="home-search"
                  type="search"
                  placeholder="Ex.: Sauvage"
                  maxLength={100}
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />

              </div>

            </div>

            {/* Marca */}

            <div className={styles.field}>

              <label htmlFor="home-brand">
                Marca
              </label>

              <select
                id="home-brand"
                value={brand}
                disabled={
                  carregandoMarcas || erroMarcas
                }
                onChange={(event) =>
                  setBrand(event.target.value)
                }
              >

                <option value="">

                  {carregandoMarcas
                    ? 'Carregando marcas...'
                    : erroMarcas
                      ? 'Marcas indisponíveis'
                      : 'Todas as marcas'}

                </option>

                {brands.map((item) => (

                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>

                ))}

              </select>

            </div>

            {/* Categoria */}

            <div className={styles.field}>

              <label htmlFor="home-category">
                Categoria
              </label>

              <select
                id="home-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
              >

                <option value="">
                  Todas as categorias
                </option>

                <option value="masculino">
                  Masculinos
                </option>

                <option value="feminino">
                  Femininos
                </option>

              </select>

            </div>

            {/* Botão */}

            <button
              type="submit"
              className={styles.button}
            >

              Buscar no Catálogo

              <ChevronRight
                size={18}
                aria-hidden="true"
              />

            </button>

          </form>

        </div>

      </div>

    </section>
  );

}