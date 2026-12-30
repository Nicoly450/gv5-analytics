"""Preparação do banco de demonstração para a hospedagem.

Gera uma cópia da base com nomes fictícios e realiza a importação
no MySQL do Railway por meio de um túnel local. Os bancos
gv5_analytics e gv5_demo não são acessados.

Comandos disponíveis:
    gerar       Cria a cópia fictícia a partir da exportação local.
    conferir    Verifica o destino, sem gravar.
    importar    Importa a cópia em um banco vazio.
    usuario     Cria o usuário da aplicação com privilégios mínimos.

Configuração:
    GV5_TUNEL_PORTA: porta local do túnel (padrão: 13306).
"""

import hashlib
import json
import os
import re
import socket
import sys
import unicodedata

from getpass import getpass
from pathlib import Path

import pymysql


# Configuração dos arquivos

RAIZ = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(RAIZ))

from banco.gerar_demonstracao import CONTATOS  # noqa: E402

ORIGEM = RAIZ / "backups" / "copia_teste"
DESTINO = RAIZ / "backups" / "nuvem"

ARQUIVO = DESTINO / "gv5_nuvem.sql"
RESUMO = DESTINO / "gv5_nuvem.json"


# Configuração do destino

HOST = "127.0.0.1"
BANCO = "railway"
USUARIO_APP = "gv5_app"
VERSAO_MYSQL = 9

PORTAS_LOCAIS = {3306, 3307, 33060}
BANCOS_LOCAIS = {"gv5_analytics", "gv5_demo", "gv5_teste"}

# Identifica uma importação interrompida
MARCADOR = "gv5_importacao"


# Nomes fictícios, com reservas para evitar coincidências

NOMES = (
    "Alex Moura",
    "Ariel Campos",
    "Dominique Reis",
    "Jaci Prado",
    "Noah Teles",
    "Sasha Vidal",
    "Yuri Bastos",
    "Kim Fontes",
    "Darci Nobre",
    "Eli Tavares",
    "Cris Arantes",
    "Jordan Pires",
    "Lian Queiroz",
    "Mika Sales",
    "Remy Falcão",
    "Val Siqueira"
)

# Nomes de empresas já substituídos em gerar_demonstracao.py
TABELAS_FICTICIAS = {"empresas"}

# Texto adotado em gerar_demonstracao.py para os salários
SALARIO = "'Salário de colaborador'"

# Telefones fictícios utilizam o DDD 00
TELEFONE_FICTICIO = re.compile(r"'55009\d{8}'")

CAMPOS_TELEFONE = {
    "empresas": ("telefone", "telefone2"),
    "clientes": ("contato_whatsapp",)
}

# Credenciais, sessões e acessos nunca são transferidos
PREFIXO_ACESSO = "auth_"

VALOR = r"'(?:[^'\\]|\\.)*'|[^,()']+"

INSERCAO = re.compile(r"^INSERT INTO `(\w+)` VALUES (.*);$", re.S)

IGNORADOS = (
    "DROP TABLE",
    "LOCK TABLES",
    "UNLOCK TABLES",
    "/*!40000 ALTER TABLE"
)


def sair(mensagem):

    print(mensagem)
    sys.exit(1)


# Leitura da exportação

def comandos(texto):
    """Separa os comandos gerados pelo mysqldump."""

    atual = []

    for linha in texto.splitlines():

        if not atual and (not linha.strip() or linha.startswith("--")):
            continue

        atual.append(linha)

        if linha.endswith(";"):
            yield "\n".join(atual)
            atual = []

    if atual:
        raise ValueError("Exportação incompleta.")


def registros(valores):
    """Separa os registros de um comando INSERT."""

    return [
        re.findall(VALOR, registro)
        for registro in re.findall(
            rf"\(((?:{VALOR}|,)*)\)", valores
        )
    ]


def sem_aspas(valor):

    return valor[1:-1] if valor.startswith("'") else valor


# Substituição dos nomes

