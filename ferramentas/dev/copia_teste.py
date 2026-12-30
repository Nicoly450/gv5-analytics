"""Gerenciamento do banco de dados de testes do GV5 Analytics.

Cria uma instância local e isolada do MySQL para execução
dos testes automatizados.

Comandos disponíveis:
    exportar    Exporta a base de demonstração.
    preparar    Prepara o ambiente de testes.
    recarregar  Recria o banco de testes.
    ligar       Inicializa o servidor.
    desligar    Encerra o servidor.
    situacao    Consulta o estado do ambiente.
"""

import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time

from getpass import getpass
from pathlib import Path

import pymysql


# Configuração do ambiente

RAIZ = Path(__file__).resolve().parents[2]
EXPORTACAO = RAIZ / "backups" / "copia_teste"

HOST = "127.0.0.1"
PORTA = 3307

BANCO = "gv5_teste"
BANCO_ORIGEM = "gv5_demo"
USUARIO = "gv5"

TEMPO_LIMITE = 60


# Tabelas exportadas sem registros de autenticação

TABELAS_ACESSO = (
    "auth_credenciais",
    "auth_sessoes",
    "auth_acessos",
    "auth_limites"
)


def sair(mensagem):

    print(mensagem)
    sys.exit(1)


def pasta_mysql():

    pasta = os.getenv("GV5_MYSQL_BIN")

    if pasta:
        return Path(pasta)

    padrao = Path(
        "C:/Program Files/MySQL/MySQL Server 8.0/bin"
    )

    if (padrao / "mysqld.exe").exists():
        return padrao

    encontrado = shutil.which("mysqld")

    if encontrado:
        return Path(encontrado).parent

    sair(
        "MySQL não encontrado. "
        "Informe o diretório em GV5_MYSQL_BIN."
    )


def pasta_dados():

    base = os.getenv("LOCALAPPDATA") or str(Path.home())

    return Path(
        os.getenv(
            "GV5_COPIA_PASTA",
            str(Path(base) / "gv5_copia_teste_v2")
        )
    ).resolve()


def arquivo_identificacao():

    return pasta_dados() / "gv5_instancia.json"


def programa(nome):

    extensao = ".exe" if os.name == "nt" else ""

    caminho = pasta_mysql() / f"{nome}{extensao}"

    if not caminho.is_file():
        sair(f"Programa não encontrado: {caminho}")

    return str(caminho)


# Credenciais da instância de testes

def senha_administrador():

    senha = os.getenv("GV5_TESTE_ROOT_PASSWORD")

    if not senha:
        senha = getpass(
            "Senha administrativa da instância de testes: "
        )

    if not senha:
        sair("A senha administrativa é obrigatória.")

    return senha


def senha_usuario():

    senha = os.getenv("GV5_TESTE_PASSWORD")

    if not senha:
        senha = getpass(
            "Senha do usuário gv5 para os testes: "
        )

    if len(senha) < 12 or not senha.strip():
        sair(
            "A senha de testes deve possuir "
            "pelo menos 12 caracteres."
        )

    return senha


def validar_configuracao():

    if PORTA != 3307:
        sair("Porta inválida para o ambiente de testes.")

    if BANCO != "gv5_teste":
        sair("Banco inválido para o ambiente de testes.")

    if HOST != "127.0.0.1":
        sair("O servidor de testes deve ser local.")


# Verificação da disponibilidade do servidor

def ligada():

    try:

        with socket.create_connection(
            (HOST, PORTA),
            timeout=2
        ):
            return True

    except OSError:
        return False


def conectar(senha):

    try:

        return pymysql.connect(
            host=HOST,
            port=PORTA,
            user="root",
            password=senha,
            charset="utf8mb4",
            connect_timeout=5,
            autocommit=True
        )

    except pymysql.MySQLError as erro:

        codigo = erro.args[0] if erro.args else None

        sair(
            "Não foi possível acessar a instância "
            f"de testes. Código MySQL: {codigo}."
        )


def dados_servidor(conexao):

    with conexao.cursor() as cursor:

        cursor.execute("""
            SELECT
                @@port,
                @@datadir,
                @@server_uuid
        """)

        porta, diretorio, identificador = cursor.fetchone()

    return {
        "porta": int(porta),
        "diretorio": str(Path(diretorio).resolve()),
        "identificador": identificador
    }


def verificar_diretorio(informacoes):

    validar_configuracao()

    if informacoes["porta"] != PORTA:
        sair("O servidor utiliza uma porta inesperada.")

    diretorio = Path(
        informacoes["diretorio"]
    ).resolve()

    if diretorio != pasta_dados():
        sair(
            "O servidor encontrado não pertence "
            "ao diretório de testes."
        )


