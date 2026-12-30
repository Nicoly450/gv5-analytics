<div align="center">

# GV5 Analytics

**CRM e Business Intelligence para gestão comercial, financeira e de marketing**

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-150458?logo=pandas&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-91_testes-0A9EDC?logo=pytest&logoColor=white)

[Sistema publicado](https://gv5-analytics.up.railway.app) · [Guia para avaliação](LEIA-ME.md) · [Documentação técnica](docs/DOCUMENTACAO.md) · [Cronograma](docs/CRONOGRAMA.md)

![Modo TV do GV5 Analytics com gráficos 3D de faturamento, funil, campanhas, metas e produtividade](docs/imagens/modo-tv.gif)

*Modo TV: sete painéis em 3D para acompanhamento em tela cheia. Animação com dados fictícios.*

</div>

> [!NOTE]
> Todos os dados deste repositório são sintéticos ou simulados. Os resultados exibidos não representam o desempenho da empresa participante. O sistema publicado exige uma conta fornecida pela autora.

## Sobre o projeto

O GV5 Analytics reúne em uma única aplicação web o relacionamento com clientes, o funil de vendas, as campanhas, o financeiro, as tarefas e as metas de uma assessoria de marketing. Os dados saem de uma planilha, passam por um processo de ETL, são organizados em um banco relacional e chegam à equipe em painéis de indicadores.

O projeto foi desenvolvido na Atividade Extensionista II do curso de Análise e Desenvolvimento de Sistemas da UNINTER, a partir do levantamento de necessidades com a GV5 Assessoria.

**Problema.** As informações comerciais, financeiras e de marketing não estavam integradas, o que dificultava acompanhar metas e visualizar resultados.

**Objetivos da solução**

- Integrar as informações em um banco de dados relacional.
- Acompanhar o cliente da oportunidade ao contrato e ao pagamento.
- Calcular indicadores com regras documentadas e testadas.
- Mostrar a cada perfil somente as áreas de que ele precisa.

### Competências demonstradas

| Área | No projeto |
|---|---|
| Análise de dados e BI | Definição de indicadores, painéis interativos, metas e previsão por média móvel |
| Engenharia de dados | ETL com validação de tipos, chaves e integridade referencial |
| Banco de dados | Modelagem relacional, SQL, transações e controle de concorrência |
| Backend | API REST, autenticação, permissões por perfil e auditoria |
| Frontend | Interface tipada em React, layout adaptável e visualização 3D |
| Qualidade | Testes automatizados, documentação e rastreabilidade de requisitos |

## Demonstração

| Visão geral | Funil de vendas |
|---|---|
| ![Visão geral com faturamento mensal, alertas e indicadores](docs/imagens/visao-geral.webp) | ![Quadro Kanban com as etapas do funil de vendas](docs/imagens/funil.webp) |
| **Campanhas** | **Financeiro** |
| ![Painel de campanhas com investimento, retorno e comparação entre plataformas](docs/imagens/campanhas.webp) | ![Painel financeiro com receitas, despesas e fluxo de caixa](docs/imagens/financeiro.webp) |
| **Estratégia** | **Modo TV** |
| ![Metas do mês com valor realizado e percentual de atingimento](docs/imagens/estrategia.webp) | ![Modo TV com a visão executiva em 3D](docs/imagens/modo-tv.webp) |

*Telas capturadas em ambiente local, com a base sintética deste repositório.*

## Principais funcionalidades

| Módulo | O que oferece |
|---|---|
| **Visão geral** | Indicadores consolidados, evolução do faturamento e alertas que abrem a lista já filtrada |
| **Clientes (CRM)** | Cadastro, busca, ficha individual, contratos e histórico de relacionamento |
| **Funil de vendas** | Quadro Kanban; o fechamento da venda cria o cliente e o contrato |
| **Campanhas** | Investimento, conversões e retorno por plataforma, campanha e conteúdo |
| **Financeiro** | Receitas, despesas, mensalidades, fluxo de caixa e inadimplência |
| **Tarefas e reuniões** | Quadro de entregas, prazos, produtividade e agenda |
| **Estratégia** | Metas, oportunidades paradas e previsão de faturamento |
| **Modo TV** | Sete painéis em 3D, com troca automática e tela cheia |
| **Administração** | Usuários, perfis, redefinição de acesso e auditoria |

## Arquitetura

```mermaid
flowchart LR
    A[Planilha Excel] --> B[ETL<br/>Python e Pandas]
    B --> C[(MySQL)]
    C <--> D[API REST<br/>FastAPI e SQLAlchemy]
    D <--> E[Interface web<br/>React e TypeScript]
    E --> F[Painéis e indicadores]
    E --> G[Gestão operacional]
    E --> H[Modo TV em 3D]
```

As regras de negócio e as permissões são aplicadas na API. Na hospedagem, a interface e a API são publicadas em um único serviço, a partir do [Dockerfile](Dockerfile), e o MySQL fica em um serviço separado, sem acesso público.

## Dados

### Modelagem do banco

O modelo tem **23 tabelas de negócio**. Com as 5 tabelas de apoio, usadas para identificadores e autenticação, o banco de demonstração soma **28 tabelas e 39 relacionamentos**. O modelo está disponível em [PDF](gv5_diagrama_eer.pdf) e no formato do [MySQL Workbench](gv5_modelagem.mwb).

### Processo de ETL

1. **Extração:** leitura das abas da planilha e do dicionário de dados.
2. **Transformação:** conversão de números, datas e competências conforme o dicionário.
3. **Validação:** conferência de colunas, valores inválidos, chaves repetidas e referências sem correspondência. Se houver um problema, nada é gravado.
4. **Carga:** gravação em transações, somente em tabelas vazias, com conferência da quantidade de registros.
5. **Modelagem:** criação das chaves primárias e estrangeiras.

### Bases e ambientes

| Base | Registros | Uso |
|---|---:|---|
| Planilha de origem | 464.118 | Desenvolvimento; não é distribuída |
| Base sintética | 67.499 | Incluída neste repositório, para instalação e testes |
| Base da hospedagem | 464.132 na importação | Cópia com nomes fictícios, usada no sistema publicado |

As três têm as mesmas 23 tabelas de negócio. A base sintética é menor porque duas tabelas de eventos, não consultadas pela API, contêm somente registros de dezembro de 2026. Os dados vão de 01/01/2026 a 15/12/2026.

## Business Intelligence

| Área | Indicadores |
|---|---|
| Comercial | Taxa de sucesso, valor em negociação e oportunidades paradas há mais de 7 dias |
| Financeiro | Faturamento, resultado por competência, caixa líquido e inadimplência |
| Marketing | ROAS, CTR, CPC, CPA, CPM e taxa de conversão |
| Produtividade | Taxa de conclusão e tarefas atrasadas por responsável |
| Estratégia | Atingimento de metas e previsão de faturamento |

As fórmulas estão na [seção 10 da documentação](docs/DOCUMENTACAO.md#10-indicadores-de-desempenho).

**Previsão de faturamento.** Usa a média móvel simples dos três últimos meses encerrados. É um método transparente, mas não considera sazonalidade. Se faltar um dos três meses, o sistema informa que não há dados suficientes.

## Segurança e autenticação

- Senhas protegidas com scrypt e salt individual, com mínimo de 15 caracteres.
- Sessões em cookie `HttpOnly` e `SameSite=Strict`; somente o hash do token fica no banco.
- Oito perfis de acesso, verificados na API a cada requisição.
- Limite de tentativas de login por e-mail e por endereço IP.
- Consultas SQL parametrizadas e validação da origem nas operações de escrita.
- Transações e bloqueio de registros em operações concorrentes.
- Auditoria de acessos e de ações administrativas.

## Responsividade e acessibilidade

A interface foi verificada em **25 telas e formulários, em 14 dimensões**, com larguras de 320 a 1.920 pixels, para garantir que valores, textos e botões não apareçam cortados.

A aplicação tem rótulos nos campos, explicações dos indicadores acessíveis por teclado e toque e controle do movimento das cenas 3D. A validação completa de acessibilidade ainda não foi realizada.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Dados | Python, Pandas, OpenPyXL, MySQL e MySQL Workbench |
| Backend | FastAPI, SQLAlchemy, PyMySQL e Pydantic |
| Frontend | React, TypeScript, Vite e CSS |
| Visualização | Recharts, Three.js e React Three Fiber |
| Testes e qualidade | Pytest, HTTPX e ESLint |
| Hospedagem | Docker e Railway |

## Estrutura das pastas

```text
├── backend/            API, autenticação e regras de negócio
│   └── routers/        Rotas de cada módulo
├── banco/              Scripts SQL e base sintética
├── docs/               Documentação técnica, cronograma e imagens
├── ferramentas/        Scripts de inicialização, testes e hospedagem
├── frontend/           Interface web
├── tests/              Testes automatizados da API
├── etl.py              Carga da planilha no MySQL
├── modelagem.py        Criação das chaves e relacionamentos
├── .env.example        Exemplo de configuração, sem credenciais
└── LEIA-ME.md          Guia de instalação e avaliação
```

## Instalação e execução

**Requisitos:** Windows 10 ou 11, Python 3.12, MySQL 8.0 e Node.js 22.12 ou superior.

O **[LEIA-ME.md](LEIA-ME.md)** traz o passo a passo completo, com a criação do banco e dos usuários de demonstração. Em resumo, no PowerShell:

```powershell
git clone https://github.com/Nicoly450/gv5-analytics.git
cd gv5-analytics

# Dependências
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
cd frontend; npm ci; cd ..

# Configuração: defina a senha do MySQL no arquivo .env
Copy-Item .env.example .env
Set-ExecutionPolicy -Scope Process Bypass -Force
. .\ferramentas\carregar_env.ps1

# Dados, depois de criar o usuário e o banco (LEIA-ME, etapa 7.1)
.\.venv\Scripts\python.exe etl.py
.\.venv\Scripts\python.exe modelagem.py
```

Depois de executar `banco/estrutura_apoio.sql` e liberar os usuários, abra o `INICIAR_DEMONSTRACAO.bat` para iniciar o sistema.

## Testes automatizados

A suíte tem **91 testes** da API, que cobrem autenticação, permissões, cadastros, fechamento de vendas, indicadores, operações simultâneas e configuração de hospedagem. Desses, 18 foram criados após a avaliação do usuário.

| Data | Ambiente | Resultado |
|---|---|---|
| 28/12/2026 | Cópia isolada do banco de demonstração, MySQL 8.0 | 91 aprovados |
| 30/12/2026 | Base sintética deste repositório, instalada em uma cópia limpa, MySQL 8.0 | 91 aprovados |

Os testes gravam registros e, por isso, só funcionam em um MySQL descartável, na porta 3307. A suíte recusa os bancos de desenvolvimento e de demonstração. As instruções estão na [seção 11 do LEIA-ME](LEIA-ME.md#11-execução-dos-testes-automatizados).

## Melhorias após a avaliação do usuário

Em 28/12/2026, o representante da empresa participante usou o sistema publicado e enviou cinco sugestões. Quatro foram implementadas, e a autora acrescentou uma sexta melhoria.

| Sugestão | Situação |
|---|---|
| Alertas abrem somente os registros correspondentes | Implementada |
| Valores e botões completos em todas as telas | Implementada |
| Validação do campo de WhatsApp | Implementada |
| Explicação das siglas e dos indicadores | Implementada |
| Títulos fixos nas tabelas longas (autora) | Implementada |
| Cancelamento de clientes | Proposta documentada |

## Limitações conhecidas

- Os dados terminam em 15/12/2026. A partir de fevereiro de 2027, a previsão e as metas do Modo TV ficam sem dados suficientes.
- Novos contratos não geram mensalidades automaticamente.
- Não há operação para cancelar clientes.
- Os testes automatizados cobrem a API; a interface foi verificada separadamente.
- A hospedagem é gratuita e entra em suspensão sem uso, o que atrasa o primeiro acesso.

## Melhorias futuras

- Cancelamento de clientes com preservação do histórico.
- Geração automática de mensalidades.
- Exportação de relatórios.
- Integração com plataformas de anúncios.
- Avaliação de outros métodos de previsão.
- Testes automatizados da interface.

## Autoria

**Nicoly Cardoso Dos Santos Rocha**  
Análise e Desenvolvimento de Sistemas, UNINTER · [GitHub](https://github.com/Nicoly450)

Projeto acadêmico desenvolvido em dezembro de 2026. O nome e a identidade visual da GV5 pertencem à empresa participante. O repositório não concede licença de uso do código.
