"""
Processo ETL para integração de dados entre Excel e MySQL.

Responsabilidades:
- Extração dos dados da planilha.
- Validação da estrutura conforme o dicionário de dados.
- Conversão dos tipos de dados.
- Verificação de chaves primárias e integridade referencial.
- Carregamento das tabelas no MySQL.
- Conferência da quantidade de registros importados.

Configuração:
    GV5_PLANILHA: caminho da planilha de origem.
    GV5_DB_NAME: banco de dados de destino.

Execução:
    python etl.py
    python etl.py --somente-validar
"""

import os
import re
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import inspect, text
from sqlalchemy.types import BigInteger, Date, DateTime, Numeric, String, Text


PLANILHA = Path(os.getenv("GV5_PLANILHA", "banco_de_dados.xlsx"))
PLANILHA_ORIGINAL = "banco_de_dados.xlsx"
BANCO_ORIGINAL = "gv5_analytics"
ABAS_DE_APOIO = {"LEIAME", "dicionario_dados"}


# Mapeamento dos tipos de dados para o MySQL
TIPOS = {
    "inteiro": BigInteger(),
    "decimal": Numeric(20, 6),
    "texto": Text(),
    "data": Date(),
    "data e hora": DateTime(),
    "texto (AAAA-MM)": String(7)
}

FORMATO_COMPETENCIA = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


# Conexão com o banco de dados
def banco():
    """Inicializa a conexão somente quando necessária."""

    from backend.database import engine

    return engine


# Encerramento em caso de erro
def sair(mensagem):
    print(f"\n{mensagem}")
    sys.exit(1)


# Confirmação do banco de destino
def confirmar_destino(planilha, acao):
    """
    Verifica a compatibilidade entre a planilha e o banco de destino.

    A variável GV5_CONFIRMAR permite a confirmação em execuções
    automatizadas.
    """

    motor = banco()

    with motor.connect() as conexao:
        nome = conexao.execute(
            text("SELECT DATABASE()")
        ).scalar()

    print(f"Planilha: {planilha}")

    print(
        f"Banco de destino: {nome} "
        f"(servidor {motor.url.host}, "
        f"porta {motor.url.port or 3306})"
    )

    original = planilha.name == PLANILHA_ORIGINAL

    if original and nome != BANCO_ORIGINAL:
        sair(
            "A planilha original só pode ser usada no gv5_analytics. "
            "Nada foi alterado."
        )

    if not original and nome == BANCO_ORIGINAL:
        sair(
            "O gv5_analytics só recebe a planilha original. "
            "Nada foi alterado."
        )

    resposta = os.getenv("GV5_CONFIRMAR")

    if resposta is None:
        resposta = input(
            f"Para {acao}, digite o nome do banco ({nome}): "
        )

    if resposta.strip() != nome:
        sair("O nome digitado não confere. Nada foi alterado.")


# Leitura do dicionário de dados
def ler_dicionario(excel):

    if "dicionario_dados" not in excel.sheet_names:
        sair("A planilha não tem a aba dicionario_dados.")

    dicionario = pd.read_excel(
        excel,
        sheet_name="dicionario_dados"
    )

    for coluna in (
        "tabela",
        "coluna",
        "tipo_dado",
        "chave_primaria",
        "chave_estrangeira"
    ):
        if coluna not in dicionario.columns:
            sair(
                f"O dicionário de dados não tem a coluna {coluna}."
            )

    return dicionario


