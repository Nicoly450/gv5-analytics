import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  Search,
  Plus,
  RefreshCw,
  Building2,
} from "lucide-react";

import FichaCliente from "./FichaCliente";
import CadastroCliente from "../components/CadastroCliente";

import { buscarDados } from "../services/api";
import type { ClienteDetalhado } from "../services/api";

import { mensagemDeErro } from "../services/requisicao";

import "./Clientes.css";

interface Cliente {
  id: number;
  empresa: string;
  cidade: string | null;
  porte: string | null;
  status: string;
  gestor: string | null;
  inicio_em: string | null;
}

// Formatação de datas
function formatarData(data: string | null) {
  if (!data) return "—";

  const [ano, mes, dia] = data.slice(0, 10).split("-");

  return `${dia}/${mes}/${ano}`;
}

// Normalização dos termos de pesquisa
function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");

  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [atualizacao, setAtualizacao] = useState(0);
  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [clienteSelecionado, setClienteSelecionado] =
    useState<number | null>(null);

  const [clienteEdicao, setClienteEdicao] =
    useState<ClienteDetalhado | null>(null);

  // Consulta da carteira de clientes
  useEffect(() => {
    const controle = new AbortController();

    buscarDados<Cliente[]>("/clientes/", controle.signal)
      .then((dados) => {
        if (controle.signal.aborted) return;

        setClientes(dados);
        setErro("");
      })
      .catch((falha) => {
        if (controle.signal.aborted) return;

        setErro(
          mensagemDeErro(
            falha,
            "Não foi possível carregar os clientes."
          )
        );
      })
      .finally(() => {
        if (!controle.signal.aborted) {
          setCarregando(false);
        }
      });

    return () => controle.abort();
  }, [atualizacao]);

  // Atualização dos registros
  function atualizarClientes() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  // Indicadores da carteira
  const ativos = clientes.filter(
    (cliente) => cliente.status === "ativo"
  ).length;

  const cancelados = clientes.filter(
    (cliente) => cliente.status === "cancelado"
  ).length;

  // Pesquisa e filtros
  const termo = normalizar(busca);

  const filtrados = clientes.filter((cliente) => {
    const pesquisa = normalizar(
      [
        cliente.empresa,
        cliente.cidade,
        cliente.gestor,
        cliente.porte,
      ].join(" ")
    );

    const correspondeBusca = pesquisa.includes(termo);

    const correspondeStatus =
      status === "todos" || cliente.status === status;

    return correspondeBusca && correspondeStatus;
  });

  const indicadoresIndisponiveis = carregando || Boolean(erro);

  // Ficha individual do cliente
  if (clienteSelecionado !== null) {
    return (
      <>
        {sucesso && (
          <div className="clientes-sucesso" role="status">
            {sucesso}
          </div>
        )}

        <FichaCliente
          key={clienteSelecionado}
          id={clienteSelecionado}
          atualizacao={atualizacao}
          onVoltar={() => {
            setClienteSelecionado(null);
            setClienteEdicao(null);
            setSucesso("");
          }}
          onEditar={(cliente) => {
            setSucesso("");
            setClienteEdicao(cliente);
          }}
        />

        {clienteEdicao && (
          <CadastroCliente
            cliente={clienteEdicao}
            onFechar={() => setClienteEdicao(null)}
            onSalvo={() => {
              setSucesso("Cliente atualizado com sucesso!");
              atualizarClientes();
            }}
          />
        )}
      </>
    );
  }

  return (
    <section className="clientes-page">
      <header className="clientes-header">
        <div>
          <h1>Clientes</h1>

          <p>
            Gestão da carteira e relacionamento comercial
          </p>
        </div>

        <div className="clientes-acoes">
          <button
            type="button"
            className="clientes-atualizar"
            disabled={carregando}
            onClick={() => {
              setSucesso("");
              atualizarClientes();
            }}
          >
            <RefreshCw size={17} />

            Atualizar
          </button>

          <button
            type="button"
            className="clientes-novo"
            onClick={() => {
              setSucesso("");
              setCadastroAberto(true);
            }}
          >
            <Plus size={20} />

            Novo cliente
          </button>
        </div>
      </header>

      <div className="clientes-indicadores">
        <article className="cliente-indicador">
          <Users size={23} />

          <span>Carteira total</span>

          <strong>
            {indicadoresIndisponiveis
              ? "—"
              : clientes.length}
          </strong>
        </article>

        <article className="cliente-indicador indicador-ativo">
          <UserCheck size={23} />

          <span>Clientes ativos</span>

          <strong>
            {indicadoresIndisponiveis ? "—" : ativos}
          </strong>
        </article>

        <article className="cliente-indicador indicador-cancelado">
          <UserX size={23} />

          <span>Clientes cancelados</span>

          <strong>
            {indicadoresIndisponiveis ? "—" : cancelados}
          </strong>
        </article>
      </div>

      {sucesso && (
        <div className="clientes-sucesso" role="status">
          {sucesso}
        </div>
      )}

      <section
        className="clientes-painel"
        aria-busy={carregando}
      >
        <div className="clientes-ferramentas">
          <h2>Carteira de clientes</h2>

          <div className="clientes-filtros">
            <div className="clientes-busca">
              <Search size={18} aria-hidden="true" />

              <input
                type="search"
                aria-label="Pesquisar clientes"
                placeholder="Pesquisar empresa, cidade ou gestor..."
                value={busca}
                onChange={(evento) =>
                  setBusca(evento.target.value)
                }
              />
            </div>

            <select
              aria-label="Filtrar por status"
              value={status}
              onChange={(evento) =>
                setStatus(evento.target.value)
              }
            >
              <option value="todos">
                Todos os status
              </option>

              <option value="ativo">
                Ativos
              </option>

              <option value="cancelado">
                Cancelados
              </option>
            </select>
          </div>
        </div>

        {carregando ? (
          <p className="clientes-aviso" role="status">
            Carregando clientes...
          </p>
        ) : erro ? (
          <p className="clientes-aviso" role="alert">
            {erro}
          </p>
        ) : (
          <div className="clientes-tabela-wrapper">
            <table
              className="clientes-tabela"
              aria-label="Carteira de clientes"
            >
              <thead>
                <tr>
                  <th scope="col">Empresa</th>
                  <th scope="col">Cidade</th>
                  <th scope="col">Porte</th>
                  <th scope="col">Gestor</th>
                  <th scope="col">Data de entrada</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>

              <tbody>
                {filtrados.map((cliente) => (
                  <tr key={cliente.id}>
                    <td>
                      <button
                        type="button"
                        className="cliente-empresa cliente-link"
                        aria-label={`Abrir ficha de ${cliente.empresa}`}
                        onClick={() => {
                          setSucesso("");
                          setClienteSelecionado(cliente.id);
                        }}
                      >
                        <span className="cliente-avatar">
                          <Building2 size={19} />
                        </span>

                        <strong>
                          {cliente.empresa}
                        </strong>
                      </button>
                    </td>

                    <td>{cliente.cidade || "—"}</td>

                    <td>{cliente.porte || "—"}</td>

                    <td>
                      {cliente.gestor || "Não atribuído"}
                    </td>

                    <td>
                      {formatarData(cliente.inicio_em)}
                    </td>

                    <td>
                      <span
                        className={`cliente-status ${cliente.status}`}
                      >
                        {cliente.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filtrados.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      Nenhum cliente encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!carregando && !erro && (
          <div
            className="clientes-rodape"
            role="status"
          >
            Exibindo {filtrados.length} de{" "}
            {clientes.length} clientes
          </div>
        )}
      </section>

      {cadastroAberto && (
        <CadastroCliente
          onFechar={() => setCadastroAberto(false)}
          onSalvo={() => {
            setSucesso("Cliente cadastrado com sucesso!");
            atualizarClientes();
          }}
        />
      )}
    </section>
  );
}