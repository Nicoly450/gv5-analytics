import { useEffect, useState } from "react";

import {
  ShieldCheck,
  LogIn,
  LogOut,
  ShieldAlert,
  RefreshCw,
  Search,
} from "lucide-react";

import { buscarAcessos } from "../services/authApi";
import type { RegistroAcesso } from "../services/authApi";

import "./Estrategia.css";

const eventos: Record<string, string> = {
  login_sucesso: "Login realizado",
  login_falhou: "Tentativa inválida",
  logout: "Sessão encerrada",
  usuario_criado: "Usuário criado",
  usuario_alterado: "Usuário alterado",
  acesso_definido: "Acesso definido",
};

// Eventos administrativos trazem o usuário afetado: "evento:id"
function descreverEvento(evento: string) {
  const [tipo, alvo] = evento.split(":");
  const nome = eventos[tipo] ?? tipo;

  return alvo ? `${nome} (usuário #${alvo})` : nome;
}

function formatarData(data: string) {
  const [dia, horario] = data.split(/[T ]/);

  return (
    `${dia.split("-").reverse().join("/")} ` +
    `${horario?.slice(0, 8) ?? ""}`
  );
}

export default function Auditoria() {

  const [registros, setRegistros] =
    useState<RegistroAcesso[]>([]);

  const [busca, setBusca] = useState("");

  const [evento, setEvento] = useState("todos");

  const [atualizacao, setAtualizacao] =
    useState(0);

  const [carregando, setCarregando] =
    useState(true);

  const [erro, setErro] = useState("");

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  useEffect(() => {

    let ativo = true;

    buscarAcessos()

      .then((dados) => {
        if (ativo) {
          setRegistros(dados);
        }
      })

      .catch((error) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os acessos."
          );
        }
      })

      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };

  }, [atualizacao]);

  const logins = registros.filter(
    (r) => r.evento === "login_sucesso"
  ).length;

  const falhas = registros.filter(
    (r) => r.evento === "login_falhou"
  ).length;

  const saidas = registros.filter(
    (r) => r.evento === "logout"
  ).length;

  const filtrados = registros.filter((r) => {

    const texto = `${r.usuario ?? ""} ${r.papel ?? ""}`
      .toLowerCase();

    const correspondeBusca = texto.includes(
      busca.toLowerCase()
    );

    const correspondeEvento =
      evento === "todos" || evento === r.evento.split(":")[0];

    return correspondeBusca && correspondeEvento;

  });

  return (
    <section className="estrategia-page">

      <header className="estrategia-header">

        <div>
          <h1>Auditoria de acessos</h1>

          <p>
            Monitoramento das autenticações do sistema
          </p>
        </div>

        <button
          className="estrategia-button"
          onClick={atualizar}
        >
          <RefreshCw size={18} />
          Atualizar
        </button>

      </header>

      {erro && (
        <p className="estrategia-erro" role="alert">
          {erro}
        </p>
      )}

      {carregando && (
        <p>Carregando registros...</p>
      )}

      <div className="estrategia-kpis">

        <article className="estrategia-card">
          <ShieldCheck size={24} />

          <span>Eventos recentes</span>

          <strong>{registros.length}</strong>
        </article>

        <article className="estrategia-card">
          <LogIn size={24} />

          <span>Logins realizados</span>

          <strong className="estrategia-verde">
            {logins}
          </strong>
        </article>

        <article className="estrategia-card">
          <ShieldAlert size={24} />

          <span>Tentativas inválidas</span>

          <strong className="estrategia-vermelho">
            {falhas}
          </strong>
        </article>

        <article className="estrategia-card">
          <LogOut size={24} />

          <span>Sessões encerradas</span>

          <strong>{saidas}</strong>
        </article>

      </div>

      <p className="estrategia-nota">
        Indicadores referentes aos últimos 100 eventos
        retornados pelo sistema.
      </p>

      <article className="estrategia-painel">

        <div className="estrategia-painel-topo">

          <h2>Histórico de autenticação</h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >

            <Search size={18} />

            <input
              type="search"
              aria-label="Pesquisar usuário ou perfil"
              placeholder="Pesquisar usuário..."
              value={busca}
              onChange={(e) =>
                setBusca(e.target.value)
              }

              style={{
                padding: "12px",
                background: "#202024",
                color: "#fff",
                border: "1px solid #303036",
                borderRadius: "10px",
              }}
            />

            <select
              value={evento}
              onChange={(e) =>
                setEvento(e.target.value)
              }
            >

              <option value="todos">
                Todos os eventos
              </option>

              <option value="login_sucesso">
                Login realizado
              </option>

              <option value="login_falhou">
                Tentativa inválida
              </option>

              <option value="logout">
                Logout
              </option>

              <option value="usuario_criado">
                Usuário criado
              </option>

              <option value="usuario_alterado">
                Usuário alterado
              </option>

              <option value="acesso_definido">
                Acesso definido
              </option>

            </select>

          </div>

        </div>

        <div className="estrategia-tabela">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Usuário</th>
                <th>Perfil</th>
                <th>Evento</th>
                <th>Data e horário</th>
              </tr>
            </thead>

            <tbody>

              {filtrados.map((r) => (

                <tr key={r.id}>

                  <td>#{r.id}</td>

                  <td>
                    {r.usuario ?? "Não identificado"}
                  </td>

                  <td>{r.papel ?? "—"}</td>

                  <td
                    className={
                      r.evento === "login_falhou"
                        ? "estrategia-vermelho"
                        : r.evento === "login_sucesso"
                          ? "estrategia-verde"
                          : ""
                    }
                  >
                    {descreverEvento(r.evento)}
                  </td>

                  <td>
                    {formatarData(r.data_hora)}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        {!carregando && !erro && !filtrados.length && (
          <p>Nenhum registro encontrado.</p>
        )}

      </article>

    </section>
  );
}