import { useEffect, useState } from "react";

import {
  ChevronRight,
  CircleCheck,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api, buscarDados } from "../services/api";
import { buscarGargalos, buscarMetas } from "../services/estrategiaApi";
import type { Gargalos, Meta } from "../services/estrategiaApi";

import {
  mesAnterior,
  mesAtual,
  moeda,
  nomeMes,
  numero,
  vezes,
} from "../components/tv/dadosTV";

import type {
  Plataforma,
  Produtividade,
  Resumo as ResumoBase,
} from "../components/tv/dadosTV";

import Dica from "../components/Dica";
import type { Pagina } from "../components/Sidebar";

import "./Dashboard.css";

type Resumo = ResumoBase & {
  receita_recebida: number;
};

type Mes = {
  mes: string;
  faturamento: number;
  recebido: number;
  pendente: number;
  atrasado: number;
};

type Funil = {
  impressoes: number;
  cliques: number;
  contatos: number;
  conversoes: number;
};

type Conteudo = {
  tema: string;
  tipo: string;
  cliques: number;
  conversoes: number;
};

type Dados = {
  resumo: Resumo;
  meses: Mes[];
  funil: Funil;
  plataformas: Plataforma[];
  conteudos: Conteudo[];
  gargalos: Gargalos;
  metas: Meta[];
  equipe: Produtividade[];
};

type Alerta = {
  valor: string;
  texto: string;
  regra: string;
  pagina: Pagina;
  // Filtro que a tela de destino aplica ao abrir
  filtro: string;
};

const somar = (meses: Mes[], campo: keyof Omit<Mes, "mes">) =>
  meses.reduce((total, m) => total + Number(m[campo]), 0);

const porcento = (parte: number, todo: number) =>
  todo > 0 ? `${numero(parte / todo * 100, 1)}%` : "—";


// O que pede atenção: cada item mostra a regra usada e leva à tela

function montarAlertas(d: Dados): Alerta[] {

  const alertas: Alerta[] = [];

  const atrasado = somar(d.meses, "atrasado");

  if (atrasado > 0) {
    alertas.push({
      valor: moeda(atrasado),
      texto: "em mensalidades atrasadas",
      regra:
        `${porcento(atrasado, somar(d.meses, "faturamento"))} ` +
        "do faturamento acumulado",
      pagina: "financeiro",
      filtro: "atrasado",
    });
  }

  if (d.gargalos.total_estagnados > 0) {
    alertas.push({
      valor: numero(d.gargalos.total_estagnados),
      texto: "oportunidades paradas",
      regra:
        "sem movimentação há mais de " +
        `${d.gargalos.limite_estagnacao_dias} dias, ` +
        `de ${numero(d.gargalos.total_abertos)} abertas`,
      pagina: "comercial",
      filtro: "paradas",
    });
  }

  const tarefas = d.equipe.reduce((t, p) => t + p.atrasadas, 0);

  if (tarefas > 0) {
    alertas.push({
      valor: numero(tarefas),
      texto: "tarefas atrasadas",
      regra: "abertas e com prazo vencido",
      pagina: "tarefas",
      filtro: "Atrasada",
    });
  }

  // A parte variável da mensalidade só entra no fechamento do mês,
  // então a meta é avaliada no último mês encerrado

  const meta = d.metas.find(
    (m) => m.tipo_meta === "geral" && m.periodicidade === "mensal"
  );

  const daMeta = meta?.percentual_faturamento ?? null;

  if (meta && daMeta !== null && daMeta < 100) {
    alertas.push({
      valor: `${numero(daMeta, 1)}%`,
      texto: `da meta de faturamento de ${nomeMes(mesAnterior())}`,
      regra:
        `${moeda(meta.realizado_faturamento ?? 0)} ` +
        `de ${moeda(meta.meta_faturamento ?? 0)}, mês encerrado`,
      pagina: "estrategia",
      filtro: mesAnterior(),
    });
  }

  return alertas;
}