def trocar_usuarios(linhas):
    """Troca nome e e-mail e devolve os nomes substituídos."""

    originais = {
        parte
        for linha in linhas
        for parte in sem_aspas(linha[1]).lower().split()
    }

    # Nomes fictícios sem nenhuma parte em comum com os originais
    livres = [
        nome
        for nome in NOMES
        if not originais & set(nome.lower().split())
    ]

    if len(linhas) > len(livres):
        raise ValueError("Há mais usuários do que nomes fictícios.")

    trocas = {}
    novas = []

    for linha, nome in zip(linhas, livres):

        if len(linha) != 5:
            raise ValueError("Estrutura inesperada em usuarios.")

        identificador, anterior, papel, _, ativo = linha

        trocas[sem_aspas(anterior)] = nome

        email = unicodedata.normalize(
            "NFKD", nome.lower().replace(" ", ".")
        ).encode("ascii", "ignore").decode()

        novas.append(
            f"({identificador},'{nome}',{papel},"
            f"'{email}@demonstracao.example',{ativo})"
        )

    return ",".join(novas), trocas


def alterar_campo(valores, posicao, alterar):
    """Aplica uma função a um campo de todos os registros."""

    linhas = registros(valores)

    for linha in linhas:
        linha[posicao] = alterar(linha[posicao])

    return ",".join(f"({','.join(linha)})" for linha in linhas)


def trocar_contatos(valores, posicao):
    """Substitui contatos cadastrados fora da lista fictícia."""

    ficticios = {f"'{nome}'" for nome in CONTATOS}

    return alterar_campo(
        valores,
        posicao,
        lambda nome: (
            nome
            if nome == "NULL" or nome in ficticios
            else f"'{CONTATOS[0]}'"
        )
    )


def trocar_salarios(valores, posicao):
    """Remove nomes e cargos das descrições de salários."""

    return alterar_campo(
        valores,
        posicao,
        lambda descricao: (
            SALARIO
            if re.search(r"sal[aá]rio", descricao, re.IGNORECASE)
            else descricao
        )
    )


def conferir_telefones(tabela, valores, colunas):

    for campo in CAMPOS_TELEFONE.get(tabela, ()):

        posicao = colunas.index(campo)

        if any(
            linha[posicao] != "NULL"
            and not TELEFONE_FICTICIO.fullmatch(linha[posicao])
            for linha in registros(valores)
        ):
            raise ValueError(
                f"Telefone fora do padrão fictício em {tabela}. "
                "Cópia não gerada."
            )


def padrao_nomes(nomes):

    return re.compile(
        r"\b(" + "|".join(
            re.escape(nome)
            for nome in sorted(nomes, key=len, reverse=True)
        ) + r")\b",
        re.IGNORECASE
    )


def preparar(texto):
    """Devolve os comandos com nomes fictícios e o total por tabela."""

    lista = [
        comando
        for comando in comandos(texto)
        if not comando.startswith(IGNORADOS)
    ]

    usuarios = [
        encontrado.group(2)
        for comando in lista
        if (encontrado := INSERCAO.match(comando))
        and encontrado.group(1) == "usuarios"
    ]

    if len(usuarios) != 1:
        raise ValueError("Tabela usuarios não encontrada na exportação.")

    novos_usuarios, trocas = trocar_usuarios(registros(usuarios[0]))

    nomes = padrao_nomes(trocas)

    # Partes dos nomes que não podem restar nos textos livres
    partes = padrao_nomes({
        parte
        for nome in trocas
        for parte in nome.split()
        if len(parte) > 3
    } or set(trocas))

    por_nome = {
        anterior.lower(): novo
        for anterior, novo in trocas.items()
    }

    saida = []
    totais = {}
    colunas = {}

    for comando in lista:

        criacao = re.match(r"CREATE TABLE `(\w+)`", comando)

        if criacao:
            totais[criacao.group(1)] = 0

            colunas[criacao.group(1)] = re.findall(
                r"^\s+`(\w+)` ", comando, re.MULTILINE
            )

        insercao = INSERCAO.match(comando)

        if insercao:

            tabela, valores = insercao.groups()

            if tabela.startswith(PREFIXO_ACESSO):
                raise ValueError(
                    f"A exportação contém dados de acesso em {tabela}. "
                    "Cópia não gerada."
                )

            if tabela == "clientes":
                valores = trocar_contatos(
                    valores,
                    colunas[tabela].index("contato_nome")
                )

            if tabela == "despesas":
                valores = trocar_salarios(
                    valores,
                    colunas[tabela].index("descricao")
                )

            conferir_telefones(tabela, valores, colunas[tabela])

            if tabela == "usuarios":
                valores = novos_usuarios

            elif tabela not in TABELAS_FICTICIAS:

                valores = nomes.sub(
                    lambda m: por_nome[m.group(1).lower()],
                    valores
                )

                if partes.search(valores):
                    raise ValueError(
                        "Restaram nomes de usuários em "
                        f"{tabela}. Cópia não gerada."
                    )

            totais[tabela] += len(registros(valores))

            comando = f"INSERT INTO `{tabela}` VALUES {valores};"

        saida.append(comando)

    return saida, totais


