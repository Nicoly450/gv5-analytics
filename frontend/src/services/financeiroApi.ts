import { requisitar } from "./requisicao";
import { buscarDados } from "./api";

// Indicadores financeiros
export interface ResumoFinanceiro {
  faturamento: number;
  recebido: number;
  a_receber: number;
  receitas_pendentes: number;
  receitas_atrasadas: number;
  despesas: number;
  despesas_pagas: number;
  a_pagar: number;
  despesas_atrasadas: number;
  resultado_competencia: number;
  entradas_caixa: number;
  saidas_caixa: number;
  caixa_liquido: number;
  ticket_medio: number;
  inadimplencia: number | null;
}

// Evolução mensal
export interface EvolucaoFinanceira {
  mes: string;
  faturamento: number;
  despesas: number;
  entradas: number;
  saidas: number;
  resultado: number;
  caixa_liquido: number;
}

// Categorias de despesas
export interface CategoriaDespesa {
  categoria: string;
  total: number;
}

// Mensalidades
export interface Mensalidade {
  id: number;
  cliente: string | null;
  competencia: string;
  valor_fixo: number;
  valor_variavel: number;
  desconto: number;
  total: number;
  vencimento: string;
  pago_em: string | null;
  forma_pagamento: string | null;
  status: string;
}

// Despesas
export interface Despesa {
  id: number;
  categoria: string;
  descricao: string;
  data_competencia: string;
  valor: number;
  tipo: string;
  vencimento: string;
  pago_em: string | null;
  status: string;
}

// Estrutura do painel
export interface PainelFinanceiro {
  resumo: ResumoFinanceiro;
  evolucao_mensal: EvolucaoFinanceira[];
  categorias: CategoriaDespesa[];
  mensalidades: Mensalidade[];
  despesas: Despesa[];
}

// Cadastro de despesas
export interface NovaDespesa {
  categoria: string;
  descricao: string;
  valor: number;
  tipo: string;
  data_competencia: string;
  vencimento: string;
}

// Consulta do painel financeiro
export function buscarFinanceiro(inicio: string, fim: string) {
  const parametros = new URLSearchParams();

  if (inicio) parametros.set("inicio", inicio);
  if (fim) parametros.set("fim", fim);

  return buscarDados<PainelFinanceiro>(
    `/financeiro/painel?${parametros.toString()}`
  );
}

// Envio das operações financeiras
function enviarOperacao(
  endpoint: string,
  metodo: "POST" | "PATCH",
  dados: object
) {
  return requisitar(`/financeiro${endpoint}`, { metodo, corpo: dados });
}

// Cadastro de despesa
export function cadastrarDespesa(dados: NovaDespesa) {
  return enviarOperacao("/despesas", "POST", dados);
}

// Baixa de mensalidade
export function registrarRecebimento(
  id: number,
  dataPagamento: string,
  formaPagamento: string
) {
  return enviarOperacao(
    `/mensalidades/${id}/pagamento`,
    "PATCH",
    {
      data_pagamento: dataPagamento,
      forma_pagamento: formaPagamento,
    }
  );
}

// Baixa de despesa
export function registrarPagamento(
  id: number,
  dataPagamento: string
) {
  return enviarOperacao(
    `/despesas/${id}/pagamento`,
    "PATCH",
    {
      data_pagamento: dataPagamento,
    }
  );
}