# Conversão e validação dos tipos de dados
def converter(tabela, dados, estrutura, problemas):
    """
    Converte os valores conforme os tipos definidos no dicionário
    de dados e registra inconsistências encontradas.
    """

    colunas = {}

    for _, campo in estrutura.iterrows():

        coluna = campo["coluna"]
        tipo = campo["tipo_dado"]

        if tipo not in TIPOS:
            problemas.append(
                f"{tabela}.{coluna}: tipo desconhecido '{tipo}'."
            )
            continue

        if coluna not in dados.columns:
            problemas.append(
                f"{tabela}.{coluna}: coluna ausente na aba."
            )
            continue

        original = dados[coluna]
        preenchido = original.notna()

        if tipo in ("inteiro", "decimal"):

            convertido = pd.to_numeric(
                original,
                errors="coerce"
            )

            invalido = preenchido & convertido.isna()

            if tipo == "inteiro":

                invalido |= (
                    convertido.notna()
                    & (convertido % 1 != 0)
                )

                convertido = convertido.where(
                    ~invalido
                ).astype("Int64")

        elif tipo in ("data", "data e hora"):

            convertido = pd.to_datetime(
                original,
                errors="coerce",
                format="mixed"
            )

            invalido = preenchido & convertido.isna()

            if tipo == "data":
                convertido = convertido.dt.date

        elif tipo == "texto (AAAA-MM)":

            convertido = original.astype("string")

            invalido = preenchido & ~convertido.fillna(
                ""
            ).str.match(FORMATO_COMPETENCIA)

        else:

            convertido = original.astype("string")

            invalido = pd.Series(
                False,
                index=original.index
            )

        if invalido.any():

            linhas = ", ".join(
                str(i + 2)
                for i in invalido[invalido].index[:3]
            )

            problemas.append(
                f"{tabela}.{coluna}: {int(invalido.sum())} "
                f"valor(es) inválido(s) para {tipo} "
                f"(linhas {linhas}...)."
            )

        dados[coluna] = convertido
        colunas[coluna] = TIPOS[tipo]

    extras = set(dados.columns) - set(estrutura["coluna"])

    if extras:
        problemas.append(
            f"{tabela}: colunas fora do dicionário: "
            f"{', '.join(sorted(map(str, extras)))}."
        )

    return colunas


# Validação da estrutura e integridade referencial
def validar(excel, dicionario):
    """
    Valida as tabelas antes da carga no MySQL.

    Mantém em memória apenas os identificadores utilizados
    na conferência dos relacionamentos entre as tabelas.
    """

    problemas = []

    tabelas = [
        aba for aba in excel.sheet_names
        if aba not in ABAS_DE_APOIO
    ]

    no_dicionario = set(dicionario["tabela"])

    for aba in sorted(set(tabelas) - no_dicionario):
        problemas.append(
            f"{aba}: aba sem descrição no dicionário."
        )

    for tabela in sorted(no_dicionario - set(tabelas)):
        problemas.append(
            f"{tabela}: está no dicionário, mas não há aba."
        )

    estrangeiras = dicionario.dropna(
        subset=["chave_estrangeira"]
    )

    referenciadas = {}

    for _, campo in estrangeiras.iterrows():

        alvo = str(
            campo["chave_estrangeira"]
        ).split(".")

        if len(alvo) != 2:
            problemas.append(
                f"{campo['tabela']}.{campo['coluna']}: "
                f"referência mal escrita "
                f"'{campo['chave_estrangeira']}'."
            )
            continue

        referenciadas.setdefault(
            alvo[0],
            set()
        ).add(alvo[1])

    valores = {}
    contagem = {}

    for tabela in tabelas:

        if tabela not in no_dicionario:
            continue

        dados = pd.read_excel(
            excel,
            sheet_name=tabela,
            dtype=object
        )

        estrutura = dicionario[
            dicionario["tabela"] == tabela
        ]

        converter(
            tabela,
            dados,
            estrutura,
            problemas
        )

        contagem[tabela] = len(dados)

        # Validação das chaves primárias
        primarias = estrutura.loc[
            estrutura["chave_primaria"] == "Sim",
            "coluna"
        ].tolist()

        presentes = [
            c for c in primarias
            if c in dados.columns
        ]

        if presentes:

            nulos = int(
                dados[presentes].isna().any(axis=1).sum()
            )

            repetidos = int(
                dados[presentes].dropna().duplicated().sum()
            )

            if nulos:
                problemas.append(
                    f"{tabela}: {nulos} chave(s) primária(s) vazia(s)."
                )

            if repetidos:
                problemas.append(
                    f"{tabela}: {repetidos} chave(s) primária(s) repetida(s)."
                )

        # Identificadores das tabelas referenciadas
        for coluna in referenciadas.get(tabela, ()):

            if coluna in dados.columns:
                valores[(tabela, coluna)] = set(
                    dados[coluna].dropna()
                )

        # Identificadores utilizados pelas chaves estrangeiras
        for _, campo in estrutura.dropna(
            subset=["chave_estrangeira"]
        ).iterrows():

            coluna = campo["coluna"]

            if coluna in dados.columns:
                valores[(tabela, coluna, "usa")] = set(
                    dados[coluna].dropna()
                )

        print(
            f"{tabela}: {len(dados)} registros lidos.",
            flush=True
        )

        del dados

    # Verificação dos relacionamentos
    for _, campo in estrangeiras.iterrows():

        alvo = str(
            campo["chave_estrangeira"]
        ).split(".")

        usados = valores.get(
            (campo["tabela"], campo["coluna"], "usa")
        )

        existentes = valores.get(tuple(alvo))

        if len(alvo) != 2 or usados is None:
            continue

        if existentes is None:

            problemas.append(
                f"{campo['tabela']}.{campo['coluna']}: "
                f"a referência {'.'.join(alvo)} não existe."
            )

            continue

        orfaos = len(usados - existentes)

        if orfaos:
            problemas.append(
                f"{campo['tabela']}.{campo['coluna']}: "
                f"{orfaos} valor(es) sem correspondente "
                f"em {'.'.join(alvo)}."
            )

    return (
        [t for t in tabelas if t in no_dicionario],
        contagem,
        problemas
    )


