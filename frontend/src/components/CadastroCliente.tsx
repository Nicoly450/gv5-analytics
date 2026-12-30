import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { X, UserPlus, Save, Pencil } from "lucide-react";

import {
  buscarGestores,
  buscarPlanos,
  cadastrarCliente,
  atualizarCliente,
} from "../services/api";

import type {
  Gestor,
  ClienteDetalhado,
  NovoCliente,
  Plano,
} from "../services/api";

import CampoWhatsapp from "./CampoWhatsapp";
import { mensagemDeErro } from "../services/requisicao";

import "./CadastroCliente.css";

const DIAS_VENCIMENTO = [5, 10, 15, 20];

const moeda = (valor: number) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

interface Props {
  cliente?: ClienteDetalhado;
  onFechar: () => void;
  onSalvo: () => void;
}

export default function CadastroCliente({
  cliente,
  onFechar,
  onSalvo,
}: Props) {
  const modal = useRef<HTMLDialogElement>(null);

  const [gestores, setGestores] = useState<Gestor[]>([]);
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [erroGestores, setErroGestores] = useState("");
  const [erroPlanos, setErroPlanos] = useState("");

  const [gestorSelecionado, setGestorSelecionado] = useState(
    cliente?.gestor_id?.toString() ?? ""
  );

  const editando = Boolean(cliente);

  const hoje = new Date();

  const dataHoje = [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, "0"),
    String(hoje.getDate()).padStart(2, "0"),
  ].join("-");

  // Inicialização do formulário
  useEffect(() => {
    const janela = modal.current;
    let ativo = true;

    janela?.showModal();

    buscarGestores()
      .then((dados) => {
        if (ativo) setGestores(dados);
      })
      .catch(() => {
        if (ativo) {
          setErroGestores(
            "Não foi possível carregar os gestores."
          );
        }
      });

    if (!editando) {
      buscarPlanos()
        .then((dados) => {
          if (ativo) setPlanos(dados);
        })
        .catch(() => {
          if (ativo) {
            setErroPlanos(
              "Não foi possível carregar os planos."
            );
          }
        });
    }

    return () => {
      ativo = false;
      janela?.close();
    };
  }, [editando]);

  // Cadastro e atualização do cliente
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setErro("");

    const formulario = new FormData(evento.currentTarget);

    const campo = (nome: string) =>
      String(formulario.get(nome) ?? "").trim();

    if (campo("empresa").length < 2) {
      setErro("Informe o nome da empresa.");
      return;
    }

    const dados: NovoCliente = {
      empresa: campo("empresa"),
      cnpj: campo("cnpj") || null,
      segmento: campo("segmento") || null,
      cidade: campo("cidade") || null,
      contato_nome: campo("contato_nome") || null,
      contato_whatsapp: campo("contato_whatsapp") || null,
      gestor_id: campo("gestor_id")
        ? Number(campo("gestor_id"))
        : null,
      inicio_em: campo("inicio_em"),
    };

    if (!cliente) {
      if (!campo("plano_id")) {
        setErro("Selecione um plano.");
        return;
      }

      dados.plano_id = Number(campo("plano_id"));
      dados.dia_vencimento = Number(
        campo("dia_vencimento")
      );
    }

    setSalvando(true);

    try {
      if (cliente) {
        await atualizarCliente(cliente.id, dados);
      } else {
        await cadastrarCliente(dados);
      }

      onSalvo();
      onFechar();
    } catch (falha) {
      setErro(
        mensagemDeErro(
          falha,
          "Não foi possível salvar o cliente."
        )
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <dialog
      ref={modal}
      className="cadastro-modal"
      aria-labelledby="titulo-cadastro"
      onCancel={(evento) => {
        evento.preventDefault();

        if (!salvando) onFechar();
      }}
    >
      <header className="cadastro-header">
        <div className="cadastro-icone">
          {editando ? (
            <Pencil size={25} />
          ) : (
            <UserPlus size={25} />
          )}
        </div>

        <div>
          <h2 id="titulo-cadastro">
            {editando ? "Editar cliente" : "Novo cliente"}
          </h2>

          <p>Cadastro comercial GV5</p>
        </div>

        <button
          type="button"
          className="cadastro-fechar"
          aria-label="Fechar formulário"
          disabled={salvando}
          onClick={onFechar}
        >
          <X size={22} />
        </button>
      </header>

      <form onSubmit={salvar}>
        <h3>Informações da empresa</h3>

        <div className="cadastro-grid">
          <label>
            Nome da empresa *

            <input
              name="empresa"
              placeholder="Nome do estabelecimento"
              defaultValue={cliente?.empresa ?? ""}
              required
              minLength={2}
              maxLength={150}
            />
          </label>

          <label>
            CNPJ

            <input
              name="cnpj"
              placeholder="00.000.000/0000-00"
              defaultValue={cliente?.cnpj ?? ""}
              maxLength={18}
            />
          </label>

          <label>
            Segmento

            <input
              name="segmento"
              placeholder="Ex.: Restaurante"
              defaultValue={cliente?.segmento ?? ""}
            />
          </label>

          <label>
            Cidade

            <input
              name="cidade"
              placeholder="Ex.: Santo André"
              defaultValue={cliente?.cidade ?? ""}
            />
          </label>
        </div>

        <h3>Contato comercial</h3>

        <div className="cadastro-grid">
          <label>
            Nome do contato

            <input
              name="contato_nome"
              placeholder="Nome do responsável"
              defaultValue={cliente?.contato_nome ?? ""}
            />
          </label>

          <label>
            WhatsApp

            <CampoWhatsapp inicial={cliente?.contato_whatsapp} />
          </label>
        </div>

        {!editando && (
          <>
            <h3>Contrato</h3>

            <div className="cadastro-grid">
              <label>
                Plano *

                <select
                  name="plano_id"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Selecionar plano
                  </option>

                  {planos.map((plano) => (
                    <option
                      key={plano.id}
                      value={plano.id}
                    >
                      {plano.nome}: {moeda(plano.valor_fixo)} +{" "}
                      {Number(
                        plano.percentual_variavel
                      ).toLocaleString("pt-BR", {
                        style: "percent",
                        maximumFractionDigits: 4,
                      })}{" "}
                      do faturamento
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Dia de vencimento *

                <select
                  name="dia_vencimento"
                  required
                  defaultValue="10"
                >
                  {DIAS_VENCIMENTO.map((dia) => (
                    <option key={dia} value={dia}>
                      Dia {dia}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}

        <h3>Gestão do cliente</h3>

        <div className="cadastro-grid">
          <label>
            Gestor responsável

            <select
              name="gestor_id"
              value={gestorSelecionado}
              onChange={(evento) =>
                setGestorSelecionado(evento.target.value)
              }
            >
              <option value="">Selecionar gestor</option>

              {cliente?.gestor_id != null &&
                !gestores.some(
                  (gestor) =>
                    gestor.id === cliente.gestor_id
                ) && (
                  <option value={cliente.gestor_id}>
                    {cliente.gestor || "Gestor atual"}
                  </option>
                )}

              {gestores.map((gestor) => (
                <option
                  key={gestor.id}
                  value={gestor.id}
                >
                  {gestor.nome}
                </option>
              ))}
            </select>
          </label>

          <label>
            Data de entrada *

            <input
              name="inicio_em"
              type="date"
              defaultValue={
                cliente
                  ? cliente.inicio_em?.slice(0, 10) ?? ""
                  : dataHoje
              }
              required
            />
          </label>
        </div>

        {erroGestores && (
          <div className="cadastro-erro" role="alert">
            {erroGestores}
          </div>
        )}

        {erroPlanos && (
          <div className="cadastro-erro" role="alert">
            {erroPlanos}
          </div>
        )}

        {erro && (
          <div className="cadastro-erro" role="alert">
            {erro}
          </div>
        )}

        <footer className="cadastro-footer">
          <button
            type="button"
            className="cadastro-cancelar"
            disabled={salvando}
            onClick={onFechar}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="cadastro-salvar"
            disabled={
              salvando ||
              (!editando && planos.length === 0)
            }
          >
            <Save size={18} />

            {salvando
              ? "Salvando..."
              : editando
                ? "Salvar alterações"
                : "Cadastrar cliente"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}