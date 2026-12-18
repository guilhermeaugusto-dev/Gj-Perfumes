import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  Link,
  Navigate,
} from 'react-router-dom';

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

import styles from './Login.module.css';

export default function Login() {
  const { estado, entrar } = useAuth();

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState('');

  const [submitting, setSubmitting] =
    useState(false);

  const verificando =
    estado.status === 'verificando';

  const bloqueado = submitting || verificando;

  /* Redirecionar se já estiver autenticado */

  if (estado.status === 'autenticado') {
    return (
      <Navigate to="/admin" replace />
    );
  }

  /* Realizar login */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (bloqueado) {
      return;
    }

    setError('');

    if (!email.trim() || !password) {
      setError('Preencha todos os campos.');
      return;
    }

    setSubmitting(true);

    try {
      await entrar(
        email.trim(),
        password,
      );

      setPassword('');
      setShowPassword(false);

    } catch (erro) {
      setError(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível realizar o login.',
      );

    } finally {
      setSubmitting(false);
    }
  }

  const mensagemErro =
    error ||
    (
      estado.status === 'erro'
        ? 'Não foi possível verificar a sessão. Tente entrar novamente.'
        : ''
    );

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
            aria-busy={bloqueado}
          >

            {/* Mensagem de erro */}

            {mensagemErro && (
              <div
                className={styles.error}
                role="alert"
              >
                <AlertCircle size={18} />

                <span>{mensagemErro}</span>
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
                  maxLength={254}
                  required
                  disabled={bloqueado}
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
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  value={password}
                  maxLength={128}
                  required
                  disabled={bloqueado}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                />

                <button
                  type="button"
                  className={styles.passwordToggle}
                  disabled={bloqueado}
                  onClick={() =>
                    setShowPassword(
                      (anterior) => !anterior,
                    )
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
              disabled={bloqueado}
            >
              {verificando
                ? 'Verificando sessão...'
                : submitting
                  ? 'Entrando...'
                  : 'Entrar'}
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