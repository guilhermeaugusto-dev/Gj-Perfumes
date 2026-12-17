import { Link } from 'react-router-dom';

import {
  Sparkles,
  PackageCheck,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';

import styles from './About.module.css';

const values = [
  {
    icon: Sparkles,
    title: 'Curadoria',
    description:
      'Fragrâncias selecionadas para diferentes estilos, personalidades e ocasiões.',
  },
  {
    icon: PackageCheck,
    title: 'Transparência',
    description:
      'Informações claras sobre nossos perfumes, preços e disponibilidade em estoque.',
  },
  {
    icon: MessageCircle,
    title: 'Atendimento',
    description:
      'Um canal de contato direto para esclarecer dúvidas e ajudar na sua escolha.',
  },
];

export default function About() {
  return (
    <section className={styles.section}>
      <div className="container">

        {/* Apresentação */}

        <div className={styles.hero}>

          <span className={styles.eyebrow}>
            GJ PARFUMS
          </span>

          <h1 className={styles.title}>
            Mais do que uma fragrância.

            <span>
              Uma forma de expressar quem você é.
            </span>
          </h1>

          <div
            className={styles.divider}
            aria-hidden="true"
          />

          <p className={styles.introduction}>
            Acreditamos que cada perfume carrega
            uma identidade, desperta sentimentos
            e transforma momentos em memórias.
          </p>

        </div>

        {/* Sobre a empresa */}

        <div className={styles.about}>

          <h2 className={styles.sectionTitle}>
            Sobre a GJ Parfums
          </h2>

          <p className={styles.description}>
            A GJ Parfums nasceu da proposta de
            aproximar as pessoas do universo das
            fragrâncias, oferecendo uma seleção
            de perfumes masculinos e femininos.
          </p>

          <p className={styles.description}>
            Nosso objetivo é proporcionar uma
            experiência de escolha simples e
            agradável, permitindo que cada pessoa
            encontre uma fragrância que combine
            com sua identidade e seus momentos.
          </p>

        </div>

        {/* Valores */}

        <div className={styles.values}>

          {values.map((value) => {
            const Icon = value.icon;

            return (
              <article
                key={value.title}
                className={styles.valueCard}
              >
                <Icon
                  size={34}
                  strokeWidth={1.4}
                  className={styles.valueIcon}
                  aria-hidden="true"
                />

                <h3 className={styles.valueTitle}>
                  {value.title}
                </h3>

                <p className={styles.valueDescription}>
                  {value.description}
                </p>
              </article>
            );
          })}

        </div>

        {/* Explorar catálogo */}

        <div className={styles.cta}>

          <h2 className={styles.ctaTitle}>
            Encontre a fragrância que combina com você.
          </h2>

          <Link
            to="/catalogo"
            className={styles.primaryButton}
          >
            Explorar Catálogo

            <ChevronRight size={18} />
          </Link>

        </div>

      </div>
    </section>
  );
}