// Telefone no formato da base: 55 + DDD + número.
// A API repete a validação em backend/regras.py.

// O DDD 00 pertence aos telefones fictícios da demonstração
const TELEFONE = /^(00|[1-9][1-9])(9\d{8}|[2-8]\d{7})$/;

const somenteDigitos = (texto: string) => texto.replace(/\D/g, "");

function semPais(digitos: string) {
  return digitos.startsWith("55") && digitos.length >= 12
    ? digitos.slice(2)
    : digitos;
}

export function whatsappValido(texto: string) {
  return TELEFONE.test(semPais(somenteDigitos(texto)));
}

function mascara(digitos: string) {
  if (digitos.length <= 2) return digitos && `(${digitos}`;

  const numero = digitos.slice(2);
  const corte = digitos.length > 10 ? 5 : 4;

  return (
    `(${digitos.slice(0, 2)}) ${numero.slice(0, corte)}` +
    (numero.length > corte ? `-${numero.slice(corte)}` : "")
  );
}

// Formata o que foi digitado ou colado; "+" indica o código do país
export function formatarDigitacao(texto: string) {
  const digitos = somenteDigitos(texto);

  if (texto.trim().startsWith("+")) {
    if (!digitos.startsWith("55")) return `+${digitos.slice(0, 2)}`;

    const local = mascara(digitos.slice(2, 13));

    return local ? `+55 ${local}` : "+55";
  }

  // Colado com o código do país, mas sem o sinal de mais
  if (digitos.length === 13 && digitos.startsWith("55")) {
    return mascara(digitos.slice(2));
  }

  return mascara(digitos.slice(0, 11));
}

// Valor salvo: o que estiver fora do padrão aparece como foi gravado
export function exibirWhatsapp(texto: string | null | undefined) {
  if (!texto) return "";

  return whatsappValido(texto)
    ? mascara(semPais(somenteDigitos(texto)))
    : texto;
}