function Painel({
  dados,
  irPara,
}: {
  dados: Dados;
  irPara: (pagina: Pagina, filtro?: string) => void;
}) {

  const [periodo, setPeriodo] = useState(12);

  const { resumo, funil, gargalos, plataformas, conteudos } = dados;

  const meses = dados.meses.filter((m) => m.mes <= mesAtual());
  const fechados = meses.filter((m) => m.mes < mesAtual());
  const ultimo = fechados.at(-1);
  const anterior = fechados.at(-2);

  const variacao = ultimo && anterior && Number(anterior.faturamento) > 0
    ? (Number(ultimo.faturamento) /
        Number(anterior.faturamento) - 1) * 100
    : null;

  const alertas = montarAlertas(dados);

  const etapas = [
    { nome: "Impressões", valor: funil.impressoes, taxa: "" },
    {
      nome: "Cliques",
      valor: funil.cliques,
      taxa: `${porcento(funil.cliques, funil.impressoes)} das impressões`,
    },
    {
      nome: "Contatos",
      valor: funil.contatos,
      taxa: `${porcento(funil.contatos, funil.cliques)} dos cliques`,
    },
    {
      nome: "Conversões",
      valor: funil.conversoes,
      taxa: `${porcento(funil.conversoes, funil.cliques)} dos cliques`,
    },
  ];

  return (
    <>

      <div className="painel-principal">

        <article className="chart-card painel-faturamento">

          <div className="card-header">

            {ultimo ? (
              <div>
                <h2>Faturamento de {nomeMes(ultimo.mes)}</h2>
                <strong className="numero-principal">
                  {moeda(ultimo.faturamento)}
                </strong>
                {variacao !== null && anterior && (
                  <span
                    className={
                      "variacao " +
                      (variacao >= 0 ? "positive" : "negative")
                    }
                  >
                    {variacao >= 0
                      ? <TrendingUp size={15} aria-hidden="true" />
                      : <TrendingDown size={15} aria-hidden="true" />}
                    {variacao >= 0 ? "+" : ""}
                    {numero(variacao, 1)}% sobre {nomeMes(anterior.mes)}
                  </span>
                )}
              </div>
            ) : (
              <h2>Ainda não há mês encerrado</h2>
            )}

            <select
              aria-label="Período do gráfico"
              value={periodo}
              onChange={(e) => setPeriodo(Number(e.target.value))}
            >
              <option value={3}>Últimos 3 meses</option>
              <option value={6}>Últimos 6 meses</option>
              <option value={12}>Últimos 12 meses</option>
            </select>

          </div>

          <ResponsiveContainer width="100%" height={210}>
            <AreaChart
              data={meses.slice(-periodo)}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="faturado" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef263b" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#ef263b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="mes"
                tickFormatter={nomeMes}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${numero(v / 1000)} mil`}
                tickLine={false}
                axisLine={false}
                width={58}
              />
              <Tooltip
                formatter={(v) => moeda(Number(v))}
                labelFormatter={(mes) => nomeMes(String(mes))}
              />
              <Area
                type="linear"
                dataKey="faturamento"
                name="Faturado"
                stroke="#ef263b"
                fill="url(#faturado)"
                strokeWidth={2.5}
              />
              <Area
                type="linear"
                dataKey="recebido"
                name="Recebido"
                stroke="#34d399"
                fill="transparent"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>

          <p className="legenda-grafico">
            <i className="cor-faturado" /> Faturado
            <i className="cor-recebido" /> Recebido
            <span>O mês atual ainda está em andamento.</span>
          </p>

        </article>

        <article className="chart-card painel-atencao">

          <h2>Precisa de atenção</h2>

          {alertas.length === 0 && (
            <p className="tudo-certo">
              <CircleCheck size={18} /> Nenhum alerta no momento.
            </p>
          )}

          <ul>
            {alertas.map((a) => (
              <li key={a.texto}>
                <button onClick={() => irPara(a.pagina, a.filtro)}>
                  <span>
                    <strong>{a.valor}</strong> {a.texto}
                    <small>{a.regra}</small>
                  </span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

        </article>

      </div>

      <dl className="faixa-numeros">
        <div>
          <dt>Recebido, acumulado</dt>
          <dd className="positive">{moeda(resumo.receita_recebida)}</dd>
        </div>
        <div>
          <dt>A vencer<Dica nome="A vencer" /></dt>
          <dd>{moeda(somar(dados.meses, "pendente"))}</dd>
        </div>
        <div>
          <dt>Clientes ativos</dt>
          <dd>{numero(resumo.clientes_ativos)}</dd>
        </div>
        <div>
          <dt>Oportunidades abertas</dt>
          <dd>{numero(gargalos.total_abertos)}</dd>
        </div>
        <div>
          <dt>
            Taxa de sucesso comercial
            <Dica nome="Taxa de sucesso" />
          </dt>
          <dd>{numero(gargalos.taxa_sucesso, 1)}%</dd>
        </div>
        <div>
          <dt>Campanhas ativas</dt>
          <dd>{numero(resumo.campanhas_ativas)}</dd>
        </div>
      </dl>

      <div className="painel-marketing">

        <article className="chart-card">

          <h2>Do anúncio à conversão</h2>

          <ol className="caminho">
            {etapas.map((e) => (
              <li key={e.nome}>
                <span>{e.nome}</span>
                <strong>{numero(e.valor)}</strong>
                <small>{e.taxa}</small>
              </li>
            ))}
          </ol>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Plataforma</th>
                  <th>Investimento</th>
                  <th>Conversões</th>
                  <th>ROAS<Dica nome="ROAS" /></th>
                </tr>
              </thead>
              <tbody>
                {plataformas.map((p) => (
                  <tr key={p.plataforma}>
                    <td>{p.plataforma}</td>
                    <td>{moeda(p.investimento)}</td>
                    <td>{numero(p.conversoes)}</td>
                    <td>{vezes(p.roas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </article>

        <article className="chart-card">

          <h2>Conteúdos com mais cliques</h2>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tema</th>
                  <th>Tipo</th>
                  <th>Cliques</th>
                  <th>Conversões</th>
                </tr>
              </thead>
              <tbody>
                {conteudos.map((c) => (
                  <tr key={`${c.tema}-${c.tipo}`}>
                    <td>{c.tema}</td>
                    <td>{c.tipo}</td>
                    <td>{numero(c.cliques)}</td>
                    <td>{numero(c.conversoes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </article>

      </div>

    </>
  );
}


export default function Dashboard({
  irPara,
}: {
  irPara: (pagina: Pagina, filtro?: string) => void;
}) {

  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState(true);
  const [pedido, setPedido] = useState(0);

  useEffect(() => {

    const controle = new AbortController();
    const buscar = <T,>(rota: string) =>
      buscarDados<T>(rota, controle.signal);

    Promise.all([
      buscar<Resumo>(api.resumo),
      buscar<Mes[]>(api.faturamento),
      buscar<Funil>(api.funilMarketing),
      buscar<Plataforma[]>(api.plataformas),
      buscar<Conteudo[]>(api.conteudos),
      buscarGargalos(),
      buscarMetas(mesAnterior()),
      buscar<Produtividade[]>(api.responsaveis),
    ])
      .then(([
        resumo, meses, funil, plataformas,
        conteudos, gargalos, metas, equipe,
      ]) => {

        if (controle.signal.aborted) return;

        setDados({
          resumo, meses, funil, plataformas,
          conteudos, gargalos, metas, equipe,
        });
        setErro("");
        setAtualizando(false);

      })
      .catch(() => {

        if (controle.signal.aborted) return;

        setErro("Não foi possível carregar os dados.");
        setAtualizando(false);

      });

    return () => controle.abort();

  }, [pedido]);

  function atualizar() {
    setAtualizando(true);
    setPedido((n) => n + 1);
  }

  return (

    <section className="dashboard">

      <header className="header">
        <div>
          <h1>Visão geral</h1>
          <p>O que aconteceu e o que precisa de atenção</p>
        </div>

        <button
          className="refresh-button"
          onClick={atualizar}
          disabled={atualizando}
        >
          <RefreshCw size={16} />
          Atualizar
        </button>
      </header>

      {erro && <p className="negative" role="alert">{erro}</p>}

      {!dados && !erro && (
        <p role="status">Carregando indicadores...</p>
      )}

      {dados && <Painel dados={dados} irPara={irPara} />}

    </section>
  );
}
