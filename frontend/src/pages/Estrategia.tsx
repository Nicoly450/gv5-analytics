import { useEffect, useState } from "react";

import {
  Target,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Trophy,
  Activity,
  CalendarDays,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import {
  buscarPeriodos,
  buscarMetas,
  buscarGargalos,
  buscarPrevisao,
} from "../services/estrategiaApi";

import type {
  Periodo,
  Meta,
  Gargalos,
  Previsao,
} from "../services/estrategiaApi";

import Dica from "../components/Dica";
import Valor from "../components/Valor";

import "./Estrategia.css";

const indicadores = [
  { chave: "faturamento", nome: "Faturamento comercial" },
  { chave: "vendas", nome: "Vendas" },
  { chave: "novos_clientes", nome: "Novos clientes" },
  { chave: "conversoes", nome: "Conversões" },
  { chave: "reunioes", nome: "Reuniões realizadas" },
] as const;

type Indicador = (typeof indicadores)[number]["chave"];

const moeda = (valor: number) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const numero = (valor: number) =>
  Number(valor).toLocaleString("pt-BR");

function formatarValor(
  valor: number | null,
  indicador: Indicador
) {
  if (valor === null) return "—";

  return indicador === "faturamento"
    ? moeda(valor)
    : numero(valor);
}

function formatarData(data: string) {
  return data.slice(0, 10).split("-").reverse().join("/");
}

function formatarMes(mes: string) {
  const [ano, numeroMes] = mes.split("-");
  return `${numeroMes}/${ano}`;
}

export default function Estrategia({
  filtroInicial = "",
}: {
  filtroInicial?: string;
}) {
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [mes, setMes] = useState(filtroInicial);
  const [dia, setDia] = useState("");

  const [periodicidade, setPeriodicidade] =
    useState("mensal");

  const [consultaMetas, setConsultaMetas] = useState<{
    mes: string;
    atualizacao: number;
    dados: Meta[];
    erro: string;
  } | null>(null);
  const [gargalos, setGargalos] =
    useState<Gargalos | null>(null);

  const [previsao, setPrevisao] =
    useState<Previsao | null>(null);

  const [aba, setAba] = useState("metas");

  const [indicadorRanking, setIndicadorRanking] =
    useState<Indicador>("vendas");

  const [atualizacao, setAtualizacao] = useState(0);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");

  const resultadoMetas =
    consultaMetas?.mes === mes && consultaMetas.atualizacao === atualizacao
      ? consultaMetas
      : null;

  const carregandoMetas = Boolean(mes) && resultadoMetas === null;
  const metas = resultadoMetas?.dados ?? [];
  const erroMetas = resultadoMetas?.erro ?? "";

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  useEffect(() => {
    let ativo = true;

    Promise.all([
      buscarPeriodos(),
      buscarGargalos(),
      buscarPrevisao(),
    ])
      .then(([periodosApi, gargalosApi, previsaoApi]) => {
        if (!ativo) return;

        setPeriodos(periodosApi);
        setGargalos(gargalosApi);
        setPrevisao(previsaoApi);

        setMes((anterior) =>
          periodosApi.some((p) => p.mes === anterior)
            ? anterior
            : periodosApi[0]?.mes ?? ""
        );
      })
      .catch(() => {
        if (ativo) {
          setErro(
            "Não foi possível carregar os indicadores estratégicos."
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  useEffect(() => {
    if (!mes) return;

    let ativo = true;

    buscarMetas(mes)
      .then((dados) => {
        if (ativo) {
          setConsultaMetas({ mes, atualizacao, dados, erro: "" });
        }
      })
      .catch(() => {
        if (ativo) {
          setConsultaMetas({
            mes,
            atualizacao,
            dados: [],
            erro: "Não foi possível carregar as metas.",
          });
        }
      });

    return () => {
      ativo = false;
    };
  }, [mes, atualizacao]);

  const datasDisponiveis = [
    ...new Set(
      metas
        .filter((m) => m.periodicidade === "diaria")
        .map((m) => m.data_inicio.slice(0, 10))
    ),
  ].sort().reverse();

  const diaSelecionado = datasDisponiveis.includes(dia)
    ? dia
    : datasDisponiveis[0] ?? "";

  const metasFiltradas = metas.filter(
    (m) =>
      m.periodicidade === periodicidade &&
      (
        periodicidade !== "diaria" ||
        m.data_inicio.slice(0, 10) === diaSelecionado
      )
  );

  const metasGerais = metasFiltradas.filter(
    (m) => m.tipo_meta === "geral"
  );

  const ranking = metasFiltradas
    .filter(
      (m) =>
        m.tipo_meta === "individual" &&
        m[`percentual_${indicadorRanking}`] !== null
    )
    .sort(
      (a, b) =>
        Number(b[`percentual_${indicadorRanking}`]) -
        Number(a[`percentual_${indicadorRanking}`])
    );

  const dadosGrafico = (previsao?.historico ?? []).map(
    (item) => ({
      mes: formatarMes(item.mes),
      faturamento: item.faturamento,
      projetado: null as number | null,
    })
  );

  if (
    previsao &&
    previsao.faturamento_previsto !== null
  ) {
    dadosGrafico.push({
      mes: formatarMes(previsao.mes_projetado),
      faturamento: 0,
      projetado: previsao.faturamento_previsto,
    });
  }

  return (
    <section className="estrategia-page">
      <header className="estrategia-header">
        <div>
          <h1>Inteligência Estratégica</h1>
          <p>
            Metas, desempenho e projeções de crescimento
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

      {carregando && <p>Carregando indicadores...</p>}

      {erro && (
        <div className="estrategia-erro">{erro}</div>
      )}

      <div className="estrategia-kpis">
        <article className="estrategia-card">
          <Target size={23} />

          <span>Oportunidades abertas</span>

          <strong>
            {gargalos
              ? numero(gargalos.total_abertos)
              : "—"}
          </strong>
        </article>

        <article className="estrategia-card">
          <Trophy size={23} />

          <span>Negócios ganhos</span>

          <strong className="estrategia-verde">
            {gargalos
              ? numero(gargalos.total_ganhos)
              : "—"}
          </strong>
        </article>

        <article className="estrategia-card">
          <Activity size={23} />

          <span>Taxa de sucesso<Dica nome="Taxa de sucesso" /></span>

          <strong>
            {gargalos
              ? `${numero(gargalos.taxa_sucesso)}%`
              : "—"}
          </strong>
        </article>

        <article className="estrategia-card">
          <AlertTriangle size={23} />

          <span>
            Negócios estagnados
            <Dica nome="Negócios estagnados" />
          </span>

          <strong className="estrategia-vermelho">
            {gargalos
              ? numero(gargalos.total_estagnados)
              : "—"}
          </strong>
        </article>
      </div>

      <p className="estrategia-nota">
        Indicadores comerciais acumulados, independentes
        do período selecionado nas metas.
      </p>

      <nav className="estrategia-abas">
        {[
          ["metas", "Metas e resultados"],
          ["equipe", "Performance da equipe"],
          ["previsao", "Análise preditiva"],
          ["gargalos", "Diagnóstico comercial"],
        ].map(([chave, nome]) => (
          <button
            key={chave}
            className={aba === chave ? "ativa" : ""}
            onClick={() => setAba(chave)}
          >
            {nome}
          </button>
        ))}
      </nav>

      {(aba === "metas" || aba === "equipe") && (
        <div className="estrategia-filtros">
          <CalendarDays size={20} />

          <select
            aria-label="Mês das metas"
            value={mes}
            onChange={(e) => {
              setMes(e.target.value);
              setDia("");
            }}
          >
            {periodos.map((p) => (
              <option key={p.mes} value={p.mes}>
                {formatarMes(p.mes)}
              </option>
            ))}
          </select>

          <select
            value={periodicidade}
            onChange={(e) =>
              setPeriodicidade(e.target.value)
            }
          >
            <option value="mensal">Metas mensais</option>
            <option value="diaria">Metas diárias</option>
          </select>

          {periodicidade === "diaria" && (
            <select
              value={diaSelecionado}
              onChange={(e) => setDia(e.target.value)}
            >
              {datasDisponiveis.map((data) => (
                <option key={data} value={data}>
                  {formatarData(data)}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {(aba === "metas" || aba === "equipe") &&
        carregandoMetas && (
          <p>Carregando metas...</p>
        )}

      {(aba === "metas" || aba === "equipe") &&
        erroMetas && (
          <p className="estrategia-erro">{erroMetas}</p>
        )}

      {aba === "metas" && (
        <div className="estrategia-metas">

          {!carregandoMetas &&
            !metasGerais.length && (
              <p>Nenhuma meta geral para este período.</p>
            )}

          {metasGerais.map((meta) =>
            indicadores.map(({ chave, nome }) => {
              const objetivo = meta[`meta_${chave}`];
              const realizado = meta[`realizado_${chave}`];
              const percentual = meta[`percentual_${chave}`];
              const restante = meta[`restante_${chave}`];

              if (objetivo === null) return null;

              return (
                <article
                  className="estrategia-meta"
                  key={`${meta.id}-${chave}`}
                >
                  <div className="estrategia-meta-topo">
                    <Target size={22} />
                    <h3>{nome}</h3>
                  </div>

                  <Valor>{formatarValor(realizado, chave)}</Valor>

                  <p>
                    Meta: {formatarValor(objetivo, chave)}
                  </p>

                  <div className="estrategia-barra">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, percentual ?? 0)
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="estrategia-meta-rodape">
                    <span>
                      {percentual === null
                        ? "Sem cálculo"
                        : `${numero(percentual)}%`}
                    </span>

                    <span>
                      {percentual === null
                        ? "Definição pendente"
                        : percentual >= 100
                          ? "Meta atingida"
                          : `Faltam ${formatarValor(
                              restante,
                              chave
                            )}`}
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {aba === "equipe" && (
        <article className="estrategia-painel">
          <div className="estrategia-painel-topo">
            <h2>Ranking de atingimento</h2>

            <select
              value={indicadorRanking}
              onChange={(e) =>
                setIndicadorRanking(
                  e.target.value as Indicador
                )
              }
            >
              {indicadores.map((item) => (
                <option
                  key={item.chave}
                  value={item.chave}
                >
                  {item.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="estrategia-tabela">
            <table className="tabela-ranking">
              <thead>
                <tr>
                  <th>Posição</th>
                  <th>Colaborador</th>
                  <th>Função</th>
                  <th>Meta</th>
                  <th>Realizado</th>
                  <th>Atingimento<Dica nome="Atingimento" /></th>
                </tr>
              </thead>

              <tbody>
                {ranking.map((m, index) => (
                  <tr key={m.id}>
                    <td>{index + 1}º</td>
                    <td>{m.responsavel}</td>
                    <td>{m.papel ?? "—"}</td>

                    <td>
                      {formatarValor(
                        m[`meta_${indicadorRanking}`],
                        indicadorRanking
                      )}
                    </td>

                    <td>
                      {formatarValor(
                        m[`realizado_${indicadorRanking}`],
                        indicadorRanking
                      )}
                    </td>

                    <td className="estrategia-verde">
                      {numero(
                        m[`percentual_${indicadorRanking}`] ?? 0
                      )}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!ranking.length && (
            <p>
              Nenhuma meta individual calculável para este
              indicador e período.
            </p>
          )}
        </article>
      )}

      {aba === "previsao" && previsao && (
        <div className="estrategia-previsao">
          <article className="estrategia-painel">
            <div className="estrategia-previsao-destaque">
              <TrendingUp size={32} />

              <div>
                <p>
                  Faturamento mensal projetado
                  <Dica nome="Faturamento projetado" />
                </p>

                <strong>
                  {previsao.faturamento_previsto === null
                    ? "Dados insuficientes"
                    : moeda(previsao.faturamento_previsto)}
                </strong>

                <p>
                  Referência:{" "}
                  {formatarMes(previsao.mes_projetado)}
                </p>
                <p>{previsao.metodo}</p>
              </div>
            </div>
          </article>

          <article className="estrategia-painel">
            <h2>Histórico e projeção de faturamento</h2>

            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={dadosGrafico}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#303036"
                />

                <XAxis dataKey="mes" stroke="#a1a1aa" />

                <YAxis
                  stroke="#a1a1aa"
                  tickFormatter={(valor) =>
                    `R$ ${Number(valor) / 1000}k`
                  }
                />

                <Tooltip
                  contentStyle={{
                    background: "#18181b",
                    border: "1px solid #38383d",
                    borderRadius: "10px",
                    color: "#fff",
                  }}
                  formatter={(valor) =>
                    moeda(Number(valor))
                  }
                />

                <Legend />

                <Bar
                  dataKey="faturamento"
                  name="Histórico"
                  fill="#dc2626"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="projetado"
                  name="Projeção"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>

            <p className="estrategia-nota">
              Estimativa baseada nas mensalidades dos três
              meses anteriores. Não representa garantia de
              receita futura ou recebimento em caixa.
            </p>
          </article>
        </div>
      )}

      {aba === "gargalos" && gargalos && (
        <article className="estrategia-painel">
          <h2>Diagnóstico do pipeline comercial</h2>

          <div className="estrategia-alerta">
            <AlertTriangle size={24} />

            <div>
              <strong>
                {gargalos.total_estagnados} oportunidades
                precisam de atenção.
              </strong>

              <p>
                Negócios abertos sem atualização há mais de{" "}
                {gargalos.limite_estagnacao_dias} dias.
              </p>
            </div>
          </div>

          <div className="estrategia-tabela">
            <table>
              <thead>
                <tr>
                  <th>Etapa</th>
                  <th>Oportunidades</th>
                  <th>Valor conhecido</th>
                  <th>Estagnados<Dica nome="Negócios estagnados" /></th>
                  <th>Situação</th>
                </tr>
              </thead>

              <tbody>
                {gargalos.etapas.map((etapa) => (
                  <tr key={etapa.id}>
                    <td>{etapa.etapa}</td>
                    <td>{numero(etapa.quantidade)}</td>
                    <td>{moeda(etapa.valor)}</td>
                    <td>{numero(etapa.estagnados)}</td>

                    <td>
                      <span
                        className={
                          etapa.estagnados > 0
                            ? "estrategia-vermelho"
                            : "estrategia-verde"
                        }
                      >
                        {etapa.estagnados > 0
                          ? "Requer atenção"
                          : etapa.tipo === "aberta"
                            ? "Sem alerta de estagnação"
                            : "Encerrada"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}
    </section>
  );
}