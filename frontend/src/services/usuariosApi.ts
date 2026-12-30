import { requisitar } from "./requisicao";
import { buscarDados } from "./api";

export const PERFIS = [
  "Administrador",
  "Gestor",
  "SDR",
  "Closer",
  "Gestor de tráfego",
  "Social media",
  "Designer",
  "Gestor de delivery",
] as const;

export const SENHA_MINIMA = 15;

export interface UsuarioSistema {
  id: number;
  nome: string;
  papel: string;
  email: string | null;
  ativo: boolean;
  tem_acesso: boolean;
  ultimo_acesso: string | null;
}

export function buscarUsuarios() {
  return buscarDados<UsuarioSistema[]>("/usuarios/");
}

function enviar(
  endpoint: string,
  metodo: "POST" | "PUT",
  dados: object
) {
  return requisitar<{ mensagem: string; sessao_encerrada?: boolean }>(
    `/usuarios${endpoint}`,
    { metodo, corpo: dados }
  );
}

export function cadastrarUsuario(dados: {
  nome: string;
  email: string;
  papel: string;
  senha: string;
}) {
  return enviar("/", "POST", dados);
}

export function editarUsuario(
  id: number,
  dados: { nome: string; papel: string; ativo: boolean }
) {
  return enviar(`/${id}`, "PUT", dados);
}

export function definirAcesso(
  id: number,
  dados: { email: string; senha: string }
) {
  return enviar(`/${id}/acesso`, "PUT", dados);
}
