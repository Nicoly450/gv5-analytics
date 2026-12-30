// Comunicação centralizada com a API

export const SESSAO_EXPIRADA = "gv5:sessao-expirada";

export class ErroApi extends Error {
  status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
  }
}

interface Opcoes {
  metodo?: "GET" | "POST" | "PUT" | "PATCH";
  corpo?: unknown;
  signal?: AbortSignal;
  avisarSessao?: boolean;
}

// Mensagens de erro por código HTTP
const MENSAGENS: Record<number, string> = {
  400: "Informação inválida. Confira os dados.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Seu perfil não tem acesso a esta informação.",
  404: "Registro não encontrado.",
  409: "Conflito com dados já existentes.",
  422: "Há campos inválidos ou incompletos.",
  429: "Limite de tentativas atingido. Tente novamente mais tarde.",
};

interface DetalheValidacao {
  loc?: (string | number)[];
}

// Tratamento das mensagens retornadas pela API
function mensagemDoErro(
  status: number,
  dados: { detail?: unknown } | null,
  avisarSessao: boolean
): string {
  if (status === 401 && avisarSessao) {
    return MENSAGENS[401];
  }

  if (status >= 500) {
    return "O servidor não conseguiu concluir a operação. Tente novamente em instantes.";
  }

  const detalhe = dados?.detail;

  if (typeof detalhe === "string") {
    return detalhe;
  }

  // Identificação dos campos com erro de validação
  if (status === 422 && Array.isArray(detalhe)) {
    const campo = (
      detalhe[0] as DetalheValidacao | undefined
    )?.loc?.at(-1);

    if (typeof campo === "string") {
      return `Confira o campo "${campo.replaceAll("_", " ")}".`;
    }
  }

  if (status === 401 && !avisarSessao) {
    return "Não foi possível autenticar o usuário.";
  }

  return (
    MENSAGENS[status] ??
    "Não foi possível concluir a operação."
  );
}

// Execução das requisições HTTP
export async function requisitar<T>(
  caminho: string,
  {
    metodo = "GET",
    corpo,
    signal,
    avisarSessao = true,
  }: Opcoes = {}
): Promise<T> {
  let resposta: Response;

  const corpoJson =
    corpo === undefined
      ? undefined
      : JSON.stringify(corpo);

  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers:
        corpo === undefined
          ? undefined
          : { "Content-Type": "application/json" },
      body: corpoJson,
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (erro) {
    if (
      signal?.aborted ||
      (erro instanceof DOMException &&
        erro.name === "AbortError")
    ) {
      throw erro;
    }

    throw new ErroApi(
      "Sem conexão com o servidor. Confira se o sistema está ligado.",
      0
    );
  }

  if (resposta.status === 204) {
    return undefined as T;
  }

  let dados;

  try {
    dados = await resposta.json();
  } catch (erro) {
    if (
      signal?.aborted ||
      (erro instanceof DOMException &&
        erro.name === "AbortError")
    ) {
      throw erro;
    }

    if (resposta.ok) {
      throw new ErroApi(
        "O servidor retornou uma resposta inválida.",
        resposta.status
      );
    }

    dados = null;
  }

  if (!resposta.ok) {
    if (resposta.status === 401 && avisarSessao) {
      avisarFimDaSessao(MENSAGENS[401]);
    }

    throw new ErroApi(
      mensagemDoErro(
        resposta.status,
        dados,
        avisarSessao
      ),
      resposta.status
    );
  }

  return dados as T;
}

// Notificação de encerramento da sessão
export function avisarFimDaSessao(mensagem: string) {
  window.dispatchEvent(
    new CustomEvent<string>(SESSAO_EXPIRADA, {
      detail: mensagem,
    })
  );
}

// Mensagem de erro para exibição na interface
export function mensagemDeErro(
  erro: unknown,
  padrao: string
): string {
  return erro instanceof ErroApi
    ? erro.message
    : padrao;
}