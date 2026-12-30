import { useEffect, useRef, useState } from "react";
import {
  TrendingUp,
  Wallet,
  Target,
  Trophy,
  Search,
  Plus,
  RefreshCw,
  Building2,
  UserRound,
  CalendarDays,
} from "lucide-react";

import {
  buscarFunilComercial,
  buscarNegocios,
  movimentarNegocio,
  fecharNegocio,
  buscarPlanos,
  buscarGestores,
} from "../services/api";

import type {
  EtapaComercial,
  Negocio,
  Plano,
  Gestor,
} from "../services/api";

import CadastroNegocio from "../components/CadastroNegocio";
import CampoWhatsapp from "../components/CampoWhatsapp";
import Dica from "../components/Dica";
import FiltroAtivo from "../components/FiltroAtivo";
import Valor from "../components/Valor";
import "./Comercial.css";

const moeda = (valor: number) =>
  valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function Comercial({
  filtroInicial = "",
}: {
  filtroInicial?: string;
}) {
  const [etapas, setEtapas] = useState<EtapaComercial[]>([]);
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [busca, setBusca] = useState("");
  const [responsavel, setResponsavel] = useState("todos");
  const [situacao, setSituacao] = useState(filtroInicial);
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [atualizacao, setAtualizacao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [movimentando, setMovimentando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [confirmacao, setConfirmacao] = useState<{
    negocio: Negocio;
    destino: EtapaComercial;
  } | null>(null);

  const [motivoPerda, setMotivoPerda] = useState("");
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [gestores, setGestores] = useState<Gestor[]>([]);
  const [erroFechamento, setErroFechamento] = useState("");
  const modal = useRef<HTMLDialogElement>(null);

  function atualizar() {
    setCarregando(true);
    setErro("");
    setAtualizacao((valor) => valor + 1);
  }

  useEffect(() => {
    let ativo = true;

    Promise.all([
      buscarFunilComercial(),
      buscarNegocios(),
    ])
      .then(([funil, lista]) => {
        if (ativo) {
          setEtapas(funil);
          setNegocios(lista);
        }
      })
      .catch(() => {
        if (ativo) {
          setErro("Não foi possível carregar o funil comercial.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  useEffect(() => {
    if (confirmacao && modal.current) {
      modal.current.showModal();
    }
  }, [confirmacao]);

  const responsaveis = [
    ...new Set(
      negocios
        .map((negocio) => negocio.responsavel)
        .filter((nome): nome is string => Boolean(nome))
    ),
  ].sort();

  // Base dos indicadores; o filtro de paradas vale só para o quadro
  const selecionados = negocios.filter((negocio) => {
    const texto = [
      negocio.empresa,
      negocio.origem,
      negocio.responsavel,
      negocio.plano_proposto,
    ]
      .join(" ")
      .toLowerCase();

    return (
      texto.includes(busca.trim().toLowerCase()) &&
      (
        responsavel === "todos" ||
        negocio.responsavel === responsavel
      )
    );
  });

  const filtrados = situacao === "paradas"
    ? selecionados.filter((negocio) => negocio.estagnado)
    : selecionados;

  function tipoEtapa(nome: string) {
    return etapas.find((etapa) => etapa.etapa === nome)?.tipo;
  }

  const abertos = selecionados.filter(
    (negocio) => tipoEtapa(negocio.etapa) === "aberta"
  );

  const ganhos = selecionados.filter(
    (negocio) => tipoEtapa(negocio.etapa) === "ganha"
  );

  const perdidos = selecionados.filter(
    (negocio) => tipoEtapa(negocio.etapa) === "perdida"
  );

  const valorAberto = abertos.reduce(
    (total, negocio) => total + Number(negocio.valor ?? 0),
    0
  );

  const encerrados = ganhos.length + perdidos.length;

  const taxaConversao = encerrados
    ? (ganhos.length / encerrados) * 100
    : null;

  async function mover(
    negocio: Negocio,
    destino: EtapaComercial,
    motivo: string | null = null
  ) {
    if (movimentando) return;

    setMovimentando(true);
    setErro("");
    setSucesso("");

    try {
      await movimentarNegocio(
        negocio.id,
        destino.id,
        motivo
      );

      setNegocios((lista) =>
        lista.map((item) =>
          item.id === negocio.id
            ? { ...item, etapa: destino.etapa }
            : item
        )
      );

      setSucesso("Oportunidade movimentada com sucesso.");
      atualizar();
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível movimentar a oportunidade."
      );
    } finally {
      setMovimentando(false);
    }
  }

  // Fechamento: ganho + cliente + contrato numa só operação
  async function fechar(negocio: Negocio, formulario: FormData) {
    if (movimentando) return;

    const campo = (nome: string) =>
      String(formulario.get(nome) ?? "").trim();

    setMovimentando(true);
    setErroFechamento("");
    setErro("");
    setSucesso("");

    try {
      const resposta = await fecharNegocio(negocio.id, {
        plano_id: Number(campo("plano_id")),
        gestor_id: campo("gestor_id") ? Number(campo("gestor_id")) : null,
        inicio_em: campo("inicio_em"),
        dia_vencimento: Number(campo("dia_vencimento")),
        contato_nome: campo("contato_nome") || null,
        contato_whatsapp: campo("contato_whatsapp") || null,
      });

      setConfirmacao(null);
      setSucesso(resposta.mensagem);
      atualizar();
    } catch (erro) {
      setErroFechamento(
        erro instanceof Error
          ? erro.message
          : "Não foi possível fechar o negócio."
      );
    } finally {
      setMovimentando(false);
    }
  }

  function solicitarMovimento(
    negocio: Negocio,
    destino: EtapaComercial
  ) {
    if (
      movimentando ||
      carregando ||
      negocio.etapa === destino.etapa ||
      tipoEtapa(negocio.etapa) !== "aberta"
    ) {
      return;
    }

    if (destino.tipo === "ganha" || destino.tipo === "perdida") {
      setMotivoPerda("");
      setErroFechamento("");
      setConfirmacao({ negocio, destino });

      if (destino.tipo === "ganha" && planos.length === 0) {
        Promise.all([buscarPlanos(), buscarGestores()])
          .then(([listaPlanos, listaGestores]) => {
            setPlanos(listaPlanos);
            setGestores(listaGestores);
          })
          .catch(() =>
            setErroFechamento("Não foi possível carregar os planos.")
          );
      }
    } else {
      void mover(negocio, destino);
    }
  }

  function formatarData(data: string | null) {
    if (!data) return "—";

    return data.slice(0, 10).split("-").reverse().join("/");
  }

  return (
    <section className="comercial-page">
      <header className="comercial-header">
        <div>
          <h1>Funil de vendas</h1>
          <p>Gestão de oportunidades e desempenho de vendas</p>
        </div>

        <div className="comercial-acoes">
          <button
            className="comercial-atualizar"
            disabled={carregando || movimentando}
            onClick={atualizar}
          >
            <RefreshCw size={17} />
            Atualizar
          </button>

          <button
            className="comercial-novo"
            onClick={() => setCadastroAberto(true)}
          >
            <Plus size={20} />
            Nova oportunidade
          </button>
        </div>
      </header>

      <div className="comercial-indicadores">
        <article>
          <TrendingUp size={22} />
          <span>Oportunidades abertas</span>
          <strong>{abertos.length}</strong>
        </article>

        <article>
          <Wallet size={22} />
          <span>
            Valor mensal em negociação
            <Dica nome="Valor mensal em negociação" />
          </span>
          <Valor>{moeda(valorAberto)}</Valor>
        </article>

        <article className="indicador-ganhos">
          <Trophy size={22} />
          <span>Negócios ganhos</span>
          <strong>{ganhos.length}</strong>
        </article>

        <article>
          <Target size={22} />
          <span>
            Taxa de sucesso dos encerrados
            <Dica nome="Taxa de sucesso" />
          </span>
          <strong>
            {taxaConversao === null
              ? "—"
              : `${taxaConversao.toFixed(1).replace(".", ",")}%`}
          </strong>
        </article>
      </div>

      <div className="comercial-filtros">
        <div className="comercial-busca">
          <Search size={18} />

          <input
            placeholder="Pesquisar oportunidade..."
            aria-label="Pesquisar oportunidades"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <select
          aria-label="Filtrar responsável"
          value={responsavel}
          onChange={(evento) =>
            setResponsavel(evento.target.value)
          }
        >
          <option value="todos">Todos os responsáveis</option>

          {responsaveis.map((nome) => (
            <option key={nome} value={nome}>
              {nome}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar situação"
          className={situacao ? "filtrando" : ""}
          value={situacao}
          onChange={(evento) => setSituacao(evento.target.value)}
        >
          <option value="">Todas as situações</option>
          <option value="paradas">Paradas</option>
        </select>

        <span>{filtrados.length} oportunidades</span>
      </div>

      {situacao === "paradas" && (
        <FiltroAtivo
          texto="Mostrando somente as oportunidades paradas há mais de 7 dias"
          onLimpar={() => setSituacao("")}
        />
      )}

      {erro && (
        <div className="comercial-erro" role="alert">
          {erro}
        </div>
      )}

      {sucesso && (
        <div className="comercial-sucesso" role="status">
          {sucesso}
        </div>
      )}

      {carregando && (
        <p role="status">Atualizando oportunidades...</p>
      )}

      <div className="kanban">
        {[...etapas]
          .sort((a, b) => a.ordem - b.ordem)
          .map((etapa) => {
            const lista = filtrados.filter(
              (negocio) => negocio.etapa === etapa.etapa
            );

            const valor = lista.reduce(
              (total, negocio) => total + Number(negocio.valor ?? 0),
              0
            );

            return (
              <section
                key={etapa.id}
                className={`kanban-coluna ${etapa.tipo}`}
                onDragOver={(evento) => {
                  evento.preventDefault();
                }}
                onDrop={(evento) => {
                  evento.preventDefault();

                  const id = Number(
                    evento.dataTransfer.getData("text/plain")
                  );

                  const negocio = negocios.find(
                    (item) => item.id === id
                  );

                  if (negocio) {
                    solicitarMovimento(negocio, etapa);
                  }
                }}
              >
                <header className="kanban-coluna-header">
                  <div className="kanban-etapa">
                    <h2>{etapa.etapa}</h2>
                    <span>{lista.length}</span>
                  </div>

                  <strong>
                    {valor > 0 ? moeda(valor) : "Valor não informado"}
                  </strong>
                </header>

                <div className="kanban-cartoes">
                  {lista.map((negocio) => (
                    <article
                      key={negocio.id}
                      className="kanban-card"
                      draggable={
                        etapa.tipo === "aberta" &&
                        !movimentando &&
                        !carregando
                      }
                      onDragStart={(evento) => {
                        evento.dataTransfer.setData(
                          "text/plain",
                          String(negocio.id)
                        );
                        evento.dataTransfer.effectAllowed = "move";
                      }}
                    >
                      <div className="kanban-empresa">
                        <Building2 size={17} />
                        <h3>{negocio.empresa}</h3>
                      </div>

                      <strong className="kanban-valor">
                        {Number(negocio.valor ?? 0) > 0
                          ? moeda(Number(negocio.valor))
                          : "Valor não informado"}
                      </strong>

                      <span className="kanban-origem">
                        {negocio.origem || "Origem não informada"}
                      </span>

                      <div className="kanban-detalhes">
                        <span>
                          <UserRound size={14} />
                          {negocio.responsavel || "Sem responsável"}
                        </span>

                        <span>
                          <CalendarDays size={14} />
                          {formatarData(negocio.criado_em)}
                        </span>

                        {negocio.plano_proposto && (
                          <span>{negocio.plano_proposto}</span>
                        )}
                      </div>

                      {etapa.tipo === "aberta" && (
                        <select
                          aria-label={`Mover ${negocio.empresa}`}
                          value={etapa.id}
                          disabled={movimentando || carregando}
                          onChange={(evento) => {
                            const destino = etapas.find(
                              (item) =>
                                item.id === Number(evento.target.value)
                            );

                            if (destino) {
                              solicitarMovimento(negocio, destino);
                            }
                          }}
                        >
                          {etapas.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.etapa}
                            </option>
                          ))}
                        </select>
                      )}

                      {etapa.tipo === "perdida" &&
                        negocio.motivo_perda && (
                          <p className="kanban-motivo">
                            {negocio.motivo_perda}
                          </p>
                        )}
                    </article>
                  ))}

                  {lista.length === 0 && (
                    <p className="kanban-vazio">
                      Nenhuma oportunidade
                    </p>
                  )}
                </div>
              </section>
            );
          })}
      </div>

      {confirmacao && (
        <dialog
          ref={modal}
          className="comercial-modal"
          aria-labelledby="titulo-confirmacao"
          onCancel={(evento) => {
            evento.preventDefault();
            setConfirmacao(null);
          }}
        >
          <h2 id="titulo-confirmacao">
            {confirmacao.destino.tipo === "ganha"
              ? "Fechar negócio"
              : "Registrar perda"}
          </h2>

          <p>{confirmacao.negocio.empresa}</p>

          <form
            onSubmit={(evento) => {
              evento.preventDefault();

              const { negocio, destino } = confirmacao;

              if (destino.tipo === "ganha") {
                void fechar(negocio, new FormData(evento.currentTarget));
                return;
              }

              setConfirmacao(null);
              void mover(negocio, destino, motivoPerda.trim() || null);
            }}
          >
            {confirmacao.destino.tipo === "perdida" ? (
              <label>
                Motivo da perda *
                <textarea
                  required
                  value={motivoPerda}
                  onChange={(evento) =>
                    setMotivoPerda(evento.target.value)
                  }
                  placeholder="Informe o motivo da negociação perdida..."
                />
              </label>
            ) : (
              <div className="fechamento-campos">
                <p>
                  A oportunidade será registrada como ganha e a empresa
                  passará a ser cliente, com o contrato do plano escolhido.
                </p>

                <label>
                  Plano do contrato *
                  <select name="plano_id" required defaultValue="">
                    <option value="" disabled>Escolha o plano</option>
                    {planos.map((plano) => (
                      <option key={plano.id} value={plano.id}>
                        {plano.nome}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Gestor responsável
                  <select name="gestor_id" defaultValue="">
                    <option value="">Sem gestor definido</option>
                    {gestores.map((gestor) => (
                      <option key={gestor.id} value={gestor.id}>
                        {gestor.nome}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="fechamento-linha">
                  <label>
                    Início do contrato *
                    <input
                      type="date"
                      name="inicio_em"
                      required
                      defaultValue={new Date().toLocaleDateString("sv-SE")}
                    />
                  </label>

                  <label>
                    Dia de vencimento *
                    <input
                      type="number"
                      name="dia_vencimento"
                      required
                      min={1}
                      max={28}
                      defaultValue={10}
                    />
                  </label>
                </div>

                <div className="fechamento-linha">
                  <label>
                    Contato
                    <input name="contato_nome" maxLength={150} />
                  </label>

                  <label>
                    WhatsApp
                    <CampoWhatsapp />
                  </label>
                </div>

                {erroFechamento && (
                  <p className="fechamento-erro" role="alert">
                    {erroFechamento}
                  </p>
                )}
              </div>
            )}

            <footer>
              <button
                type="button"
                onClick={() => setConfirmacao(null)}
              >
                Cancelar
              </button>

              <button
                className="comercial-novo"
                type="submit"
                disabled={
                  movimentando ||
                  (confirmacao.destino.tipo === "perdida" &&
                    !motivoPerda.trim())
                }
              >
                {confirmacao.destino.tipo === "ganha"
                  ? movimentando ? "Fechando..." : "Fechar negócio"
                  : "Confirmar"}
              </button>
            </footer>
          </form>
        </dialog>
      )}

      {cadastroAberto && (
        <CadastroNegocio
          onFechar={() => setCadastroAberto(false)}
          onSalvo={() => {
            setSucesso("Oportunidade cadastrada com sucesso!");
            atualizar();
          }}
        />
      )}
    </section>
  );
}