import { LogOut, UserCircle, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import type { Usuario } from "../services/authApi";
import { menus, paginasPermitidas } from "./menu";
import type { Pagina } from "./menu";

export type { Pagina } from "./menu";

type Props = {
  pagina: Pagina;
  alterarPagina: (pagina: Pagina) => void;
  usuario: Usuario;
  onLogout: () => void;
  saindo: boolean;
  recolhido: boolean;
  alternarMenu: () => void;
};

export default function Sidebar({
  pagina,
  alterarPagina,
  usuario,
  onLogout,
  saindo,
  recolhido,
  alternarMenu,
}: Props) {
  const permitidas = paginasPermitidas(usuario.papel);

  const tituloMenu = recolhido
    ? "Expandir menu"
    : "Recolher menu";

  return (
    <aside className="sidebar">
      <div className="brand" translate="no">
        <div className="brand-logo">
          <img
            src="/gv5-logo.jpg"
            alt="Logo GV5"
          />
        </div>

        <div className="brand-name">
          <strong>GV5</strong>
          <span>Analytics</span>
        </div>

        <button
          type="button"
          className="menu-alternar"
          onClick={alternarMenu}
          aria-label={tituloMenu}
          aria-expanded={!recolhido}
          aria-controls="menu-principal"
          title={tituloMenu}
        >
          {recolhido ? (
            <PanelLeftOpen size={18} />
          ) : (
            <PanelLeftClose size={18} />
          )}
        </button>
      </div>

      <nav
        id="menu-principal"
        className="navigation"
        aria-label="Menu principal"
      >
        {menus
          .filter((menu) => permitidas.includes(menu.id))
          .map(({ id, nome, icone: Icone }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${
                pagina === id ? "active" : ""
              }`}
              onClick={() => alterarPagina(id)}
              title={recolhido ? nome : undefined}
              aria-label={nome}
              aria-current={
                pagina === id ? "page" : undefined
              }
            >
              <Icone size={19} />
              <span>{nome}</span>
            </button>
          ))}
      </nav>

      <div className="sidebar-account">
        <div
          className="conta"
          title={`${usuario.nome} · ${usuario.papel}`}
        >
          <UserCircle size={34} />

          <div className="brand-name">
            <strong>{usuario.nome}</strong>
            <span>{usuario.papel}</span>
          </div>
        </div>

        <button
          type="button"
          className="nav-item"
          onClick={onLogout}
          title={recolhido ? "Sair da conta" : undefined}
          aria-label={saindo ? "Saindo..." : "Sair da conta"}
          disabled={saindo}
        >
          <LogOut size={19} />

          <span>
            {saindo ? "Saindo..." : "Sair da conta"}
          </span>
        </button>
      </div>
    </aside>
  );
}