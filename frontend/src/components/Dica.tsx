import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

import { dicas } from "./dicas";
import "./Dica.css";

const MARGEM = 10;

interface Props {
  // Chave da explicação em dicas.ts
  nome: string;
}

// Ícone de informação: abre com o mouse, clique, teclado ou toque.
// O popover fica na camada superior e não é cortado pelas tabelas.
export default function Dica({ nome }: Props) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const texto = useRef<HTMLSpanElement>(null);
  const espera = useRef(0);
  const [aberta, setAberta] = useState(false);

  useEffect(() => {
    const alvo = botao.current;
    const caixa = texto.current;

    if (!aberta || !alvo || !caixa) return;

    caixa.showPopover();

    const a = alvo.getBoundingClientRect();
    const c = caixa.getBoundingClientRect();
    const largura = document.documentElement.clientWidth;

    const esquerda = Math.min(
      Math.max(MARGEM, a.left + a.width / 2 - c.width / 2),
      largura - c.width - MARGEM
    );

    const abaixo = a.bottom + 4;

    caixa.style.left = `${esquerda}px`;
    caixa.style.top = `${
      abaixo + c.height > window.innerHeight - MARGEM
        ? Math.max(MARGEM, a.top - c.height - 4)
        : abaixo
    }px`;

    const fechar = () => setAberta(false);

    const tecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;

      // Fecha só a explicação, não o formulário que a contém
      evento.preventDefault();
      evento.stopPropagation();
      fechar();
    };

    const fora = (evento: PointerEvent) => {
      if (!alvo.parentElement?.contains(evento.target as Node)) fechar();
    };

    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    document.addEventListener("keydown", tecla, true);
    document.addEventListener("pointerdown", fora);

    return () => {
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
      document.removeEventListener("keydown", tecla, true);
      document.removeEventListener("pointerdown", fora);

      if (caixa.isConnected) caixa.hidePopover();
    };
  }, [aberta]);

  useEffect(() => () => window.clearTimeout(espera.current), []);

  return (
    <span
      className="dica"
      onPointerEnter={(evento) => {
        window.clearTimeout(espera.current);
        if (evento.pointerType === "mouse") setAberta(true);
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType !== "mouse") return;

        // Dá tempo de levar o mouse até o texto
        espera.current = window.setTimeout(() => setAberta(false), 150);
      }}
    >
      <button
        ref={botao}
        type="button"
        className="dica-botao"
        aria-label={`O que significa ${nome}?`}
        aria-expanded={aberta}
        aria-describedby={id}
        onFocus={(evento) => {
          if (evento.currentTarget.matches(":focus-visible")) {
            setAberta(true);
          }
        }}
        onBlur={() => setAberta(false)}
        onClick={(evento) => {
          const { pointerType } = evento.nativeEvent as PointerEvent;

          setAberta((atual) => pointerType === "mouse" || !atual);
        }}
      >
        <Info aria-hidden="true" />
      </button>

      <span
        ref={texto}
        id={id}
        className="dica-texto"
        role="tooltip"
        popover="manual"
      >
        <b>{nome}</b>
        {dicas[nome]}
      </span>
    </span>
  );
}
