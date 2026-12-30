import type { CSSProperties } from "react";

// Número de destaque: a letra diminui o necessário para o valor caber
// inteiro no cartão, em uma linha (regra .valor em padrao.css).
export default function Valor({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  return (
    <strong
      className={`valor ${className}`}
      style={{ "--letras": children.length } as CSSProperties}
    >
      {children}
    </strong>
  );
}
