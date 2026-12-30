import {
  LayoutDashboard,
  Users,
  Megaphone,
  TrendingUp,
  Wallet,
  ListTodo,
  BrainCircuit,
  ShieldCheck,
  Monitor,
  UserCog,
} from "lucide-react";

export type Pagina =
  | "dashboard"
  | "clientes"
  | "marketing"
  | "comercial"
  | "financeiro"
  | "tarefas"
  | "estrategia"
  | "auditoria"
  | "usuarios"
  | "tv";

// Configuração do menu principal
export const menus = [
  {
    id: "dashboard",
    nome: "Visão geral",
    icone: LayoutDashboard,
  },
  {
    id: "clientes",
    nome: "Clientes (CRM)",
    icone: Users,
  },
  {
    id: "comercial",
    nome: "Funil de vendas",
    icone: TrendingUp,
  },
  {
    id: "marketing",
    nome: "Campanhas",
    icone: Megaphone,
  },
  {
    id: "financeiro",
    nome: "Financeiro",
    icone: Wallet,
  },
  {
    id: "tarefas",
    nome: "Tarefas",
    icone: ListTodo,
  },
  {
    id: "estrategia",
    nome: "Estratégia",
    icone: BrainCircuit,
  },
  {
    id: "tv",
    nome: "Modo TV",
    icone: Monitor,
  },
  {
    id: "auditoria",
    nome: "Auditoria",
    icone: ShieldCheck,
  },
  {
    id: "usuarios",
    nome: "Usuários",
    icone: UserCog,
  },
] as const;

// Permissões de navegação por perfil
const permissoes: Record<string, Pagina[]> = {
  SDR: ["clientes", "comercial", "tarefas"],
  Closer: ["clientes", "comercial", "tarefas"],
  "Gestor de tráfego": ["marketing", "tarefas"],
  "Social media": ["marketing", "tarefas"],
  Designer: ["tarefas"],
  "Gestor de delivery": ["clientes", "tarefas"],
};

export function paginasPermitidas(papel: string): Pagina[] {
  if (papel === "Administrador") {
    return menus.map((menu) => menu.id);
  }

  if (papel === "Gestor") {
    return menus
      .filter(
        (menu) =>
          menu.id !== "auditoria" &&
          menu.id !== "usuarios"
      )
      .map((menu) => menu.id);
  }

  return Object.hasOwn(permissoes, papel)
    ? [...permissoes[papel]]
    : [];
}
