import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { X, TrendingUp, Save } from "lucide-react";

import {
  buscarEmpresas,
  buscarGestores,
  cadastrarNegocio,
} from "../services/api";

import type {
  EmpresaComercial,
  Gestor,
} from "../services/api";

import { mensagemDeErro } from "../services/requisicao";

import "./CadastroCliente.css";

interface Props {
  onFechar: () => void;
  onSalvo: () => void;
}

export default function CadastroNegocio({
  onFechar,
  onSalvo,
}: Props) {
  const modal = useRef<HTMLDialogElement>(null);

  const [busca, setBusca] = useState("");

  const [empresas, setEmpresas] = useState<
    EmpresaComercial[]
  >([]);

  const [selecionada, setSelecionada] = useState<
    EmpresaComercial | null
  >(null);

  const [gestores, setGestores] = useState<Gestor[]>([]);
  const [erro, setErro] = useState("");
  const [erroBusca, setErroBusca] = useState("");
  const [erroGestores, setErroGestores] = useState("");
  const [salvando, setSalvando] = useState(false);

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
            "Não foi possível carregar os responsáveis."
          );
        }
      });

    return () => {
      ativo = false;
      janela?.close();
    };
  }, []);

  // Pesquisa de empresas
  useEffect(() => {
    const termo = busca.trim();

    if (selecionada || termo.length < 2) return;

    let ativo = true;

    const timer = window.setTimeout(() => {
      buscarEmpresas(termo)
        .then((dados) => {
          if (ativo) {
            setEmpresas(dados);
          }
        })
        .catch(() => {
          if (ativo) {
            setErroBusca(
              "Não foi possível pesquisar as empresas."
            );
          }
        });
    }, 350);

    return () => {
      ativo = false;
      window.clearTimeout(timer);
    };
  }, [busca, selecionada]);

  // Cadastro da oportunidade
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setErro("");

    if (!selecionada) {
      setErro("Selecione uma empresa da lista.");
      return;
    }

    const formulario = new FormData(evento.currentTarget);

    const campo = (nome: string) =>
      String(formulario.get(nome) ?? "").trim();

    const valor = Number(campo("valor"));

    if (
      !campo("valor") ||
      !Number.isFinite(valor) ||
      valor < 0
    ) {
      setErro("Informe um valor mensal válido.");
      return;
    }

    setSalvando(true);

    try {
      await cadastrarNegocio({
        empresa_id: selecionada.id,
        responsavel_id: campo("responsavel")
          ? Number(campo("responsavel"))
          : null,
        origem: campo("origem") || null,
        valor_mensal_proposto: valor,
        plano_proposto: campo("plano") || null,
      });

      onSalvo();
      onFechar();
    } catch (falha) {
      setErro(
        mensagemDeErro(
          falha,
          "Não foi possível cadastrar a oportunidade."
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
      aria-labelledby="titulo-negocio"
      onCancel={(evento) => {
        evento.preventDefault();

        if (!salvando) onFechar();
      }}
    >
      <header className="cadastro-header">
        <div className="cadastro-icone">
          <TrendingUp size={25} />
        </div>

        <div>
          <h2 id="titulo-negocio">
            Nova oportunidade
          </h2>

          <p>Funil comercial GV5</p>
        </div>

        <button
          type="button"
          className="cadastro-fechar"
          aria-label="Fechar formulário"
          onClick={onFechar}
          disabled={salvando}
        >
          <X size={22} />
        </button>
      </header>

      <form onSubmit={salvar}>
        <h3>Identificação da empresa</h3>

        <div className="negocio-pesquisa">
          <label htmlFor="busca-empresa">
            Pesquisar empresa *
          </label>

          <div className="negocio-busca">
            <input
              id="busca-empresa"
              value={busca}
              placeholder="Digite o nome da empresa..."
              autoComplete="off"
              required
              disabled={salvando}
              onChange={(evento) => {
                setBusca(evento.target.value);
                setSelecionada(null);
                setEmpresas([]);
                setErroBusca("");
                setErro("");
              }}
            />
          </div>

          {selecionada && (
            <div
              className="negocio-selecionada"
              role="status"
            >
              Empresa selecionada: {selecionada.nome}
            </div>
          )}

          {!selecionada && empresas.length > 0 && (
            <div className="negocio-resultados">
              {empresas.map((empresa) => (
                <button
                  key={empresa.id}
                  type="button"
                  disabled={salvando}
                  onClick={() => {
                    setSelecionada(empresa);
                    setBusca(empresa.nome);
                    setEmpresas([]);
                    setErroBusca("");
                    setErro("");
                  }}
                >
                  <strong>{empresa.nome}</strong>

                  <span>
                    {empresa.cidade || "—"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {erroBusca && (
            <div className="cadastro-erro" role="alert">
              {erroBusca}
            </div>
          )}
        </div>

        <h3>Dados da negociação</h3>

        <div className="cadastro-grid">
          <label>
            Responsável comercial

            <select name="responsavel">
              <option value="">
                Selecionar responsável
              </option>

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
            Origem do lead

            <input
              name="origem"
              placeholder="Ex.: Instagram"
            />
          </label>

          <label>
            Valor mensal proposto (R$) *

            <input
              name="valor"
              type="number"
              min="0"
              step="0.01"
              required
            />
          </label>

          <label>
            Plano proposto

            <input
              name="plano"
              placeholder="Nome do plano"
            />
          </label>
        </div>

        <h3>Etapa inicial</h3>

        <div className="negocio-etapa-inicial">
          <span>Lead</span>
        </div>

        {erroGestores && (
          <div className="cadastro-erro" role="alert">
            {erroGestores}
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
            onClick={onFechar}
            disabled={salvando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="cadastro-salvar"
            disabled={salvando}
          >
            <Save size={18} />

            {salvando
              ? "Salvando..."
              : "Criar oportunidade"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}