"""
Modelagem relacional do banco de dados MySQL.

Responsabilidades:
- Leitura do dicionário de dados.
- Configuração das chaves primárias.
- Configuração das chaves estrangeiras.
- Verificação da integridade referencial.
- Identificação de inconsistências nos relacionamentos.
- Apresentação do resumo da modelagem.

Execução após a carga dos dados:
    python modelagem.py
"""

import os
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError

from etl import banco, confirmar_destino, ler_dicionario


# Configuração da planilha de origem
PLANILHA = Path(
    os.getenv("GV5_PLANILHA", "banco_de_dados.xlsx")
)


# Controle dos resultados da modelagem
resumo = {
    "criadas": [],
    "existentes": [],
    "ignoradas": [],
    "falhas": []
}


# Validação dos nomes de tabelas e colunas
def conferir_nomes(inspetor, tabela, colunas):
    """
    Verifica a existência das tabelas e colunas informadas
    no dicionário de dados.
    """

    if tabela not in inspetor.get_table_names():
        return f"Tabela {tabela} não encontrada no banco."

    existentes = {
        campo["name"]
        for campo in inspetor.get_columns(tabela)
    }

    for coluna in colunas:

        if coluna not in existentes:
            return (
                f"Coluna {tabela}.{coluna} "
                "não encontrada no banco."
            )

    return None


# Formatação dos identificadores SQL
def identificador(nome):
    """Delimita identificadores conforme a sintaxe do MySQL."""

    return "`" + nome.replace("`", "``") + "`"


# Configuração das chaves primárias
def chaves_primarias(dicionario):

    chaves = dicionario[
        dicionario["chave_primaria"] == "Sim"
    ]

    for tabela, grupo in chaves.groupby("tabela"):

        colunas = list(grupo["coluna"])

        nome = f"PK {tabela}({', '.join(colunas)})"

        try:

            with banco().begin() as conexao:

                inspetor = inspect(conexao)

                erro = conferir_nomes(
                    inspetor,
                    tabela,
                    colunas
                )

                if erro:
                    resumo["falhas"].append(
                        f"{nome}: {erro}"
                    )
                    continue

                # Verificação da chave primária existente
                chave_atual = inspetor.get_pk_constraint(
                    tabela
                )

                colunas_atuais = chave_atual[
                    "constrained_columns"
                ]

                if colunas_atuais:

                    if colunas_atuais == colunas:
                        resumo["existentes"].append(nome)

                    else:
                        resumo["falhas"].append(
                            f"{nome}: chave primária existente "
                            "diferente da definição do dicionário."
                        )

                    continue

                # Verificação dos tipos das colunas
                tipos = {
                    campo["name"]: str(
                        campo["type"]
                    ).upper()
                    for campo in inspetor.get_columns(tabela)
                }

                if any(
                    "TEXT" in tipos[coluna]
                    for coluna in colunas
                ):
                    resumo["falhas"].append(
                        f"{nome}: coluna do tipo TEXT "
                        "incompatível com a chave primária."
                    )
                    continue

                tabela_sql = identificador(tabela)

                lista = ", ".join(
                    identificador(coluna)
                    for coluna in colunas
                )

                condicao_nulos = " OR ".join(
                    f"{identificador(coluna)} IS NULL"
                    for coluna in colunas
                )

                # Verificação de valores nulos
                nulos = conexao.execute(
                    text(
                        f"""
                        SELECT COUNT(*)
                        FROM {tabela_sql}
                        WHERE {condicao_nulos}
                        """
                    )
                ).scalar_one()

                # Verificação de valores duplicados
                repetidos = conexao.execute(
                    text(
                        f"""
                        SELECT COUNT(*)
                        FROM (
                            SELECT {lista}
                            FROM {tabela_sql}
                            GROUP BY {lista}
                            HAVING COUNT(*) > 1
                        ) AS duplicados
                        """
                    )
                ).scalar_one()

                if nulos or repetidos:

                    resumo["ignoradas"].append(
                        f"{nome}: {nulos} registro(s) "
                        f"com chave nula e {repetidos} "
                        "grupo(s) de chaves duplicadas."
                    )

                    continue

                # Criação da chave primária
                conexao.execute(
                    text(
                        f"""
                        ALTER TABLE {tabela_sql}
                        ADD PRIMARY KEY ({lista})
                        """
                    )
                )

            resumo["criadas"].append(nome)

            print(f"{nome}: criada com sucesso.")

        except SQLAlchemyError as erro_sql:

            resumo["falhas"].append(
                f"{nome}: {erro_sql}"
            )


