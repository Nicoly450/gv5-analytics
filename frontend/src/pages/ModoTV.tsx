import { useEffect, useRef, useState } from "react";

import type { ReactNode } from "react";

import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  Rotate3d,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import Palco3D from "../components/tv/Palco3D";

import {
  carregarTV,
  descreverCena,
  destaques,
  mesAnterior,
  metasEmpresa,
  moeda,
  nomeMes,
  numero,
  ultimoMesFechado,
} from "../components/tv/dadosTV";

import type { Area, DadosTV } from "../components/tv/dadosTV";

import { movimentoInicial, salvarMovimento } from "../preferencias";

import "./ModoTV.css";

const AREAS: { id: Area; nome: string; titulo: string; nota: string }[] = [
  {
    id: "executivo",
    nome: "Executivo",
    titulo: "Visão executiva",
    nota: "Panorama da operação",
  },
  {
    id: "financeiro",
    nome: "Financeiro",
    titulo: "Performance financeira",
    nota: "Barras por mês de competência · totais acumulados",
  },
  {
    id: "comercial",
    nome: "Comercial",
    titulo: "Funil comercial",
    nota: "Oportunidades em cada etapa",
  },
  {
    id: "marketing",
    nome: "Marketing",
    titulo: "Performance de marketing",
    nota: "Retorno por plataforma · acumulado",
  },
  {
    id: "metas",
    nome: "Metas",
    titulo: "Metas do mês encerrado",
    nota: "Realizado da empresa no último mês fechado",
  },
  {
    id: "produtividade",
    nome: "Produtividade",
    titulo: "Produtividade da equipe",
    nota: "Tarefas por responsável · acumulado",
  },
  {
    id: "destaques",
    nome: "Destaques",
    titulo: "Destaques",
    nota: "Maiores resultados registrados no sistema",
  },
];

const DURACOES = [10, 20, 30, 60];
const CHAVE_DURACAO = "gv5_tv_duracao";
const ESPERA_CONTROLES = 4000;

function duracaoSalva() {

  const valor = Number(localStorage.getItem(CHAVE_DURACAO));

  return DURACOES.includes(valor) ? valor : 20;
}


// ==========================================
// INDICADORES DE CADA AMBIENTE
// ==========================================

function Indicador({
  rotulo,
  valor,
  tom = "",
  apoio,
}: {
  rotulo: string;
  valor: string;
  tom?: "" | "verde" | "vermelho" | "amarelo";
  apoio?: ReactNode;
}) {

  return (
    <div className="tv-indicador">
      <span>{rotulo}</span>
      <strong className={tom && `tv-${tom}`}>{valor}</strong>
      {apoio && <small>{apoio}</small>}
    </div>
  );
}

function Legenda({ itens }: { itens: [string, string][] }) {

  return (
    <ul className="tv-legenda">
      {itens.map(([cor, nome]) => (
        <li key={nome}>
          <i className={`tv-cor-${cor}`} />
          {nome}
        </li>
      ))}
    </ul>
  );
}

function PainelExecutivo({ dados }: { dados: DadosTV }) {

  const { resumo, gargalos, financeiro } = dados;
  const mes = ultimoMesFechado(dados);
  const subiu = (mes?.variacao ?? 0) >= 0;

  return (
    <>
      <div className="tv-lado">
        {mes && (
          <Indicador
            rotulo={`Faturamento de ${nomeMes(mes.mes)}`}
            valor={moeda(mes.valor)}
            apoio={mes.variacao !== null && mes.anterior && (
              <span className={subiu ? "tv-verde" : "tv-vermelho"}>
                {subiu
                  ? <TrendingUp aria-hidden="true" />
                  : <TrendingDown aria-hidden="true" />}
                {subiu ? "+" : ""}{numero(mes.variacao, 1)}%
                {" "}sobre {nomeMes(mes.anterior)}
              </span>
            )}
          />
        )}
        <Indicador
          rotulo="Recebido, acumulado"
          valor={moeda(financeiro.resumo.recebido)}
          tom="verde"
        />
        <Indicador
          rotulo="Em atraso"
          valor={moeda(financeiro.resumo.receitas_atrasadas)}
          tom={
            Number(financeiro.resumo.receitas_atrasadas) > 0
              ? "amarelo"
              : ""
          }
        />
      </div>

      <div className="tv-lado tv-lado-direito">
        <Indicador
          rotulo="Clientes ativos"
          valor={numero(resumo.clientes_ativos)}
          apoio={`de ${numero(resumo.total_clientes)} na carteira`}
        />
        <Indicador
          rotulo="Oportunidades abertas"
          valor={numero(gargalos.total_abertos)}
          apoio={
            `${numero(gargalos.total_estagnados)} paradas há mais de ` +
            `${gargalos.limite_estagnacao_dias} dias`
          }
        />
        <Indicador
          rotulo="Taxa de sucesso comercial"
          valor={`${numero(gargalos.taxa_sucesso, 1)}%`}
          apoio="dos negócios encerrados"
        />
      </div>
    </>
  );
}

