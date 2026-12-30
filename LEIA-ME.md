# GV5 Analytics: guia para avaliação do código-fonte

**Autora:** Nicoly Cardoso Dos Santos Rocha  
**Curso:** Análise e Desenvolvimento de Sistemas, UNINTER  
**Atividade:** Atividade Extensionista II  
**Sistema hospedado:** https://gv5-analytics.up.railway.app  
**Código-fonte:** https://github.com/Nicoly450/gv5-analytics

Prezado(a) professor(a), este repositório contém o código-fonte completo do GV5 Analytics e uma base de dados sintética para testes. Siga as etapas da seção 5 em diante, na ordem, para executar o sistema no seu computador.

## 1. Objetivo do projeto

O GV5 Analytics é um CRM com Business Intelligence, desenvolvido a partir das necessidades levantadas com a GV5 Assessoria. Ele reúne clientes, funil de vendas, campanhas de marketing, financeiro, tarefas e metas em um único sistema, com painéis de indicadores e um Modo TV em 3D.

## 2. Arquitetura

```text
Planilha Excel → ETL (Python e Pandas) → MySQL → API REST (FastAPI) → Interface web (React)
```

- O **ETL** (`etl.py`) lê a planilha, valida tipos e chaves e carrega as tabelas.
- A **modelagem** (`modelagem.py`) cria as chaves primárias e estrangeiras.
- A **API** (`backend/`) aplica as regras de negócio, a autenticação e as permissões por perfil.
- A **interface** (`frontend/`) consome a API e apresenta as telas e os gráficos.

No ambiente local, a interface usa a porta 5173, a API usa a 8000 e o MySQL usa a 3306. Na hospedagem, a interface e a API são publicadas em um único serviço, a partir do `Dockerfile`.

## 3. Tecnologias utilizadas

| Camada | Tecnologias |
|---|---|
| Banco de dados | MySQL 8.0, MySQL Workbench |
| ETL | Python 3.12, Pandas, OpenPyXL |
| Backend | FastAPI, SQLAlchemy, PyMySQL, Pydantic, Uvicorn |
| Frontend | React, TypeScript, Vite, Recharts, Three.js |
| Testes | Pytest, HTTPX |

## 4. Estrutura das pastas

| Caminho | Conteúdo |
|---|---|
| `backend/` | API, autenticação e regras de negócio |
| `backend/routers/` | Rotas de cada módulo |
| `frontend/` | Interface web |
| `banco/` | Scripts SQL e base de demonstração |
| `etl.py` e `modelagem.py` | Carga dos dados e criação dos relacionamentos |
| `tests/` | Testes automatizados da API |
| `ferramentas/` | Scripts de apoio à execução e aos testes |
| `docs/` | Documentação técnica, cronograma e imagens |
| `gv5_diagrama_eer.pdf` | Diagrama do banco de dados |
| `gv5_modelagem.mwb` | Modelo relacional, para abrir no MySQL Workbench |
| `.env.example` | Exemplo de configuração, sem credenciais reais |

## 5. Requisitos de instalação

| Programa | Versão |
|---|---|
| Windows | 10 ou 11 |
| Python | 3.12 |
| MySQL Server | 8.0, na porta 3306 |
| Node.js | 22.12 ou superior, com npm |

É necessário acesso à internet para instalar as dependências. O MySQL Workbench é opcional.

Para obter o código, use **uma** das opções:

- **ZIP:** na página do repositório, clique em **Code** e em **Download ZIP**. Extraia em uma pasta de caminho curto, como `C:\GV5`.
- **Git:** execute `git clone https://github.com/Nicoly450/gv5-analytics.git`.

Abra o **PowerShell** dentro da pasta do projeto, a que contém este arquivo. Todos os comandos deste guia são executados nessa pasta, salvo indicação contrária.

## 6. Instalação das dependências

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

```powershell
cd frontend
npm ci
cd ..
```

## 7. Configuração do banco de dados

As senhas não acompanham o projeto. Você define as suas nas etapas abaixo.

### 7.1 Criar o usuário e o banco

Abra o cliente do MySQL com a conta administrativa:

```powershell
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
& $mysql -u root -p
```

No cliente, troque a senha do exemplo e execute:

```sql
CREATE USER 'gv5'@'localhost' IDENTIFIED BY 'troque-por-uma-senha-local';
source banco/criar_banco_demonstracao.sql
exit
```

### 7.2 Criar o arquivo de configuração

```powershell
Copy-Item .env.example .env
notepad .env
```

