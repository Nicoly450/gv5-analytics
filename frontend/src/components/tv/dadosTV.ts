import { buscarDados, buscarNegocios } from "../../services/api";
import type { Negocio } from "../../services/api";

import {
  buscarGargalos,
  buscarMetas,
} from "../../services/estrategiaApi";

import type {
  Gargalos,
  Meta,
} from "../../services/estrategiaApi";

import { buscarFinanceiro } from "../../services/financeiroApi";
import type { PainelFinanceiro } from "../../services/financeiroApi";


export type Area =
  | "executivo"
  | "financeiro"
  | "comercial"
  | "marketing"
  | "metas"
  | "produtividade"
  | "destaques";

export type Resumo = {
  total_clientes: number;
  clientes_ativos: number;
  campanhas_ativas: number;
  investimento: number;
  impressoes: number;
  cliques: number;
  conversoes: number;
};

export type Plataforma = {
  plataforma: string;
  investimento: number;
  conversoes: number;
  receita: number;
  roas: number | null;
};

export type Produtividade = {
  responsavel: string;
  total: number;
  concluidas: number;
  abertas: number;
  atrasadas: number;
  taxa_conclusao: number;
};

export type DadosTV = {
  resumo: Resumo;
  financeiro: PainelFinanceiro;
  plataformas: Plataforma[];
  gargalos: Gargalos;
  metas: Meta[];
  produtividade: Produtividade[];
  negocios: Negocio[];
};


// Formatação

export const moeda = (valor: number) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

export const numero = (valor: number, casas = 0) =>
  Number(valor).toLocaleString("pt-BR", {
    maximumFractionDigits: casas,
  });

export const vezes = (valor: number | null) =>
  valor === null ? "—" : `${numero(valor, 2)}x`;

const MESES = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

export function nomeMes(mes: string) {

  const [ano, m] = mes.split("-");

  return `${MESES[Number(m) - 1]}/${ano.slice(2)}`;
}

export function mesAnterior() {

  const hoje = new Date();
  const mes = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);

  return (
    `${mes.getFullYear()}-` +
    String(mes.getMonth() + 1).padStart(2, "0")
  );
}

export function mesAtual() {

  const hoje = new Date();

  return (
    `${hoje.getFullYear()}-` +
    String(hoje.getMonth() + 1).padStart(2, "0")
  );
}


// Consulta de todas as áreas

export async function carregarTV(): Promise<DadosTV> {

  const [
    resumo,
    financeiro,
    plataformas,
    gargalos,
    metas,
    produtividade,
    negocios,
  ] = await Promise.all([
    buscarDados<Resumo>("/dashboard/resumo"),
    buscarFinanceiro("", ""),
    buscarDados<Plataforma[]>("/marketing/plataformas"),
    buscarGargalos(),
    // A parte variável só entra no fechamento: vale o último mês encerrado
    buscarMetas(mesAnterior()),
    buscarDados<Produtividade[]>("/tarefas/responsaveis"),
    buscarNegocios(),
  ]);

  return {
    resumo,
    financeiro,
    plataformas,
    gargalos,
    metas,
    produtividade,
    negocios,
  };
}


// Últimos 12 meses, sem meses futuros

export function mesesFinanceiros(dados: DadosTV) {

  return dados.financeiro.evolucao_mensal
    .filter((m) => m.mes <= mesAtual())
    .filter((m) => Number(m.faturamento) > 0)
    .slice(-12);
}


// Comparação entre os dois últimos meses encerrados

export function ultimoMesFechado(dados: DadosTV) {

  const fechados = mesesFinanceiros(dados)
    .filter((m) => m.mes < mesAtual());

  const atual = fechados.at(-1);
  const anterior = fechados.at(-2);

  if (!atual) return null;

  return {
    mes: atual.mes,
    valor: Number(atual.faturamento),
    anterior: anterior?.mes ?? null,
    variacao: anterior
      ? (Number(atual.faturamento) /
          Number(anterior.faturamento) - 1) * 100
      : null,
  };
}


// Metas da empresa no mês atual

export type MetaTV = {
  nome: string;
  meta: number;
  realizado: number;
  percentual: number;
  dinheiro: boolean;
};