function PainelFinanceiro({ dados }: { dados: DadosTV }) {

  const r = dados.financeiro.resumo;
  const resultado = Number(r.resultado_competencia);

  return (
    <div className="tv-faixa">
      <Indicador rotulo="Faturamento" valor={moeda(r.faturamento)} />
      <Indicador rotulo="Recebido" valor={moeda(r.recebido)} tom="verde" />
      <Indicador
        rotulo="Em atraso"
        valor={moeda(r.receitas_atrasadas)}
        tom="amarelo"
        apoio={
          r.inadimplencia !== null &&
          `${numero(r.inadimplencia, 1)}% do faturamento`
        }
      />
      <Indicador
        rotulo="Resultado"
        valor={moeda(resultado)}
        tom={resultado < 0 ? "vermelho" : "verde"}
        apoio="faturamento menos despesas"
      />
      <Legenda itens={[
        ["vermelho", "Faturado"],
        ["verde", "Recebido"],
      ]} />
    </div>
  );
}

function PainelComercial({ dados }: { dados: DadosTV }) {

  const g = dados.gargalos;

  const negociacao = g.etapas
    .filter((e) => e.tipo === "aberta")
    .reduce((total, e) => total + Number(e.valor), 0);

  return (
    <div className="tv-lado">
      <Indicador
        rotulo="Oportunidades abertas"
        valor={numero(g.total_abertos)}
      />
      <Indicador
        rotulo="Valor mensal em negociação"
        valor={moeda(negociacao)}
      />
      <Indicador
        rotulo="Negócios ganhos"
        valor={numero(g.total_ganhos)}
        tom="verde"
        apoio={`${numero(g.taxa_sucesso, 1)}% dos encerrados`}
      />
      <Indicador
        rotulo={`Paradas há mais de ${g.limite_estagnacao_dias} dias`}
        valor={numero(g.total_estagnados)}
        tom={g.total_estagnados > 0 ? "amarelo" : ""}
      />
    </div>
  );
}