Em `GV5_DB_PASSWORD`, informe a senha definida para o usuário `gv5`. Salve o arquivo e carregue a configuração:

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
. .\ferramentas\carregar_env.ps1
```

A configuração vale somente para a janela atual do PowerShell. Repita esses dois comandos em cada nova janela.

### 7.3 Carregar os dados

```powershell
.\.venv\Scripts\python.exe etl.py
.\.venv\Scripts\python.exe modelagem.py
```

Cada comando pede uma confirmação: digite `gv5_demo`. Em seguida, crie as tabelas de apoio, informando a senha do usuário `gv5`:

```powershell
& $mysql -u gv5 -p gv5_demo -e "source banco/estrutura_apoio.sql"
```

Se esta for uma nova janela, defina `$mysql` novamente, como na etapa 7.1. Ao final, o banco deve ter 28 tabelas.

## 8. Usuários locais de demonstração

A base contém dez usuários fictícios, sem senha. O comando abaixo pede uma senha à sua escolha, com 15 caracteres ou mais, e libera o acesso de todos:

```powershell
.\.venv\Scripts\python.exe ferramentas\criar_usuarios_demonstracao.py
```

| Perfil | E-mail |
|---|---|
| Administrador | cris.arantes@demonstracao.example |
| Gestor | eli.tavares@demonstracao.example |
| SDR | alex.moura@demonstracao.example |
| Closer | dominique.reis@demonstracao.example |
| Gestor de tráfego | noah.teles@demonstracao.example |
| Social media | yuri.bastos@demonstracao.example |
| Designer | kim.fontes@demonstracao.example |
| Gestor de delivery | darci.nobre@demonstracao.example |

Cada perfil vê somente as áreas permitidas. Comece pelo Administrador, que acessa todas.

Esses acessos existem apenas no seu computador e não funcionam no sistema hospedado.

## 9. Inicialização do backend

Na janela em que a configuração foi carregada:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --port 8000
```

- Verificação: http://127.0.0.1:8000/api/health
- Documentação interativa da API: http://127.0.0.1:8000/docs

## 10. Inicialização do frontend

Em outra janela do PowerShell, na pasta do projeto:

```powershell
cd frontend
npm run dev
```

Acesse http://localhost:5173 e entre com um dos usuários da seção 8. Para encerrar cada serviço, pressione `Ctrl+C` na janela correspondente.

Para conferir a compilação de produção e a análise estática, na pasta `frontend`:

```powershell
npm run build
npm run lint
```

**Alternativa:** depois das seções 6 a 8, o arquivo `INICIAR_DEMONSTRACAO.bat` inicia os dois serviços e abre o navegador. Se a configuração não estiver carregada, ele pede a senha do usuário `gv5` do MySQL.

## 11. Execução dos testes automatizados

Os testes gravam registros. Por isso, usam somente um MySQL separado e descartável, na porta 3307, criado pelo próprio projeto. O banco `gv5_demo` é apenas lido, para gerar a cópia.

1. Registre o acesso do usuário `gv5`, para que a base possa ser exportada:

```powershell
.\ferramentas\dev\conectar_banco.bat
```

2. Exporte a base e prepare o ambiente de testes. Defina **duas senhas novas e diferentes**: a administrativa, com 16 caracteres ou mais e somente letras e números, e a do usuário de testes, com 12 ou mais.

```powershell
.\.venv\Scripts\python.exe ferramentas\dev\copia_teste.py exportar
.\.venv\Scripts\python.exe ferramentas\dev\copia_teste.py preparar
```

3. Em uma **nova janela** do PowerShell, na pasta do projeto, informe a senha do usuário de testes e execute a suíte:

```powershell
$env:GV5_TESTE = "1"
$env:GV5_DB_HOST = "127.0.0.1"
$env:GV5_DB_PORT = "3307"
$env:GV5_DB_NAME = "gv5_teste"
$env:GV5_DB_PASSWORD = "senha-do-usuario-de-testes"
.\.venv\Scripts\python.exe -m pytest
```

4. Ao terminar, desligue o MySQL de testes com a senha administrativa:

```powershell
.\.venv\Scripts\python.exe ferramentas\dev\copia_teste.py desligar
```

## 12. Sistema hospedado

https://gv5-analytics.up.railway.app

O serviço é suspenso quando não há uso, e o primeiro acesso pode demorar alguns segundos. Não há cadastro público: o acesso depende de uma conta fornecida pela autora.

## 13. Sobre os dados

- Empresas, contatos, usuários, telefones e e-mails são fictícios. Os CNPJs têm dígitos verificadores inválidos, e os telefones usam o DDD 00.
- Os indicadores são simulados e não representam o desempenho real da empresa participante.
- Os dados vão de 01/01/2026 a 15/12/2026.
- `eventos_visitantes` e `atendimentos_robo`, que a API não consulta, contêm somente registros de dezembro, para reduzir o tempo de carga.
- A planilha original da empresa não é distribuída. O script `banco/gerar_demonstracao.py`, que partia dela, foi incluído somente para consulta.

## 14. Limitações conhecidas

- Como os dados terminam em dezembro de 2026, os indicadores baseados na data atual perdem conteúdo com o passar do tempo. A partir de fevereiro de 2027, a previsão de faturamento informa dados insuficientes, e o Modo TV fica sem metas do mês anterior.
- Os scripts de apoio aos testes foram preparados para Windows.
- As demais limitações estão na seção 17 de `docs/DOCUMENTACAO.md`.

## 15. Problemas comuns

| Mensagem | Solução |
|---|---|
| Usuário ou senha do MySQL incorretos | Confira `GV5_DB_PASSWORD` no `.env` e carregue a configuração novamente |
| O banco informado não existe | Execute a etapa 7.1 |
| A tabela já possui dados | A carga já foi feita; siga para a próxima etapa |
| Execução de scripts desabilitada | Execute `Set-ExecutionPolicy -Scope Process Bypass -Force` na mesma janela |
| `npm ci` informa uma vulnerabilidade moderada | O aviso é de uma ferramenta de desenvolvimento e não impede a execução |
| Porta 5173 ou 8000 em uso | Feche o programa que usa a porta e tente novamente |
