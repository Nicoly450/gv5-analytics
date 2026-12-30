import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Building2,
  Pencil,
  Wallet,
  BadgeCheck,
  Megaphone,
  Target,
  RefreshCw,
} from "lucide-react";

import { buscarFichaCliente } from "../services/api";

import type {
  FichaClienteDados,
  ClienteDetalhado,
  RegistroFicha,
} from "../services/api";

import { mensagemDeErro } from "../services/requisicao";
import { exibirWhatsapp } from "../services/whatsapp";
import Valor from "../components/Valor";

import "./FichaCliente.css";

interface Props {
  id: number;
  atualizacao: number;
  onVoltar: () => void;
  onEditar: (cliente: ClienteDetalhado) => void;
}

type Aba =
  | "geral"
  | "contratos"
  | "mensalidades"
  | "campanhas"
  | "tarefas"
  | "reunioes"
  | "atividades";

interface Coluna {
  campo: string;
  titulo: string;
  formato?: "moeda" | "numero" | "data";
}

// Seções da ficha individual
const abas: { id: Aba; nome: string }[] = [
  { id: "geral", nome: "Visão geral" },
  { id: "contratos", nome: "Contratos" },
  { id: "mensalidades", nome: "Financeiro" },
  { id: "campanhas", nome: "Campanhas" },
  { id: "tarefas", nome: "Tarefas" },
  { id: "reunioes", nome: "Reuniões" },
  { id: "atividades", nome: "Histórico" },
];

// Configuração das colunas das tabelas
const colunas: Record<Exclude<Aba, "geral">, Coluna[]> = {
  contratos: [
    { campo: "plano", titulo: "Plano" },
    {
      campo: "valor_fixo",
      titulo: "Valor fixo",
      formato: "moeda",
    },
    {
      campo: "inicio_em",
      titulo: "Início",
      formato: "data",
    },
    {
      campo: "fim_em",
      titulo: "Término",
      formato: "data",
    },
    { campo: "status", titulo: "Status" },
  ],

  mensalidades: [
    { campo: "competencia", titulo: "Competência" },
    {
      campo: "total",
      titulo: "Valor",
      formato: "moeda",
    },
    {
      campo: "vencimento",
      titulo: "Vencimento",
      formato: "data",
    },
    {
      campo: "pago_em",
      titulo: "Pagamento",
      formato: "data",
    },
    {
      campo: "forma_pagamento",
      titulo: "Forma de pagamento",
    },
    { campo: "status", titulo: "Status" },
  ],

  campanhas: [
    { campo: "nome", titulo: "Campanha" },
    { campo: "plataforma", titulo: "Plataforma" },
    {
      campo: "investimento",
      titulo: "Investimento",
      formato: "moeda",
    },
    {
      campo: "cliques",
      titulo: "Cliques",
      formato: "numero",
    },
    {
      campo: "conversoes",
      titulo: "Conversões",
      formato: "numero",
    },
    {
      campo: "receita",
      titulo: "Receita gerada",
      formato: "moeda",
    },
    { campo: "status", titulo: "Status" },
  ],

  tarefas: [
    { campo: "titulo", titulo: "Tarefa" },
    { campo: "area", titulo: "Área" },
    { campo: "prioridade", titulo: "Prioridade" },
    { campo: "responsavel", titulo: "Responsável" },
    {
      campo: "prazo",
      titulo: "Prazo",
      formato: "data",
    },
    { campo: "etapa", titulo: "Etapa" },
  ],

  reunioes: [
    { campo: "assunto", titulo: "Assunto" },
    {
      campo: "data_hora",
      titulo: "Data e horário",
      formato: "data",
    },
    { campo: "responsavel", titulo: "Responsável" },
    { campo: "status", titulo: "Status" },
    { campo: "resultado", titulo: "Resultado" },
  ],

  atividades: [
    { campo: "canal", titulo: "Canal" },
    { campo: "resumo", titulo: "Descrição" },
    { campo: "responsavel", titulo: "Responsável" },
    {
      campo: "feita_em",
      titulo: "Data",
      formato: "data",
    },
  ],
};

// Formatação monetária
const moeda = (valor: number) =>
  valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

