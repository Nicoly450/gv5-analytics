import { buscarDados } from "./api";

// Indicadores de desempenho
export interface MetricasMarketing {
  investimento: number;
  receita: number;
  impressoes: number;
  cliques: number;
  contatos: number;
  conversoes: number;
  roas: number | null;
  ctr: number | null;
  cpc: number | null;
  cpa: number | null;
  cpm: number | null;
  taxa_conversao: number | null;
}

// Evolução diária e mensal
export interface EvolucaoMarketing extends MetricasMarketing {
  data?: string;
  mes?: string;
}

// Desempenho por plataforma
export interface PlataformaMarketing extends MetricasMarketing {
  plataforma: string;
}

// Desempenho por conteúdo
export interface ConteudoMarketing extends MetricasMarketing {
  tema: string | null;
  tipo: string | null;
}

// Campanhas
export interface CampanhaMarketing extends MetricasMarketing {
  id: number;
  nome: string;
  cliente: string | null;
  plataforma: string;
  objetivo: string | null;
  status: string;
  data_inicio: string | null;
  data_fim: string | null;
  orcamento: number | null;
}

// Anúncios individuais
export interface AnuncioMarketing extends MetricasMarketing {
  id: number;
  nome: string;
  tipo: string | null;
  tema: string | null;
  status: string;
}

// Estrutura do painel
export interface PainelMarketing {
  resumo: MetricasMarketing;
  evolucao_diaria: EvolucaoMarketing[];
  evolucao_mensal: EvolucaoMarketing[];
  plataformas: PlataformaMarketing[];
  campanhas: CampanhaMarketing[];
  conteudos: ConteudoMarketing[];
}

// Filtros disponíveis
export interface FiltrosDisponiveis {
  clientes: {
    id: number;
    empresa: string;
  }[];

  plataformas: string[];

  periodo: {
    inicio: string | null;
    fim: string | null;
  };
}

// Filtros selecionados
export interface FiltrosMarketing {
  inicio: string;
  fim: string;
  cliente_id: string;
  plataforma: string;
}

// Detalhamento das campanhas
export interface DetalhesCampanha {
  campanha: {
    id: number;
    nome: string;
    cliente: string | null;
    plataforma: string;
    objetivo: string | null;
    status: string;
    orcamento: number | null;
    data_inicio: string | null;
    data_fim: string | null;
  };

  resumo: MetricasMarketing;
  anuncios: AnuncioMarketing[];
  evolucao: EvolucaoMarketing[];
}

// Consulta dos filtros
export function buscarFiltrosMarketing() {
  return buscarDados<FiltrosDisponiveis>("/marketing/filtros");
}

// Consulta do painel
export function buscarPainelMarketing(filtros: FiltrosMarketing) {
  const parametros = new URLSearchParams();

  if (filtros.inicio) {
    parametros.set("inicio", filtros.inicio);
  }

  if (filtros.fim) {
    parametros.set("fim", filtros.fim);
  }

  if (filtros.cliente_id) {
    parametros.set("cliente_id", filtros.cliente_id);
  }

  if (filtros.plataforma) {
    parametros.set("plataforma", filtros.plataforma);
  }

  return buscarDados<PainelMarketing>(
    `/marketing/painel?${parametros.toString()}`
  );
}

// Consulta individual de campanha
export function buscarDetalhesCampanha(
  id: number,
  inicio: string,
  fim: string
) {
  const parametros = new URLSearchParams();

  if (inicio) parametros.set("inicio", inicio);
  if (fim) parametros.set("fim", fim);

  return buscarDados<DetalhesCampanha>(
    `/marketing/campanhas/${id}?${parametros.toString()}`
  );
}