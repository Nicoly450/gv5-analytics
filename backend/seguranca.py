import hashlib
import hmac
import secrets
import threading


# Configuração do algoritmo de hash

N = 2 ** 16
R = 8
P = 2
MAXMEM = 128 * 1024 * 1024

# Cada cálculo ocupa cerca de 64 MB: o limite evita o
# esgotamento da memória em acessos simultâneos
CALCULOS = threading.BoundedSemaphore(2)


# Regras de credenciais

SENHA_MINIMA = 15
SENHA_MAXIMA = 128


def validar_email(email: str) -> str:

    email = email.strip().lower()

    usuario, _, dominio = email.partition("@")

    if (
        email.count("@") != 1
        or not usuario
        or "." not in dominio.strip(".")
        or dominio.startswith(".")
        or dominio.endswith(".")
        or ".." in dominio
        or len(email) > 254
        or not email.isascii()
        or any(c.isspace() for c in email)
    ):
        raise ValueError("Informe um e-mail válido.")

    return email


def validar_senha(senha: str) -> str:

    if not SENHA_MINIMA <= len(senha) <= SENHA_MAXIMA:
        raise ValueError(
            f"A senha deve ter entre {SENHA_MINIMA} "
            f"e {SENHA_MAXIMA} caracteres."
        )

    if not senha.strip():
        raise ValueError("A senha não pode ter só espaços.")

    return senha


# Gerar hash seguro da senha

def gerar_hash_senha(senha: str) -> str:

    salt = secrets.token_bytes(16)

    with CALCULOS:
        resultado = hashlib.scrypt(
            senha.encode("utf-8"),
            salt=salt,
            n=N,
            r=R,
            p=P,
            maxmem=MAXMEM,
            dklen=32
        )

    return (
        f"scrypt${N}${R}${P}$"
        f"{salt.hex()}${resultado.hex()}"
    )


# Verificar a senha informada

def verificar_senha(
    senha: str,
    senha_hash: str
) -> bool:

    try:
        partes = senha_hash.split("$")

        if len(partes) != 6:
            return False

        algoritmo, n, r, p, salt_hex, hash_hex = partes

        if algoritmo != "scrypt":
            return False

        if (int(n), int(r), int(p)) != (N, R, P):
            return False

        salt = bytes.fromhex(salt_hex)
        hash_original = bytes.fromhex(hash_hex)

        if len(salt) != 16 or len(hash_original) != 32:
            return False

        with CALCULOS:
            resultado = hashlib.scrypt(
                senha.encode("utf-8"),
                salt=salt,
                n=N,
                r=R,
                p=P,
                maxmem=MAXMEM,
                dklen=32
            )

        return hmac.compare_digest(
            resultado,
            hash_original
        )

    except (ValueError, TypeError, AttributeError):
        return False


# Gerar token de sessão

def gerar_token() -> str:

    return secrets.token_urlsafe(32)


# Gerar hash do token para armazenar no banco

def gerar_hash_token(token: str) -> str:

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()