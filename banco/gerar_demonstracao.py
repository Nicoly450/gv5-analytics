"""Geração da base de demonstração do GV5 Analytics.

Substitui informações cadastrais de empresas e contatos,
preservando os identificadores e relacionamentos entre tabelas.

O resultado é intermediário e fica em backups/, fora do versionamento,
porque ainda mantém os nomes dos usuários. A base publicada em
banco/base_demonstracao.xlsx recebeu substituições adicionais.

Execução: python banco/gerar_demonstracao.py
"""

import random
import unicodedata
from pathlib import Path

from openpyxl import Workbook, load_workbook


# Configuração dos arquivos

RAIZ = Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / "banco_de_dados.xlsx"
DESTINO = RAIZ / "backups" / "base_intermediaria.xlsx"


# Semente fixa para reprodução dos dados

sorteio = random.Random(2026)


# Categorias de empresas

TIPOS = {
    "Restaurante": ["Restaurante", "Cantina", "Pizzaria", "Cozinha"],
    "Lanchonete": ["Lanchonete", "Lanches", "Café"],
    "Padaria": ["Padaria", "Panificadora", "Pães"],
    "Marmita": ["Marmitaria", "Delivery"],
    "Doceria": ["Doceria", "Doces"],
    "Bar": ["Bar", "Boteco"],
    "Bufê": ["Buffet", "Salgados"],
    "Pratos": ["Congelados", "Refeições"],
    "Sorveteria": ["Sorveteria", "Gelateria"],
    "Chocolateria": ["Chocolateria", "Chocolates"],
}


# Composição dos nomes fictícios

INICIO = (
    "Al Bel Cal Dor Ela Fal Gal Jal Lor Mar Nal Or Per Ral Sal Tor Val "
    "Zan Bre Dal Fir Gri Lam Mel Nor Pra Ser Tir Vel Zel"
).split()

MEIO = (
    "ba de li mo ne ri so ta vi lo ra me do ze la ti"
).split()

FIM = (
    "ni ra lle to na nda ssi va rel ma zo tti lia ndo nte ro lho "
    "ngo sca vio rdi mbo ltra zzi"
).split()

TIPOS_PADRAO = ["Comércio", "Empório"]

TENTATIVAS = 500


# Nomes utilizados nos contatos

CONTATOS = (
    "Aurora Benício Cecília Davi Elisa Fábio Gisele Heitor Iara "
    "Jonas Lívia Murilo Noemi Otávio Priscila Raul"
).split()


def cnpj_invalido(numero):
    """Gera um CNPJ fictício com dígitos verificadores inválidos."""

    base = f"{90000000 + numero:08d}0001"

    pesos = [
        6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2
    ]

    certo = base

    for corte in (1, 0):

        resto = sum(
            int(d) * p
            for d, p in zip(certo, pesos[corte:])
        ) % 11

        certo += str(
            0 if resto < 2 else 11 - resto
        )

    return base + "".join(
        str((int(d) + 1) % 10)
        for d in certo[-2:]
    )


def telefone():
    """Gera um telefone fictício com DDD 00."""

    return f"55009{sorteio.randrange(10**8):08d}"


# Tratamento dos dados das empresas

def trocar_empresas(linhas, cab):

    c = {
        nome: i
        for i, nome in enumerate(cab)
    }

    palavras = {
        palavra.lower()
        for linha in linhas
        for palavra in str(linha[c["nome"]]).split()
    }

    # Redistribuição das informações cadastrais

    lugares = [
        (linha[c["cidade"]], linha[c["bairro"]])
        for linha in linhas
    ]

    portes = [
        (linha[c["capital_social"]], linha[c["porte"]])
        for linha in linhas
    ]

    sorteio.shuffle(lugares)
    sorteio.shuffle(portes)

    usados = set()

    for linha, lugar, porte in zip(linhas, lugares, portes):

        atividade = str(linha[c["atividade"]])

        tipos = next(
            (
                valores
                for chave, valores in TIPOS.items()
                if atividade.startswith(chave)
            ),
            TIPOS_PADRAO
        )

        for _ in range(TENTATIVAS):

            marca = "".join(
                map(sorteio.choice, (INICIO, MEIO, FIM))
            )

            nome = f"{sorteio.choice(tipos)} {marca}"

            if nome not in usados and marca.lower() not in palavras:
                break

        else:
            nome = f"{nome} {linha[c['id']]}"

        usados.add(nome)

        linha[c["nome"]] = nome

        linha[c["cnpj"]] = cnpj_invalido(
            int(linha[c["id"]])
        )

        for campo in ("telefone", "telefone2"):

            if linha[c[campo]] is not None:
                linha[c[campo]] = telefone()

        linha[c["cidade"]], linha[c["bairro"]] = lugar

        linha[c["capital_social"]], linha[c["porte"]] = porte


