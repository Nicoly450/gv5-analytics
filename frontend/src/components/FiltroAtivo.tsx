import { ListFilter, X } from "lucide-react";

// Aviso de que a lista está filtrada, com a volta para todos os itens
export default function FiltroAtivo({
  texto,
  onLimpar,
}: {
  texto: string;
  onLimpar: () => void;
}) {
  return (
    <div className="filtro-ativo" role="status">
      <ListFilter size={15} aria-hidden="true" />
      <span>{texto}</span>
      <button type="button" onClick={onLimpar}>
        <X size={14} aria-hidden="true" />
        Ver todas
      </button>
    </div>
  );
}