def gerar():

    textos = []

    for nome in ("dados.sql", "estrutura_acesso.sql"):

        arquivo = ORIGEM / nome

        if not arquivo.is_file():
            sair(
                f"Arquivo não encontrado: {arquivo}. "
                "Execute ferramentas/dev/copia_teste.py exportar."
            )

        textos.append(arquivo.read_text(encoding="utf-8"))

    saida, totais = preparar("\n".join(textos))

    conteudo = ("\n".join(saida) + "\n").encode("utf-8")

    DESTINO.mkdir(parents=True, exist_ok=True)

    ARQUIVO.write_bytes(conteudo)

    RESUMO.write_text(
        json.dumps(
            {
                "sha256": hashlib.sha256(conteudo).hexdigest(),
                "tabelas": totais
            },
            indent=4
        ),
        encoding="utf-8"
    )

    print(
        f"Cópia criada em {ARQUIVO}\n"
        f"Tabelas: {len(totais)}. Registros: {sum(totais.values())}."
    )


# Verificação do destino

def problemas_destino(porta, informacoes):
    """Relaciona os motivos para recusar o servidor de destino."""

    problemas = []

    if porta in PORTAS_LOCAIS:
        problemas.append(f"a porta {porta} é de um servidor local")

    if informacoes["banco"] != BANCO:
        problemas.append(f"o banco deve ser {BANCO}")

    if "linux" not in informacoes["sistema"].lower():
        problemas.append("o servidor não é o da hospedagem")

    if (
        informacoes["computador"].lower()
        == socket.gethostname().lower()
    ):
        problemas.append("o servidor está neste computador")

    if informacoes["versao"].split(".")[0] != str(VERSAO_MYSQL):
        problemas.append(f"a versão deve ser MySQL {VERSAO_MYSQL}")

    locais = BANCOS_LOCAIS & set(informacoes["bancos"])

    if locais:
        problemas.append(
            "o servidor contém " + ", ".join(sorted(locais))
        )

    return problemas


def porta_tunel():

    try:
        return int(os.getenv("GV5_TUNEL_PORTA", "13306"))
    except ValueError:
        sair("GV5_TUNEL_PORTA deve ser um número.")


def conectar():

    porta = porta_tunel()

    # Recusada antes mesmo de pedir a senha
    if porta in PORTAS_LOCAIS:
        sair(f"Destino recusado: a porta {porta} é de um servidor local.")

    try:

        conexao = pymysql.connect(
            host=HOST,
            port=porta,
            user="root",
            password=getpass("Senha administrativa do MySQL remoto: "),
            database=BANCO,
            charset="utf8mb4",
            connect_timeout=15
        )

    except pymysql.MySQLError as erro:

        codigo = erro.args[0] if erro.args else None

        sair(
            "Não foi possível acessar o banco remoto. Confira se o "
            f"túnel está aberto. Código MySQL: {codigo}."
        )

    with conexao.cursor() as cursor:

        cursor.execute("""
            SELECT
                DATABASE(),
                VERSION(),
                @@version_compile_os,
                @@hostname
        """)

        banco, versao, sistema, computador = cursor.fetchone()

        cursor.execute("SHOW DATABASES")

        bancos = [linha[0] for linha in cursor.fetchall()]

    problemas = problemas_destino(porta, {
        "banco": banco,
        "versao": versao,
        "sistema": sistema,
        "computador": computador,
        "bancos": bancos
    })

    if problemas:
        conexao.close()
        sair("Destino recusado: " + "; ".join(problemas) + ".")

    print(f"Destino: banco {banco}, MySQL {versao}, {sistema}.")

    return conexao


def tabelas_existentes(cursor):

    cursor.execute("""
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
    """)

    return {linha[0] for linha in cursor.fetchall()}


def conferir():

    with conectar() as conexao, conexao.cursor() as cursor:

        existentes = tabelas_existentes(cursor)

        print(f"Tabelas existentes: {len(existentes)}. Nada foi gravado.")


