import { useState } from 'react';
import type { FormEvent } from 'react';

import { Link } from 'react-router-dom';

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

import styles from './Login.module.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState('');

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError('');

    if (!email.trim() || !password) {
      setError('Preencha todos os campos.');
      return;
    }

    /*
      A autenticação será implementada
      durante a integração com o back-end.
    */

    setError(
      'O serviço de autenticação ainda não está disponível.'
    );
  }

  return (
    <main className={styles.page}>

      <div className={styles.wrapper}>

        <section
          className={styles.card}
          aria-labelledby="login-title"
        >

          {/* Identidade visual */}

          <div className={styles.header}>

            <div className={styles.logo}>
              <span className={styles.logoTitle}>
                GJ
              </span>

              <span className={styles.logoSubtitle}>
                PARFUMS
              </span>
            </div>

            <div
              className={styles.divider}
              aria-hidden="true"
            />

            <h1
              id="login-title"
              className={styles.title}
            >
              Área administrativa
            </h1>

            <p className={styles.description}>
              Acesse sua conta para gerenciar o catálogo.
            </p>

          </div>

          {/* Formulário */}

          <form
            className={styles.form}
            onSubmit={handleSubmit}
          >

            {/* Mensagem de erro */}

            {error && (
              <div
                className={styles.error}
                role="alert"
              >
                <AlertCircle size={18} />

                <span>{error}</span>
              </div>
            )}

            {/* E-mail */}

            <div className={styles.field}>

              <label htmlFor="email">
                E-mail
              </label>

              <div className={styles.inputWrapper}>

                <Mail
                  size={19}
                  className={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Digite seu e-mail"
                  autoComplete="username"
                  value={email}
                  required
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                  }}
                />

              </div>
            </div>

            {/* Senha */}

            <div className={styles.field}>

              <label htmlFor="password">
                Senha
              </label>

              <div className={styles.inputWrapper}>

                <LockKeyhole
                  size={19}
                  className={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  value={password}
                  required
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                />

                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? 'Ocultar senha'
                      : 'Mostrar senha'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>
            </div>

            {/* Entrar */}

            <button
              type="submit"
              className={styles.submitButton}
            >
              Entrar
            </button>

          </form>

          {/* Voltar ao site */}

          <div className={styles.footer}>

            <Link
              to="/catalogo"
              className={styles.backLink}
            >
              <ArrowLeft size={16} />

              Voltar ao catálogo
            </Link>

          </div>

        </section>

        {/* Informação de acesso */}

        <div className={styles.security}>

          <ShieldCheck
            size={17}
            aria-hidden="true"
          />

          <span>
            Acesso restrito a administradores
          </span>

        </div>

      </div>

    </main>
  );
}