export function metasEmpresa(dados: DadosTV): MetaTV[] {

  const geral = dados.metas.find(
    (m) =>
      m.tipo_meta === "geral" &&
      m.periodicidade === "mensal"
  );

  if (!geral) return [];

  const itens = [
    ["Faturamento", geral.meta_faturamento, geral.realizado_faturamento, true],
    ["Vendas", geral.meta_vendas, geral.realizado_vendas, false],
    ["Novos clientes", geral.meta_novos_clientes, geral.realizado_novos_clientes, false],
    ["Reuniões", geral.meta_reunioes, geral.realizado_reunioes, false],
  ] as const;

  return itens
    .filter(([, meta, realizado]) =>
      meta !== null && realizado !== null && Number(meta) > 0
    )
    .map(([nome, meta, realizado, dinheiro]) => ({
      nome,
      meta: Number(meta),
      realizado: Number(realizado),
      percentual: Number(realizado) / Number(meta) * 100,
      dinheiro,
    }));
}


// Destaques: sempre o maior valor registrado, com empates visíveis

export type Destaque = {
  titulo: string;
  nome: string;
  detalhe: string;
};

function maiores<T>(lista: T[], valor: (item: T) => number) {

  const maximo = Math.max(...lista.map(valor));

  return maximo > 0
    ? lista.filter((item) => valor(item) === maximo)
    : [];
}

export function destaques(dados: DadosTV): Destaque[] {

  const resultado: Destaque[] = [];

  const meses = maiores(
    mesesFinanceiros(dados),
    (m) => Number(m.faturamento)
  );

  if (meses.length) {
    resultado.push({
      titulo: "Maior faturamento mensal",
      nome: meses.map((m) => nomeMes(m.mes)).join(" e "),
      detalhe: moeda(meses[0].faturamento),
    });
  }

  const etapasGanhas = dados.gargalos.etapas
    .filter((e) => e.tipo === "ganha")
    .map((e) => e.etapa);

  const vendas = new Map<string, number>();

  for (const negocio of dados.negocios) {
    if (
      negocio.responsavel &&
      etapasGanhas.includes(negocio.etapa)
    ) {
      vendas.set(
        negocio.responsavel,
        (vendas.get(negocio.responsavel) ?? 0) + 1
      );
    }
  }

  const vendedores = maiores([...vendas], ([, total]) => total);

  if (vendedores.length) {
    resultado.push({
      titulo: "Mais negócios ganhos",
      nome: vendedores.map(([nome]) => nome).join(" e "),
      detalhe: `${vendedores[0][1]} negócios`,
    });
  }

  const canais = maiores(
    dados.plataformas,
    (p) => Number(p.roas ?? 0)
  );

  if (canais.length) {
    resultado.push({
      titulo: "Maior retorno em mídia",
      nome: canais.map((p) => p.plataforma).join(" e "),
      detalhe: `ROAS ${vezes(canais[0].roas)}`,
    });
  }

  const equipe = maiores(
    dados.produtividade,
    (p) => Number(p.taxa_conclusao)
  );

  if (equipe.length) {
    resultado.push({
      titulo: "Maior taxa de conclusão de tarefas",
      nome: equipe.map((p) => p.responsavel).join(" e "),
      detalhe: equipe.length === 1
        ? `${numero(equipe[0].taxa_conclusao, 1)}% · ` +
          `${equipe[0].concluidas} de ${equipe[0].total}`
        : `${numero(equipe[0].taxa_conclusao, 1)}%`,
    });
  }

  return resultado;
}


// Resumo falado das cenas, para leitores de tela

export function descreverCena(area: Area, dados: DadosTV) {

  switch (area) {
    case "financeiro":
      return "Faturamento por mês: " + mesesFinanceiros(dados)
        .map((m) => `${nomeMes(m.mes)} ${moeda(m.faturamento)}`)
        .join(", ");
    case "comercial":
      return "Oportunidades por etapa: " + dados.gargalos.etapas
        .map((e) => `${e.etapa} ${e.quantidade}`)
        .join(", ");
    case "marketing":
      return "Retorno por plataforma: " + dados.plataformas
        .map((p) => `${p.plataforma} ${vezes(p.roas)}`)
        .join(", ");
    case "metas":
      return `Metas de ${nomeMes(mesAnterior())}: ` + metasEmpresa(dados)
        .map((m) => `${m.nome} ${numero(m.percentual, 1)}%`)
        .join(", ");
    case "produtividade":
      return "Tarefas por pessoa: " + dados.produtividade
        .map((p) => `${p.responsavel} ${p.total}`)
        .join(", ");
    case "destaques":
      return "Troféu decorativo";
    default:
      return "Símbolo da GV5";
  }
}