# Importação

def ler_copia():

    if not ARQUIVO.is_file() or not RESUMO.is_file():
        sair("Cópia não encontrada. Execute o comando gerar.")

    conteudo = ARQUIVO.read_bytes()

    resumo = json.loads(RESUMO.read_text(encoding="utf-8"))

    if hashlib.sha256(conteudo).hexdigest() != resumo["sha256"]:
        sair("A cópia foi alterada. Execute o comando gerar.")

    return conteudo.decode("utf-8"), resumo["tabelas"]


def carregar(conexao, texto, totais):
    """Importa em um banco vazio e confere os registros."""

    with conexao.cursor() as cursor:

        existentes = tabelas_existentes(cursor)

        # O marcador só existe em importações desta ferramenta
        interrompida = MARCADOR in existentes

        if existentes - ({MARCADOR, *totais} if interrompida else set()):
            raise ValueError(
                "O banco de destino não está vazio. Nada foi gravado."
            )

        if interrompida:

            print("Reiniciando a importação interrompida...")

            cursor.execute("SET FOREIGN_KEY_CHECKS = 0")

            for tabela in sorted(existentes - {MARCADOR}):
                cursor.execute(f"DROP TABLE `{tabela}`")

        else:

            cursor.execute(
                f"CREATE TABLE {MARCADOR} (id INT PRIMARY KEY)"
            )

        for comando in comandos(texto):

            cursor.execute(comando)

            if comando.startswith("INSERT"):
                conexao.commit()

        for tabela, esperado in totais.items():

            cursor.execute(f"SELECT COUNT(*) FROM `{tabela}`")

            encontrado = cursor.fetchone()[0]

            if encontrado != esperado:
                raise ValueError(
                    f"Diferença em {tabela}: "
                    f"{encontrado} de {esperado} registros."
                )

        cursor.execute(f"DROP TABLE {MARCADOR}")


def importar():

    texto, totais = ler_copia()

    with conectar() as conexao:

        resposta = input(
            f"Importar {sum(totais.values())} registros? "
            f"Digite {BANCO} para confirmar: "
        )

        if resposta.strip() != BANCO:
            sair("Importação cancelada. Nada foi gravado.")

        carregar(conexao, texto, totais)

    print(
        f"Importação concluída: {len(totais)} tabelas e "
        f"{sum(totais.values())} registros conferidos."
    )


# Usuário da aplicação

def criar_usuario(conexao, senha, banco=BANCO):
    """A aplicação só exclui registros em auth_limites."""

    with conexao.cursor() as cursor:

        cursor.execute(
            "CREATE USER %s@'%%' IDENTIFIED BY %s",
            (USUARIO_APP, senha)
        )

        cursor.execute(
            f"GRANT SELECT, INSERT, UPDATE ON `{banco}`.* "
            "TO %s@'%%'",
            (USUARIO_APP,)
        )

        cursor.execute(
            f"GRANT DELETE ON `{banco}`.auth_limites "
            "TO %s@'%%'",
            (USUARIO_APP,)
        )


def usuario():

    with conectar() as conexao:

        senha = getpass(f"Crie a senha do usuário {USUARIO_APP}: ")

        if len(senha) < 20 or not senha.isalnum():
            sair("Utilize pelo menos 20 letras e números.")

        if senha != getpass("Confirme a senha: "):
            sair("As senhas não coincidem.")

        criar_usuario(conexao, senha)

    print(f"Usuário {USUARIO_APP} criado com privilégios mínimos.")


# Comandos disponíveis

COMANDOS = {
    "gerar": gerar,
    "conferir": conferir,
    "importar": importar,
    "usuario": usuario
}


def main():

    if len(sys.argv) != 2 or sys.argv[1] not in COMANDOS:
        sair("Use: " + " | ".join(COMANDOS))

    try:

        COMANDOS[sys.argv[1]]()

    except pymysql.MySQLError as erro:

        codigo = erro.args[0] if erro.args else None

        sair(
            "Operação interrompida. Se era uma importação, reabra o túnel "
            f"e execute importar novamente. Código MySQL: {codigo}."
        )

    except (OSError, ValueError) as erro:
        sair(f"Operação não concluída: {erro}")


if __name__ == "__main__":
    main()