def verificar_instancia(conexao):

    arquivo = arquivo_identificacao()

    if not arquivo.is_file():
        sair(
            "Identificação da instância não encontrada. "
            "Operação cancelada."
        )

    identificacao = json.loads(
        arquivo.read_text(encoding="utf-8")
    )

    informacoes = dados_servidor(conexao)

    verificar_diretorio(informacoes)

    if (
        informacoes["identificador"]
        != identificacao.get("identificador")
    ):
        sair(
            "A identificação do servidor não corresponde "
            "à instância de testes."
        )


def verificar_banco_teste(conexao):

    with conexao.cursor() as cursor:

        cursor.execute("""
            SELECT COUNT(*)
            FROM information_schema.schemata
            WHERE schema_name = %s
        """, (BANCO,))

        existe = cursor.fetchone()[0]

        if not existe:
            return

        cursor.execute("""
            SELECT COUNT(*)
            FROM information_schema.tables
            WHERE table_schema = %s
            AND table_name = 'copia_de_teste'
        """, (BANCO,))

        marcador = cursor.fetchone()[0]

        if not marcador:
            sair(
                "Banco existente sem identificação de teste. "
                "Operação cancelada."
            )

        cursor.execute("""
            SELECT COUNT(*)
            FROM gv5_teste.copia_de_teste
            WHERE origem = %s
        """, (BANCO_ORIGEM,))

        if cursor.fetchone()[0] != 1:
            sair(
                "Origem da cópia não confirmada. "
                "Operação cancelada."
            )


# Inicialização do servidor

def iniciar_servidor(arquivo_inicial=None):

    dados = pasta_dados()

    argumentos = [
        programa("mysqld"),
        "--no-defaults",
        f"--datadir={dados}",
        f"--port={PORTA}",
        f"--bind-address={HOST}",
        "--mysqlx=OFF",
        "--innodb-buffer-pool-size=64M",
        "--performance-schema=OFF",
        "--max-connections=30",
        f"--log-error={dados / 'erro.log'}"
    ]

    if arquivo_inicial:
        argumentos.append(
            f"--init-file={arquivo_inicial}"
        )

    processo = subprocess.Popen(
        argumentos,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=getattr(
            subprocess,
            "CREATE_NO_WINDOW",
            0
        )
    )

    for _ in range(TEMPO_LIMITE):

        if processo.poll() is not None:
            sair(
                "Falha ao inicializar o servidor. "
                f"Consulte {dados / 'erro.log'}."
            )

        if ligada():
            return processo

        time.sleep(1)

    sair(
        "Tempo limite de inicialização atingido. "
        f"Consulte {dados / 'erro.log'}."
    )


def criar_instancia(senha):

    validar_configuracao()

    dados = pasta_dados()

    if ligada():
        sair(
            "A porta de testes já está ocupada. "
            "Verifique o servidor em execução."
        )

    dados.mkdir(parents=True, exist_ok=True)

    if any(dados.iterdir()):
        sair(
            "O diretório de testes não está vazio. "
            "Informe outro diretório em GV5_COPIA_PASTA."
        )

    if (
        len(senha) < 16
        or not senha.isascii()
        or not senha.isalnum()
    ):
        sair(
            "Para criar a instância, utilize uma senha "
            "administrativa com pelo menos 16 caracteres, "
            "contendo somente letras e números."
        )

    print("Inicializando a instância de testes...")

    subprocess.run(
        [
            programa("mysqld"),
            "--no-defaults",
            "--initialize",
            f"--datadir={dados}",
            f"--log-error={dados / 'inicializacao.log'}"
        ],
        check=True
    )

    with tempfile.TemporaryDirectory(
        prefix="gv5_inicializacao_"
    ) as diretorio:

        arquivo = Path(diretorio) / "inicializar.sql"

        arquivo.write_text(
            "ALTER USER 'root'@'localhost' "
            f"IDENTIFIED BY '{senha}';\n",
            encoding="utf-8"
        )

        iniciar_servidor(arquivo)

        with conectar(senha) as conexao:

            informacoes = dados_servidor(conexao)

            verificar_diretorio(informacoes)

            arquivo_identificacao().write_text(
                json.dumps(
                    informacoes,
                    indent=4,
                    ensure_ascii=False
                ),
                encoding="utf-8"
            )

    print("Instância de testes criada com sucesso.")


