# Regras de negócio compartilhadas entre os módulos

import re

from fastapi import HTTPException


# Dias sem atualização para uma oportunidade aberta ser considerada parada
DIAS_ESTAGNACAO = 7


def negocio_estagnado(negocio: str, coluna: str) -> str:
    """Oportunidade aberta sem atualização além do limite (RN-23).

    Devolve um trecho de SQL. Os prefixos são os apelidos das tabelas,
    sempre escritos no código (nunca vêm do usuário).
    """

    return (
        f"({coluna}tipo = 'aberta' AND DATEDIFF(CURRENT_DATE, "
        f"COALESCE({negocio}atualizado_em, {negocio}criado_em)) "
        f"> {DIAS_ESTAGNACAO})"
    )


def normalizar_whatsapp(valor: str | None, atual: str | None = None):
    """Confere o telefone e devolve no padrão da base: 55 + DDD + número.

    O valor já gravado é mantido quando não muda, para que um cadastro
    antigo possa ser editado. O DDD 00 é o dos telefones fictícios.
    """

    valor = (valor or "").strip()

    if not valor:
        return None

    if atual is not None and valor == atual.strip():
        return atual

    digitos = re.sub(r"[\s()+.-]", "", valor)

    if len(digitos) in (12, 13) and digitos.startswith("55"):
        digitos = digitos[2:]

    if not re.fullmatch(
        r"(00|[1-9][1-9])(9[0-9]{8}|[2-8][0-9]{7})",
        digitos
    ):
        raise HTTPException(
            400,
            "WhatsApp inválido. Informe o DDD e o número, "
            "como em (11) 91234-5678."
        )

    return f"55{digitos}"


def status_atual(prefixo: str = "") -> str:
    """Conta pendente que já venceu é tratada como atrasada.

    Devolve um trecho de SQL. O prefixo é o apelido da tabela,
    sempre escrito no código (nunca vem do usuário).
    """

    return (
        f"(CASE WHEN {prefixo}status = 'pendente' "
        f"AND {prefixo}vencimento < CURRENT_DATE "
        f"THEN 'atrasado' ELSE {prefixo}status END)"
    )


def status_campanha(prefixo: str = "") -> str:
    """Situação da campanha pela data de hoje.

    Ativa ou agendada que já terminou fica encerrada; agendada que já
    começou fica ativa. Pausada e encerrada não mudam.
    """

    return (
        f"(CASE WHEN {prefixo}status IN ('ativa', 'agendada') "
        f"AND {prefixo}data_fim < CURRENT_DATE THEN 'encerrada' "
        f"WHEN {prefixo}status = 'agendada' "
        f"AND {prefixo}data_inicio <= CURRENT_DATE THEN 'ativa' "
        f"ELSE {prefixo}status END)"
    )
