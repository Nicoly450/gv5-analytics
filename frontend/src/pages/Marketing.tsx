import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  MousePointerClick,
  Eye,
  Target,
  Megaphone,
  ArrowLeft,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import {
  buscarFiltrosMarketing,
  buscarPainelMarketing,
  buscarDetalhesCampanha,
} from "../services/marketingApi";

import type {
  PainelMarketing,
  FiltrosDisponiveis,
  FiltrosMarketing,
  MetricasMarketing,
  EvolucaoMarketing,
  DetalhesCampanha,
} from "../services/marketingApi";

import Dica from "../components/Dica";
import { dicas } from "../components/dicas";
import Valor from "../components/Valor";

import "./Marketing.css";

const filtrosIniciais: FiltrosMarketing = {
  inicio: "",
  fim: "",
  cliente_id: "",
  plataforma: "",
};

const moeda = (valor: number | null) =>
  valor === null
    ? "—"
    : Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });

const numero = (valor: number | null) =>
  valor === null
    ? "—"
    : Number(valor).toLocaleString("pt-BR");

const percentual = (valor: number | null) =>
  valor === null ? "—" : `${numero(valor)}%`;

function Indicadores({ dados }: { dados: MetricasMarketing }) {
  const indicadores = [
    { nome: "Investimento", valor: moeda(dados.investimento), Icone: Wallet },
    { nome: "Receita atribuída", valor: moeda(dados.receita), Icone: TrendingUp },
    { nome: "ROAS", valor: dados.roas === null ? "—" : `${numero(dados.roas)}x`, Icone: Target },
    { nome: "Impressões", valor: numero(dados.impressoes), Icone: Eye },
    { nome: "Cliques", valor: numero(dados.cliques), Icone: MousePointerClick },
    { nome: "Conversões", valor: numero(dados.conversoes), Icone: Target },
    { nome: "CTR", valor: percentual(dados.ctr), Icone: TrendingUp },
    { nome: "CPC", valor: moeda(dados.cpc), Icone: MousePointerClick },
    { nome: "CPA", valor: moeda(dados.cpa), Icone: Wallet },
    { nome: "CPM", valor: moeda(dados.cpm), Icone: Eye },
    { nome: "Taxa de conversão", valor: percentual(dados.taxa_conversao), Icone: Target },
    { nome: "Contatos iniciados", valor: numero(dados.contatos), Icone: Megaphone },
  ];

  return (
    <div className="marketing-indicadores">
      {indicadores.map(({ nome, valor, Icone }) => (
        <article key={nome}>
          <Icone size={21} />
          <span>
            {nome}
            {dicas[nome] && <Dica nome={nome} />}
          </span>
          <Valor>{valor}</Valor>
        </article>
      ))}
    </div>
  );
}

