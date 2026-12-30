import { useId, useLayoutEffect, useRef, useState } from "react";

import {
  exibirWhatsapp,
  formatarDigitacao,
  whatsappValido,
} from "../services/whatsapp";

const ORIENTACAO =
  "Informe o DDD e o número, como em (11) 91234-5678.";

// Campo de telefone com máscara, usado no cadastro e no fechamento
export default function CampoWhatsapp({
  inicial = null,
}: {
  inicial?: string | null;
}) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null);

  const [original] = useState(() => exibirWhatsapp(inicial));
  const [valor, setValor] = useState(original);
  const [aviso, setAviso] = useState("");

  // Cadastro antigo fora do padrão é aceito enquanto não for alterado
  const valido = !valor || valor === original || whatsappValido(valor);

  useLayoutEffect(() => {
    const entrada = campo.current;

    if (!entrada) return;

    entrada.setCustomValidity(
      valido ? "" : `WhatsApp incompleto ou inválido. ${ORIENTACAO}`
    );

    // Mantém o cursor depois do mesmo dígito ao corrigir no meio
    if (cursor.current !== null) {
      let posicao = 0;
      let restantes = cursor.current;

      while (posicao < valor.length && restantes > 0) {
        if (/\d/.test(valor[posicao])) restantes -= 1;
        posicao += 1;
      }

      if (restantes === 0 && document.activeElement === entrada) {
        entrada.setSelectionRange(posicao, posicao);
      }

      cursor.current = null;
    }
  }, [valor, valido]);

  return (
    <>
      <input
        ref={campo}
        name="contato_whatsapp"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder="(00) 00000-0000"
        value={valor}
        aria-invalid={Boolean(aviso) && !valido}
        aria-describedby={id}
        onChange={(evento) => {
          const { value, selectionStart } = evento.target;
          const novo = formatarDigitacao(value);

          cursor.current =
            selectionStart === null || selectionStart >= value.length
              ? null
              : value.slice(0, selectionStart).replace(/\D/g, "").length;

          setValor(novo);
          setAviso(
            /\p{L}/u.test(value) ? "Use somente números." : ""
          );
        }}
        onBlur={() => setAviso(
          valido ? "" : `Número incompleto ou inválido. ${ORIENTACAO}`
        )}
      />

      <small id={id} className="campo-aviso" aria-live="polite">
        {aviso}
      </small>
    </>
  );
}