# Proteção contra sobrescrita de dados
def conferir_destino_vazio(tabelas):

    existentes = set(
        inspect(banco()).get_table_names()
    )

    with banco().connect() as conexao:

        for tabela in tabelas:

            if tabela in existentes:

                total = conexao.execute(
                    text(f"SELECT COUNT(*) FROM `{tabela}`")
                ).scalar()

                if total > 0:
                    sair(
                        f"A tabela {tabela} já possui dados. "
                        "Nada foi gravado."
                    )

    return existentes


# Carregamento dos dados no MySQL
def carregar(excel, dicionario, tabelas, existentes):
    """
    Realiza a carga individual das tabelas em transações.

    As tabelas existentes e vazias são preservadas para manter
    suas chaves e índices. Em caso de falha, são informadas
    as tabelas carregadas anteriormente.
    """

    gravadas = []

    try:

        for tabela in tabelas:

            dados = pd.read_excel(
                excel,
                sheet_name=tabela,
                dtype=object
            )

            estrutura = dicionario[
                dicionario["tabela"] == tabela
            ]

            colunas = converter(
                tabela,
                dados,
                estrutura,
                []
            )

            with banco().begin() as conexao:

                dados.to_sql(
                    tabela,
                    conexao,
                    index=False,
                    if_exists=(
                        "append"
                        if tabela in existentes
                        else "fail"
                    ),
                    dtype=colunas,
                    chunksize=1000
                )

            gravadas.append(tabela)

            print(
                f"{tabela}: {len(dados)} registros gravados.",
                flush=True
            )

            del dados

    except Exception as erro:

        print(
            f"\nFalha ao gravar: "
            f"{type(erro).__name__}: {erro}"
        )

        sair(
            "Tabelas já gravadas antes da falha: "
            + (", ".join(gravadas) or "nenhuma")
            + ". Verifique o estado das tabelas e o backup "
            "antes de uma nova tentativa."
        )


# Conferência da quantidade de registros
def conferir_contagens(contagem):

    diferentes = []

    with banco().connect() as conexao:

        for tabela, esperado in contagem.items():

            gravado = conexao.execute(
                text(f"SELECT COUNT(*) FROM `{tabela}`")
            ).scalar()

            if gravado != esperado:
                diferentes.append(
                    f"{tabela}: planilha {esperado}, "
                    f"banco {gravado}"
                )

    return diferentes


# Execução principal do processo ETL
def main():

    somente_validar = "--somente-validar" in sys.argv

    if not PLANILHA.exists():
        sair(f"Planilha não encontrada: {PLANILHA}")

    if not somente_validar:
        confirmar_destino(
            PLANILHA,
            "carregar os dados"
        )

    with pd.ExcelFile(PLANILHA) as excel:

        dicionario = ler_dicionario(excel)

        print("\nValidando a planilha...")

        tabelas, contagem, problemas = validar(
            excel,
            dicionario
        )

        if problemas:

            print(
                f"\n{len(problemas)} problema(s) encontrado(s):"
            )

            for problema in problemas:
                print(f"- {problema}")

            sair(
                "Nada foi gravado. "
                "Corrija a planilha e rode de novo."
            )

        print(
            f"\nValidação concluída: {len(tabelas)} tabelas, "
            f"{sum(contagem.values())} registros, "
            "nenhum problema."
        )

        if somente_validar:
            return

        existentes = conferir_destino_vazio(tabelas)

        print("\nCarregando...")

        carregar(
            excel,
            dicionario,
            tabelas,
            existentes
        )

    diferentes = conferir_contagens(contagem)

    banco().dispose()

    if diferentes:
        sair(
            "Quantidades diferentes depois da carga:\n- "
            + "\n- ".join(diferentes)
        )

    print(
        f"\nCarga concluída e conferida: {len(tabelas)} tabelas, "
        f"{sum(contagem.values())} registros."
    )


if __name__ == "__main__":
    main()