def ligar(senha=None):

    validar_configuracao()

    dados = pasta_dados()

    if not arquivo_identificacao().is_file():
        sair(
            "Instância de testes não identificada. "
            "Execute o comando preparar."
        )

    if not (dados / "mysql").is_dir():
        sair("Diretório do MySQL não encontrado.")

    if senha is None:
        senha = senha_administrador()

    if not ligada():
        iniciar_servidor()

    with conectar(senha) as conexao:
        verificar_instancia(conexao)

    print(f"Instância disponível na porta {PORTA}.")


def desligar():

    validar_configuracao()

    if not ligada():
        print("A porta da instância já está livre.")
        return

    senha = senha_administrador()

    with conectar(senha) as conexao:

        verificar_instancia(conexao)

        with conexao.cursor() as cursor:
            cursor.execute("SHUTDOWN")

    for _ in range(30):

        if not ligada():
            print("Instância de testes desligada.")
            return

        time.sleep(1)

    sair(
        "Não foi possível confirmar "
        "o encerramento do servidor."
    )


# Exportação da base de demonstração

def exportar():

    EXPORTACAO.mkdir(
        parents=True,
        exist_ok=True
    )

    base = [
        programa("mysqldump"),
        "--login-path=gv5",
        "--single-transaction",
        "--no-tablespaces",
        "--default-character-set=utf8mb4"
    ]

    ignorar = [
        f"--ignore-table={BANCO_ORIGEM}.{tabela}"
        for tabela in TABELAS_ACESSO
    ]

    print("Exportando a base de demonstração...")

    with tempfile.TemporaryDirectory(
        dir=EXPORTACAO
    ) as temporario:

        pasta = Path(temporario)

        dados = pasta / "dados.sql"

        estrutura = pasta / "estrutura_acesso.sql"

        with dados.open("wb") as saida:

            subprocess.run(
                base + ignorar + [BANCO_ORIGEM],
                stdout=saida,
                check=True
            )

        with estrutura.open("wb") as saida:

            subprocess.run(
                base + [
                    "--no-data",
                    BANCO_ORIGEM,
                    *TABELAS_ACESSO
                ],
                stdout=saida,
                check=True
            )

        if (
            dados.stat().st_size == 0
            or estrutura.stat().st_size == 0
        ):
            sair("Exportação incompleta.")

        dados.replace(
            EXPORTACAO / "dados.sql"
        )

        estrutura.replace(
            EXPORTACAO / "estrutura_acesso.sql"
        )

    print(f"Exportação concluída em {EXPORTACAO}")


# Validação dos arquivos de importação

def verificar_exportacao():

    arquivos = (
        "dados.sql",
        "estrutura_acesso.sql"
    )

    for nome in arquivos:

        arquivo = EXPORTACAO / nome

        if not arquivo.is_file():
            sair(
                f"Arquivo não encontrado: {nome}. "
                "Execute o comando exportar."
            )

        if arquivo.stat().st_size == 0:
            sair(
                f"Arquivo de exportação vazio: {nome}."
            )


def importar_arquivo(arquivo, senha):

    if any(
        caractere in senha
        for caractere in ("\n", "\r", "\x00")
    ):
        sair("A senha contém caracteres incompatíveis.")

    senha_config = (
        senha.replace("\\", "\\\\")
        .replace('"', '\\"')
    )

    with tempfile.TemporaryDirectory(
        prefix="gv5_importacao_"
    ) as diretorio:

        configuracao = Path(diretorio) / "cliente.cnf"

        configuracao.write_text(
            "[client]\n"
            f'user="{USUARIO}"\n'
            f'password="{senha_config}"\n',
            encoding="utf-8"
        )

        comando = [
            programa("mysql"),
            f"--defaults-file={configuracao}",
            "--protocol=TCP",
            f"--host={HOST}",
            f"--port={PORTA}",
            f"--user={USUARIO}",
            "--default-character-set=utf8mb4",
            BANCO
        ]

        ambiente = os.environ.copy()

        ambiente["MYSQL_TEST_LOGIN_FILE"] = str(
            Path(diretorio) / "login.cnf"
        )

        ambiente.pop("MYSQL_PWD", None)

        with arquivo.open("rb") as entrada:

            resultado = subprocess.run(
                comando,
                stdin=entrada,
                capture_output=True,
                env=ambiente
            )

        if resultado.returncode != 0:
            sair(
                f"Erro ao importar {arquivo.name}. "
                "Confira a estrutura e as permissões."
            )


# Configuração do usuário de testes