function PainelMarketing({ dados }: { dados: DadosTV }) {

  const investido = dados.plataformas
    .reduce((total, p) => total + Number(p.investimento), 0);

  return (
    <div className="tv-lado tv-lado-direito">
      <Indicador rotulo="Investimento" valor={moeda(investido)} />
      <table className="tv-tabela">
        <thead>
          <tr>
            <th>Plataforma</th>
            <th>Investido</th>
            <th>Conversões</th>
          </tr>
        </thead>
        <tbody>
          {dados.plataformas.map((p) => (
            <tr key={p.plataforma}>
              <td>{p.plataforma}</td>
              <td>{moeda(p.investimento)}</td>
              <td>{numero(p.conversoes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Legenda itens={[
        ["vermelho", "ROAS: receita dos clientes por real investido"],
        ["claro", "Anel: receita igual ao investimento"],
      ]} />
    </div>
  );
}

function PainelMetas({ dados }: { dados: DadosTV }) {

  const metas = metasEmpresa(dados);
  const referencia = nomeMes(mesAnterior());

  if (!metas.length) {
    return (
      <div className="tv-lado tv-lado-direito">
        <p>Não há meta mensal da empresa cadastrada para {referencia}.</p>
      </div>
    );
  }

  return (
    <div className="tv-lado tv-lado-direito">
      {metas.map((m) => {

        const mostrar = m.dinheiro ? moeda : numero;

        return (
          <Indicador
            key={m.nome}
            rotulo={m.nome}
            valor={`${numero(m.percentual, 1)}%`}
            tom={m.percentual >= 100 ? "verde" : ""}
            apoio={`${mostrar(m.realizado)} de ${mostrar(m.meta)}`}
          />
        );
      })}
      <p className="tv-observacao">
        Mês de referência: {referencia}. O mês atual ainda não fechou.
      </p>
    </div>
  );
}

function PainelProdutividade({ dados }: { dados: DadosTV }) {

  const equipe = [...dados.produtividade].sort(
    (a, b) => b.taxa_conclusao - a.taxa_conclusao
  );

  return (
    <div className="tv-lado">
      <table className="tv-tabela">
        <thead>
          <tr>
            <th>Responsável</th>
            <th>Conclusão</th>
            <th>Atrasadas</th>
          </tr>
        </thead>
        <tbody>
          {equipe.map((p) => (
            <tr key={p.responsavel}>
              <td>{p.responsavel}</td>
              <td>{numero(p.taxa_conclusao, 1)}%</td>
              <td className={p.atrasadas > 0 ? "tv-vermelho" : ""}>
                {numero(p.atrasadas)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Legenda itens={[
        ["verde", "Concluídas"],
        ["grafite", "Em aberto, no prazo"],
        ["vermelho", "Atrasadas"],
      ]} />
    </div>
  );
}

function PainelDestaques({ dados }: { dados: DadosTV }) {

  return (
    <ol className="tv-lado tv-lado-direito tv-destaques">
      {destaques(dados).map((d) => (
        <li key={d.titulo}>
          <span>{d.titulo}</span>
          <strong>{d.nome}</strong>
          <small>{d.detalhe}</small>
        </li>
      ))}
    </ol>
  );
}

const PAINEIS = {
  executivo: PainelExecutivo,
  financeiro: PainelFinanceiro,
  comercial: PainelComercial,
  marketing: PainelMarketing,
  metas: PainelMetas,
  produtividade: PainelProdutividade,
  destaques: PainelDestaques,
};


// ==========================================
// MODO TV
// ==========================================

export default function ModoTV() {

  const painel = useRef<HTMLElement>(null);

  const [tela, setTela] = useState(0);
  const [duracao, setDuracao] = useState(duracaoSalva);
  const [animar, setAnimar] = useState(movimentoInicial);
  const [automatico, setAutomatico] = useState(animar);
  const [ocioso, setOcioso] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);

  const [dados, setDados] = useState<DadosTV | null>(null);
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null);
  const [pedido, setPedido] = useState(0);
  const [erro, setErro] = useState("");
  const [erroTelaCheia, setErroTelaCheia] = useState("");

  const area = AREAS[tela];

  const irPara = (posicao: number) =>
    setTela((posicao + AREAS.length) % AREAS.length);


  // Dados atualizados a cada minuto; em falha, os últimos permanecem

  useEffect(() => {

    let ativo = true;
    let ocupado = false;

    async function carregar() {

      if (ocupado) return;

      ocupado = true;

      try {

        const novos = await carregarTV();

        if (!ativo) return;

        setDados(novos);
        setAtualizadoEm(new Date());
        setErro("");

      } catch {

        if (ativo) {
          setErro(
            "Falha na atualização. Os últimos dados " +
            "disponíveis continuam na tela."
          );
        }

      } finally {
        ocupado = false;
      }
    }

    carregar();

    // Aba oculta não consulta a API; ao reaparecer, atualiza na hora
    function atualizarVisivel() {
      if (!document.hidden) carregar();
    }

    const intervalo = window.setInterval(atualizarVisivel, 60000);
    document.addEventListener("visibilitychange", atualizarVisivel);

    return () => {
      ativo = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", atualizarVisivel);
    };

  }, [pedido]);


  // Troca automática de ambiente

  const pronto = dados !== null;

  useEffect(() => {

    if (!automatico || !pronto) return;

    const espera = window.setTimeout(
      () => setTela((atual) => (atual + 1) % AREAS.length),
      duracao * 1000
    );

    return () => window.clearTimeout(espera);

  }, [automatico, pronto, duracao, tela]);


  // Controles somem quando ninguém está mexendo

  useEffect(() => {

    let espera = 0;

    function acordar() {

      setOcioso(false);
      window.clearTimeout(espera);

      espera = window.setTimeout(
        () => setOcioso(true),
        ESPERA_CONTROLES
      );
    }

    const eventos = ["pointermove", "pointerdown", "keydown"];

    eventos.forEach((e) => window.addEventListener(e, acordar));

    espera = window.setTimeout(
      () => setOcioso(true),
      ESPERA_CONTROLES
    );

    return () => {
      window.clearTimeout(espera);
      eventos.forEach((e) => window.removeEventListener(e, acordar));
    };

  }, []);


  // Atalhos: setas trocam de ambiente

  useEffect(() => {

    function tecla(evento: KeyboardEvent) {

      const alvo = evento.target as HTMLElement;

      if (["INPUT", "SELECT", "TEXTAREA"].includes(alvo.tagName)) return;

      const passo =
        evento.key === "ArrowRight" ? 1 :
        evento.key === "ArrowLeft" ? -1 : 0;

      if (passo) {
        setTela((atual) =>
          (atual + passo + AREAS.length) % AREAS.length
        );
      }
    }

    window.addEventListener("keydown", tecla);

    return () => window.removeEventListener("keydown", tecla);

  }, []);


  // Tela cheia

  useEffect(() => {

    const verificar = () =>
      setTelaCheia(document.fullscreenElement === painel.current);

    document.addEventListener("fullscreenchange", verificar);

    return () =>
      document.removeEventListener("fullscreenchange", verificar);

  }, []);

  async function alternarTelaCheia() {

    setErroTelaCheia("");

    try {

      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await painel.current?.requestFullscreen();
      }

    } catch {
      setErroTelaCheia("Não foi possível ativar a tela cheia.");
    }
  }

  function escolherDuracao(valor: number) {

    setDuracao(valor);
    localStorage.setItem(CHAVE_DURACAO, String(valor));
  }

  function alternarMovimento() {

    const novo = !animar;

    setAnimar(novo);
    setAutomatico(novo);
    salvarMovimento(novo);
  }

  const Painel = PAINEIS[area.id];

  return (

    <section
      ref={painel}
      className={
        `tv-page tv-area-${area.id}` + (ocioso ? " tv-ocioso" : "") +
        (animar ? "" : " tv-parado")
      }
    >

      <header className="tv-topo">

        <div className="tv-titulo" key={area.id}>
          <h1>{area.titulo}</h1>
          <span>{area.nota}</span>
        </div>

        <div className="tv-estado">
          <span>
            <i className={erro ? "tv-ponto offline" : "tv-ponto"} />
            {erro
              ? "Atualização indisponível"
              : atualizadoEm
                ? "Atualizado às " + atualizadoEm.toLocaleTimeString(
                    "pt-BR", { hour: "2-digit", minute: "2-digit" }
                  )
                : "Carregando"}
          </span>
          <span>Dados de demonstração</span>
        </div>

      </header>

      {(erro || erroTelaCheia) && (
        <p className="tv-erro" role="alert">
          {erroTelaCheia || erro}
        </p>
      )}

      {dados ? (

        <div className="tv-ambiente">

          <Palco3D
            area={area.id}
            dados={dados}
            animar={animar}
            descricao={descreverCena(area.id, dados)}
          />

          <div className="tv-painel" key={area.id}>
            <Painel dados={dados} />
          </div>

        </div>

      ) : (

        <p className="tv-espera">
          {erro ? "Nenhum dado disponível." : "Preparando o ambiente..."}
        </p>

      )}

      <footer className="tv-rodape">

        <div className="tv-progresso" aria-hidden="true">
          {automatico && dados && (
            <i
              key={`${tela}-${duracao}`}
              style={{ animationDuration: `${duracao}s` }}
            />
          )}
        </div>

        <div className="tv-controles">

          <nav aria-label="Ambientes do Modo TV">
            {AREAS.map((a, i) => (
              <button
                key={a.id}
                className={i === tela ? "ativo" : ""}
                aria-current={i === tela ? "page" : undefined}
                onClick={() => irPara(i)}
              >
                {a.nome}
              </button>
            ))}
          </nav>

          <div className="tv-botoes">

            <button
              className="tv-movimento"
              onClick={alternarMovimento}
              aria-label={
                animar ? "Desligar movimento" : "Ligar movimento"
              }
              title={
                animar ? "Desligar movimento" : "Ligar movimento"
              }
            >
              <Rotate3d />
              {!animar && "Ligar movimento"}
            </button>

            <label>
              Troca
              <select
                value={duracao}
                onChange={(e) => escolherDuracao(Number(e.target.value))}
              >
                {DURACOES.map((d) => (
                  <option key={d} value={d}>{d} s</option>
                ))}
              </select>
            </label>

            <button
              onClick={() => irPara(tela - 1)}
              aria-label="Painel anterior"
              title="Painel anterior"
            >
              <ChevronLeft />
            </button>

            <button
              onClick={() => setAutomatico(!automatico)}
              aria-label={
                automatico
                  ? "Pausar apresentação"
                  : "Reproduzir apresentação"
              }
              title={automatico ? "Pausar" : "Reproduzir"}
            >
              {automatico ? <Pause /> : <Play />}
            </button>

            <button
              onClick={() => irPara(tela + 1)}
              aria-label="Próximo painel"
              title="Próximo painel"
            >
              <ChevronRight />
            </button>

            <button
              onClick={() => setPedido((n) => n + 1)}
              aria-label="Atualizar dados"
              title="Atualizar"
            >
              <RefreshCw />
            </button>

            <button
              onClick={alternarTelaCheia}
              aria-label={
                telaCheia ? "Sair da tela cheia" : "Abrir em tela cheia"
              }
              title="Tela cheia"
            >
              {telaCheia ? <Minimize /> : <Maximize />}
            </button>

          </div>

        </div>

      </footer>

    </section>

  );
}
