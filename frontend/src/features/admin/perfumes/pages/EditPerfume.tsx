import { useEffect, useState } from 'react';

import {
  Link,
  useParams,
} from 'react-router-dom';

import {
  ArrowLeft,
  PackageSearch,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import {
  buscarPerfumeAdministrativo,
} from '../services/adminPerfumesApi';
import type {
  PerfumeAdministrativo,
} from '../services/adminPerfumesApi';

import PerfumeForm from '../components/PerfumeForm/PerfumeForm';
import styles from '../components/PerfumeForm/PerfumeForm.module.css';

export default function EditPerfume() {

  const { id } = useParams<{ id: string }>();

const [perfume, setPerfume] =
  useState<PerfumeAdministrativo | null>(null);

  const [carregando, setCarregando] =
    useState(true);

  const [erro, setErro] =
    useState('');

  /* Buscar perfume no banco */

  useEffect(() => {

    if (!id) {
      setPerfume(null);
      setCarregando(false);
      return;
    }

    const controller = new AbortController();

    setCarregando(true);
    setErro('');
    setPerfume(null);

    async function carregarPerfume(perfumeId: string) {

      try {

     const dados = await buscarPerfumeAdministrativo(
  perfumeId,
  controller.signal,
);

        if (!controller.signal.aborted) {
          setPerfume(dados);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o perfume.'
          );

        }

      } finally {

        if (!controller.signal.aborted) {
          setCarregando(false);
        }

      }

    }

    void carregarPerfume(id);

    return () => controller.abort();

  }, [id]);

  /* Carregamento */

  if (carregando) {

    return (

      <section
        className={styles.notFound}
        role="status"
      >

        <LoaderCircle
          size={40}
          className={styles.spinner}
        />

        <h2>Carregando perfume...</h2>

      </section>

    );

  }

  /* Erro */

  if (erro) {

    return (

      <section className={styles.notFound}>

        <AlertCircle size={48} />

        <h2>Não foi possível carregar</h2>

        <p>{erro}</p>

        <Link
          to="/admin/perfumes"
          className={styles.primaryButton}
        >

          <ArrowLeft size={18} />

          Voltar para perfumes

        </Link>

      </section>

    );

  }

  /* Perfume não encontrado */

  if (!perfume) {

    return (

      <section className={styles.notFound}>

        <PackageSearch
          size={56}
          strokeWidth={1.2}
        />

        <h2>Perfume não encontrado</h2>

        <p>
          O perfume solicitado não foi localizado.
        </p>

        <Link
          to="/admin/perfumes"
          className={styles.primaryButton}
        >

          <ArrowLeft size={18} />

          Voltar para perfumes

        </Link>

      </section>

    );

  }

  return (

    <PerfumeForm
      key={perfume.id}
      perfume={perfume}
    />

  );
}