def configurar_usuario(conexao, senha):

    with conexao.cursor() as cursor:

        for endereco in ("localhost", "127.0.0.1"):

            cursor.execute(
                """
                CREATE USER IF NOT EXISTS %s@%s
                IDENTIFIED BY %s
                """,
                (USUARIO, endereco, senha)
            )

            cursor.execute(
                """
                ALTER USER %s@%s
                IDENTIFIED BY %s
                """,
                (USUARIO, endereco, senha)
            )

            cursor.execute(
                """
                GRANT ALL PRIVILEGES
                ON gv5_teste.*
                TO %s@%s
                """,
                (USUARIO, endereco)
            )


# Carregamento do banco de testes

def carregar(senha_root, senha_teste):

    validar_configuracao()
    verificar_exportacao()

    with conectar(senha_root) as conexao:

        verificar_instancia(conexao)
        verificar_banco_teste(conexao)

        with conexao.cursor() as cursor:

            cursor.execute("""
                DROP DATABASE IF EXISTS gv5_teste
            """)

            cursor.execute("""
                CREATE DATABASE gv5_teste
                CHARACTER SET utf8mb4
                COLLATE utf8mb4_0900_ai_ci
            """)

        configurar_usuario(
            conexao,
            senha_teste
        )

        print("Carregando os dados de testes...")

        importar_arquivo(
            EXPORTACAO / "dados.sql",
            senha_teste
        )

        importar_arquivo(
            EXPORTACAO / "estrutura_acesso.sql",
            senha_teste
        )

        verificar_instancia(conexao)

        with conexao.cursor() as cursor:

            cursor.execute("""
                CREATE TABLE gv5_teste.copia_de_teste (
                    criada_em DATETIME NOT NULL,
                    origem VARCHAR(50) NOT NULL
                )
            """)

            cursor.execute("""
                INSERT INTO gv5_teste.copia_de_teste (
                    criada_em,
                    origem
                )
                VALUES (
                    NOW(),
                    %s
                )
            """, (BANCO_ORIGEM,))

            cursor.execute("""
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = %s
            """, (BANCO,))

            total = cursor.fetchone()[0]

    print(
        f"Banco {BANCO} carregado com sucesso. "
        f"Total de tabelas: {total}."
    )


# Preparação do ambiente

def preparar():

    validar_configuracao()
    verificar_exportacao()

    senha_root = senha_administrador()
    senha_teste = senha_usuario()

    if senha_root == senha_teste:
        sair(
            "Utilize senhas diferentes para o administrador "
            "e o usuário de testes."
        )

    if arquivo_identificacao().is_file():
        ligar(senha_root)
    else:
        criar_instancia(senha_root)

    carregar(senha_root, senha_teste)


def recarregar():

    validar_configuracao()
    verificar_exportacao()

    senha_root = senha_administrador()
    senha_teste = senha_usuario()

    if senha_root == senha_teste:
        sair(
            "Utilize senhas diferentes para o administrador "
            "e o usuário de testes."
        )

    ligar(senha_root)

    carregar(senha_root, senha_teste)


def situacao():

    print("\nGV5 Analytics - Ambiente de testes\n")

    print(f"Banco: {BANCO}")
    print(f"Servidor: {HOST}")
    print(f"Porta: {PORTA}")
    print(f"Diretório: {pasta_dados()}")
    print(f"Exportação: {EXPORTACAO}")

    if not ligada():
        print("Situação: servidor indisponível.")
        return

    if not arquivo_identificacao().is_file():
        print(
            "Situação: porta ocupada por "
            "uma instância não identificada."
        )
        return

    senha = senha_administrador()

    with conectar(senha) as conexao:

        verificar_instancia(conexao)

    print("Situação: instância de testes disponível.")


# Comandos disponíveis

COMANDOS = {
    "exportar": exportar,
    "preparar": preparar,
    "recarregar": recarregar,
    "ligar": ligar,
    "desligar": desligar,
    "situacao": situacao
}


def main():

    if (
        len(sys.argv) != 2
        or sys.argv[1] not in COMANDOS
    ):
        sair("Use: " + " | ".join(COMANDOS))

    try:

        COMANDOS[sys.argv[1]]()

    except subprocess.CalledProcessError:
        sair("Falha na execução de um programa do MySQL.")

    except pymysql.MySQLError as erro:

        codigo = erro.args[0] if erro.args else None

        sair(f"Erro na operação do MySQL. Código: {codigo}.")

    except (OSError, ValueError) as erro:
        sair(f"Erro na preparação do ambiente: {erro}")


if __name__ == "__main__":
    main()