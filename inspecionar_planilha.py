"""
Análise exploratória inicial da planilha Excel.

Responsabilidades:
- Identificação das abas disponíveis.
- Contagem de colunas por aba.
- Identificação dos tipos de dados por amostragem.

Execução:
    python inspecionar_planilha.py
"""

import os
from pathlib import Path

import pandas as pd


# Configuração da planilha de origem
PLANILHA = Path(
    os.getenv("GV5_PLANILHA", "banco_de_dados.xlsx")
)


def inspecionar_planilha():
    """Analisa a estrutura das abas da planilha."""

    if not PLANILHA.is_file():
        raise FileNotFoundError(
            f"Planilha não encontrada: {PLANILHA}"
        )

    with pd.ExcelFile(PLANILHA) as excel:

        print(f"Planilha: {PLANILHA.name}")
        print(f"Total de abas: {len(excel.sheet_names)}")

        for aba in excel.sheet_names:

            # Amostragem das cinco primeiras linhas
            dados = pd.read_excel(
                excel,
                sheet_name=aba,
                nrows=5
            )

            print(f"\nAba: {aba}")
            print(f"Total de colunas: {len(dados.columns)}")

            print("Tipos de dados:")
            print(dados.dtypes)


if __name__ == "__main__":
    inspecionar_planilha()