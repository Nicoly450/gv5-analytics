import { lazy, Suspense, useState } from "react";
import type { FormEvent } from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import { fazerLogin } from "../services/authApi";
import type { Usuario } from "../services/authApi";
import { mensagemDeErro } from "../services/requisicao";

import "./Login.css";

// Alternativa visual para dispositivos sem suporte ao 3D
function LogoEstatica() {
  return <img src="/gv5-logo.jpg" alt="" />;
}

// Carregamento sob demanda do símbolo tridimensional
const Simbolo = lazy(() =>
  import("../components/3d/PalcoLogin").catch(() => ({
    default: LogoEstatica,
  }))
);

type Props = {
  onLogin: (usuario: Usuario) => void;
  aviso?: string;
};

export default function Login({
  onLogin,
  aviso = "",
}: Props) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  // Autenticação do usuário
  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (carregando) return;

    setErro("");
    setCarregando(true);

    try {
      const usuario = await fazerLogin(
        email.trim(),
        senha
      );

      setSenha("");
      setMostrarSenha(false);

      onLogin(usuario);
    } catch (falha) {
      setErro(
        mensagemDeErro(
          falha,
          "Não foi possível acessar o sistema."
        )
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="login-page">
      <div
        className="login-glow login-glow-red"
        aria-hidden="true"
      />

      <div
        className="login-glow login-glow-dark"
        aria-hidden="true"
      />

      <div
        className="login-grid"
        aria-hidden="true"
      />

      <section className="login-layout">
        <div className="login-brand-panel">
          <div
            className="login-visual"
            aria-hidden="true"
          >
            <Suspense fallback={<LogoEstatica />}>
              <Simbolo />
            </Suspense>
          </div>

          <div className="login-brand" translate="no">
            <strong>GV5</strong>
            <span>Analytics</span>
          </div>

          <h1>
            Comercial, marketing e finanças em um só lugar.
          </h1>
        </div>

        <div className="login-card">
          <header className="login-card-header">
            <h2>Entrar na sua conta</h2>

            <p>Utilize suas credenciais de acesso.</p>
          </header>

          <form
            onSubmit={entrar}
            aria-busy={carregando}
          >
            <div className="login-campo">
              <label htmlFor="login-email">
                E-mail
              </label>

              <div className="login-input">
                <Mail
                  size={19}
                  aria-hidden="true"
                />

                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Seu e-mail"
                  value={email}
                  onChange={(evento) =>
                    setEmail(evento.target.value)
                  }
                  disabled={carregando}
                  maxLength={254}
                  required
                />
              </div>
            </div>

            <div className="login-campo">
              <label htmlFor="login-senha">
                Senha
              </label>

              <div className="login-input">
                <LockKeyhole
                  size={19}
                  aria-hidden="true"
                />

                <input
                  id="login-senha"
                  name="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={senha}
                  onChange={(evento) =>
                    setSenha(evento.target.value)
                  }
                  disabled={carregando}
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="login-mostrar-senha"
                  onClick={() =>
                    setMostrarSenha((anterior) => !anterior)
                  }
                  disabled={carregando}
                  aria-controls="login-senha"
                  aria-label={
                    mostrarSenha
                      ? "Ocultar senha"
                      : "Mostrar senha"
                  }
                >
                  {mostrarSenha ? (
                    <EyeOff
                      size={19}
                      aria-hidden="true"
                    />
                  ) : (
                    <Eye
                      size={19}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
            </div>

            {!erro && aviso && (
              <div
                className="login-aviso"
                role="status"
              >
                {aviso}
              </div>
            )}

            {erro && (
              <div
                className="login-erro"
                role="alert"
              >
                {erro}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={carregando}
            >
              {carregando ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="login-loading"
                    aria-hidden="true"
                  />

                  Autenticando...
                </>
              ) : (
                <>
                  Acessar plataforma

                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}