// Formatação dos valores da ficha
function formatar(
  valor: unknown,
  formato?: Coluna["formato"]
) {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return "—";
  }

  if (formato === "moeda") {
    return moeda(Number(valor));
  }

  if (formato === "numero") {
    return Number(valor).toLocaleString("pt-BR");
  }

  if (formato === "data") {
    const texto = String(valor);

    const [ano, mes, dia] = texto
      .slice(0, 10)
      .split("-");

    if (!ano || !mes || !dia) return "—";

    const horario =
      texto.length > 10
        ? ` ${texto.slice(11, 16)}`
        : "";

    return `${dia}/${mes}/${ano}${horario}`;
  }

  return String(valor);
}

// Consolidação dos indicadores
function somar(
  registros: RegistroFicha[],
  campo: string
) {
  return registros.reduce(
    (total, registro) =>
      total + Number(registro[campo] ?? 0),
    0
  );
}

interface ResultadoConsulta {
  chave: string;
  dados: FichaClienteDados | null;
  erro: string;
}

export default function FichaCliente({
  id,
  atualizacao,
  onVoltar,
  onEditar,
}: Props) {
  const [consulta, setConsulta] =
    useState<ResultadoConsulta | null>(null);

  const [aba, setAba] = useState<Aba>("geral");
  const [recarregar, setRecarregar] = useState(0);

  const chaveConsulta = `${id}-${atualizacao}-${recarregar}`;

  const carregando = consulta?.chave !== chaveConsulta;

  const dados = carregando
    ? null
    : consulta?.dados ?? null;

  const erro = carregando
    ? ""
    : consulta?.erro ?? "";

  // Consulta das informações do cliente
  useEffect(() => {
    let ativo = true;

    buscarFichaCliente(id)
      .then((resultado) => {
        if (!ativo) return;

        setConsulta({
          chave: chaveConsulta,
          dados: resultado,
          erro: "",
        });
      })
      .catch((falha) => {
        if (!ativo) return;

        setConsulta({
          chave: chaveConsulta,
          dados: null,
          erro: mensagemDeErro(
            falha,
            "Não foi possível carregar a ficha."
          ),
        });
      });

    return () => {
      ativo = false;
    };
  }, [id, chaveConsulta]);

  function atualizarFicha() {
    setRecarregar((valor) => valor + 1);
  }

  if (carregando || erro || !dados) {
    return (
      <section className="ficha-cliente">
        <button
          type="button"
          className="ficha-voltar"
          onClick={onVoltar}
        >
          <ArrowLeft size={18} />
          Voltar para clientes
        </button>

        <p role={erro ? "alert" : "status"}>
          {erro || "Carregando informações do cliente..."}
        </p>

        {erro && (
          <button
            type="button"
            className="ficha-atualizar"
            onClick={atualizarFicha}
          >
            <RefreshCw size={17} />
            Tentar novamente
          </button>
        )}
      </section>
    );
  }

  const cliente = dados.cliente;
  const financeiro = dados.financeiro_visivel;

  // Seções disponíveis conforme a permissão de acesso
  const abasVisiveis = financeiro
    ? abas
    : abas.filter(
        (item) =>
          item.id !== "contratos" &&
          item.id !== "mensalidades"
      );

  const abaAtual: Aba = abasVisiveis.some(
    (item) => item.id === aba
  )
    ? aba
    : "geral";

  // Indicadores financeiros e de marketing
  const faturado = financeiro
    ? somar(dados.mensalidades, "total")
    : 0;

  const recebido = financeiro
    ? somar(
        dados.mensalidades.filter(
          (registro) => registro.status === "pago"
        ),
        "total"
      )
    : 0;

  const investimento = somar(
    dados.campanhas,
    "investimento"
  );

  const conversoes = somar(
    dados.campanhas,
    "conversoes"
  );

  return (
    <section className="ficha-cliente">
      <div className="ficha-barra">
        <button
          type="button"
          className="ficha-voltar"
          onClick={onVoltar}
        >
          <ArrowLeft size={18} />
          Voltar para clientes
        </button>

        <div className="ficha-acoes">
          <button
            type="button"
            className="ficha-atualizar"
            onClick={atualizarFicha}
          >
            <RefreshCw size={17} />
            Atualizar
          </button>

          <button
            type="button"
            className="ficha-editar"
            onClick={() => onEditar(cliente)}
          >
            <Pencil size={17} />
            Editar cliente
          </button>
        </div>
      </div>

      <header className="ficha-perfil">
        <div className="ficha-avatar">
          <Building2 size={36} />
        </div>

        <div>
          <h1>{cliente.empresa}</h1>

          <p>
            {cliente.cidade || "Cidade não informada"} ·
            Cliente #{cliente.id}
          </p>
        </div>

        <span
          className={`cliente-status ${cliente.status}`}
        >
          {cliente.status}
        </span>
      </header>

      <div
        className={`ficha-indicadores ${
          financeiro ? "" : "sem-financeiro"
        }`}
      >
        {financeiro && (
          <>
            <article>
              <Wallet size={22} />

              <span>Mensalidades faturadas</span>

              <Valor>{moeda(faturado)}</Valor>
            </article>

            <article className="ficha-recebido">
              <BadgeCheck size={22} />

              <span>Valor recebido</span>

              <Valor>{moeda(recebido)}</Valor>
            </article>
          </>
        )}

        <article>
          <Megaphone size={22} />

          <span>Investimento em anúncios</span>

          <Valor>{moeda(investimento)}</Valor>
        </article>

        <article>
          <Target size={22} />

          <span>Conversões</span>

          <strong>
            {conversoes.toLocaleString("pt-BR")}
          </strong>
        </article>
      </div>

      <nav
        className="ficha-abas"
        aria-label="Seções do cliente"
      >
        {abasVisiveis.map((item) => (
          <button
            key={item.id}
            type="button"
            className={
              abaAtual === item.id ? "selecionada" : ""
            }
            aria-pressed={abaAtual === item.id}
            onClick={() => setAba(item.id)}
          >
            {item.nome}
          </button>
        ))}
      </nav>

      {abaAtual === "geral" ? (
        <div className="ficha-resumo">
          <article className="ficha-card">
            <h2>Informações da empresa</h2>

            <dl>
              <dt>Empresa</dt>
              <dd>{cliente.empresa}</dd>

              <dt>CNPJ</dt>
              <dd>{formatar(cliente.cnpj)}</dd>

              <dt>Segmento</dt>
              <dd>{formatar(cliente.segmento)}</dd>

              <dt>Cidade</dt>
              <dd>{formatar(cliente.cidade)}</dd>

              <dt>Porte</dt>
              <dd>{formatar(cliente.porte)}</dd>
            </dl>
          </article>

          <article className="ficha-card">
            <h2>Relacionamento comercial</h2>

            <dl>
              <dt>Contato responsável</dt>
              <dd>{formatar(cliente.contato_nome)}</dd>

              <dt>WhatsApp</dt>
              <dd>
                {exibirWhatsapp(cliente.contato_whatsapp) || "—"}
              </dd>

              <dt>Gestor</dt>
              <dd>{formatar(cliente.gestor)}</dd>

              <dt>Data de entrada</dt>
              <dd>
                {formatar(cliente.inicio_em, "data")}
              </dd>

              <dt>Status</dt>
              <dd>{cliente.status}</dd>

              {cliente.cancelado_em && (
                <>
                  <dt>Data de cancelamento</dt>

                  <dd>
                    {formatar(
                      cliente.cancelado_em,
                      "data"
                    )}
                  </dd>

                  <dt>Motivo</dt>

                  <dd>
                    {formatar(
                      cliente.motivo_cancelamento
                    )}
                  </dd>
                </>
              )}
            </dl>
          </article>
        </div>
      ) : (
        <section className="ficha-card">
          <h2>
            {
              abasVisiveis.find(
                (item) => item.id === abaAtual
              )?.nome
            }
          </h2>

          {dados[abaAtual].length === 0 ? (
            <p>
              Nenhum registro encontrado para este cliente.
            </p>
          ) : (
            <div className="ficha-tabela-wrapper">
              <table className="ficha-tabela">
                <thead>
                  <tr>
                    {colunas[abaAtual].map((coluna) => (
                      <th
                        key={coluna.campo}
                        scope="col"
                      >
                        {coluna.titulo}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {dados[abaAtual].map((registro, indice) => (
                    <tr key={registro.id ?? indice}>
                      {colunas[abaAtual].map((coluna) => (
                        <td key={coluna.campo}>
                          {formatar(
                            registro[coluna.campo],
                            coluna.formato
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </section>
  );
}