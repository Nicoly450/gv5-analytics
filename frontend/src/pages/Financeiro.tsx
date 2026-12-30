import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  Plus,
  RefreshCw,
  Search,
  X,
  CheckCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import {
  buscarFinanceiro,
  cadastrarDespesa,
  registrarRecebimento,
  registrarPagamento,
} from "../services/financeiroApi";

import type { PainelFinanceiro } from "../services/financeiroApi";

import Dica from "../components/Dica";
import { dicas } from "../components/dicas";
import FiltroAtivo from "../components/FiltroAtivo";
import Valor from "../components/Valor";

import "../components/CadastroCliente.css";
import "./Financeiro.css";

type Aba = "visao" | "receber" | "pagar";

type Operacao =
  | { tipo: "nova" }
  | {
      tipo: "receber" | "pagar";
      id: number;
      titulo: string;
      valor: number;
    };

const moeda = (valor: number) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function formatarData(data: string | null) {
  if (!data) return "—";
  return data.slice(0, 10).split("-").reverse().join("/");
}

function dataAtual() {
  const hoje = new Date();

  return [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, "0"),
    String(hoje.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function Financeiro({
  filtroInicial = "",
}: {
  filtroInicial?: string;
}) {
  const [dados, setDados] = useState<PainelFinanceiro | null>(null);

  const [aba, setAba] = useState<Aba>(
    filtroInicial ? "receber" : "visao"
  );
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");

  const [periodo, setPeriodo] = useState({
    inicio: "",
    fim: "",
  });

  const [grafico, setGrafico] = useState<"competencia" | "caixa">(
    "competencia"
  );

  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState(filtroInicial || "todos");
  const [pagina, setPagina] = useState(1);
  const [atualizacao, setAtualizacao] = useState(0);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [operacao, setOperacao] = useState<Operacao | null>(null);
  const [erroOperacao, setErroOperacao] = useState("");
  const [salvando, setSalvando] = useState(false);

  const modal = useRef<HTMLDialogElement>(null);

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  // Consulta dos dados financeiros
  useEffect(() => {
    let ativo = true;

    buscarFinanceiro(periodo.inicio, periodo.fim)
      .then((resultado) => {
        if (ativo) setDados(resultado);
      })
      .catch(() => {
        if (ativo) {
          setErro("Não foi possível carregar os dados financeiros.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [periodo, atualizacao]);

  useEffect(() => {
    const janela = modal.current;

    if (operacao && janela) {
      janela.showModal();
    }

    return () => janela?.close();
  }, [operacao]);

  function abrirOperacao(novaOperacao: Operacao) {
    setErroOperacao("");
    setSucesso("");
    setOperacao(novaOperacao);
  }

  function selecionarAba(novaAba: Aba) {
    setAba(novaAba);
    setBusca("");
    setStatus("todos");
    setPagina(1);
  }

  // Cadastro e baixa de pagamentos
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!operacao || salvando) return;

    setSalvando(true);
    setErroOperacao("");

    const formulario = new FormData(evento.currentTarget);

    const campo = (nome: string) =>
      String(formulario.get(nome) ?? "").trim();

    try {
      if (operacao.tipo === "nova") {
        await cadastrarDespesa({
          categoria: campo("categoria"),
          descricao: campo("descricao"),
          valor: Number(campo("valor")),
          tipo: campo("tipo"),
          data_competencia: campo("competencia"),
          vencimento: campo("vencimento"),
        });

        setSucesso("Despesa cadastrada com sucesso!");
      } else if (operacao.tipo === "receber") {
        await registrarRecebimento(
          operacao.id,
          campo("data_pagamento"),
          campo("forma_pagamento")
        );

        setSucesso("Recebimento registrado com sucesso!");
      } else {
        await registrarPagamento(
          operacao.id,
          campo("data_pagamento")
        );

        setSucesso("Pagamento registrado com sucesso!");
      }

      setOperacao(null);
      atualizar();
    } catch (erro) {
      setErroOperacao(
        erro instanceof Error
          ? erro.message
          : "Não foi possível concluir a operação."
      );
    } finally {
      setSalvando(false);
    }
  }

  const resumo = dados?.resumo;

  const indicadores = resumo
    ? [
        {
          nome: "Faturamento",
          valor: moeda(resumo.faturamento),
          Icone: TrendingUp,
        },
        {
          nome: "Mensalidades recebidas",
          valor: moeda(resumo.recebido),
          Icone: Wallet,
          cor: "positivo",
        },
        {
          nome: "Contas a receber",
          valor: moeda(resumo.a_receber),
          Icone: ArrowDownLeft,
        },
        {
          nome: "Contas a pagar",
          valor: moeda(resumo.a_pagar),
          Icone: ArrowUpRight,
        },
        {
          nome: "Despesas",
          valor: moeda(resumo.despesas),
          Icone: TrendingDown,
        },
        {
          nome: "Resultado por competência",
          valor: moeda(resumo.resultado_competencia),
          Icone: TrendingUp,
          cor: resumo.resultado_competencia >= 0 ? "positivo" : "negativo",
        },
        {
          nome: "Entradas de caixa",
          valor: moeda(resumo.entradas_caixa),
          Icone: ArrowDownLeft,
          cor: "positivo",
        },
        {
          nome: "Saídas de caixa",
          valor: moeda(resumo.saidas_caixa),
          Icone: ArrowUpRight,
        },
        {
          nome: "Fluxo de caixa líquido",
          valor: moeda(resumo.caixa_liquido),
          Icone: Wallet,
          cor: resumo.caixa_liquido >= 0 ? "positivo" : "negativo",
        },
        {
          nome: "Mensalidades em atraso",
          valor: moeda(resumo.receitas_atrasadas),
          Icone: AlertCircle,
          cor: "negativo",
        },
        {
          nome: "Inadimplência por valor",
          valor:
            resumo.inadimplencia === null
              ? "—"
              : `${resumo.inadimplencia.toLocaleString("pt-BR")}%`,
          Icone: AlertCircle,
          cor: "negativo",
        },
        {
          nome: "Mensalidade média",
          valor: moeda(resumo.ticket_medio),
          Icone: Wallet,
        },
      ]
    : [];

  // Padronização das tabelas
  const registros =
    aba === "receber"
      ? (dados?.mensalidades || []).map((item) => ({
          id: item.id,
          titulo: item.cliente || "Cliente não informado",
          descricao: item.competencia,
          valor: item.total,
          vencimento: item.vencimento,
          pagamento: item.pago_em,
          status: item.status,
        }))
      : (dados?.despesas || []).map((item) => ({
          id: item.id,
          titulo: item.descricao,
          descricao: item.categoria,
          valor: item.valor,
          vencimento: item.vencimento,
          pagamento: item.pago_em,
          status: item.status,
        }));

  const filtrados = registros.filter((registro) => {
    const texto = [
      registro.titulo,
      registro.descricao,
    ]
      .join(" ")
      .toLowerCase();

    return (
      texto.includes(busca.trim().toLowerCase()) &&
      (status === "todos" || registro.status === status)
    );
  });

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / 15));
  const paginaAtual = Math.min(pagina, totalPaginas);

  const visiveis = filtrados.slice(
    (paginaAtual - 1) * 15,
    paginaAtual * 15
  );

  return (
    <section className="financeiro-page">

      <header className="financeiro-header">
        <div>
          <h1>Financeiro</h1>
          <p>Gestão de receitas, despesas e movimentações de caixa</p>
        </div>

        <div className="financeiro-acoes">
          <button
            className="financeiro-secundario"
            disabled={carregando}
            onClick={atualizar}
          >
            <RefreshCw size={17} />
            Atualizar
          </button>

          <button
            className="financeiro-primario"
            onClick={() => abrirOperacao({ tipo: "nova" })}
          >
            <Plus size={19} />
            Nova despesa
          </button>
        </div>
      </header>

      {/* Período de análise */}
      <form
        className="financeiro-filtros"
        onSubmit={(evento) => {
          evento.preventDefault();

          if (inicio && fim && inicio > fim) {
            setErro("Selecione um período válido.");
            return;
          }

          setPagina(1);
          setPeriodo({ inicio, fim });
          atualizar();
        }}
      >
        <label>
          Mês inicial
          <input
            type="month"
            value={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
        </label>

        <label>
          Mês final
          <input
            type="month"
            value={fim}
            onChange={(evento) => setFim(evento.target.value)}
          />
        </label>

        <button className="financeiro-primario" type="submit">
          Aplicar período
        </button>

        <button
          className="financeiro-secundario"
          type="button"
          onClick={() => {
            setInicio("");
            setFim("");
            setPeriodo({ inicio: "", fim: "" });
            atualizar();
            setPagina(1);
          }}
        >
          Limpar
        </button>
      </form>

      <nav className="financeiro-abas" aria-label="Seções financeiras">
        <button
          className={aba === "visao" ? "selecionada" : ""}
          aria-pressed={aba === "visao"}
          onClick={() => selecionarAba("visao")}
        >
          Visão financeira
        </button>

        <button
          className={aba === "receber" ? "selecionada" : ""}
          aria-pressed={aba === "receber"}
          onClick={() => selecionarAba("receber")}
        >
          Contas a receber
        </button>

        <button
          className={aba === "pagar" ? "selecionada" : ""}
          aria-pressed={aba === "pagar"}
          onClick={() => selecionarAba("pagar")}
        >
          Contas a pagar
        </button>
      </nav>

      {erro && <p className="financeiro-erro" role="alert">{erro}</p>}

      {sucesso && (
        <div className="financeiro-sucesso" role="status">
          {sucesso}
        </div>
      )}

      {carregando && <p role="status">Carregando dados financeiros...</p>}

      {!carregando && !erro && dados && (
        <>
          {aba === "visao" ? (
            <>
              <div className="financeiro-indicadores">
                {indicadores.map(({ nome, valor, Icone, cor }) => (
                  <article key={nome} className={cor || ""}>
                    <Icone size={22} />
                    <span>
                      {nome}
                      {dicas[nome] && <Dica nome={nome} />}
                    </span>
                    <Valor>{valor}</Valor>
                  </article>
                ))}
              </div>

              <section className="financeiro-card">
                <header className="financeiro-card-header">
                  <h2>
                    {grafico === "competencia"
                      ? "Faturamento × despesas"
                      : "Entradas × saídas de caixa"}
                    <Dica nome="Competência e caixa" />
                  </h2>

                  <select
                    aria-label="Regime financeiro"
                    value={grafico}
                    onChange={(evento) =>
                      setGrafico(evento.target.value as "competencia" | "caixa")
                    }
                  >
                    <option value="competencia">Competência</option>
                    <option value="caixa">Caixa</option>
                  </select>
                </header>

                <ResponsiveContainer width="100%" height={330}>
                  <BarChart data={dados.evolucao_mensal}>
                    <CartesianGrid stroke="#303035" strokeDasharray="3 3" />

                    <XAxis dataKey="mes" stroke="#a1a1aa" fontSize={11} />

                    <YAxis
                      stroke="#a1a1aa"
                      fontSize={11}
                      tickFormatter={(valor) =>
                        `${Number(valor) / 1000}k`
                      }
                    />

                    <Tooltip
                      formatter={(valor) => moeda(Number(valor))}
                      contentStyle={{
                        background: "#202024",
                        border: "1px solid #39393e",
                        borderRadius: 10,
                        color: "#fff",
                      }}
                    />

                    <Legend />

                    <Bar
                      dataKey={grafico === "competencia" ? "faturamento" : "entradas"}
                      name={grafico === "competencia" ? "Faturamento" : "Entradas"}
                      fill="#34d399"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey={grafico === "competencia" ? "despesas" : "saidas"}
                      name={grafico === "competencia" ? "Despesas" : "Saídas"}
                      fill="#ed233c"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </section>

              <section className="financeiro-card">
                <h2>Despesas por categoria</h2>

                {dados.categorias.map((categoria) => (
                  <div className="financeiro-categoria" key={categoria.categoria}>
                    <div>
                      <span>{categoria.categoria || "Sem categoria"}</span>
                      <strong>{moeda(categoria.total)}</strong>
                    </div>

                    <div className="financeiro-trilho">
                      <div
                        style={{
                          width: `${
                            dados.resumo.despesas > 0
                              ? Math.min(
                                  100,
                                  categoria.total / dados.resumo.despesas * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </section>
            </>
          ) : (
            <section className="financeiro-card">
              <header className="financeiro-card-header">
                <h2>
                  {aba === "receber" ? "Mensalidades" : "Despesas"}
                </h2>

                <div className="financeiro-tabela-filtros">
                  <div className="financeiro-busca">
                    <Search size={17} />
                    <input
                      placeholder="Pesquisar registro..."
                      aria-label="Pesquisar registro financeiro"
                      value={busca}
                      onChange={(evento) => {
                        setBusca(evento.target.value);
                        setPagina(1);
                      }}
                    />
                  </div>

                  <select
                    aria-label="Filtrar situação"
                    className={status === "todos" ? "" : "filtrando"}
                    value={status}
                    onChange={(evento) => {
                      setStatus(evento.target.value);
                      setPagina(1);
                    }}
                  >
                    <option value="todos">Todos os status</option>
                    <option value="pago">Pago</option>
                    <option value="pendente">Pendente</option>
                    <option value="atrasado">Atrasado</option>
                  </select>
                </div>
              </header>

              {status === "atrasado" && (
                <FiltroAtivo
                  texto={
                    "Mostrando somente " +
                    (aba === "receber" ? "mensalidades" : "despesas") +
                    " em atraso: " +
                    moeda(filtrados.reduce(
                      (total, item) => total + Number(item.valor),
                      0
                    ))
                  }
                  onLimpar={() => {
                    setStatus("todos");
                    setPagina(1);
                  }}
                />
              )}

              <div className="financeiro-tabela-wrapper">
                <table className="financeiro-tabela com-acoes">
                  <thead>
                    <tr>
                      <th>{aba === "receber" ? "Cliente" : "Descrição"}</th>
                      <th>{aba === "receber" ? "Competência" : "Categoria"}</th>
                      <th>Valor</th>
                      <th>Vencimento</th>
                      <th>Pagamento</th>
                      <th>Status</th>
                      <th>Ações</th>
                    </tr>
                  </thead>

                  <tbody>
                    {visiveis.map((registro) => (
                      <tr key={registro.id}>
                        <td>{registro.titulo}</td>
                        <td>{registro.descricao}</td>
                        <td>{moeda(registro.valor)}</td>
                        <td>{formatarData(registro.vencimento)}</td>
                        <td>{formatarData(registro.pagamento)}</td>

                        <td>
                          <span className={`financeiro-status ${registro.status}`}>
                            {registro.status}
                          </span>
                        </td>

                        <td>
                          {registro.status !== "pago" ? (
                            <button
                              className="financeiro-baixa"
                              aria-label={`${
                                aba === "receber" ? "Receber" : "Pagar"
                              } ${registro.titulo}`}
                              onClick={() =>
                                abrirOperacao({
                                  tipo: aba === "receber" ? "receber" : "pagar",
                                  id: registro.id,
                                  titulo: registro.titulo,
                                  valor: registro.valor,
                                })
                              }
                            >
                              <CheckCircle size={16} />
                              <span>
                                {aba === "receber" ? "Receber" : "Pagar"}
                              </span>
                            </button>
                          ) : (
                            <span className="financeiro-concluido">
                              Concluído
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filtrados.length === 0 && <p>Nenhum registro encontrado.</p>}

              <div className="financeiro-paginacao">
                <span>{filtrados.length} registros</span>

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
        </>
      )}

      {/* Formulário de operações */}
      {operacao && (
        <dialog
          ref={modal}
          className="cadastro-modal"
          aria-labelledby="titulo-financeiro"
          onCancel={(evento) => {
            evento.preventDefault();
            if (!salvando) setOperacao(null);
          }}
        >
          <header className="cadastro-header">
            <div className="cadastro-icone">
              <Wallet size={25} />
            </div>

            <div>
              <h2 id="titulo-financeiro">
                {operacao.tipo === "nova"
                  ? "Nova despesa"
                  : operacao.tipo === "receber"
                    ? "Registrar recebimento"
                    : "Registrar pagamento"}
              </h2>
            </div>

            <button
              type="button"
              className="cadastro-fechar"
              aria-label="Fechar"
              disabled={salvando}
              onClick={() => setOperacao(null)}
            >
              <X size={22} />
            </button>
          </header>

          <form onSubmit={salvar}>
            {operacao.tipo === "nova" ? (
              <>
                <h3>Informações da despesa</h3>

                <div className="cadastro-grid">
                  <label>
                    Categoria *
                    <input name="categoria" required />
                  </label>

                  <label>
                    Descrição *
                    <input name="descricao" required />
                  </label>

                  <label>
                    Valor (R$) *
                    <input
                      name="valor"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                    />
                  </label>

                  <label>
                    Tipo *
                    <input
                      name="tipo"
                      placeholder="Ex.: Fixa ou variável"
                      required
                    />
                  </label>

                  <label>
                    Data de competência *
                    <input
                      name="competencia"
                      type="date"
                      defaultValue={dataAtual()}
                      required
                    />
                  </label>

                  <label>
                    Vencimento *
                    <input name="vencimento" type="date" required />
                  </label>
                </div>
              </>
            ) : (
              <>
                <h3>{operacao.titulo}</h3>

                <div className="financeiro-valor-operacao">
                  {moeda(operacao.valor)}
                </div>

                <div className="cadastro-grid">
                  <label>
                    Data do pagamento *
                    <input
                      name="data_pagamento"
                      type="date"
                      defaultValue={dataAtual()}
                      max={dataAtual()}
                      required
                    />
                  </label>

                  {operacao.tipo === "receber" && (
                    <label>
                      Forma de pagamento *
                      <select name="forma_pagamento" required>
                        <option value="">Selecionar</option>
                        <option value="Pix">Pix</option>
                        <option value="Boleto">Boleto</option>
                        <option value="Transferência">Transferência</option>
                        <option value="Cartão">Cartão</option>
                        <option value="Dinheiro">Dinheiro</option>
                      </select>
                    </label>
                  )}
                </div>

                <p>Esta operação registrará a baixa integral do valor.</p>
              </>
            )}

            {erroOperacao && (
              <div className="cadastro-erro" role="alert">
                {erroOperacao}
              </div>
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
                <CheckCircle size={18} />
                {salvando ? "Salvando..." : "Confirmar"}
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </section>
  );
}