# Configuração das chaves estrangeiras
def chaves_estrangeiras(dicionario):

    estrangeiras = dicionario.dropna(
        subset=["chave_estrangeira"]
    )

    for _, campo in estrangeiras.iterrows():

        tabela = campo["tabela"]
        coluna = campo["coluna"]

        alvo = str(
            campo["chave_estrangeira"]
        ).split(".")

        nome_fk = f"fk_{tabela}_{coluna}"

        # Validação da referência
        if len(alvo) != 2 or not all(alvo):

            resumo["falhas"].append(
                f"{nome_fk}: referência inválida "
                f"'{campo['chave_estrangeira']}'."
            )

            continue

        referencia, coluna_ref = alvo

        try:

            with banco().begin() as conexao:

                inspetor = inspect(conexao)

                erro = (
                    conferir_nomes(
                        inspetor,
                        tabela,
                        [coluna]
                    )
                    or conferir_nomes(
                        inspetor,
                        referencia,
                        [coluna_ref]
                    )
                )

                if erro:

                    resumo["falhas"].append(
                        f"{nome_fk}: {erro}"
                    )

                    continue

                # Verificação dos relacionamentos existentes
                existentes = inspetor.get_foreign_keys(
                    tabela
                )

                relacionamento_existe = any(
                    fk["constrained_columns"] == [coluna]
                    and fk["referred_table"] == referencia
                    and fk["referred_columns"] == [coluna_ref]
                    and fk.get("referred_schema") in (
                        None,
                        inspetor.default_schema_name
                    )
                    for fk in existentes
                )

                if relacionamento_existe:

                    resumo["existentes"].append(nome_fk)

                    continue

                # Identificação de conflitos entre restrições
                conflito_nome = any(
                    fk["name"] == nome_fk
                    for fk in existentes
                )

                if conflito_nome:

                    resumo["falhas"].append(
                        f"{nome_fk}: já existe uma restrição "
                        "com o mesmo nome e definição diferente."
                    )

                    continue

                tabela_sql = identificador(tabela)
                coluna_sql = identificador(coluna)

                referencia_sql = identificador(referencia)
                coluna_ref_sql = identificador(coluna_ref)

                nome_fk_sql = identificador(nome_fk)

                # Verificação da integridade referencial
                invalidos = conexao.execute(
                    text(
                        f"""
                        SELECT COUNT(*)

                        FROM {tabela_sql} AS t

                        LEFT JOIN {referencia_sql} AS r
                            ON t.{coluna_sql} = r.{coluna_ref_sql}

                        WHERE t.{coluna_sql} IS NOT NULL
                            AND r.{coluna_ref_sql} IS NULL
                        """
                    )
                ).scalar_one()

                if invalidos > 0:

                    resumo["ignoradas"].append(
                        f"{nome_fk}: {invalidos} registro(s) "
                        f"sem correspondência em {referencia}."
                    )

                    continue

                # Criação da chave estrangeira
                conexao.execute(
                    text(
                        f"""
                        ALTER TABLE {tabela_sql}

                        ADD CONSTRAINT {nome_fk_sql}

                        FOREIGN KEY ({coluna_sql})

                        REFERENCES {referencia_sql} (
                            {coluna_ref_sql}
                        )
                        """
                    )
                )

            resumo["criadas"].append(nome_fk)

            print(f"{nome_fk}: criada com sucesso.")

        except SQLAlchemyError as erro_sql:

            resumo["falhas"].append(
                f"{nome_fk}: {erro_sql}"
            )


# Apresentação dos resultados
def apresentar_resumo():

    print("\nResumo da modelagem relacional")

    categorias = (
        ("Chaves criadas", "criadas"),
        ("Chaves existentes", "existentes"),
        ("Ignoradas por inconsistência", "ignoradas"),
        ("Falhas", "falhas")
    )

    for titulo, chave in categorias:

        print(f"{titulo}: {len(resumo[chave])}")

        if chave in ("ignoradas", "falhas"):

            for item in resumo[chave]:
                print(f"  - {item}")


# Execução principal da modelagem
def main():

    if not PLANILHA.is_file():

        print(f"Planilha não encontrada: {PLANILHA}")

        sys.exit(1)

    for resultados in resumo.values():
        resultados.clear()

    confirmar_destino(
        PLANILHA,
        "criar as chaves"
    )

    try:

        with pd.ExcelFile(PLANILHA) as excel:

            dicionario = ler_dicionario(excel)

        chaves_primarias(dicionario)

        chaves_estrangeiras(dicionario)

    finally:

        banco().dispose()

    apresentar_resumo()

    if resumo["ignoradas"] or resumo["falhas"]:

        print(
            "\nModelagem incompleta. "
            "Verifique as inconsistências identificadas."
        )

        sys.exit(1)

    print(
        "\nModelagem relacional concluída com sucesso."
    )


if __name__ == "__main__":
    main()