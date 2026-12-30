import { requisitar } from "./requisicao";
import { buscarDados } from "./api";

// Tarefas
export interface Tarefa {
  id: number;
  titulo: string;
  area: string;
  prioridade: string;
  criada_em: string;
  prazo: string | null;
  concluida_em: string | null;
  cliente_id: number;
  coluna_id: number;
  responsavel_id: number | null;
  servico_id: number | null;
  cliente: string;
  responsavel: string | null;
  servico: string | null;
  status: string;
  situacao: string;
}

// Etapas do quadro Kanban
export interface EtapaTarefa {
  id: number;
  nome: string;
  ordem: number;
  tipo: string;
}

// Produtividade
export interface Produtividade {
  responsavel: string;
  total: number;
  concluidas: number;
  abertas: number;
  atrasadas: number;
  taxa_conclusao: number;
}

// Opções de cadastro
export interface OpcoesTarefas {
  etapas: EtapaTarefa[];

  clientes: {
    id: number;
    empresa: string;
  }[];

  usuarios: {
    id: number;
    nome: string;
  }[];

  servicos: {
    id: number;
    nome: string;
    area: string;
  }[];

  prioridades: {
    prioridade: string;
  }[];

  areas: {
    area: string;
  }[];
}

// Cadastro de tarefa
export interface NovaTarefa {
  titulo: string;
  cliente_id: number;
  responsavel_id: number;
  servico_id: number | null;
  area: string;
  prioridade: string;
  prazo: string;
}

// Reuniões
export interface Reuniao {
  id: number;
  assunto: string;
  data_hora: string;
  status: string;
  resultado: string | null;
  empresa: string | null;
  responsavel: string | null;
}

// Agendamento
export interface NovaReuniao {
  cliente_id: number;
  responsavel_id: number;
  assunto: string;
  data_hora: string;
}

// Consultas
export function buscarTarefas() {
  return buscarDados<Tarefa[]>("/tarefas/");
}

export function buscarProdutividade() {
  return buscarDados<Produtividade[]>("/tarefas/responsaveis");
}

export function buscarOpcoesTarefas() {
  return buscarDados<OpcoesTarefas>("/tarefas/opcoes");
}

export function buscarReunioes() {
  return buscarDados<Reuniao[]>("/tarefas/reunioes");
}

// Operações
function enviarOperacao(
  endpoint: string,
  metodo: "POST" | "PATCH",
  dados: object
) {
  return requisitar(`/tarefas${endpoint}`, { metodo, corpo: dados });
}

// Nova tarefa
export function cadastrarTarefa(dados: NovaTarefa) {
  return enviarOperacao("/", "POST", dados);
}

// Movimentação
export function movimentarTarefa(
  id: number,
  colunaId: number
) {
  return enviarOperacao(
    `/${id}/etapa`,
    "PATCH",
    {
      coluna_id: colunaId,
    }
  );
}

// Nova reunião
export function agendarReuniao(dados: NovaReuniao) {
  return enviarOperacao("/reunioes", "POST", dados);
}

// Registro do que aconteceu na reunião
export function registrarReuniao(
  id: number,
  status: string,
  resultado: string | null
) {
  return enviarOperacao(`/reunioes/${id}/situacao`, "PATCH", {
    status,
    resultado,
  });
}