# Tratamento dos contatos dos clientes

def trocar_clientes(linhas, cab):

    c = {
        nome: i
        for i, nome in enumerate(cab)
    }

    for linha in linhas:

        linha[c["contato_nome"]] = sorteio.choice(CONTATOS)
        linha[c["contato_whatsapp"]] = telefone()


# Geração de e-mails de demonstração

def trocar_usuarios(linhas, cab):
    """Preserva os nomes dos usuários e substitui os e-mails."""

    c = {
        nome: i
        for i, nome in enumerate(cab)
    }

    usados = set()

    for linha in linhas:

        palavras = str(
            linha[c["nome"]] or ""
        ).split()

        apelido = unicodedata.normalize(
            "NFKD",
            palavras[0] if palavras else "usuario"
        ).encode(
            "ascii", "ignore"
        ).decode().lower() or "usuario"

        if apelido in usados:
            apelido = f"{apelido}.{linha[c['id']]}"

        usados.add(apelido)

        linha[c["email"]] = (
            f"{apelido}@demonstracao.example"
        )


# Tratamento das descrições de despesas

def trocar_despesas(linhas, cab):

    c = {
        nome: i
        for i, nome in enumerate(cab)
    }

    for linha in linhas:

        descricao = str(
            linha[c["descricao"]] or ""
        )

        descricao_normalizada = unicodedata.normalize(
            "NFKD", descricao
        ).encode(
            "ascii", "ignore"
        ).decode().lower()

        if "salario" in descricao_normalizada:

            linha[c["descricao"]] = (
                "Salário de colaborador"
            )


# Atualização do dicionário de dados

def trocar_dicionario(linhas, cab):

    c = {
        nome: i
        for i, nome in enumerate(cab)
    }

    for linha in linhas:

        if linha[c["tabela"]] == "empresas":

            linha[c["descricao_tabela"]] = (
                "Empresas fictícias."
            )

            linha[c["descricao_coluna"]] = (
                str(linha[c["descricao_coluna"]])
                .replace(
                    "(dado público)",
                    "(fictício e inválido)"
                )
                .replace(
                    " da Receita",
                    " (fictício)"
                )
            )


# Configuração das transformações

TROCAS = {
    "empresas": trocar_empresas,
    "clientes": trocar_clientes,
    "usuarios": trocar_usuarios,
    "despesas": trocar_despesas,
    "dicionario_dados": trocar_dicionario,
}


# Informações da base de demonstração

LEIAME = [
    (
        "BASE DE DEMONSTRAÇÃO DO GV5 ANALYTICS",
        None
    ),
    (
        "Aviso",
        "Base destinada à demonstração acadêmica, com empresas "
        "e contatos fictícios e indicadores simulados."
    ),
    (
        "Empresas",
        "Nomes fictícios, CNPJs com dígitos verificadores "
        "inválidos e telefones com DDD 00."
    ),
    (
        "Usuários",
        "Nomes preservados e e-mails de demonstração."
    ),
    (
        "Período",
        "01/01/2026 a 15/12/2026."
    ),
    (
        "Origem",
        "Gerada por banco/gerar_demonstracao.py."
    ),
]


# Geração da planilha de demonstração

def gerar():

    origem = load_workbook(
        ORIGEM,
        read_only=True,
        data_only=True
    )

    destino = Workbook(write_only=True)

    DESTINO.parent.mkdir(parents=True, exist_ok=True)

    try:

        for aba in origem:

            nova = destino.create_sheet(aba.title)

            if aba.title == "LEIAME":

                for linha in LEIAME:
                    nova.append(linha)

                continue

            linhas = aba.iter_rows(values_only=True)

            if aba.title in TROCAS:

                cab, *dados = [
                    list(linha)
                    for linha in linhas
                ]

                dados = [
                    linha
                    for linha in dados
                    if linha[0] is not None
                ]

                TROCAS[aba.title](dados, cab)

                linhas = [cab, *dados]

            for linha in linhas:
                nova.append(linha)

            print(aba.title, "ok", flush=True)

        destino.save(DESTINO)

    finally:
        origem.close()

    print("Base criada em", DESTINO)


if __name__ == "__main__":
    gerar()