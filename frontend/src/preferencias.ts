// Preferências de visualização armazenadas no navegador

const CHAVE_MOVIMENTO = "gv5_tv_movimento";
const CHAVE_MENU = "gv5_menu_recolhido";

// Leitura das preferências locais
function consultarPreferencia(chave: string) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

// Armazenamento das preferências locais
function salvarPreferencia(chave: string, valor: boolean) {
  try {
    localStorage.setItem(chave, valor ? "sim" : "nao");
  } catch {
    // Mantém o funcionamento quando o armazenamento está indisponível
  }
}

// Configuração inicial das animações 3D
export function movimentoInicial() {
  const escolha = consultarPreferencia(CHAVE_MOVIMENTO);

  if (escolha === "sim") return true;
  if (escolha === "nao") return false;

  return !window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
}

export function salvarMovimento(ligado: boolean) {
  salvarPreferencia(CHAVE_MOVIMENTO, ligado);
}

// Configuração do menu lateral
export function menuRecolhido() {
  return consultarPreferencia(CHAVE_MENU) === "sim";
}

export function salvarMenu(recolhido: boolean) {
  salvarPreferencia(CHAVE_MENU, recolhido);
}