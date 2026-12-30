import { ErroApi, requisitar } from "./requisicao";

export type Usuario = {
  id: number;
  nome: string;
  email: string;
  papel: string;
};

export type RegistroAcesso = {
  id: number;
  usuario: string | null;
  papel: string | null;
  evento: string;
  data_hora: string;
};

// Autenticação do usuário
export function fazerLogin(
  email: string,
  senha: string
): Promise<Usuario> {
  return requisitar<Usuario>("/auth/login", {
    metodo: "POST",
    corpo: { email, senha },
    avisarSessao: false,
  });
}

// Consulta da sessão atual
export async function buscarSessao(): Promise<Usuario | null> {
  try {
    return await requisitar<Usuario>("/auth/me", {
      avisarSessao: false,
    });
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 401) {
      return null;
    }

    throw erro;
  }
}

// Encerramento da sessão
export async function fazerLogout(): Promise<void> {
  try {
    await requisitar("/auth/logout", {
      metodo: "POST",
      avisarSessao: false,
    });
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 401) {
      return;
    }

    throw erro;
  }
}

// Consulta do histórico de acessos
export function buscarAcessos(): Promise<RegistroAcesso[]> {
  return requisitar<RegistroAcesso[]>("/auth/acessos");
}