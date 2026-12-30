import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  ListTodo,
  Clock,
  AlertCircle,
  CheckCircle,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  CalendarDays,
  X,
  Save,
} from "lucide-react";

import {
  buscarTarefas,
  buscarProdutividade,
  buscarOpcoesTarefas,
  buscarReunioes,
  cadastrarTarefa,
  movimentarTarefa,
  agendarReuniao,
} from "../services/tarefasApi";

import type {
  Tarefa,
  Produtividade,
  OpcoesTarefas,
  Reuniao,
} from "../services/tarefasApi";

import Dica from "../components/Dica";
import FiltroAtivo from "../components/FiltroAtivo";

import "./Comercial.css";
import "./Financeiro.css";
import RegistroReuniao from "../components/RegistroReuniao";

import "./Tarefas.css";
import "../components/CadastroCliente.css";

type Aba = "quadro" | "produtividade" | "agenda";

function formatarData(data: string | null) {
  if (!data) return "—";

  const dia = data.slice(0, 10).split("-").reverse().join("/");
  const horario = data.length > 10 ? ` ${data.slice(11, 16)}` : "";

  return dia + horario;
}

export default function Tarefas({
  filtroInicial = "",
}: {
  filtroInicial?: string;
}) {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [produtividade, setProdutividade] = useState<Produtividade[]>([]);
  const [reunioes, setReunioes] = useState<Reuniao[]>([]);
  const [opcoes, setOpcoes] = useState<OpcoesTarefas | null>(null);

  const [aba, setAba] = useState<Aba>("quadro");
  const [busca, setBusca] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [prioridade, setPrioridade] = useState("");
  const [situacao, setSituacao] = useState(filtroInicial);
  const [pagina, setPagina] = useState(1);

  const [atualizacao, setAtualizacao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [movendo, setMovendo] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [erroModal, setErroModal] = useState("");

  const [modalAberto, setModalAberto] =
    useState<"tarefa" | "reuniao" | null>(null);

  const [salvando, setSalvando] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  // Consulta dos dados
  useEffect(() => {
    let ativo = true;

    Promise.all([
      buscarTarefas(),
      buscarProdutividade(),
      buscarOpcoesTarefas(),
      buscarReunioes(),
    ])
      .then(([lista, equipe, configuracoes, agenda]) => {
        if (ativo) {
          setTarefas(lista);
          setProdutividade(equipe);
          setOpcoes(configuracoes);
          setReunioes(agenda);
        }
      })
      .catch(() => {
        if (ativo) {
          setErro("Não foi possível carregar os dados.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  // Abertura dos formulários
  useEffect(() => {
    const janela = modal.current;

    if (modalAberto && janela) {
      janela.showModal();
    }

    return () => janela?.close();
  }, [modalAberto]);

  const filtradas = tarefas.filter((tarefa) => {
    const texto = [
      tarefa.titulo,
      tarefa.cliente,
      tarefa.responsavel,
      tarefa.area,
      tarefa.servico,
    ]
      .join(" ")
      .toLowerCase();

    return (
      texto.includes(busca.trim().toLowerCase()) &&
      (!responsavel || tarefa.responsavel === responsavel) &&
      (!prioridade || tarefa.prioridade === prioridade) &&
      (!situacao || tarefa.situacao === situacao)
    );
  });

  const concluidas = tarefas.filter(
    (tarefa) => tarefa.situacao === "Concluída"
  ).length;

  const atrasadas = tarefas.filter(
    (tarefa) => tarefa.situacao === "Atrasada"
  ).length;

  const abertas = tarefas.length - concluidas;

  const nomesResponsaveis = [
    ...new Set(
      tarefas
        .map((tarefa) => tarefa.responsavel)
        .filter((nome): nome is string => Boolean(nome))
    ),
  ].sort();

  // Movimentação do Kanban
  async function mover(tarefa: Tarefa, colunaId: number) {
    if (
      movendo ||
      carregando ||
      tarefa.coluna_id === colunaId
    ) {
      return;
    }

    setMovendo(true);
    setErro("");
    setSucesso("");

    try {
      await movimentarTarefa(tarefa.id, colunaId);

      setSucesso("Tarefa movimentada com sucesso!");
      atualizar();
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível movimentar a tarefa."
      );
    } finally {
      setMovendo(false);
    }
  }

  function abrirFormulario(tipo: "tarefa" | "reuniao") {
    setErroModal("");
    setSucesso("");
    setModalAberto(tipo);
  }

  function trocarAba(novaAba: Aba) {
    setAba(novaAba);
    setBusca("");
    setResponsavel("");
    setPrioridade("");
    setSituacao("");
    setPagina(1);
  }

  // Cadastro das tarefas e reuniões
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setSalvando(true);
    setErroModal("");

    const formulario = new FormData(evento.currentTarget);

    const campo = (nome: string) =>
      String(formulario.get(nome) ?? "").trim();

    try {
      if (modalAberto === "tarefa") {
        await cadastrarTarefa({
          titulo: campo("titulo"),
          cliente_id: Number(campo("cliente")),
          responsavel_id: Number(campo("responsavel")),
          servico_id: campo("servico")
            ? Number(campo("servico"))
            : null,
          area: campo("area"),
          prioridade: campo("prioridade"),
          prazo: campo("prazo"),
        });

        setSucesso("Tarefa cadastrada com sucesso!");
      } else if (modalAberto === "reuniao") {
        await agendarReuniao({
          cliente_id: Number(campo("cliente")),
          responsavel_id: Number(campo("responsavel")),
          assunto: campo("assunto"),
          data_hora: campo("data_hora"),
        });

        setSucesso("Reunião agendada com sucesso!");
      }

      setModalAberto(null);
      atualizar();
    } catch (erro) {
      setErroModal(
        erro instanceof Error
          ? erro.message
          : "Não foi possível salvar."
      );
    } finally {
      setSalvando(false);
    }
  }

  const agendaFiltrada = reunioes.filter((reuniao) =>
    [
      reuniao.assunto,
      reuniao.empresa,
      reuniao.responsavel,
      reuniao.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(busca.trim().toLowerCase())
  );

  const totalPaginas = Math.max(
    1,
    Math.ceil(agendaFiltrada.length / 15)
  );

  const paginaAtual = Math.min(pagina, totalPaginas);

  const agendaVisivel = agendaFiltrada.slice(
    (paginaAtual - 1) * 15,
    paginaAtual * 15
  );

  return (
    <section className="comercial-page tarefas-page">
      <header className="comercial-header">
        <div>
          <h1>Tarefas</h1>
          <p>Gestão de atividades, equipe e reuniões</p>
        </div>

        <div className="comercial-acoes">
          <button
            className="comercial-atualizar"
            disabled={carregando || movendo}
            onClick={atualizar}
          >
            <RefreshCw size={17} />
            Atualizar
          </button>

          <button
            className="comercial-novo"
            disabled={!opcoes}
            onClick={() => abrirFormulario(
              aba === "agenda" ? "reuniao" : "tarefa"
            )}
          >
            <Plus size={19} />
            {aba === "agenda" ? "Nova reunião" : "Nova tarefa"}
          </button>
        </div>
      </header>

      {/* Indicadores da equipe */}
      <div className="comercial-indicadores">
        <article>
          <ListTodo size={22} />
          <span>Total de tarefas</span>
          <strong>{carregando ? "—" : tarefas.length}</strong>
        </article>

        <article>
          <Clock size={22} />
          <span>Tarefas abertas</span>
          <strong>{carregando ? "—" : abertas}</strong>
        </article>

        <article className="indicador-ganhos">
          <CheckCircle size={22} />
          <span>Concluídas</span>
          <strong>{carregando ? "—" : concluidas}</strong>
        </article>

        <article>
          <AlertCircle size={22} />
          <span>Atrasadas<Dica nome="Tarefas atrasadas" /></span>
          <strong>{carregando ? "—" : atrasadas}</strong>
        </article>
      </div>

      <nav className="financeiro-abas" aria-label="Produtividade">
        <button
          className={aba === "quadro" ? "selecionada" : ""}
          aria-pressed={aba === "quadro"}
          onClick={() => trocarAba("quadro")}
        >
          Quadro de tarefas
        </button>

        <button
          className={aba === "produtividade" ? "selecionada" : ""}
          aria-pressed={aba === "produtividade"}
          onClick={() => trocarAba("produtividade")}
        >
          Produtividade da equipe
        </button>

        <button
          className={aba === "agenda" ? "selecionada" : ""}
          aria-pressed={aba === "agenda"}
          onClick={() => trocarAba("agenda")}
        >
          Agenda de reuniões
        </button>
      </nav>

      {erro && (
        <div className="comercial-erro" role="alert">{erro}</div>
      )}

      {sucesso && (
        <div className="comercial-sucesso" role="status">{sucesso}</div>
      )}

      {carregando && <p role="status">Carregando atividades...</p>}

      {/* Quadro de tarefas */}
      {!carregando && aba === "quadro" && opcoes && (
        <>
          <div className="comercial-filtros">
            <div className="comercial-busca">
              <Search size={18} />

              <input
                aria-label="Pesquisar tarefas"
                placeholder="Pesquisar atividade..."
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
              />
            </div>

            <select
              aria-label="Responsável"
              value={responsavel}
              onChange={(evento) => setResponsavel(evento.target.value)}
            >
              <option value="">Todos os responsáveis</option>

              {nomesResponsaveis.map((nome) => (
                <option key={nome} value={nome}>{nome}</option>
              ))}
            </select>

            <select
              aria-label="Prioridade"
              value={prioridade}
              onChange={(evento) => setPrioridade(evento.target.value)}
            >
              <option value="">Todas as prioridades</option>

              {opcoes.prioridades.map((item) => (
                <option key={item.prioridade} value={item.prioridade}>
                  {item.prioridade}
                </option>
              ))}
            </select>

            <select
              aria-label="Situação"
              className={situacao ? "filtrando" : ""}
              value={situacao}
              onChange={(evento) => setSituacao(evento.target.value)}
            >
              <option value="">Todas as situações</option>
              <option value="Atrasada">Atrasadas</option>
              <option value="Em aberto">Em aberto</option>
              <option value="Concluída">Concluídas</option>
            </select>

            <span>{filtradas.length} tarefas</span>
          </div>

          {situacao === "Atrasada" && (
            <FiltroAtivo
              texto="Mostrando somente as tarefas atrasadas"
              onLimpar={() => setSituacao("")}
            />
          )}

          <div className="kanban tarefas-kanban">
            {opcoes.etapas.map((etapa) => {
              const lista = filtradas.filter(
                (tarefa) => tarefa.coluna_id === etapa.id
              );

              return (
                <section
                  key={etapa.id}
                  className={`kanban-coluna ${etapa.tipo}`}
                  onDragOver={(evento) => evento.preventDefault()}
                  onDrop={(evento) => {
                    evento.preventDefault();

                    const id = Number(
                      evento.dataTransfer.getData("text/plain")
                    );

                    const tarefa = tarefas.find((item) => item.id === id);

                    if (tarefa) void mover(tarefa, etapa.id);
                  }}
                >
                  <header className="kanban-coluna-header">
                    <div className="kanban-etapa">
                      <h2>{etapa.nome}</h2>
                      <span>{lista.length}</span>
                    </div>
                  </header>

                  <div className="kanban-cartoes">
                    {lista.map((tarefa) => (
                      <article
                        key={tarefa.id}
                        className="kanban-card tarefa-card"
                        draggable={!movendo && !carregando}
                        onDragStart={(evento) => {
                          evento.dataTransfer.setData(
                            "text/plain",
                            String(tarefa.id)
                          );
                          evento.dataTransfer.effectAllowed = "move";
                        }}
                      >
                        <div className="tarefa-prioridade">
                          {tarefa.prioridade}
                        </div>

                        <h3>{tarefa.titulo}</h3>

                        <span className="tarefa-cliente">
                          {tarefa.cliente}
                        </span>

                        <div className="kanban-detalhes">
                          <span>
                            <UserRound size={14} />
                            {tarefa.responsavel || "Sem responsável"}
                          </span>

                          <span>
                            <CalendarDays size={14} />
                            {formatarData(tarefa.prazo)}
                          </span>

                          <span>{tarefa.area}</span>
                        </div>

                        {tarefa.situacao === "Atrasada" && (
                          <span className="tarefa-atrasada">
                            Prazo atrasado
                          </span>
                        )}

                        <select
                          aria-label={`Mover tarefa ${tarefa.titulo}`}
                          value={tarefa.coluna_id}
                          disabled={movendo}
                          onChange={(evento) =>
                            void mover(tarefa, Number(evento.target.value))
                          }
                        >
                          {opcoes.etapas.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.nome}
                            </option>
                          ))}
                        </select>
                      </article>
                    ))}

                    {lista.length === 0 && (
                      <p className="kanban-vazio">Nenhuma tarefa</p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      {/* Produtividade */}
      {!carregando && aba === "produtividade" && (
        <section className="financeiro-card">
          <h2>Desempenho por responsável</h2>

          <div className="financeiro-tabela-wrapper">
            <table className="financeiro-tabela">
              <thead>
                <tr>
                  <th>Responsável</th>
                  <th>Total</th>
                  <th>Concluídas</th>
                  <th>Abertas</th>
                  <th>Atrasadas</th>
                  <th>
                    Taxa de conclusão
                    <Dica nome="Taxa de conclusão" />
                  </th>
                </tr>
              </thead>

              <tbody>
                {produtividade.map((pessoa, indice) => (
                  <tr key={`${pessoa.responsavel}-${indice}`}>
                    <td>{pessoa.responsavel}</td>
                    <td>{pessoa.total}</td>
                    <td>{pessoa.concluidas}</td>
                    <td>{pessoa.abertas}</td>
                    <td>{pessoa.atrasadas}</td>

                    <td>
                      <div className="tarefa-progresso">
                        <div>
                          <div
                            style={{
                              width: `${pessoa.taxa_conclusao}%`,
                            }}
                          />
                        </div>

                        <strong>
                          {Number(pessoa.taxa_conclusao).toLocaleString("pt-BR")}%
                        </strong>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Agenda */}
      {!carregando && aba === "agenda" && (
        <section className="financeiro-card">
          <header className="financeiro-card-header">
            <h2>Agenda comercial</h2>

            <div className="financeiro-busca">
              <Search size={17} />

              <input
                aria-label="Pesquisar reuniões"
                placeholder="Pesquisar reunião..."
                value={busca}
                onChange={(evento) => {
                  setBusca(evento.target.value);
                  setPagina(1);
                }}
              />
            </div>
          </header>

          <div className="financeiro-tabela-wrapper">
            <table className="financeiro-tabela">
              <thead>
                <tr>
                  <th>Assunto</th>
                  <th>Empresa</th>
                  <th>Responsável</th>
                  <th>Data e horário</th>
                  <th>Status</th>
                  <th>Resultado</th>
                </tr>
              </thead>

              <tbody>
                {agendaVisivel.map((reuniao) => (
                  <tr key={reuniao.id}>
                    <td>{reuniao.assunto}</td>
                    <td>{reuniao.empresa || "—"}</td>
                    <td>{reuniao.responsavel || "—"}</td>
                    <td>{formatarData(reuniao.data_hora)}</td>
                    <td>
                      <RegistroReuniao
                        reuniao={reuniao}
                        onSalvo={atualizar}
                      />
                    </td>
                    <td>{reuniao.resultado || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {agendaFiltrada.length === 0 && (
            <p>Nenhuma reunião encontrada.</p>
          )}

          <div className="financeiro-paginacao">
            <span>{agendaFiltrada.length} reuniões</span>

            <button
              disabled={paginaAtual === 1}
              onClick={() => setPagina(paginaAtual - 1)}
            >
              Anterior
            </button>

            <span>{paginaAtual} de {totalPaginas}</span>

            <button
              disabled={paginaAtual === totalPaginas}
              onClick={() => setPagina(paginaAtual + 1)}
            >
              Próxima
            </button>
          </div>
        </section>
      )}

      {/* Formulários */}
      {modalAberto && opcoes && (
        <dialog
          ref={modal}
          className="cadastro-modal"
          aria-labelledby="titulo-tarefa"
          onCancel={(evento) => {
            evento.preventDefault();
            if (!salvando) setModalAberto(null);
          }}
        >
          <header className="cadastro-header">
            <div className="cadastro-icone">
              {modalAberto === "tarefa"
                ? <ListTodo size={24} />
                : <CalendarDays size={24} />}
            </div>

            <div>
              <h2 id="titulo-tarefa">
                {modalAberto === "tarefa"
                  ? "Nova tarefa"
                  : "Agendar reunião"}
              </h2>
            </div>

            <button
              type="button"
              className="cadastro-fechar"
              aria-label="Fechar formulário"
              disabled={salvando}
              onClick={() => setModalAberto(null)}
            >
              <X size={22} />
            </button>
          </header>

          <form onSubmit={salvar}>
            <h3>Informações da atividade</h3>

            <div className="cadastro-grid">
              <label>
                Cliente *
                <select name="cliente" required>
                  <option value="">Selecionar cliente</option>

                  {opcoes.clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.empresa}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Responsável *
                <select name="responsavel" required>
                  <option value="">Selecionar responsável</option>

                  {opcoes.usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nome}
                    </option>
                  ))}
                </select>
              </label>

              {modalAberto === "tarefa" ? (
                <>
                  <label>
                    Título *
                    <input name="titulo" required maxLength={250} />
                  </label>

                  <label>
                    Prazo *
                    <input name="prazo" type="date" required />
                  </label>

                  <label>
                    Área *
                    <select name="area" required>
                      <option value="">Selecionar área</option>

                      {opcoes.areas.map((item) => (
                        <option key={item.area} value={item.area}>
                          {item.area}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Prioridade *
                    <select name="prioridade" required>
                      <option value="">Selecionar prioridade</option>

                      {opcoes.prioridades.map((item) => (
                        <option
                          key={item.prioridade}
                          value={item.prioridade}
                        >
                          {item.prioridade}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Serviço
                    <select name="servico">
                      <option value="">Selecionar serviço</option>

                      {opcoes.servicos.map((servico) => (
                        <option key={servico.id} value={servico.id}>
                          {servico.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Assunto *
                    <input name="assunto" required maxLength={250} />
                  </label>

                  <label>
                    Data e horário *
                    <input
                      name="data_hora"
                      type="datetime-local"
                      required
                    />
                  </label>
                </>
              )}
            </div>

            {erroModal && (
              <div className="cadastro-erro" role="alert">
                {erroModal}
              </div>
            )}

            <footer className="cadastro-footer">
              <button
                type="button"
                className="cadastro-cancelar"
                disabled={salvando}
                onClick={() => setModalAberto(null)}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="cadastro-salvar"
                disabled={salvando}
              >
                <Save size={18} />
                {salvando ? "Salvando..." : "Confirmar"}
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </section>
  );
}