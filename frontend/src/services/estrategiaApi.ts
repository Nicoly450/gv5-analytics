import { buscarDados } from "./api";

export type Periodo = {
  mes: string;
};

export type Meta = {
  id: number;
  usuario_id: number | null;
  responsavel: string;
  papel: string | null;

  tipo_meta: string;
  periodicidade: string;
  data_inicio: string;
  data_fim: string;

  meta_faturamento: number | null;
  meta_vendas: number | null;
  meta_novos_clientes: number | null;
  meta_conversoes: number | null;
  meta_reunioes: number | null;

  realizado_faturamento: number | null;
  realizado_vendas: number | null;
  realizado_novos_clientes: number | null;
  realizado_conversoes: number | null;
  realizado_reunioes: number | null;

  percentual_faturamento: number | null;
  percentual_vendas: number | null;
  percentual_novos_clientes: number | null;
  percentual_conversoes: number | null;
  percentual_reunioes: number | null;

  restante_faturamento: number | null;
  restante_vendas: number | null;
  restante_novos_clientes: number | null;
  restante_conversoes: number | null;
  restante_reunioes: number | null;
};

export type EtapaDiagnostico = {
  id: number;
  etapa: string;
  tipo: string;
  ordem: number;
  quantidade: number;
  valor: number;
  estagnados: number;
};

export type Gargalos = {
  etapas: EtapaDiagnostico[];
  total_abertos: number;
  total_ganhos: number;
  total_perdidos: number;
  total_estagnados: number;
  taxa_sucesso: number;
  limite_estagnacao_dias: number;
};

export type HistoricoFinanceiro = {
  mes: string;
  faturamento: number;
};

export type Previsao = {
  historico: HistoricoFinanceiro[];
  mes_projetado: string;
  faturamento_previsto: number | null;
  metodo: string;
  meses_base: HistoricoFinanceiro[];
  dados_suficientes: boolean;
};

export function buscarPeriodos() {
  return buscarDados<Periodo[]>(
    "/estrategia/periodos"
  );
}

export function buscarMetas(mes: string) {
  return buscarDados<Meta[]>(
    `/estrategia/metas?mes=${encodeURIComponent(mes)}`
  );
}

export function buscarGargalos() {
  return buscarDados<Gargalos>(
    "/estrategia/gargalos"
  );
}

export function buscarPrevisao() {
  return buscarDados<Previsao>(
    "/estrategia/previsao"
  );
}