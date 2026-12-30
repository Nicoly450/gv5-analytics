import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  UserCog,
  X,
} from "lucide-react";

import {
  PERFIS,
  SENHA_MINIMA,
  buscarUsuarios,
  cadastrarUsuario,
  definirAcesso,
  editarUsuario,
} from "../services/usuariosApi";
import type { UsuarioSistema } from "../services/usuariosApi";
import { buscarSessao } from "../services/authApi";
import { avisarFimDaSessao, mensagemDeErro } from "../services/requisicao";

import "../components/CadastroCliente.css";
import "./Clientes.css";
import "./Financeiro.css";

type Operacao =
  | { tipo: "novo" }
  | { tipo: "editar" | "acesso"; usuario: UsuarioSistema };

function formatarData(data: string | null) {
  if (!data) return "Nunca entrou";

  const [dia, horario] = data.split(/[T ]/);

  return `${dia.split("-").reverse().join("/")} ${horario?.slice(0, 5) ?? ""}`;
}

function mensagem(erro: unknown) {
  return mensagemDeErro(erro, "Não foi possível salvar.");
}

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [busca, setBusca] = useState("");
  const [atualizacao, setAtualizacao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [operacao, setOperacao] = useState<Operacao | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const modal = useRef<HTMLDialogElement>(null);

  // Quem está usando o sistema: redefinir a própria senha encerra a sessão
  const [meuId, setMeuId] = useState<number | null>(null);

  useEffect(() => {
    buscarSessao()
      .then((sessao) => setMeuId(sessao?.id ?? null))
      .catch(() => setMeuId(null));
  }, []);

  useEffect(() => {
    let ativo = true;

    buscarUsuarios()
      .then((dados) => {
        if (!ativo) return;
        setUsuarios(dados);
        setErro("");
      })
      .catch(() => {
        if (ativo) setErro("Não foi possível carregar os usuários.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  useEffect(() => {
    const janela = modal.current;

    if (operacao) janela?.showModal();

    return () => janela?.close();
  }, [operacao]);

  function abrir(nova: Operacao) {
    setErroModal("");
    setSucesso("");
    setOperacao(nova);
  }

  function atualizar() {
    setCarregando(true);
    setAtualizacao((n) => n + 1);
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!operacao || salvando) return;

    const formulario = new FormData(evento.currentTarget);
    const campo = (nome: string) => String(formulario.get(nome) ?? "").trim();
    // A senha é enviada exatamente como foi digitada.
    const senha = String(formulario.get("senha") ?? "");

    if (operacao.tipo !== "editar" && senha !== formulario.get("confirmacao")) {
      setErroModal("As senhas não coincidem.");
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      if (operacao.tipo === "novo") {
        await cadastrarUsuario({
          nome: campo("nome"),
          email: campo("email"),
          papel: campo("papel"),
          senha,
        });
        setSucesso("Usuário cadastrado. Ele já pode entrar no sistema.");
      } else if (operacao.tipo === "editar") {
        await editarUsuario(operacao.usuario.id, {
          nome: campo("nome"),
          papel: campo("papel"),
          ativo: campo("ativo") === "1",
        });
        setSucesso("Usuário atualizado com sucesso.");
      } else {
        const resposta = await definirAcesso(operacao.usuario.id, {
          email: campo("email"),
          senha,
        });

        if (resposta.sessao_encerrada) {
          avisarFimDaSessao("Senha alterada. Entre novamente com a senha nova.");
          return;
        }

        setSucesso(`Acesso de ${operacao.usuario.nome} definido com sucesso.`);
      }

      setOperacao(null);
      atualizar();
    } catch (erro) {
      setErroModal(mensagem(erro));
    } finally {
      setSalvando(false);
    }
  }

  const filtrados = usuarios.filter((usuario) =>
    `${usuario.nome} ${usuario.papel} ${usuario.email ?? ""}`
      .toLowerCase()
      .includes(busca.trim().toLowerCase())
  );

  const atual = operacao && operacao.tipo !== "novo" ? operacao.usuario : null;

  const titulo =
    operacao?.tipo === "novo"
      ? "Novo usuário"
      : operacao?.tipo === "editar"
        ? "Editar usuário"
        : atual?.tem_acesso
          ? "Redefinir senha"
          : "Liberar acesso";

  return (
    <section className="clientes-page">
      <header className="clientes-header">
        <div>
          <h1>Usuários</h1>
          <p>Quem pode entrar no sistema e o que cada um acessa</p>
        </div>

        <div className="clientes-acoes">
          <button
            className="clientes-atualizar"
            disabled={carregando}
            onClick={atualizar}
          >
            <RefreshCw size={17} />
            Atualizar
          </button>

          <button
            className="clientes-novo"
            onClick={() => abrir({ tipo: "novo" })}
          >
            <Plus size={20} />
            Novo usuário
          </button>
        </div>
      </header>

      {sucesso && (
        <div className="clientes-sucesso" role="status">
          {sucesso}
        </div>
      )}

      <section className="clientes-painel">
        <div className="clientes-ferramentas">
          <h2>Equipe</h2>

          <div className="clientes-busca">
            <Search size={18} />
            <input
              aria-label="Pesquisar usuários"
              placeholder="Pesquisar nome, perfil ou e-mail..."
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
            />
          </div>
        </div>

        {erro ? (
          <p className="clientes-aviso" role="alert">{erro}</p>
        ) : carregando && !usuarios.length ? (
          <p className="clientes-aviso" role="status">Carregando usuários...</p>
        ) : (
          <div className="clientes-tabela-wrapper">
            <table className="clientes-tabela com-acoes">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Perfil</th>
                  <th>E-mail</th>
                  <th>Último acesso</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtrados.map((usuario) => (
                  <tr key={usuario.id}>
                    <td><strong>{usuario.nome}</strong></td>
                    <td>{usuario.papel}</td>
                    <td>{usuario.email || "—"}</td>
                    <td>
                      {usuario.tem_acesso
                        ? formatarData(usuario.ultimo_acesso)
                        : "Sem acesso liberado"}
                    </td>
                    <td>
                      <span
                        className={`cliente-status ${
                          usuario.ativo ? "ativo" : "cancelado"
                        }`}
                      >
                        {usuario.ativo ? "ativo" : "inativo"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 8, whiteSpace: "nowrap" }}>
                        <button
                          className="financeiro-baixa"
                          aria-label={`Editar ${usuario.nome}`}
                          title="Editar"
                          onClick={() => abrir({ tipo: "editar", usuario })}
                        >
                          <Pencil size={15} />
                          <span>Editar</span>
                        </button>

                        <button
                          className="financeiro-baixa"
                          aria-label={`${
                            usuario.tem_acesso ? "Nova senha" : "Liberar"
                          } ${usuario.nome}`}
                          title={usuario.tem_acesso ? "Nova senha" : "Liberar"}
                          onClick={() => abrir({ tipo: "acesso", usuario })}
                        >
                          <KeyRound size={15} />
                          <span>
                            {usuario.tem_acesso ? "Nova senha" : "Liberar"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!filtrados.length && (
                  <tr>
                    <td colSpan={6}>Nenhum usuário encontrado.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {operacao && (
        <dialog
          ref={modal}
          className="cadastro-modal"
          aria-labelledby="titulo-usuario"
          onCancel={(evento) => {
            evento.preventDefault();
            if (!salvando) setOperacao(null);
          }}
        >
          <header className="cadastro-header">
            <div className="cadastro-icone">
              {operacao.tipo === "acesso"
                ? <KeyRound size={24} />
                : <UserCog size={24} />}
            </div>

            <div>
              <h2 id="titulo-usuario">{titulo}</h2>
              {atual && <p>{atual.nome}</p>}
            </div>

            <button
              type="button"
              className="cadastro-fechar"
              aria-label="Fechar formulário"
              disabled={salvando}
              onClick={() => setOperacao(null)}
            >
              <X size={22} />
            </button>
          </header>

          <form onSubmit={salvar}>
            <h3>
              {operacao.tipo === "acesso" ? "Dados de acesso" : "Dados do usuário"}
            </h3>

            <div className="cadastro-grid">
              {operacao.tipo !== "acesso" && (
                <>
                  <label>
                    Nome *
                    <input
                      name="nome"
                      defaultValue={atual?.nome ?? ""}
                      minLength={2}
                      maxLength={150}
                      required
                    />
                  </label>

                  <label>
                    Perfil *
                    <select
                      name="papel"
                      defaultValue={atual?.papel ?? ""}
                      required
                    >
                      <option value="">Selecionar perfil</option>
                      {PERFIS.map((perfil) => (
                        <option key={perfil} value={perfil}>{perfil}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {operacao.tipo === "editar" && (
                <label>
                  Situação *
                  <select name="ativo" defaultValue={atual?.ativo ? "1" : "0"}>
                    <option value="1">Ativo</option>
                    <option value="0">Inativo (não consegue entrar)</option>
                  </select>
                </label>
              )}

              {operacao.tipo !== "editar" && (
                <>
                  <label>
                    E-mail de acesso *
                    <input
                      name="email"
                      type="email"
                      autoComplete="off"
                      defaultValue={atual?.email ?? ""}
                      maxLength={254}
                      required
                    />
                  </label>

                  <label>
                    Senha (mínimo {SENHA_MINIMA} caracteres) *
                    <input
                      name="senha"
                      type="password"
                      autoComplete="new-password"
                      minLength={SENHA_MINIMA}
                      maxLength={128}
                      required
                    />
                  </label>

                  <label>
                    Confirmar senha *
                    <input
                      name="confirmacao"
                      type="password"
                      autoComplete="new-password"
                      required
                    />
                  </label>
                </>
              )}
            </div>

            {operacao.tipo === "acesso" && atual?.tem_acesso && (
              atual.id === meuId ? (
                <p className="usuarios-aviso-propria" role="note">
                  Esta é a sua conta. Ao salvar, você sairá do sistema e
                  precisará entrar com a senha nova.
                </p>
              ) : (
                <p>A pessoa será desconectada e precisará usar a senha nova.</p>
              )
            )}

            {erroModal && (
              <div className="cadastro-erro" role="alert">{erroModal}</div>
            )}

            <footer className="cadastro-footer">
              <button
                type="button"
                className="cadastro-cancelar"
                disabled={salvando}
                onClick={() => setOperacao(null)}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="cadastro-salvar"
                disabled={salvando}
              >
                <Save size={18} />
                {salvando ? "Salvando..." : "Salvar"}
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </section>
  );
}
