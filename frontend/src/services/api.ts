import { requisitar } from "./requisicao";
// Serviço de comunicação com a API

export function buscarDados<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {
  return requisitar<T>(endpoint, { signal })
}

export const api = {
  resumo: '/dashboard/resumo',
  faturamento: '/dashboard/faturamento-mensal',
  funilMarketing: '/marketing/funil',
  plataformas: '/marketing/plataformas',
  conteudos: '/marketing/conteudos',
  funilComercial: '/comercial/funil',
  negocios: '/comercial/negocios',
  clientes: '/clientes/',
  statusClientes: '/clientes/status',
  tarefas: '/tarefas/',
  responsaveis: '/tarefas/responsaveis'
}

// Estrutura do cadastro de clientes
export interface NovoCliente {
  empresa: string;
  cnpj: string | null;
  segmento: string | null;
  cidade: string | null;
  contato_nome: string | null;
  contato_whatsapp: string | null;
  gestor_id: number | null;
  inicio_em: string;
  plano_id?: number | null;
  dia_vencimento?: number;
}

// Estrutura dos gestores
export interface Gestor {
  id: number;
  nome: string;
}

export interface Plano {
  id: number;
  nome: string;
  valor_fixo: number;
  percentual_variavel: number;
}

export function buscarPlanos() {
  return buscarDados<Plano[]>("/clientes/planos");
}

// Consulta dos gestores
export function buscarGestores() {
  return buscarDados<Gestor[]>("/clientes/gestores");
}

// Envio do cadastro para a API
export function cadastrarCliente(dados: NovoCliente) {
  return requisitar("/clientes/", { metodo: "POST", corpo: dados });
}

// Dados detalhados do cliente
export interface ClienteDetalhado extends NovoCliente {
  id: number;
  porte: string | null;
  status: string;
  gestor: string | null;
  cancelado_em: string | null;
  motivo_cancelamento: string | null;
}

// Registros relacionados ao cliente
export type RegistroFicha = Record<
  string,
  string | number | null
>;

// Estrutura da ficha individual
export interface FichaClienteDados {
  cliente: ClienteDetalhado;
  // Falso para SDR, Closer e Gestor de delivery: contratos e
  // mensalidades chegam vazios e a tela esconde essas seções
  financeiro_visivel: boolean;
  contratos: RegistroFicha[];
  mensalidades: RegistroFicha[];
  campanhas: RegistroFicha[];
  tarefas: RegistroFicha[];
  reunioes: RegistroFicha[];
  atividades: RegistroFicha[];
}

// Consulta da ficha individual
export function buscarFichaCliente(id: number) {
  return buscarDados<FichaClienteDados>(`/clientes/${id}`);
}

// Atualização cadastral
export function atualizarCliente(
  id: number,
  dados: NovoCliente
) {
  return requisitar(`/clientes/${id}`, { metodo: "PUT", corpo: dados });
}
// Etapas do funil comercial
export interface EtapaComercial {
  id: number;
  etapa: string;
  tipo: "aberta" | "ganha" | "perdida";
  ordem: number;
  quantidade: number;
  valor: number;
}

// Oportunidades comerciais
export interface Negocio {
  id: number;
  empresa: string;
  etapa: string;
  responsavel: string | null;
  origem: string | null;
  valor: number;
  plano_proposto: string | null;
  criado_em: string;
  fechado_em: string | null;
  motivo_perda: string | null;
  // Aberta e sem atualização além do limite (RN-23)
  estagnado: boolean;
}

// Empresas disponíveis para negociação
export interface EmpresaComercial {
  id: number;
  nome: string;
  cidade: string | null;
  atividade: string | null;
}

// Dados de uma nova oportunidade
export interface NovoNegocio {
  empresa_id: number;
  responsavel_id: number | null;
  origem: string | null;
  valor_mensal_proposto: number;
  plano_proposto: string | null;
}

// Consultas comerciais
export function buscarFunilComercial() {
  return buscarDados<EtapaComercial[]>("/comercial/funil");
}

export function buscarNegocios() {
  return buscarDados<Negocio[]>("/comercial/negocios");
}

// Pesquisa de empresas
export function buscarEmpresas(busca: string) {
  return buscarDados<EmpresaComercial[]>(
    `/comercial/empresas?busca=${encodeURIComponent(busca)}`
  );
}

// Envio de operações comerciais
function enviarOperacaoComercial(
  endpoint: string,
  metodo: "POST" | "PATCH",
  dados: object
) {
  return requisitar(`/comercial${endpoint}`, { metodo, corpo: dados });
}

// Cadastro de oportunidades
export function cadastrarNegocio(dados: NovoNegocio) {
  return enviarOperacaoComercial(
    "/negocios",
    "POST",
    dados
  );
}

// Fechamento: registra o ganho e cria cliente e contrato juntos
export interface Fechamento {
  plano_id: number;
  gestor_id: number | null;
  inicio_em: string;
  dia_vencimento: number;
  contato_nome: string | null;
  contato_whatsapp: string | null;
}

export function fecharNegocio(id: number, dados: Fechamento) {
  return requisitar<{ mensagem: string; cliente_novo: boolean }>(
    `/comercial/negocios/${id}/fechar`,
    { metodo: "POST", corpo: dados }
  );
}

// Movimentação de oportunidades
export function movimentarNegocio(
  id: number,
  colunaId: number,
  motivoPerda: string | null = null
) {
  return enviarOperacaoComercial(
    `/negocios/${id}/etapa`,
    "PATCH",
    {
      coluna_id: colunaId,
      motivo_perda: motivoPerda,
    }
  );
}