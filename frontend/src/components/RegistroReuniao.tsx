import { useEffect, useState } from "react";

import { registrarReuniao } from "../services/tarefasApi";
import type { Reuniao } from "../services/tarefasApi";

import { mensagemDeErro } from "../services/requisicao";

const NOMES: Record<string, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  nao_compareceu: "Não compareceu",
};

interface Props {
  reuniao: Reuniao;
  onSalvo: () => void;
}

// Registro da situação e do resultado da reunião
export default function RegistroReuniao({
  reuniao,
  onSalvo,
}: Props) {
  const [escolha, setEscolha] = useState("");
  const [resultado, setResultado] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [agora, setAgora] = useState(() => Date.now());

  const horario = new Date(reuniao.data_hora).getTime();

  const jaPassou = horario <= agora;

  // Atualização das opções no horário da reunião
  useEffect(() => {
    if (
      reuniao.status !== "agendada" ||
      !Number.isFinite(horario) ||
      horario <= agora
    ) {
      return;
    }

    const espera = Math.min(
      Math.max(horario - Date.now(), 0),
      2147483647
    );

    const temporizador = window.setTimeout(() => {
      setAgora(Date.now());
    }, espera);

    return () => {
      window.clearTimeout(temporizador);
    };
  }, [horario, agora, reuniao.status]);

  if (reuniao.status !== "agendada") {
    return (
      <span>
        {NOMES[reuniao.status] ?? reuniao.status}
      </span>
    );
  }

  async function salvar(status: string) {
    if (salvando) return;

    setSalvando(true);
    setErro("");

    try {
      await registrarReuniao(
        reuniao.id,
        status,
        status === "realizada"
          ? resultado.trim() || null
          : null
      );

      onSalvo();
    } catch (falha) {
      setErro(
        mensagemDeErro(
          falha,
          "Não foi possível registrar a reunião."
        )
      );

      if (status !== "realizada") {
        setEscolha("");
      }

      setSalvando(false);
    }
  }

  return (
    <div className="registro-reuniao">
      <select
        aria-label={`Registrar reunião: ${reuniao.assunto}`}
        value={escolha}
        disabled={salvando}
        onChange={(evento) => {
          const valor = evento.target.value;

          setEscolha(valor);
          setErro("");

          if (valor && valor !== "realizada") {
            void salvar(valor);
          }
        }}
      >
        <option value="">
          {jaPassou
            ? "Aguardando registro"
            : "Agendada"}
        </option>

        {jaPassou && (
          <option value="realizada">
            Realizada
          </option>
        )}

        {jaPassou && (
          <option value="nao_compareceu">
            Não compareceu
          </option>
        )}

        <option value="cancelada">
          Cancelada
        </option>
      </select>

      {escolha === "realizada" && (
        <div className="registro-reuniao-resultado">
          <input
            aria-label="Resultado da reunião"
            placeholder="Resultado (opcional)"
            maxLength={250}
            value={resultado}
            disabled={salvando}
            onChange={(evento) =>
              setResultado(evento.target.value)
            }
          />

          <button
            type="button"
            disabled={salvando}
            onClick={() => void salvar("realizada")}
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      )}

      {erro && (
        <small role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}