function GraficoEvolucao({
  dados,
  campo,
}: {
  dados: EvolucaoMarketing[];
  campo: "data" | "mes";
}) {
  return (
    <div className="marketing-grafico">
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={dados}>
          <defs>
            <linearGradient id="receitaMarketing" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>

            <linearGradient id="investimentoMarketing" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ed233c" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#ed233c" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid stroke="#303035" strokeDasharray="3 3" />

          <XAxis
            dataKey={campo}
            stroke="#a1a1aa"
            fontSize={11}
          />

          <YAxis
            stroke="#a1a1aa"
            fontSize={11}
            tickFormatter={(valor) => `${Number(valor) / 1000}k`}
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

          <Area
            type="monotone"
            dataKey="receita"
            name="Receita atribuída"
            stroke="#34d399"
            strokeWidth={2}
            fill="url(#receitaMarketing)"
          />

          <Area
            type="monotone"
            dataKey="investimento"
            name="Investimento"
            stroke="#ed233c"
            strokeWidth={2}
            fill="url(#investimentoMarketing)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Marketing() {
  const [dados, setDados] = useState<PainelMarketing | null>(null);
  const [opcoes, setOpcoes] = useState<FiltrosDisponiveis | null>(null);

  const [filtros, setFiltros] = useState<FiltrosMarketing>(filtrosIniciais);
  const [aplicados, setAplicados] = useState<FiltrosMarketing>(filtrosIniciais);

  const [periodicidade, setPeriodicidade] = useState<"dia" | "mes">("mes");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [atualizacao, setAtualizacao] = useState(0);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [erroFiltros, setErroFiltros] = useState("");

  const [campanhaId, setCampanhaId] = useState<number | null>(null);
  const [detalhe, setDetalhe] = useState<DetalhesCampanha | null>(null);
  const [erroDetalhe, setErroDetalhe] = useState("");

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  useEffect(() => {
    buscarFiltrosMarketing()
      .then(setOpcoes)
      .catch(() => setErroFiltros("Não foi possível carregar os filtros."));
  }, []);

  useEffect(() => {
    let ativo = true;
    buscarPainelMarketing(aplicados)
      .then((resultado) => {
        if (ativo) setDados(resultado);
      })
      .catch(() => {
        if (ativo) setErro("Não foi possível carregar os dados de marketing.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [aplicados, atualizacao]);

  useEffect(() => {
    if (campanhaId === null) return;

    let ativo = true;

    buscarDetalhesCampanha(
      campanhaId,
      aplicados.inicio,
      aplicados.fim
    )
      .then((resultado) => {
        if (ativo) setDetalhe(resultado);
      })
      .catch(() => {
        if (ativo) setErroDetalhe("Erro ao carregar a campanha.");
      });

    return () => {
      ativo = false;
    };
  }, [campanhaId, aplicados]);

  // Detalhamento individual
  if (campanhaId !== null) {
    return (
      <section className="marketing-page">
        <button
          className="marketing-secundario"
          onClick={() => setCampanhaId(null)}
        >
          <ArrowLeft size={17} />
          Voltar para campanhas
        </button>

        {erroDetalhe && <p role="alert">{erroDetalhe}</p>}

        {!detalhe && !erroDetalhe && <p>Carregando campanha...</p>}

        {detalhe && (
          <>
            <header className="marketing-header">
              <div>
                <h1>{detalhe.campanha.nome}</h1>
                <p>
                  {detalhe.campanha.cliente || "Sem cliente"} ·{" "}
                  {detalhe.campanha.plataforma} ·{" "}
                  {detalhe.campanha.status}
                </p>
              </div>
            </header>

            <Indicadores dados={detalhe.resumo} />

            <section className="marketing-card">
              <h2>Evolução diária da campanha</h2>
              <GraficoEvolucao dados={detalhe.evolucao} campo="data" />
            </section>

            <section className="marketing-card">
              <h2>Desempenho dos anúncios</h2>

              <div className="marketing-tabela-wrapper">
                <table className="marketing-tabela">
                  <thead>
                    <tr>
                      <th>Anúncio</th>
                      <th>Conteúdo</th>
                      <th>Investimento</th>
                      <th>Cliques</th>
                      <th>Conversões</th>
                      <th>Receita</th>
                      <th>ROAS<Dica nome="ROAS" /></th>
                    </tr>
                  </thead>

                  <tbody>
                    {detalhe.anuncios.map((anuncio) => (
                      <tr key={anuncio.id}>
                        <td>{anuncio.nome}</td>
                        <td>{anuncio.tipo || "—"}</td>
                        <td>{moeda(anuncio.investimento)}</td>
                        <td>{numero(anuncio.cliques)}</td>
                        <td>{numero(anuncio.conversoes)}</td>
                        <td>{moeda(anuncio.receita)}</td>
                        <td>
                          {anuncio.roas === null ? "—" : `${anuncio.roas}x`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {detalhe.anuncios.length === 0 && (
                <p>Nenhum anúncio encontrado.</p>
              )}
            </section>
          </>
        )}
      </section>
    );
  }

  const campanhas = (dados?.campanhas || []).filter((campanha) =>
    [campanha.nome, campanha.cliente, campanha.plataforma]
      .join(" ")
      .toLowerCase()
      .includes(busca.trim().toLowerCase())
  );

  const totalPaginas = Math.max(1, Math.ceil(campanhas.length / 15));
  const paginaAtual = Math.min(pagina, totalPaginas);

  const campanhasVisiveis = campanhas.slice(
    (paginaAtual - 1) * 15,
    paginaAtual * 15
  );

  return (
    <section className="marketing-page">
      <header className="marketing-header">
        <div>
          <h1>Campanhas</h1>
          <p>Inteligência de campanhas e aquisição de clientes</p>
        </div>

        <button
          className="marketing-secundario"
          disabled={carregando}
          onClick={atualizar}
        >
          <RefreshCw size={17} />
          Atualizar
        </button>
      </header>

      <form
        className="marketing-filtros"
        onSubmit={(evento) => {
          evento.preventDefault();

          if (filtros.inicio && filtros.fim && filtros.inicio > filtros.fim) {
            setErro("Selecione um período válido.");
            return;
          }

          setPagina(1);
          setAplicados({ ...filtros });
          atualizar();
        }}
      >
        <label>
          Data inicial
          <input
            type="date"
            value={filtros.inicio}
            onChange={(evento) =>
              setFiltros({ ...filtros, inicio: evento.target.value })
            }
          />
        </label>

        <label>
          Data final
          <input
            type="date"
            value={filtros.fim}
            onChange={(evento) =>
              setFiltros({ ...filtros, fim: evento.target.value })
            }
          />
        </label>

        <label>
          Cliente
          <select
            value={filtros.cliente_id}
            onChange={(evento) =>
              setFiltros({ ...filtros, cliente_id: evento.target.value })
            }
          >
            <option value="">Todos os clientes</option>

            {opcoes?.clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.empresa}
              </option>
            ))}
          </select>
        </label>

        <label>
          Plataforma
          <select
            value={filtros.plataforma}
            onChange={(evento) =>
              setFiltros({ ...filtros, plataforma: evento.target.value })
            }
          >
            <option value="">Todas as plataformas</option>

            {opcoes?.plataformas.map((plataforma) => (
              <option key={plataforma} value={plataforma}>
                {plataforma}
              </option>
            ))}
          </select>
        </label>

        <button className="marketing-primario" type="submit">
          Aplicar filtros
        </button>

        <button
          className="marketing-secundario"
          type="button"
          onClick={() => {
            setFiltros({ ...filtrosIniciais });
            setAplicados({ ...filtrosIniciais });
            atualizar();
            setPagina(1);
          }}
        >
          Limpar
        </button>
      </form>

      {erroFiltros && <p role="alert">{erroFiltros}</p>}
      {erro && <p role="alert">{erro}</p>}
      {carregando && <p role="status">Carregando indicadores...</p>}

      {!carregando && !erro && dados && (
        <>
          <Indicadores dados={dados.resumo} />

          <section className="marketing-card">
            <header className="marketing-card-header">
              <h2>Receita atribuída × investimento</h2>

              <select
                aria-label="Periodicidade do gráfico"
                value={periodicidade}
                onChange={(evento) =>
                  setPeriodicidade(evento.target.value as "dia" | "mes")
                }
              >
                <option value="mes">Mensal</option>
                <option value="dia">Diária</option>
              </select>
            </header>

            <GraficoEvolucao
              dados={
                periodicidade === "mes"
                  ? dados.evolucao_mensal
                  : dados.evolucao_diaria
              }
              campo={periodicidade === "mes" ? "mes" : "data"}
            />
          </section>

          <div className="marketing-paineis">
            <section className="marketing-card">
              <h2>Funil de marketing</h2>

              {[
                ["Impressões", dados.resumo.impressoes],
                ["Cliques", dados.resumo.cliques],
                ["Contatos", dados.resumo.contatos],
                ["Conversões", dados.resumo.conversoes],
              ].map(([nome, valor]) => (
                <div className="marketing-funil-item" key={nome}>
                  <div>
                    <span>{nome}</span>
                    <strong>{numero(Number(valor))}</strong>
                  </div>

                  <div className="marketing-funil-trilho">
                    <div
                      style={{
                        width: `${
                          dados.resumo.impressoes > 0
                            ? Math.min(
                                100,
                                Number(valor) / dados.resumo.impressoes * 100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>

            <section className="marketing-card">
              <h2>Desempenho por plataforma</h2>

              {dados.plataformas.map((plataforma) => (
                <div className="marketing-plataforma" key={plataforma.plataforma}>
                  <h3>{plataforma.plataforma}</h3>

                  <div>
                    <span>Investimento</span>
                    <strong>{moeda(plataforma.investimento)}</strong>
                  </div>

                  <div>
                    <span>Receita</span>
                    <strong>{moeda(plataforma.receita)}</strong>
                  </div>

                  <div>
                    <span>ROAS<Dica nome="ROAS" /></span>
                    <strong>
                      {plataforma.roas === null ? "—" : `${plataforma.roas}x`}
                    </strong>
                  </div>
                </div>
              ))}
            </section>
          </div>

          <section className="marketing-card">
            <header className="marketing-card-header">
              <h2>Campanhas</h2>

              <div className="marketing-busca">
                <Search size={17} />
                <input
                  placeholder="Pesquisar campanha..."
                  aria-label="Pesquisar campanha"
                  value={busca}
                  onChange={(evento) => {
                    setBusca(evento.target.value);
                    setPagina(1);
                  }}
                />
              </div>
            </header>

            <div className="marketing-tabela-wrapper">
              <table className="marketing-tabela">
                <thead>
                  <tr>
                    <th>Campanha</th>
                    <th>Cliente</th>
                    <th>Plataforma</th>
                    <th>Investimento</th>
                    <th>Conversões</th>
                    <th>Receita</th>
                    <th>ROAS<Dica nome="ROAS" /></th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {campanhasVisiveis.map((campanha) => (
                    <tr key={campanha.id}>
                      <td>
                        <button
                          className="marketing-link"
                          onClick={() => {
                            setDetalhe(null);
                            setErroDetalhe("");
                            setCampanhaId(campanha.id);
                          }}
                        >
                          {campanha.nome}
                        </button>
                      </td>

                      <td>{campanha.cliente || "—"}</td>
                      <td>{campanha.plataforma}</td>
                      <td>{moeda(campanha.investimento)}</td>
                      <td>{numero(campanha.conversoes)}</td>
                      <td>{moeda(campanha.receita)}</td>
                      <td>
                        {campanha.roas === null ? "—" : `${campanha.roas}x`}
                      </td>
                      <td>{campanha.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {campanhas.length === 0 && <p>Nenhuma campanha encontrada.</p>}

            <div className="marketing-paginacao">
              <span>{campanhas.length} campanhas</span>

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

          <section className="marketing-card">
            <h2>Ranking de conteúdos por cliques</h2>

            <div className="marketing-tabela-wrapper">
              <table className="marketing-tabela tabela-ranking">
                <thead>
                  <tr>
                    <th>Posição</th>
                    <th>Tema</th>
                    <th>Formato</th>
                    <th>Cliques</th>
                    <th>Conversões</th>
                    <th>CTR<Dica nome="CTR" /></th>
                    <th>CPA<Dica nome="CPA" /></th>
                  </tr>
                </thead>

                <tbody>
                  {dados.conteudos.map((conteudo, indice) => (
                    <tr key={`${conteudo.tema}-${conteudo.tipo}`}>
                      <td>{indice + 1}º</td>
                      <td>{conteudo.tema || "—"}</td>
                      <td>{conteudo.tipo || "—"}</td>
                      <td>{numero(conteudo.cliques)}</td>
                      <td>{numero(conteudo.conversoes)}</td>
                      <td>{percentual(conteudo.ctr)}</td>
                      <td>{moeda(conteudo.cpa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </section>
  );
}