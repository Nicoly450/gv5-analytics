# Documentação Técnica — GV5 Analytics

| Informação | Descrição |
|---|---|
| Projeto | GV5 Analytics |
| Versão da documentação | 1.34 |
| Versão da API | 1.0.0 |
| Autora | Nicoly Cardoso |
| Instituição | Centro Universitário Internacional UNINTER |
| Curso | Análise e Desenvolvimento de Sistemas |
| Projeto acadêmico | Atividade Extensionista II |
| Empresa participante | GV5 Assessoria |
| Última revisão | 30/12/2026 |
| Situação | Publicado para demonstração |

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Objetivos e escopo](#2-objetivos-e-escopo)
3. [Requisitos funcionais](#3-requisitos-funcionais)
4. [Requisitos não funcionais](#4-requisitos-não-funcionais)
5. [Regras de negócio](#5-regras-de-negócio)
6. [Arquitetura do sistema](#6-arquitetura-do-sistema)
7. [Banco de dados](#7-banco-de-dados)
8. [Processo de ETL](#8-processo-de-etl)
9. [Módulos do sistema](#9-módulos-do-sistema)
10. [Indicadores de desempenho](#10-indicadores-de-desempenho)
11. [Autenticação e segurança](#11-autenticação-e-segurança)
12. [Documentação da API](#12-documentação-da-api)
13. [Instalação e execução](#13-instalação-e-execução)
14. [Testes e validações](#14-testes-e-validações)
15. [Matriz de rastreabilidade](#15-matriz-de-rastreabilidade)
16. [Privacidade e proteção de dados](#16-privacidade-e-proteção-de-dados)
17. [Limitações e melhorias futuras](#17-limitações-e-melhorias-futuras)
18. [Histórico de versões](#18-histórico-de-versões)
19. [Glossário](#19-glossário)
20. [Referências](#20-referências)

---

## 1. Visão geral

O GV5 Analytics é uma aplicação web desenvolvida para integrar
processos de gestão empresarial, relacionamento com clientes e
análise de dados em uma única plataforma.

O projeto foi desenvolvido no contexto da Atividade Extensionista II
do curso de Análise e Desenvolvimento de Sistemas, considerando as
necessidades apresentadas pela GV5 Assessoria, empresa que atua
no segmento de marketing e gestão de resultados para estabelecimentos
do setor alimentício.

A aplicação reúne funcionalidades de Customer Relationship Management
(CRM), Business Intelligence (BI), gestão financeira, acompanhamento
de campanhas, organização de tarefas e planejamento estratégico.

O sistema utiliza uma arquitetura composta por uma interface web,
uma API REST e um banco de dados relacional.

### 1.1 Finalidade do documento

Esta documentação apresenta a estrutura técnica da aplicação,
seus requisitos, regras de negócio, tecnologias utilizadas,
procedimentos de instalação e estratégias de validação.

### 1.2 Contexto do projeto

Durante o levantamento de necessidades, foram identificadas
oportunidades de melhoria relacionadas à integração das informações,
ao acompanhamento de metas e à visualização dos resultados
comerciais, financeiros e de marketing.

A empresa participante informou que as ferramentas utilizadas
atendem às atividades atuais, demonstrando interesse em novas
possibilidades de análise e integração.

A solução foi desenvolvida considerando esse cenário, permitindo
explorar diferentes indicadores e processos por meio de uma
aplicação centralizada.

### 1.3 Público-alvo

O sistema contempla profissionais envolvidos nas seguintes áreas:

- Gestão administrativa;
- Gestão comercial;
- Atendimento e relacionamento com clientes;
- Marketing digital;
- Gestão financeira;
- Gestão de projetos e entregas;
- Planejamento estratégico.

### 1.4 Partes interessadas

| Participante | Responsabilidade |
|---|---|
| Empresa participante | Apresentação das necessidades e avaliação da solução |
| Gestores | Acompanhamento dos resultados e indicadores |
| Equipe comercial | Gestão de oportunidades e relacionamento com clientes |
| Equipe de marketing | Análise de campanhas e desempenho dos anúncios |
| Equipe operacional | Organização e acompanhamento das entregas |
| Administrador | Gestão de usuários e permissões |
| Desenvolvedora | Planejamento, desenvolvimento, integração e validação |

---

## 2. Objetivos e escopo

### 2.1 Objetivo geral

Desenvolver uma aplicação web integrada para apoiar a gestão
empresarial e a tomada de decisões por meio da centralização,
organização e análise de informações.

### 2.2 Objetivos específicos

- Centralizar informações comerciais, financeiras e operacionais;
- Facilitar o acompanhamento de clientes e oportunidades;
- Disponibilizar indicadores de desempenho;
- Permitir o acompanhamento de receitas e despesas;
- Analisar os resultados das campanhas de marketing;
- Identificar oportunidades comerciais sem movimentação;
- Acompanhar metas individuais e empresariais;
- Organizar tarefas e reuniões;
- Disponibilizar previsões de faturamento;
- Implementar controle de acesso por perfil;
- Apresentar indicadores em televisores e painéis corporativos.

### 2.3 Escopo implementado

- Autenticação de usuários;
- Controle de acesso por perfil;
- Dashboard executivo;
- Gestão de clientes;
- Cadastro de contratos;
- Funil de vendas;
- Cadastro e movimentação de oportunidades;
- Integração entre vendas, clientes e contratos;
- Análise de campanhas de marketing;
- Gestão financeira;
- Controle de tarefas;
- Agenda de reuniões;
- Acompanhamento de metas;
- Diagnóstico comercial;
- Previsão de faturamento;
- Modo TV com visualizações tridimensionais;
- Auditoria de acessos;
- Gestão de usuários;
- Importação e modelagem de dados.

### 2.4 Funcionalidades fora do escopo atual

- Integração direta com plataformas de anúncios;
- Integração bancária;
- Emissão de notas fiscais;
- Processamento de pagamentos externos;
- Integração com serviços de mensagens;
- Aplicativo móvel nativo;
- Hospedagem para uso comercial em produção;
- Geração automática de mensalidades recorrentes;
- Modelos avançados de aprendizado de máquina.

### 2.5 Premissas

- Disponibilidade de uma instância do MySQL;
- Existência de uma base de dados compatível;
- Utilização de navegador atualizado;
- Configuração das dependências do backend e do frontend;
- Existência de usuários autorizados para acesso ao sistema.

### 2.6 Restrições

A aplicação foi desenvolvida em ambiente local e está publicada
para demonstração em https://gv5-analytics.up.railway.app
(seção 13.11).

A atualização dos indicadores depende dos dados disponíveis
no banco e das operações registradas no sistema.

A base de demonstração contém dados referentes ao período
de 01/01/2026 a 15/12/2026.

---

## 3. Requisitos funcionais

Os requisitos funcionais descrevem as operações disponibilizadas
pelo sistema.

### 3.1 Legenda

| Identificador | Significado |
|---|---|
| RF | Requisito funcional |
| RNF | Requisito não funcional |
| RN | Regra de negócio |
| CT | Caso de teste |

### 3.2 Requisitos implementados

| ID | Requisito | Prioridade | Situação |
|---|---|---|---|
| RF-01 | Realizar autenticação por e-mail e senha | Alta | Implementado |
| RF-02 | Consultar e encerrar sessões | Alta | Implementado |
| RF-03 | Controlar o acesso conforme o perfil | Alta | Implementado |
| RF-04 | Consultar registros de auditoria | Alta | Implementado |
| RF-05 | Criar administrador inicial | Alta | Implementado |
| RF-06 | Exibir indicadores gerais | Alta | Implementado |
| RF-07 | Consultar e filtrar clientes | Alta | Implementado |
| RF-08 | Cadastrar clientes e contratos | Alta | Implementado |
| RF-09 | Editar informações cadastrais | Alta | Implementado |
| RF-10 | Consultar a ficha individual do cliente | Alta | Implementado |
| RF-11 | Exibir o funil de vendas | Alta | Implementado |
| RF-12 | Cadastrar oportunidades comerciais | Alta | Implementado |
| RF-13 | Movimentar e encerrar oportunidades | Alta | Implementado |
| RF-14 | Consultar indicadores de marketing | Alta | Implementado |
| RF-15 | Consultar detalhes das campanhas | Alta | Implementado |
| RF-16 | Exibir o painel financeiro por período | Alta | Implementado |
| RF-17 | Cadastrar despesas | Alta | Implementado |
| RF-18 | Registrar recebimentos | Alta | Implementado |
| RF-19 | Registrar pagamentos | Alta | Implementado |
| RF-20 | Consultar tarefas e aplicar filtros | Alta | Implementado |
| RF-21 | Cadastrar tarefas | Alta | Implementado |
| RF-22 | Movimentar tarefas entre etapas | Alta | Implementado |
| RF-23 | Consultar produtividade por responsável | Média | Implementado |
| RF-24 | Consultar e agendar reuniões | Alta | Implementado |
| RF-25 | Acompanhar metas e resultados | Alta | Parcial |
| RF-26 | Identificar gargalos comerciais | Média | Implementado |
| RF-27 | Projetar o faturamento mensal | Média | Implementado |
| RF-28 | Exibir indicadores no Modo TV | Alta | Implementado |
| RF-29 | Importar dados de planilhas | Alta | Implementado |
| RF-30 | Configurar chaves primárias e estrangeiras | Alta | Implementado |
| RF-31 | Gerenciar usuários e credenciais | Alta | Implementado |
| RF-32 | Identificar automaticamente contas vencidas | Alta | Implementado |
| RF-33 | Registrar movimentações e alterações | Alta | Parcial |
| RF-34 | Disponibilizar visão executiva e análises comparativas | Alta | Parcial |
| RF-35 | Disponibilizar tela de login com elementos 3D | Média | Implementado |
| RF-36 | Disponibilizar menu lateral recolhível | Média | Implementado |
| RF-37 | Disponibilizar ambientes tridimensionais no Modo TV | Alta | Implementado |
| RF-39 | Integrar o fechamento da venda ao cadastro do cliente e contrato | Alta | Implementado |
| RF-40 | Registrar a situação e o resultado das reuniões | Alta | Implementado |
| RF-53 | Abrir a tela de destino já filtrada a partir dos alertas da visão geral | Alta | Implementado |
| RF-54 | Validar e padronizar o WhatsApp dos clientes | Média | Implementado |
| RF-55 | Explicar os indicadores técnicos na própria tela | Média | Implementado |
| RF-56 | Manter títulos e identificação visíveis em tabelas extensas | Média | Implementado |

A classificação "Implementado" indica a existência da funcionalidade
no código-fonte. A cobertura dos testes é apresentada na seção 14.

### 3.3 Requisitos previstos para versões futuras

| ID | Requisito | Prioridade |
|---|---|---|
| RF-38 | Gerar análises automáticas com apresentação dos indicadores utilizados | Alta |
| RF-41 | Calcular o ritmo necessário para cumprimento das metas | Alta |
| RF-42 | Exportar relatórios em Excel, CSV e PDF | Média |
| RF-43 | Analisar atendimentos automatizados e eventos de visitantes | Média |
| RF-44 | Disponibilizar central de notificações | Média |
| RF-45 | Implementar busca global | Baixa |
| RF-46 | Disponibilizar histórico e indicadores de risco por cliente | Média |
| RF-47 | Ampliar as funcionalidades de gestão cadastral dos clientes | Média |
| RF-48 | Permitir edição de oportunidades e registro de próximas ações | Média |
| RF-49 | Gerar mensalidades automaticamente a partir dos contratos | Média |
| RF-50 | Ampliar a gestão de tarefas com calendário e comentários | Média |
| RF-51 | Disponibilizar recuperação de senha pelo usuário | Baixa |
| RF-52 | Relacionar os resultados de marketing aos indicadores do delivery | Média |
| RF-57 | Cancelar clientes preservando o histórico (proposta na seção 9.2) | Média |

### 3.4 Melhorias solicitadas após o uso da aplicação

Em 28/12/2026, o representante da empresa participante utilizou a
aplicação publicada e enviou um retorno com cinco pontos de
melhoria. A autora acrescentou um sexto ponto, identificado
separadamente.

| Nº | Origem | Solicitação | Requisito | Situação |
|---|---|---|---|---|
| 1 | Representante da empresa | Aviso de tarefas atrasadas deve abrir somente as tarefas atrasadas | RF-53 | Implementado |
| 2 | Representante da empresa | Possibilidade de cancelar ou inativar clientes | RF-57 | Melhoria futura, por decisão da autora; proposta registrada na seção 9.2 |
| 3 | Representante da empresa | Valores e botões cortados em algumas telas | RNF-16 | Implementado |
| 4 | Representante da empresa | Campo de WhatsApp aceitava letras | RF-54 | Implementado |
| 5 | Representante da empresa | Explicação das siglas e dos indicadores | RF-55 | Implementado |
| 6 | Autora | Títulos das colunas visíveis durante a rolagem | RF-56 | Implementado |

O representante destacou como pontos positivos a interface, a
facilidade para cadastrar clientes e criar tarefas, os avisos da
visão geral, o Modo TV e a integração entre os módulos.

---

## 4. Requisitos não funcionais

Os requisitos não funcionais estabelecem critérios relacionados
à qualidade, segurança, desempenho e manutenção da aplicação.

| ID | Categoria | Requisito | Situação |
|---|---|---|---|
| RNF-01 | Desempenho | Responder às principais consultas em até dois segundos, considerando o percentil 95 | Validação parcial em ambiente local |
| RNF-02 | Segurança | Armazenar senhas utilizando hash e salt | Implementado |
| RNF-03 | Segurança | Proteger as sessões dos usuários | Implementado; cookie seguro validado com HTTPS em ambiente local |
| RNF-04 | Segurança | Limitar tentativas de autenticação | Implementado |
| RNF-05 | Segurança | Validar a origem das requisições de escrita | Implementado |
| RNF-06 | Segurança | Utilizar consultas parametrizadas | Implementado |
| RNF-07 | Confiabilidade | Executar operações relacionadas em transações | Implementado |
| RNF-08 | Confiabilidade | Verificar a disponibilidade das conexões reutilizadas | Implementado |
| RNF-09 | Usabilidade | Utilizar português, datas e moedas brasileiras | Implementado |
| RNF-10 | Acessibilidade | Disponibilizar rótulos, mensagens e alternativas de interação | Parcial |
| RNF-11 | Manutenibilidade | Manter verificações de tipos e qualidade do código | Parcial |
| RNF-12 | Manutenibilidade | Disponibilizar testes automatizados | Parcial |
| RNF-13 | Portabilidade | Permitir instalação reproduzível | Parcial |
| RNF-14 | Usabilidade | Manter identidade visual consistente | Implementado |
| RNF-15 | Confiabilidade | Documentar e validar indicadores | Parcial |
| RNF-16 | Usabilidade | Apresentar valores e botões completos em diferentes resoluções e níveis de zoom | Implementado para larguras de 320 a 1.920 pixels |

### 4.1 Usabilidade

A interface foi desenvolvida com foco na organização das informações
e na navegação entre os módulos.

Foram utilizados os seguintes recursos:

- Menu lateral recolhível;
- Identificação visual dos módulos;
- Formulários com validação;
- Mensagens de sucesso e erro;
- Indicadores com destaque visual;
- Filtros de consulta;
- Gráficos e tabelas;
- Layout adaptável a diferentes dimensões de tela;
- Formatação monetária brasileira;
- Explicação dos indicadores técnicos;
- Títulos de colunas fixos nas tabelas.

Os valores em destaque reduzem o tamanho da letra até caberem
inteiros no cartão. As abas ocupam mais de uma linha quando falta
espaço, e a coluna de ações permanece visível nas tabelas do
Financeiro e de Usuários. Em telas de celular, os botões dessa
coluna apresentam somente o ícone.

Nas tabelas, a rolagem ocorre na própria área, com os títulos das
colunas e a primeira coluna fixos. O título do módulo e as ações
principais acompanham a rolagem da página em telas com mais de
700 pixels de largura e pelo menos 480 de altura.

### 4.2 Acessibilidade

A aplicação contempla recursos básicos de acessibilidade,
incluindo rótulos de campos, mensagens de estado e alternativas
para movimentação de registros.

As explicações dos indicadores podem ser abertas com o mouse, o
clique, o teclado ou o toque, e fechadas com a tecla Esc.

A validação completa de acessibilidade permanece prevista para
uma etapa posterior.

---

## 5. Regras de negócio

### 5.1 Autenticação e usuários

| ID | Regra |
|---|---|
| RN-01 | As senhas devem possuir entre 15 e 128 caracteres e não podem conter somente espaços. |
| RN-02 | A sessão possui duração de oito horas e perde a validade quando o usuário é desativado. |
| RN-03 | As tentativas de login são controladas em intervalos de 15 minutos. O login bem-sucedido reinicia a contagem individual do e-mail. |
| RN-04 | Falhas de autenticação utilizam mensagens genéricas. |
| RN-05 | Administrador e Gestor possuem acesso aos módulos gerenciais. Auditoria e gestão de usuários são exclusivas do Administrador. |
| RN-27 | O administrador não pode desativar ou rebaixar a própria conta. Deve permanecer pelo menos um administrador ativo com acesso. |

### 5.2 Clientes e contratos

| ID | Regra |
|---|---|
| RN-06 | O CNPJ é opcional. Quando informado, deve possuir 14 dígitos e ser exclusivo. |
| RN-07 | Gestores e responsáveis devem ser usuários ativos. |
| RN-08 | Uma empresa pode possuir apenas um cadastro de cliente. Novos clientes são cadastrados como ativos. |
| RN-30 | Todo novo cliente deve possuir contrato ativo, conforme os valores definidos pelo plano escolhido. |
| RN-32 | O WhatsApp é opcional. Quando informado, deve possuir DDD e número de celular (9 dígitos, iniciado por 9) ou fixo (8 dígitos). É gravado como 55 + DDD + número. |

A validação atual do CNPJ considera quantidade de dígitos e
duplicidade. A verificação dos dígitos de controle permanece
fora do escopo atual.

A RN-32 é verificada na tela e na API. Parênteses, espaços, traços,
pontos e o código do país são aceitos na digitação ou ao colar. O
DDD 00 é aceito por ser o dos telefones fictícios da demonstração.
Um valor antigo fora do padrão é mantido enquanto não for alterado,
para não impedir a edição dos demais campos. A verificação não
confirma se o DDD ou a linha existem.

### 5.3 Gestão comercial

| ID | Regra |
|---|---|
| RN-09 | Toda oportunidade é cadastrada na primeira etapa aberta do funil. As movimentações geram histórico. |
| RN-10 | Oportunidades encerradas como ganhas ou perdidas não podem ser movimentadas novamente. |
| RN-11 | A perda de uma oportunidade exige justificativa. Ganhos e perdas registram a data de fechamento. |
| RN-21 | A taxa de sucesso considera os negócios ganhos em relação ao total de negócios encerrados. |
| RN-23 | Oportunidades abertas sem atualização há mais de sete dias são consideradas estagnadas. |
| RN-31 | O fechamento de uma oportunidade deve integrar cliente e contrato na mesma transação, evitando duplicidades. |

#### Fechamento de oportunidades

O processo de fechamento considera três situações.

| Situação da empresa | Comportamento |
|---|---|
| Empresa sem cadastro de cliente | Criação do cliente e do contrato |
| Empresa com cliente ativo | Registro do ganho sem duplicação de contrato |
| Empresa com cliente cancelado | Operação bloqueada até definição da regra de reativação |

O fechamento de uma oportunidade exige o preenchimento dos dados
necessários para formalização do contrato quando aplicável.

### 5.4 Gestão financeira

| ID | Regra |
|---|---|
| RN-12 | Pagamentos e recebimentos são registrados integralmente e uma única vez. |
| RN-13 | A data de pagamento não pode ser futura. |
| RN-14 | Despesas devem possuir valor positivo. Contas pendentes com vencimento ultrapassado são consideradas atrasadas. |
| RN-15 | A inadimplência corresponde ao valor atrasado dividido pelo faturamento do período, multiplicado por 100. |
| RN-16 | O resultado financeiro utiliza o regime de competência. O caixa líquido utiliza as datas efetivas de pagamento. |
| RN-26 | O faturamento da assessoria e a receita gerada pelos anúncios dos clientes são analisados separadamente. |

### 5.5 Tarefas e reuniões

| ID | Regra |
|---|---|
| RN-17 | Tarefas com data de conclusão são consideradas concluídas. Tarefas sem conclusão e com prazo vencido são consideradas atrasadas. |
| RN-18 | Novas tarefas e reuniões devem estar vinculadas a clientes ativos. |
| RN-19 | Reuniões devem ser agendadas para uma data futura. |
| RN-29 | Uma reunião pode ser registrada uma única vez. A realização ou o não comparecimento exigem que o horário previsto tenha sido atingido. O resultado é permitido apenas para reuniões realizadas. |

### 5.6 Marketing

| ID | Regra |
|---|---|
| RN-20 | As métricas de marketing são calculadas com base nos valores consolidados de investimento, impressões, cliques, conversões e receita. |
| RN-28 | Campanhas ativas ou agendadas com data final ultrapassada são consideradas encerradas. Campanhas agendadas cuja data inicial foi atingida são consideradas ativas. |

Campanhas pausadas ou encerradas mantêm sua situação registrada.

### 5.7 Inteligência estratégica

| ID | Regra |
|---|---|
| RN-22 | Os resultados das metas são calculados conforme período, responsável e indicador disponível. |
| RN-24 | A previsão de faturamento exige registros das três competências imediatamente anteriores ao mês projetado. |

As metas de faturamento utilizam mensalidades por competência.

As metas de vendas consideram negócios ganhos, enquanto as metas
de novos clientes utilizam a data de início do relacionamento.

O cálculo do realizado das metas de conversão depende da definição
do critério comercial aplicável.

---

## 6. Arquitetura do sistema

### 6.1 Visão arquitetural

A aplicação utiliza uma arquitetura cliente-servidor organizada
em três camadas principais.

| Camada | Responsabilidade |
|---|---|
| Apresentação | Interface, formulários, gráficos e interação com o usuário |
| Aplicação | Regras de negócio, autenticação, validação e processamento |
| Persistência | Armazenamento, relacionamentos e consultas aos dados |

### 6.2 Diagrama de arquitetura

```mermaid
flowchart TD
    A[Usuário] --> B[Interface Web]
    B --> C[React e TypeScript]
    C --> D[API REST - FastAPI]
    D --> E[Regras de negócio]
    D --> F[Autenticação e permissões]
    E --> G[SQLAlchemy]
    F --> G
    G --> H[(MySQL)]
    I[Planilha Excel] --> J[ETL - Python e Pandas]
    J --> H
```

### 6.3 Tecnologias utilizadas

#### Backend

| Tecnologia | Finalidade |
|---|---|
| Python | Desenvolvimento da aplicação e processamento de dados |
| FastAPI | Construção da API REST |
| SQLAlchemy | Conexão, consultas e transações com o banco |
| PyMySQL | Comunicação com o MySQL |
| Pydantic | Validação dos dados recebidos |
| Uvicorn | Execução da API |

#### Frontend

| Tecnologia | Finalidade |
|---|---|
| React | Construção da interface |
| TypeScript | Tipagem e organização do código |
| Vite | Ambiente de desenvolvimento e build |
| CSS | Estilização e responsividade |
| Recharts | Visualização de indicadores |
| Lucide React | Ícones |
| Three.js | Renderização tridimensional |
| React Three Fiber | Integração das cenas 3D com React |

#### Dados e infraestrutura

| Tecnologia | Finalidade |
|---|---|
| MySQL | Banco de dados relacional |
| MySQL Workbench | Modelagem e administração do banco |
| Pandas | Transformação e análise de dados |
| OpenPyXL | Manipulação de planilhas Excel |
| Pytest | Testes automatizados |
| HTTPX | Testes de requisições HTTP |
| Git | Controle de versão |
| GitHub | Armazenamento remoto do código-fonte |
| Visual Studio Code | Desenvolvimento |

### 6.4 Estrutura de diretórios

```text
GV5_ANALYTICS/
├── backend/
│   ├── routers/
│   │   ├── auth.py
│   │   ├── clientes.py
│   │   ├── comercial.py
│   │   ├── dashboard.py
│   │   ├── estrategia.py
│   │   ├── financeiro.py
│   │   ├── marketing.py
│   │   ├── tarefas.py
│   │   └── usuarios.py
│   ├── criar_admin.py
│   ├── database.py
│   ├── main.py
│   ├── nuvem.py
│   ├── regras.py
│   └── seguranca.py
├── banco/
│   ├── base_demonstracao.xlsx
│   ├── criar_banco_demonstracao.sql
│   ├── estrutura_apoio.sql
│   └── gerar_demonstracao.py
├── docs/
│   ├── imagens/
│   ├── CRONOGRAMA.md
│   └── DOCUMENTACAO.md
├── ferramentas/
│   ├── dev/
│   │   ├── conectar_banco.bat
│   │   └── copia_teste.py
│   ├── banco_nuvem.py
│   ├── carregar_env.ps1
│   ├── criar_usuarios_demonstracao.py
│   ├── iniciar_demonstracao.ps1
│   └── verificar_banco.py
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
├── tests/
│   ├── conftest.py
│   ├── test_acesso.py
│   ├── test_fechamento.py
│   ├── test_feedback.py
│   ├── test_indicadores.py
│   ├── test_nuvem.py
│   ├── test_operacao.py
│   └── test_seguranca.py
├── .dockerignore
├── .env.example
├── .gitattributes
├── .gitignore
├── Dockerfile
├── etl.py
├── gv5_diagrama_eer.pdf
├── gv5_modelagem.mwb
├── INICIAR_DEMONSTRACAO.bat
├── inspecionar_planilha.py
├── LEIA-ME.md
├── modelagem.py
├── pytest.ini
├── README.md
├── requirements.txt
├── requirements-api.txt
├── requirements-dev.txt
└── testar_conexao.py
```

### 6.5 Organização do backend

A API utiliza roteadores independentes para separar as
responsabilidades de cada módulo.

| Arquivo | Responsabilidade |
|---|---|
| main.py | Inicialização da aplicação e registro das rotas |
| database.py | Conexão com o banco e geração de identificadores |
| regras.py | Regras compartilhadas entre módulos |
| seguranca.py | Validação de credenciais, hashes e tokens |
| criar_admin.py | Criação do administrador inicial |
| routers/ | Endpoints e operações dos módulos |

### 6.6 Organização do frontend

| Diretório | Responsabilidade |
|---|---|
| components | Componentes reutilizáveis |
| components/3d | Elementos tridimensionais |
| components/tv | Componentes do Modo TV |
| pages | Páginas dos módulos |
| services | Comunicação com a API |

---

## 7. Banco de dados

### 7.1 Modelo relacional

O sistema utiliza o MySQL como sistema gerenciador de banco
de dados relacional.

A estrutura foi elaborada a partir do dicionário de dados
disponibilizado na planilha de origem.

| Característica | Quantidade registrada |
|---|---:|
| Tabelas da base de origem | 23 |
| Tabelas de apoio | 5 |
| Total de tabelas na demonstração | 28 |
| Relacionamentos na demonstração | 39 |
| Registros na planilha de origem | 464.118 |
| Registros na base sintética do repositório | 67.499 |

Operações realizadas no sistema podem alterar a quantidade de
registros. A planilha de origem não é distribuída.

### 7.2 Principais entidades

| Tabela | Finalidade |
|---|---|
| usuarios | Cadastro e identificação dos usuários |
| empresas | Informações cadastrais das empresas |
| clientes | Relacionamento entre empresas e assessoria |
| contratos | Condições comerciais contratadas |
| planos | Planos e condições de contratação |
| negocios | Oportunidades comerciais |
| negocio_movimentos | Histórico de movimentação das oportunidades |
| colunas | Etapas dos quadros comerciais e operacionais |
| campanhas | Informações das campanhas de marketing |
| anuncios | Anúncios vinculados às campanhas |
| metricas_anuncios | Indicadores de desempenho dos anúncios |
| mensalidades | Receitas e cobranças |
| despesas | Despesas operacionais |
| tarefas | Atividades e entregas |
| tarefa_movimentos | Histórico das movimentações de tarefas |
| servicos | Serviços disponibilizados |
| reunioes | Agenda e resultados das reuniões |
| metas | Objetivos comerciais e operacionais |

### 7.3 Tabelas de apoio

| Tabela | Finalidade |
|---|---|
| controle_ids | Controle dos identificadores das tabelas |
| auth_credenciais | Armazenamento das credenciais de acesso |
| auth_sessoes | Controle das sessões |
| auth_acessos | Histórico de eventos de autenticação e administração |
| auth_limites | Controle das tentativas de autenticação |

### 7.4 Integridade dos dados

O banco utiliza os seguintes mecanismos:

- Chaves primárias;
- Chaves estrangeiras;
- Restrições de unicidade;
- Transações;
- Controle de identificadores;
- Bloqueio de registros em operações críticas;
- Validação de relacionamentos;
- Índices auxiliares.

### 7.5 Ambientes de banco de dados

| Banco | Finalidade |
|---|---|
| gv5_analytics | Base de desenvolvimento com os dados de origem |
| gv5_demo | Base local de demonstração, carregada a partir da planilha do repositório |
| gv5_teste | Cópia descartável para testes automatizados |
| railway | Cópia com nomes fictícios na hospedagem, sem acesso público |

### 7.6 Diagrama entidade-relacionamento

O modelo completo pode ser consultado nos arquivos:

- `gv5_diagrama_eer.pdf`
- `gv5_modelagem.mwb`

---

## 8. Processo de ETL

O processo de ETL foi desenvolvido em Python para realizar a
extração, transformação e carga dos dados da planilha Excel
para o MySQL.

### 8.1 Extração

A leitura é realizada com Pandas e OpenPyXL.

Nesta etapa são identificados:

- Abas disponíveis;
- Estrutura das tabelas;
- Colunas;
- Tipos de dados;
- Chaves primárias;
- Relacionamentos;
- Dicionário de dados.

### 8.2 Transformação

Os dados são convertidos conforme os tipos definidos
no dicionário de dados.

| Tipo de origem | Tipo no MySQL |
|---|---|
| Inteiro | BIGINT |
| Decimal | NUMERIC(20,6) |
| Texto | TEXT |
| Data | DATE |
| Data e hora | DATETIME |
| Competência | VARCHAR(7) |

### 8.3 Carga

Antes da gravação, o processo realiza validações da planilha
e do banco de destino.

As principais verificações contemplam:

- Existência do arquivo;
- Estrutura das tabelas;
- Compatibilidade dos dados;
- Identificação do banco de destino;
- Proteção contra sobrescrita de tabelas preenchidas.

### 8.4 Modelagem relacional

Após a carga inicial, o script de modelagem configura as
chaves primárias e estrangeiras.

Antes da criação das restrições, são verificados registros
duplicados, valores nulos e inconsistências referenciais.

### 8.5 Arquivos utilizados

| Arquivo | Finalidade |
|---|---|
| inspecionar_planilha.py | Análise inicial da estrutura |
| testar_conexao.py | Verificação da conexão com o MySQL |
| etl.py | Extração, transformação e carga |
| modelagem.py | Configuração dos relacionamentos |
| banco/estrutura_apoio.sql | Criação das tabelas auxiliares |
| banco/base_demonstracao.xlsx | Base sintética de demonstração |
| banco/gerar_demonstracao.py | Etapa inicial da preparação dos dados, a partir da planilha de origem |

### 8.6 Fluxo de processamento

```mermaid
flowchart TD
    A[Planilha Excel] --> B[Leitura dos dados]
    B --> C[Validação da estrutura]
    C --> D[Transformação dos tipos]
    D --> E[Verificação do destino]
    E --> F[Carga no MySQL]
    F --> G[Criação das chaves]
    G --> H[Validação dos relacionamentos]
    H --> I[Tabelas de apoio]
    I --> J[Dados disponíveis para a API]
```

---

## 9. Módulos do sistema

### 9.1 Visão geral

O dashboard executivo apresenta os principais indicadores
da operação em uma interface centralizada.

Entre os indicadores disponíveis estão:

- Total de clientes;
- Clientes ativos;
- Campanhas ativas;
- Receita recebida;
- Investimento em anúncios;
- Impressões;
- Cliques;
- Conversões;
- Taxa de cliques;
- Taxa de conversão;
- Evolução mensal do faturamento.

Os alertas do painel "Precisa de atenção" abrem a tela de origem
com o filtro correspondente já selecionado.

| Alerta | Destino |
|---|---|
| Mensalidades atrasadas | Financeiro, contas a receber, situação "Atrasado" |
| Oportunidades paradas | Funil de vendas, situação "Paradas" |
| Tarefas atrasadas | Quadro de tarefas, situação "Atrasadas" |
| Meta de faturamento não atingida | Estratégia, mês da meta avaliada |

Nas três primeiras telas, um aviso informa o filtro aplicado e
oferece a opção "Ver todas". A navegação pelo menu lateral abre a
tela sem filtro. No funil, o filtro de paradas vale para o quadro;
os indicadores do topo continuam considerando todas as
oportunidades selecionadas.

### 9.2 Clientes (CRM)

O módulo de clientes permite consultar e administrar as
informações cadastrais das empresas atendidas.

Funcionalidades:

- Cadastro de clientes;
- Pesquisa e filtros;
- Edição cadastral;
- Associação de gestores;
- Associação de planos e contratos;
- Consulta da ficha individual;
- Consulta de campanhas;
- Consulta de tarefas e reuniões;
- Consulta de informações financeiras conforme perfil.

#### Proposta de cancelamento de clientes

O sistema exibe a situação, a data e o motivo do cancelamento dos
clientes, mas não possui operação para cancelar ou inativar um
cadastro. Por decisão da autora, a funcionalidade permanece como
melhoria futura. A proposta abaixo **não está implementada** e
depende de aprovação das regras de negócio.

| Aspecto | Proposta |
|---|---|
| Operação | Botão "Cancelar cliente" na ficha, com confirmação, data e motivo obrigatórios |
| Perfis | Administrador e Gestor |
| Cadastro | Situação alterada para "cancelado", com data e motivo; nenhum registro excluído |
| Contrato | Contrato ativo encerrado na data do cancelamento |
| Mensalidades | Mantidas, inclusive pendentes e atrasadas, que continuam disponíveis para cobrança |
| Tarefas e reuniões | Cancelamento recusado enquanto houver tarefas abertas ou reuniões agendadas, com a lista do que falta resolver |
| Campanhas | Cancelamento recusado enquanto houver campanhas ativas, agendadas ou pausadas |
| Integridade | Todas as alterações em uma única transação, com registro de quem realizou |
| Reativação | Fora desta proposta; permanece dependente de definição |

A situação dos clientes já cancelados na base de demonstração segue
o mesmo padrão: contrato encerrado na data do cancelamento,
mensalidades preservadas e nenhuma atividade em aberto.

### 9.3 Funil de vendas

O módulo comercial organiza as oportunidades por etapas,
utilizando uma interface baseada em Kanban.

As etapas disponíveis na base de demonstração são:

1. Lead;
2. Contato feito;
3. Reunião agendada;
4. Proposta enviada;
5. Fechado;
6. Perdido.

O módulo permite acompanhar a quantidade de oportunidades,
os valores em negociação e a taxa de sucesso comercial.

O fechamento de uma oportunidade permite registrar os dados
do contrato e integrar a venda ao cadastro de clientes.

```mermaid
flowchart TD
    A[Nova oportunidade] --> B[Lead]
    B --> C[Contato feito]
    C --> D[Reunião agendada]
    D --> E[Proposta enviada]
    E --> F{Resultado}
    F --> G[Negócio ganho]
    F --> H[Negócio perdido]
    G --> I[Verificação do cadastro]
    I --> J[Cliente e contrato quando aplicável]
    H --> K[Registro do motivo da perda]
```

O fluxo representa uma sequência comercial típica. A movimentação
entre etapas abertas pode variar conforme a operação.

### 9.4 Campanhas de marketing

O módulo de marketing disponibiliza análises sobre os resultados
das campanhas e dos anúncios.

Funcionalidades:

- Filtros por período;
- Filtros por cliente;
- Filtros por plataforma;
- Comparação entre plataformas;
- Evolução diária e mensal;
- Ranking de conteúdos;
- Análise individual de campanhas;
- Indicadores de investimento e retorno.

As siglas e os indicadores técnicos possuem um ícone de informação
com o significado e a fórmula utilizada pelo sistema (seção 10). O
mesmo recurso está disponível na visão geral, no funil, no
financeiro, nas tarefas e na estratégia. Os textos ficam reunidos
em `frontend/src/components/dicas.ts` e devem ser revistos quando
uma fórmula for alterada.

### 9.5 Financeiro

O módulo financeiro disponibiliza informações de receitas,
despesas, pagamentos e recebimentos.

Funcionalidades:

- Faturamento por competência;
- Receitas recebidas;
- Contas a receber;
- Contas a pagar;
- Receitas e despesas atrasadas;
- Fluxo de caixa;
- Resultado financeiro;
- Despesas por categoria;
- Registro de despesas;
- Registro de pagamentos e recebimentos;
- Acompanhamento da inadimplência.

O módulo diferencia os valores por competência dos valores
movimentados efetivamente no caixa.

### 9.6 Tarefas e reuniões

O módulo operacional permite organizar as atividades relacionadas
aos clientes e acompanhar a produtividade da equipe.

Funcionalidades:

- Cadastro de tarefas;
- Associação de responsáveis;
- Definição de prioridade;
- Controle de prazos;
- Movimentação entre etapas;
- Histórico de movimentações;
- Indicadores de produtividade;
- Agendamento de reuniões;
- Registro de realização, cancelamento ou não comparecimento.

### 9.7 Inteligência estratégica

O módulo estratégico reúne informações destinadas ao
acompanhamento de objetivos e identificação de oportunidades
de melhoria.

Funcionalidades:

- Metas individuais;
- Metas gerais;
- Percentual de atingimento;
- Valores restantes para cumprimento das metas;
- Diagnóstico do funil comercial;
- Identificação de oportunidades estagnadas;
- Taxa de sucesso comercial;
- Previsão de faturamento.

A previsão utiliza uma média móvel simples de três meses.

### 9.8 Modo TV

O Modo TV apresenta indicadores em uma interface destinada
à exibição contínua em televisores e monitores.

O módulo utiliza recursos gráficos tridimensionais para
apresentação dos resultados.

| Ambiente | Conteúdo |
|---|---|
| Executivo | Indicadores gerais da operação |
| Financeiro | Faturamento, recebimentos e despesas |
| Comercial | Funil e resultados das oportunidades |
| Marketing | Desempenho das campanhas |
| Metas | Acompanhamento dos objetivos |
| Produtividade | Desempenho operacional |
| Destaques | Indicadores selecionados |

Recursos disponíveis:

- Alternância automática entre ambientes;
- Controle do intervalo de exibição;
- Navegação manual;
- Pausa e reprodução;
- Atualização dos indicadores;
- Exibição em tela cheia;
- Controle de movimento;
- Visualizações tridimensionais.

A apresentação pode ser transmitida para uma televisão
por meio dos recursos de transmissão disponíveis no navegador
e no dispositivo utilizado.

### 9.9 Auditoria

O módulo de auditoria permite acompanhar eventos relacionados
à autenticação e à administração de usuários.

O acesso é restrito ao perfil Administrador.

### 9.10 Usuários

O módulo permite administrar as contas de acesso ao sistema.

Funcionalidades:

- Cadastro de usuários;
- Edição de nome e perfil;
- Ativação e desativação;
- Redefinição de credenciais;
- Consulta do último acesso;
- Encerramento de sessões;
- Controle de permissões.

---

## 10. Indicadores de desempenho

### 10.1 Indicadores comerciais

| Indicador | Fórmula ou critério |
|---|---|
| Oportunidades abertas | Quantidade de negócios em etapas abertas |
| Valor em negociação | Soma dos valores mensais propostos em aberto |
| Negócios ganhos | Quantidade de oportunidades ganhas |
| Negócios perdidos | Quantidade de oportunidades perdidas |
| Taxa de sucesso | Ganhos ÷ (Ganhos + Perdidos) × 100 |
| Oportunidades estagnadas | Negócios abertos sem atualização há mais de 7 dias |

### 10.2 Indicadores financeiros

| Indicador | Fórmula ou critério |
|---|---|
| Faturamento | Soma das mensalidades por competência |
| Receita recebida | Soma das mensalidades pagas da competência |
| Contas a receber | Pendentes + Atrasadas |
| Contas a pagar | Despesas pendentes + Despesas atrasadas |
| Resultado por competência | Faturamento − Despesas |
| Entradas de caixa | Recebimentos pela data de pagamento |
| Saídas de caixa | Pagamentos pela data de pagamento |
| Caixa líquido | Entradas − Saídas |
| Ticket médio | Média dos valores das mensalidades |
| Inadimplência | Valor atrasado ÷ Faturamento × 100 |

### 10.3 Indicadores de marketing

| Indicador | Fórmula |
|---|---|
| CTR | (Cliques ÷ Impressões) × 100 |
| CPC | Investimento ÷ Cliques |
| CPA | Investimento ÷ Conversões |
| CPM | (Investimento ÷ Impressões) × 1.000 |
| ROAS | Receita gerada ÷ Investimento |
| Taxa de conversão | (Conversões ÷ Cliques) × 100 |

O ROAS representa o retorno da receita gerada em relação
ao investimento em anúncios.

Por exemplo, um ROAS de 4 significa que cada R$ 1,00 investido
gerou R$ 4,00 em receita atribuída.

O indicador não representa o lucro líquido da operação.

### 10.4 Indicadores de produtividade

| Indicador | Fórmula ou critério |
|---|---|
| Total de tarefas | Quantidade de tarefas atribuídas |
| Concluídas | Tarefas com data de conclusão |
| Abertas | Tarefas sem data de conclusão |
| Atrasadas | Tarefas abertas com prazo ultrapassado |
| Taxa de conclusão | Tarefas concluídas ÷ Total de tarefas × 100 |

### 10.5 Indicadores estratégicos

| Indicador | Fórmula |
|---|---|
| Atingimento da meta | Realizado ÷ Meta × 100 |
| Valor restante | Maior valor entre Meta − Realizado e zero |
| Previsão de faturamento | Média dos três meses anteriores |

Quando não há informações suficientes para calcular um indicador,
o sistema pode retornar valor indisponível, conforme a regra
do respectivo módulo.

### 10.6 Previsão de faturamento

A previsão utiliza o método de média móvel simples.

```text
Previsão = (Mês 1 + Mês 2 + Mês 3) / 3
```

Exemplo ilustrativo:

| Competência | Faturamento |
|---|---:|
| Setembro | R$ 100.000,00 |
| Outubro | R$ 110.000,00 |
| Novembro | R$ 120.000,00 |
| Previsão de dezembro | R$ 110.000,00 |

A projeção é calculada quando existem registros para as três
competências imediatamente anteriores.

O método não considera sazonalidade, inflação ou eventos externos.
Também não identifica automaticamente competências com dados
parcialmente carregados.

---

## 11. Autenticação e segurança

### 11.1 Perfis de acesso

O sistema disponibiliza oito perfis.

| Perfil | Principais permissões |
|---|---|
| Administrador | Acesso completo, auditoria e gestão de usuários |
| Gestor | Acesso aos módulos gerenciais e operacionais |
| SDR | Clientes, comercial e tarefas |
| Closer | Clientes, comercial e tarefas |
| Gestor de tráfego | Marketing e tarefas |
| Social media | Marketing e tarefas |
| Designer | Tarefas |
| Gestor de delivery | Clientes e tarefas |

### 11.2 Matriz de permissões

| Módulo | Administrador | Gestor | SDR | Closer | Tráfego | Social media | Designer | Delivery |
|---|---|---|---|---|---|---|---|---|
| Visão geral | Sim | Sim | — | — | — | — | — | — |
| Clientes | Sim | Sim | Sim | Sim | — | — | — | Sim |
| Comercial | Sim | Sim | Sim | Sim | — | — | — | — |
| Marketing | Sim | Sim | — | — | Sim | Sim | — | — |
| Financeiro | Sim | Sim | — | — | — | — | — | — |
| Tarefas | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Sim |
| Estratégia | Sim | Sim | — | — | — | — | — | — |
| Auditoria | Sim | — | — | — | — | — | — | — |
| Usuários | Sim | — | — | — | — | — | — | — |

A visualização de contratos e mensalidades na ficha do cliente
é restrita aos perfis Administrador e Gestor.

O controle de acesso é aplicado na API e complementado
pela interface.

### 11.3 Proteção de credenciais

As senhas são armazenadas utilizando o algoritmo scrypt,
com geração individual de salt.

| Configuração | Valor |
|---|---|
| Algoritmo | scrypt |
| N | 65536 |
| R | 8 |
| P | 2 |
| Salt | 16 bytes |
| Comprimento mínimo | 15 caracteres |
| Comprimento máximo | 128 caracteres |

As senhas não são armazenadas em texto aberto.

### 11.4 Controle de sessões

- Geração de tokens aleatórios;
- Armazenamento do hash do token;
- Cookie HttpOnly;
- Política SameSite Strict;
- Expiração após oito horas;
- Revogação de sessões;
- Encerramento de sessões após redefinição de senha;
- Encerramento de sessões de usuários desativados.

A configuração de cookies seguros está disponível para utilização
em ambientes com HTTPS e é obrigatória no modo de hospedagem.

### 11.5 Limitação de tentativas

| Critério | Limite |
|---|---:|
| Tentativas por e-mail | 8 |
| Tentativas por endereço IP | 50 |
| Intervalo de controle | 15 minutos |

No modo de hospedagem, o endereço do visitante é obtido do cabeçalho
`X-Real-IP`, definido pelo proxy. Em ambiente local, o cabeçalho é ignorado.

Até dois cálculos de senha são executados ao mesmo tempo. Os demais
aguardam, o que evita o esgotamento da memória.

### 11.6 Integridade das operações

Operações críticas utilizam transações de banco de dados.

O bloqueio de registros com `FOR UPDATE` é utilizado em operações
como movimentações de tarefas, alterações de oportunidades,
pagamentos e recebimentos.

Esses mecanismos reduzem o risco de inconsistências durante
operações simultâneas.

---

## 12. Documentação da API

A API utiliza o padrão REST e realiza a comunicação com a
interface por meio de requisições HTTP e respostas JSON.

### 12.1 Autenticação

| Método | Endpoint | Finalidade |
|---|---|---|
| POST | `/api/auth/login` | Autenticar usuário |
| GET | `/api/auth/me` | Consultar sessão |
| POST | `/api/auth/logout` | Encerrar sessão |
| GET | `/api/auth/acessos` | Consultar auditoria |

### 12.2 Dashboard

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/dashboard/resumo` | Consultar indicadores gerais |
| GET | `/api/dashboard/faturamento-mensal` | Consultar faturamento mensal |

### 12.3 Clientes

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/clientes/` | Listar clientes |
| POST | `/api/clientes/` | Cadastrar cliente |
| GET | `/api/clientes/status` | Consultar clientes por situação |
| GET | `/api/clientes/gestores` | Consultar gestores disponíveis |
| GET | `/api/clientes/{id}` | Consultar ficha individual |
| PUT | `/api/clientes/{id}` | Atualizar cliente |

### 12.4 Comercial

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/comercial/funil` | Consultar funil |
| GET | `/api/comercial/negocios` | Listar oportunidades, com indicação das estagnadas (RN-23) |
| POST | `/api/comercial/negocios` | Cadastrar oportunidade |
| PATCH | `/api/comercial/negocios/{id}/etapa` | Movimentar oportunidade |
| POST | `/api/comercial/negocios/{id}/fechar` | Fechar oportunidade com dados contratuais |
| GET | `/api/comercial/empresas` | Pesquisar empresas |

### 12.5 Marketing

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/marketing/funil` | Consultar funil de conversão |
| GET | `/api/marketing/plataformas` | Comparar plataformas |
| GET | `/api/marketing/conteudos` | Consultar conteúdos |
| GET | `/api/marketing/filtros` | Consultar filtros |
| GET | `/api/marketing/painel` | Consultar painel |
| GET | `/api/marketing/campanhas/{id}` | Consultar campanha |

### 12.6 Financeiro

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/financeiro/painel` | Consultar indicadores |
| POST | `/api/financeiro/despesas` | Cadastrar despesa |
| PATCH | `/api/financeiro/mensalidades/{id}/pagamento` | Registrar recebimento |
| PATCH | `/api/financeiro/despesas/{id}/pagamento` | Registrar pagamento |

### 12.7 Tarefas e reuniões

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/tarefas/` | Listar tarefas |
| POST | `/api/tarefas/` | Cadastrar tarefa |
| PATCH | `/api/tarefas/{id}/etapa` | Movimentar tarefa |
| GET | `/api/tarefas/responsaveis` | Consultar produtividade |
| GET | `/api/tarefas/opcoes` | Consultar opções de cadastro |
| GET | `/api/tarefas/reunioes` | Consultar agenda |
| POST | `/api/tarefas/reunioes` | Agendar reunião |
| PATCH | `/api/tarefas/reunioes/{id}/situacao` | Registrar situação da reunião |

### 12.8 Estratégia

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/estrategia/periodos` | Consultar períodos |
| GET | `/api/estrategia/metas` | Consultar metas |
| GET | `/api/estrategia/gargalos` | Consultar gargalos |
| GET | `/api/estrategia/previsao` | Consultar previsão |

### 12.9 Usuários

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/usuarios/` | Listar usuários |
| POST | `/api/usuarios/` | Cadastrar usuário |
| PUT | `/api/usuarios/{id}` | Atualizar usuário |
| PUT | `/api/usuarios/{id}/acesso` | Definir credenciais |

### 12.10 Monitoramento

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/` | Verificar funcionamento da API |
| GET | `/api/health` | Verificar disponibilidade da API e do banco |

### 12.11 Códigos de resposta

| Código HTTP | Significado |
|---|---|
| 200 | Operação realizada com sucesso |
| 201 | Registro criado |
| 400 | Solicitação inválida |
| 401 | Autenticação necessária |
| 403 | Acesso não autorizado para o perfil |
| 404 | Registro não encontrado |
| 409 | Conflito de dados |
| 422 | Erro de validação |
| 429 | Limite de requisições atingido |
| 500 | Erro interno |
| 503 | Serviço indisponível |

### 12.12 Documentação interativa

Com a API em execução, a documentação interativa pode ser
consultada pelo Swagger UI.

```text
http://localhost:8000/docs
```

---

## 13. Instalação e execução

### 13.1 Pré-requisitos

- Python 3.12;
- MySQL 8;
- MySQL Workbench;
- Node.js compatível com a versão do Vite;
- npm;
- Git.

Os comandos apresentados consideram o ambiente Windows
com PowerShell.

### 13.2 Clonagem do repositório

```powershell
git clone https://github.com/Nicoly450/gv5-analytics.git
cd gv5-analytics
```

O [LEIA-ME](../LEIA-ME.md) reúne o passo a passo completo para avaliação,
incluindo a obtenção do código em ZIP.

### 13.3 Ambiente virtual

```powershell
python -m venv .venv
```

Ativação:

```powershell
.\.venv\Scripts\Activate.ps1
```

Instalação das dependências:

```powershell
python -m pip install -r requirements.txt
```

### 13.4 Configuração do banco

O usuário local `gv5` deve existir no MySQL e possuir
as permissões necessárias.

Para criar o banco de demonstração, executar no MySQL Workbench,
com uma conta administrativa:

```text
banco/criar_banco_demonstracao.sql
```

Configurar as variáveis de ambiente no PowerShell, diretamente ou por
meio do arquivo `.env`, criado a partir de `.env.example` e carregado
com `. .\ferramentas\carregar_env.ps1`:

```powershell
$env:GV5_DB_HOST = "localhost"
$env:GV5_DB_PORT = "3306"
$env:GV5_DB_USER = "gv5"
$env:GV5_DB_NAME = "gv5_demo"
$env:GV5_PLANILHA = "banco/base_demonstracao.xlsx"
```

A senha será solicitada pelo terminal quando necessário.

### 13.5 Importação dos dados

Com o banco de demonstração vazio, validar a planilha:

```powershell
python etl.py --somente-validar
```

Executar a carga inicial:

```powershell
python etl.py
```

Executar a modelagem relacional:

```powershell
python modelagem.py
```

Selecionar o banco `gv5_demo` no MySQL Workbench e executar:

```text
banco/estrutura_apoio.sql
```

A carga inicial deve ser realizada somente durante a preparação
do banco vazio.

### 13.6 Criação do administrador

```powershell
python -m backend.criar_admin
```

Informar os dados solicitados no terminal.

Para liberar o acesso local dos usuários fictícios da base, com uma
senha definida no momento da execução:

```powershell
python ferramentas/criar_usuarios_demonstracao.py
```

O script funciona somente no banco `gv5_demo` em um servidor local.

### 13.7 Execução da API

```powershell
python -m uvicorn backend.main:app --reload
```

Endereço da API:

```text
http://localhost:8000
```

### 13.8 Execução do frontend

Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

Endereço da aplicação:

```text
http://localhost:5173
```

### 13.9 Inicialização da demonstração

Após a configuração inicial do ambiente, a demonstração pode
ser iniciada pelo arquivo:

```text
INICIAR_DEMONSTRACAO.bat
```

O inicializador realiza verificações de dependências, conexão
com o banco, disponibilidade das portas e funcionamento da API.

O navegador é aberto após a confirmação de disponibilidade
dos serviços.

Para encerrar a demonstração, pressionar Enter na janela
do inicializador conforme as instruções apresentadas.

### 13.10 Variáveis de ambiente

| Variável | Finalidade |
|---|---|
| GV5_DB_HOST | Endereço do servidor MySQL |
| GV5_DB_PORT | Porta do MySQL |
| GV5_DB_USER | Usuário do banco |
| GV5_DB_PASSWORD | Senha de acesso ao banco |
| GV5_DB_NAME | Banco utilizado |
| GV5_PLANILHA | Caminho da planilha |
| GV5_CONFIRMAR | Confirmação do destino da carga |
| GV5_API_PORTA | Porta da API |
| GV5_DADOS_ATE | Data de referência da demonstração |
| GV5_COOKIE_SECURE | Configuração de cookies seguros |
| GV5_ORIGENS | Origens permitidas |
| GV5_TESTE | Identificação do ambiente de testes |
| GV5_NUVEM | Ativação do modo de hospedagem |
| GV5_TUNEL_PORTA | Porta local do túnel para o banco remoto |

Credenciais e arquivos contendo informações sensíveis devem
permanecer fora do controle de versão.

### 13.11 Hospedagem

A interface e a API são publicadas em um único serviço, a partir do
`Dockerfile`. O MySQL permanece em um serviço separado no Railway.

O modo de hospedagem é ativado por `GV5_NUVEM=1`, definido na imagem.
Sem essa variável, o funcionamento local não é alterado.

| Recurso | Comportamento no modo de hospedagem |
|---|---|
| Interface | Servida pela API, no mesmo endereço |
| Variáveis obrigatórias | A inicialização é recusada quando faltam ou são inseguras |
| Usuário do banco | O usuário root é recusado |
| Conexões | Encerradas após cada uso, para permitir a suspensão automática |
| Banco suspenso | Novas tentativas de conexão por até 40 segundos |
| Fuso horário | Brasília, na aplicação e nas conexões |
| Documentação interativa | Desativada |
| Respostas | Compactação e cabeçalhos de segurança |

Variáveis definidas no painel do serviço:

| Variável | Valor |
|---|---|
| GV5_DB_HOST | Endereço privado do MySQL |
| GV5_DB_PORT | 3306 |
| GV5_DB_NAME | railway |
| GV5_DB_USER | gv5_app |
| GV5_DB_PASSWORD | Referência à variável GV5_APP_PASSWORD do serviço MySQL |
| GV5_ORIGENS | Endereço público com https, sem barra final |
| PORT | 8080 |

Configuração dos serviços no Railway:

| Serviço | Configuração |
|---|---|
| gv5-analytics | Verificação em `/api/health`, suspensão automática e endereço HTTPS |
| MySQL | Cache de 128 MB, suspensão automática e acesso somente por rede privada e SSH |

Não há cadastro público. O primeiro administrador é criado por terminal,
com `python -m backend.criar_admin` executado no serviço da aplicação.

A preparação do banco utiliza `ferramentas/banco_nuvem.py`:

| Comando | Finalidade |
|---|---|
| gerar | Criar a cópia com nomes fictícios em `backups/nuvem` |
| conferir | Verificar o destino, sem gravar |
| importar | Importar em um banco vazio e conferir os registros |
| usuario | Criar o usuário gv5_app com privilégios mínimos |

A ferramenta recusa as portas dos servidores locais, servidores que não
sejam MySQL 9 em Linux e servidores com os bancos do projeto.

---

## 14. Testes e validações

### 14.1 Estratégia de testes

A estratégia de validação contempla testes automatizados
da API e verificações manuais da interface.

Os principais objetivos são:

- Validar regras de negócio;
- Conferir os cálculos dos indicadores;
- Verificar permissões de acesso;
- Verificar a integridade dos registros;
- Validar o comportamento dos formulários;
- Verificar operações simultâneas;
- Avaliar o funcionamento da demonstração;
- Conferir a apresentação dos indicadores no Modo TV.

### 14.2 Ambiente de testes

Os testes automatizados que realizam gravações utilizam
uma cópia descartável do banco.

| Configuração | Valor |
|---|---|
| Banco de testes | gv5_teste |
| Porta | 3307 |
| Framework | Pytest |
| Cliente HTTP | HTTPX |
| Tabela de identificação | copia_de_teste |

O ambiente possui verificações destinadas a impedir a execução
da suíte nos bancos de desenvolvimento e demonstração.

### 14.3 Arquivos de testes

| Arquivo | Finalidade |
|---|---|
| conftest.py | Configuração e isolamento do ambiente |
| test_acesso.py | Autenticação e perfis de acesso |
| test_feedback.py | WhatsApp e correspondência entre alertas e listas |
| test_fechamento.py | Fechamento de oportunidades e contratos |
| test_indicadores.py | Validação dos indicadores |
| test_nuvem.py | Configuração de hospedagem e cópia para a nuvem |
| test_operacao.py | Operações dos módulos |
| test_seguranca.py | Segurança e credenciais |

### 14.4 Casos de teste

A tabela apresenta os cenários definidos para validação.
A existência de um caso de teste não comprova sua execução.

#### Autenticação e acesso

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-01 | Login válido | Sessão iniciada |
| CT-02 | Login inválido | Acesso recusado |
| CT-03 | Excesso de tentativas | Bloqueio temporário |
| CT-04 | Encerramento de sessão | Sessão invalidada |
| CT-05 | Acesso sem permissão | Resposta HTTP 403 |
| CT-06 | Auditoria restrita | Acesso exclusivo ao administrador |
| CT-07 | Senha inferior ao tamanho mínimo | Cadastro recusado |

#### Dashboard e clientes

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-08 | Conferência de indicadores | Valores compatíveis com o banco |
| CT-09 | Pesquisa de clientes | Retorno conforme filtros |
| CT-10 | Cadastro de cliente | Registro criado |
| CT-11 | Cliente duplicado | Cadastro recusado |
| CT-12 | CNPJ incompleto | Validação do campo |
| CT-13 | CNPJ utilizado por outra empresa | Cadastro recusado |
| CT-14 | Gestor inativo | Aplicação da regra de validação do gestor |
| CT-15 | Cliente inexistente | Resposta HTTP 404 |

#### Comercial e marketing

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-16 | Nova oportunidade | Cadastro na primeira etapa aberta |
| CT-17 | Perda sem motivo | Operação recusada |
| CT-18 | Movimentação de negócio encerrado | Operação bloqueada |
| CT-19 | Movimentação entre etapas | Alteração e registro do histórico |
| CT-20 | Período invertido | Erro de validação |
| CT-21 | Filtro por plataforma | Indicadores filtrados |
| CT-22 | Detalhamento de campanha | Retorno dos dados correspondentes |

#### Financeiro

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-23 | Cálculos financeiros | Valores compatíveis com consultas independentes |
| CT-24 | Despesa vencida | Identificação de atraso |
| CT-25 | Recebimento duplicado | Operação recusada |
| CT-26 | Pagamento futuro | Operação recusada |

#### Tarefas e estratégia

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-27 | Nova tarefa | Cadastro e histórico inicial |
| CT-28 | Conclusão e reabertura | Atualização da situação |
| CT-29 | Produtividade | Percentuais compatíveis com os registros |
| CT-30 | Agendamento no passado | Operação recusada |
| CT-31 | Metas do mês | Retorno conforme competência |
| CT-32 | Estagnação comercial | Identificação das oportunidades paradas |
| CT-33 | Previsão financeira | Média móvel ou indicação de dados insuficientes |

#### Infraestrutura e segurança

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-34 | Falha de comunicação no Modo TV | Tratamento da indisponibilidade |
| CT-35 | Tentativa de carga repetida | Proteção dos dados existentes |
| CT-36 | Reexecução da modelagem | Preservação das chaves existentes |
| CT-37 | Origem não permitida | Requisição recusada |
| CT-38 | Desempenho das consultas | Medição do tempo de resposta |
| CT-39 | Baixa simultânea | Apenas uma operação efetivada |
| CT-40 | Cadastro de usuário inválido | Erro de validação |
| CT-41 | Redefinição de senha | Atualização e revogação das sessões |
| CT-42 | Desativação de usuário | Interrupção do acesso |
| CT-43 | Proteção do administrador | Bloqueio da própria desativação |
| CT-44 | Conta vencida | Identificação automática do atraso |

#### Interface e demonstração

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-45 | Ambientes do Modo TV | Exibição dos ambientes |
| CT-46 | Controles de apresentação | Alternância, pausa e reprodução |
| CT-47 | Indicadores do Modo TV | Valores compatíveis com a API |
| CT-48 | Logins corretos consecutivos | Reinício do limite individual |
| CT-49 | Controle de movimento | Aplicação da preferência |
| CT-50 | Navegação em diferentes dimensões | Acesso às abas |
| CT-51 | Alertas e menu | Funcionamento da navegação |
| CT-52 | Base de demonstração | Preservação dos relacionamentos e indicadores verificados |
| CT-53 | Inicialização da demonstração | Abertura do sistema |
| CT-54 | Cliente com contrato | Criação dos registros relacionados |
| CT-55 | Registro de reunião | Atualização conforme a situação |

#### Validação da carga e permissões

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-56 | Validação da carga | Identificação de inconsistências antes da gravação |
| CT-57 | Modelagem relacional | Resumo das operações realizadas |
| CT-58 | Verificação da API | Resposta do endpoint de disponibilidade |
| CT-59 | Falhas no inicializador | Mensagem correspondente ao problema |
| CT-60 | Ambiente inadequado para testes | Bloqueio da execução |
| CT-61 | E-mail utilizado por outra conta | Rejeição da alteração |
| CT-62 | Último administrador | Preservação do acesso administrativo |
| CT-63 | Ficha de cliente com restrições | Ocultação das informações financeiras |
| CT-64 | E-mail ou senha inválidos | Rejeição das credenciais |
| CT-65 | Redefinição da própria senha | Encerramento da sessão |

#### Integração entre vendas e contratos

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-66 | Fechamento de oportunidade | Criação integrada de cliente e contrato |
| CT-67 | Duplo fechamento simultâneo | Ausência de duplicidade |
| CT-68 | Empresa com cliente ativo | Ganho registrado sem novo contrato |
| CT-69 | Empresa com cliente cancelado | Operação bloqueada |
| CT-70 | Falha durante o fechamento | Preservação da integridade da operação |

#### Hospedagem

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-71 | Configuração insegura ou incompleta | Inicialização recusada |
| CT-72 | Interface e API no mesmo endereço | Rotas, cache e cabeçalhos corretos |
| CT-73 | Aplicação em modo de hospedagem | Fuso, conexões e documentação conforme a configuração |
| CT-74 | Banco retornando da suspensão | Reconexão automática |
| CT-75 | Endereço do visitante | Cabeçalho aceito somente na hospedagem |
| CT-76 | Cópia com nomes fictícios | Nenhum nome original na cópia |
| CT-77 | Importação em servidor local | Operação recusada |
| CT-78 | Dados de acesso ou telefone real na exportação | Cópia não gerada |

#### Melhorias após o uso da aplicação

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT-79 | WhatsApp com máscara, código do país, letras ou quantidade incorreta | Formatos válidos padronizados e demais recusados |
| CT-80 | WhatsApp no cadastro e na edição | Valor inválido recusado; valor antigo preservado quando não alterado |
| CT-81 | WhatsApp inválido no fechamento | Oportunidade permanece na etapa anterior |
| CT-82 | Oportunidades paradas na lista e no alerta | Mesma quantidade |
| CT-83 | Tarefas atrasadas na lista e no alerta | Mesma quantidade |
| CT-84 | Alertas da visão geral | Tela de destino filtrada, com retorno a todos os registros |
| CT-85 | Campo de WhatsApp na tela | Letras ignoradas, máscara, colagem e correção no meio do número |
| CT-86 | Explicações dos indicadores | Abertura por mouse, clique, teclado e toque |
| CT-87 | Tabelas extensas | Títulos e primeira coluna visíveis até o último registro |
| CT-88 | Telas em 14 dimensões, de 320 a 1.920 pixels | Nenhum valor, texto ou botão cortado |

### 14.5 Resultados registrados

| Data | Validação | Resultado registrado |
|---|---|---|
| 21/12/2026 | Base de demonstração | 28 tabelas e 39 relacionamentos, sem registros órfãos identificados |
| 22/12/2026 | Testes automatizados | 50 testes aprovados |
| 22/12/2026 | Indicadores e telas | Conferências com consultas independentes ao banco |
| 22/12/2026 | Perfis de acesso | Verificação dos oito perfis |
| 23/12/2026 | Testes após revisão de segurança | 60 testes aprovados na cópia isolada |
| 23/12/2026 | Integração comercial | Teste manual de fechamento de oportunidade |
| 23/12/2026 | Modo TV | Transmissão para televisão por meio do navegador |
| 27/12/2026 | Testes automatizados | 73 testes aprovados na cópia isolada, no MySQL 8.0 e no MySQL 9.7 |
| 27/12/2026 | Lint e build | Sem erros |
| 27/12/2026 | Modo de hospedagem | Navegação nas telas com HTTPS em ambiente local |
| 27/12/2026 | Importação para a nuvem | Ensaio local com 28 tabelas e 464.132 registros conferidos |
| 27/12/2026 | Banco da hospedagem | 28 tabelas e 464.132 registros com conteúdo idêntico à cópia, 39 relacionamentos sem registros órfãos, no MySQL 9.7.4 |
| 27/12/2026 | Permissões do gv5_app | Exclusão fora de auth_limites e alterações de estrutura recusadas |
| 27/12/2026 | Construção da imagem | Imagem construída no Railway e verificação de funcionamento aprovada |
| 27/12/2026 | Perfis na aplicação publicada | Oito perfis conferidos nas rotas de consulta, sem divergências |
| 27/12/2026 | Telas publicadas | Navegação em formato de computador e de celular, incluindo o Modo TV em 3D, em navegador automatizado |
| 27/12/2026 | Retorno da suspensão | Aplicação e banco suspensos; tela em 7,2 s e banco conectado em mais 4,7 s |
| 28/12/2026 | Uso pelo representante da empresa | Cadastro de um cliente e de uma tarefa na aplicação publicada, identificados como teste e preservados como evidência |
| 28/12/2026 | Testes automatizados | 91 testes aprovados na cópia isolada, no MySQL 8.0 |
| 28/12/2026 | Lint, tipos e build | Sem erros |
| 28/12/2026 | CT-84 a CT-87 | Aprovados em navegador automatizado, na cópia isolada |
| 28/12/2026 | CT-88 | 25 telas e formulários em 14 dimensões, sem cortes após os ajustes |
| 29/12/2026 | Publicação das melhorias | Backend publicado igual ao código versionado; tabelas de negócio, usuários e senhas sem alteração |
| 29/12/2026 | Consultas publicadas | Oportunidades paradas e tarefas atrasadas com a mesma quantidade na lista e no alerta |
| 29/12/2026 | Interface publicada | CT-84 a CT-87 aprovados por amostragem em computador, e seis telas e as explicações em celular simulado, em navegador automatizado |
| 30/12/2026 | Instalação em cópia limpa do repositório | Carga de 67.499 registros, 28 tabelas e 39 relacionamentos, no MySQL 8.0 |
| 30/12/2026 | Testes automatizados com a base sintética | 91 testes aprovados em instância isolada do MySQL 8.0 |
| 30/12/2026 | Lint, tipos e build | Sem erros; arquivos da interface iguais aos publicados |
| 30/12/2026 | Perfis e telas com a base sintética | Oito perfis conferidos nas rotas de consulta e dez telas abertas em navegador automatizado |
| 30/12/2026 | Dependências | Nenhuma vulnerabilidade conhecida nas dependências da aplicação; um aviso moderado em dependência de desenvolvimento |

As validações de 28/12/2026 referentes às melhorias foram realizadas
em ambiente local. Em 29/12/2026, a interface publicada foi conferida
com dados da cópia isolada, sem autenticação na aplicação publicada.
O alerta de meta não estava presente nessa conferência.

Os resultados correspondem às execuções registradas durante
o desenvolvimento.

Alterações posteriores no código devem ser acompanhadas de
novas validações.

A quantidade de casos documentados é independente da quantidade
de testes automatizados executados.

### 14.6 Execução dos testes

Instalar as dependências de desenvolvimento:

```powershell
python -m pip install -r requirements-dev.txt
```

Preparar a cópia descartável conforme a configuração local:

```powershell
python ferramentas/dev/copia_teste.py preparar
```

Configurar as variáveis do ambiente isolado:

```powershell
$env:GV5_TESTE = "1"
$env:GV5_DB_HOST = "127.0.0.1"
$env:GV5_DB_PORT = "3307"
$env:GV5_DB_NAME = "gv5_teste"
```

Definir a credencial correspondente à instância de testes
por meio da variável `GV5_DB_PASSWORD`.

Executar a suíte:

```powershell
python -m pytest
```

Para as verificações do frontend:

```powershell
cd frontend
npm run build
npm run lint
```

---

## 15. Matriz de rastreabilidade

A matriz relaciona os principais requisitos aos componentes
responsáveis pela implementação e aos respectivos casos de teste.

| Requisitos | Funcionalidade | Casos de teste | Arquivos principais |
|---|---|---|---|
| RF-01 a RF-05 | Autenticação e permissões | CT-01 a CT-07 | auth.py, seguranca.py, main.py |
| RF-06, RF-34 | Dashboard | CT-08, CT-51 | dashboard.py, Dashboard.tsx |
| RF-07 a RF-10 | Clientes | CT-09 a CT-15, CT-54, CT-63 | clientes.py, Clientes.tsx, FichaCliente.tsx |
| RF-11 a RF-13 | Comercial | CT-16 a CT-19 | comercial.py, Comercial.tsx |
| RF-14 e RF-15 | Marketing | CT-20 a CT-22 | marketing.py, Marketing.tsx |
| RF-16 a RF-19 | Financeiro | CT-23 a CT-26, CT-39 | financeiro.py, Financeiro.tsx |
| RF-20 a RF-24 | Tarefas e reuniões | CT-27 a CT-30 | tarefas.py, Tarefas.tsx |
| RF-25 a RF-27 | Estratégia | CT-31 a CT-33 | estrategia.py, Estrategia.tsx |
| RF-28, RF-37 | Modo TV | CT-34, CT-45 a CT-47, CT-49 | ModoTV.tsx, components/tv |
| RF-29 | ETL | CT-35, CT-52, CT-56 | etl.py, base_demonstracao.xlsx, gerar_demonstracao.py |
| RF-30 | Modelagem | CT-36, CT-57 | modelagem.py |
| RF-31 | Gestão de usuários | CT-40 a CT-43, CT-61 a CT-65 | usuarios.py, Usuarios.tsx |
| RF-32 | Contas vencidas | CT-24, CT-44 | regras.py, financeiro.py |
| RF-39 | Fechamento comercial | CT-66 a CT-70 | comercial.py, test_fechamento.py |
| RF-40 | Registro de reuniões | CT-55 | tarefas.py, RegistroReuniao.tsx |
| RF-53 | Alertas filtrados | CT-82 a CT-84 | Dashboard.tsx, App.tsx, FiltroAtivo.tsx |
| RF-54 | WhatsApp | CT-79 a CT-81, CT-85 | regras.py, CampoWhatsapp.tsx, whatsapp.ts |
| RF-55 | Explicação dos indicadores | CT-86 | Dica.tsx, dicas.ts |
| RF-56 | Títulos fixos | CT-87 | padrao.css |
| RNF-16 | Valores e botões completos | CT-88 | Valor.tsx, padrao.css |
| RNF-01 | Desempenho | CT-38 | test_indicadores.py |
| RNF-02 a RNF-05 | Segurança | CT-01 a CT-05, CT-37, CT-48 | auth.py, seguranca.py |
| RNF-07 | Integridade | CT-39, CT-67, CT-70 | backend/routers |
| RNF-02 a RNF-05, RNF-08 | Hospedagem | CT-71 a CT-75 | nuvem.py, database.py, Dockerfile |
| RNF-L05 | Cópia para a nuvem | CT-76 a CT-78 | banco_nuvem.py |
| RNF-12 e RNF-13 | Testes e instalação | CT-53, CT-58 a CT-60 | tests/, ferramentas/, LEIA-ME.md, .env.example |

---

## 16. Privacidade e proteção de dados

### 16.1 Base de origem

A planilha de origem contém dados operacionais e financeiros
simulados, além de informações cadastrais de empresas provenientes
de fontes públicas, conforme o dicionário fornecido.

O arquivo original permanece fora do repositório.

### 16.2 Base de demonstração

A base de demonstração foi preparada para utilização em
apresentações e avaliações do sistema.

O processo de preparação contempla:

- Substituição dos nomes das empresas;
- Geração de CNPJs com dígitos verificadores inválidos;
- Substituição de telefones;
- Substituição de contatos;
- Substituição dos nomes dos usuários;
- Redefinição dos valores individuais de salário, com o mesmo total mensal;
- Sorteio do capital social entre valores frequentes;
- Recorte de eventos_visitantes e atendimentos_robo, com registros de dezembro de 2026;
- Utilização de e-mails de demonstração;
- Redistribuição de determinados atributos cadastrais;
- Preservação dos relacionamentos entre as tabelas.

A base da hospedagem foi gerada separadamente, por `banco_nuvem.py`,
também com nomes fictícios. A geração dessa cópia contempla:

- Descrição genérica nas despesas de salário, sem nome ou cargo e com
  os valores preservados;
- Substituição de contatos de clientes fora da lista fictícia;
- Recusa de telefones fora do padrão fictício;
- Recusa de credenciais, sessões e registros de acesso.

A base possui finalidade demonstrativa e não deve ser considerada
integralmente anonimizada.

Os valores financeiros apresentados são simulados e não representam
os resultados reais da empresa participante.

### 16.3 Medidas de proteção

- Armazenamento de senhas por hash;
- Restrição de acesso conforme perfil;
- Revogação de sessões;
- Controle de tentativas de autenticação;
- Exclusão de credenciais do versionamento;
- Separação dos ambientes de dados;
- Restrição das informações financeiras;
- Registro de eventos administrativos.

### 16.4 Requisitos de privacidade

| ID | Requisito | Situação |
|---|---|---|
| RNF-L01 | Informação sobre a finalidade do tratamento | Pendente |
| RNF-L02 | Registro de consentimento quando aplicável | Pendente |
| RNF-L03 | Minimização dos dados coletados | Parcial |
| RNF-L04 | Procedimentos para atendimento aos titulares | Parcial |
| RNF-L05 | Proteção das informações e do acesso | Parcial |
| RNF-L06 | Política de retenção e descarte | Pendente |
| RNF-L07 | Registro das operações realizadas | Parcial |

A utilização em ambiente de produção depende de uma avaliação
complementar das medidas de segurança, requisitos de privacidade
e procedimentos de tratamento dos dados.

---

## 17. Limitações e melhorias futuras

### 17.1 Limitações atuais

| Área | Limitação |
|---|---|
| Infraestrutura | Hospedagem gratuita, sujeita a crédito e prazo do Railway; novas versões são enviadas manualmente |
| Financeiro | Novos contratos não geram mensalidades automaticamente |
| Comercial | Cadastro de oportunidades depende de empresas existentes |
| Comercial | Reativação de clientes cancelados depende de definição da regra |
| Clientes | Não há operação de cancelamento; proposta apresentada na seção 9.2 |
| Clientes | A validação do WhatsApp não confirma a existência do DDD ou da linha |
| Estratégia | Cálculo de conversões comerciais ainda não definido |
| Estratégia | Previsão baseada em média móvel simples |
| Demonstração | A última competência contém dados parciais; em janeiro de 2027, dezembro passa a ser apresentado como mês encerrado |
| Demonstração | A partir de fevereiro de 2027, não há metas do mês anterior para o Modo TV nem meses suficientes para a previsão |
| Reuniões | Novos agendamentos exigem cliente ativo |
| Auditoria | Histórico parcial das operações administrativas e financeiras |
| Acessibilidade | Validação completa ainda pendente |
| Testes | Cobertura automatizada concentrada na API |
| Privacidade | Na cópia para a nuvem, os valores de salário são preservados, sem identificação |
| Dependências | Aviso de severidade moderada em uma dependência de desenvolvimento do frontend (minimatch), sem efeito na aplicação publicada |

### 17.2 Melhorias previstas

- Cancelamento de clientes com preservação do histórico;
- Geração automática de mensalidades;
- Exportação de relatórios;
- Integração com plataformas de marketing;
- Ampliação dos indicadores estratégicos;
- Central de notificações;
- Processo de recuperação de senha;
- Gestão de histórico de clientes;
- Agendamento de reuniões de pré-venda;
- Ampliação dos registros de auditoria;
- Testes automatizados da interface;
- Aprimoramento da acessibilidade;
- Otimização de consultas;
- Aprimoramento dos mecanismos de privacidade;
- Avaliação de novos métodos de previsão.

---

## 18. Histórico de versões

O histórico abaixo apresenta os principais marcos da evolução
da documentação e das funcionalidades.

| Versão | Data | Alterações principais |
|---|---|---|
| 1.0 a 1.9 | 20/12 a 21/12/2026 | Estrutura inicial da documentação, levantamento de requisitos, regras de negócio e cronograma |
| 1.10 a 1.20 | 21/12 a 22/12/2026 | Evolução dos módulos, melhorias visuais, testes e preparação da demonstração |
| 1.21 | 22/12/2026 | Validação de indicadores, permissões, contratos e reuniões |
| 1.22 | 23/12/2026 | Revisão técnica e preparação do ambiente isolado de testes |
| 1.23 | 23/12/2026 | Aprimoramento do ETL, modelagem e inicialização da demonstração |
| 1.24 | 23/12/2026 | Revisão de segurança, credenciais, sessões e permissões financeiras |
| 1.25 | 23/12/2026 | Integração entre fechamento de vendas, clientes e contratos |
| 1.26 | 25/12/2026 | Reorganização da documentação técnica, consolidação dos requisitos e atualização das limitações conhecidas |
| 1.27 | 27/12/2026 | Preparação da hospedagem, cópia com nomes fictícios para a nuvem e validação no MySQL 9 |
| 1.28 | 27/12/2026 | Reforço da privacidade na cópia para a nuvem: contatos, salários, telefones e dados de acesso |
| 1.29 | 27/12/2026 | Carga e verificação do banco da hospedagem e criação do usuário restrito |
| 1.30 | 27/12/2026 | Publicação da demonstração com HTTPS, ajuste do cache do banco e validação da aplicação publicada |
| 1.31 | 28/12/2026 | Melhorias do retorno do representante da empresa (alertas filtrados, valores e botões completos, WhatsApp, explicação dos indicadores e proposta de cancelamento de clientes) e, por solicitação da autora, títulos fixos nas tabelas |
| 1.32 | 29/12/2026 | Publicação das melhorias, validação da versão publicada e registro do cancelamento de clientes como melhoria futura |
| 1.33 | 30/12/2026 | Auditoria e revisão do repositório público: base sintética, guia de avaliação, configuração de exemplo, liberação dos usuários de demonstração, quebras de linha dos scripts do Windows e atualização do README e do cronograma |
| 1.34 | 30/12/2026 | Publicação da versão final consolidada em um único commit |

O repositório público reúne a versão final consolidada do projeto. A
evolução das versões está registrada na tabela acima e no
[cronograma](CRONOGRAMA.md).

---

## 19. Glossário

| Termo | Definição |
|---|---|
| API | Interface de programação de aplicações |
| BI | Business Intelligence |
| CRM | Customer Relationship Management |
| ETL | Extração, transformação e carga de dados |
| KPI | Indicador-chave de desempenho |
| SQL | Linguagem de consulta estruturada |
| REST | Estilo arquitetural utilizado na comunicação entre sistemas |
| JSON | Formato utilizado na troca de dados |
| HTTP | Protocolo de comunicação |
| CRUD | Operações de criação, leitura, atualização e exclusão |
| PK | Chave primária |
| FK | Chave estrangeira |
| Dashboard | Painel de indicadores |
| Lead | Potencial cliente |
| SDR | Profissional responsável pela prospecção e qualificação |
| Closer | Profissional responsável pelo fechamento comercial |
| Kanban | Método de organização visual de atividades |
| CTR | Taxa de cliques |
| CPC | Custo por clique |
| CPA | Custo por aquisição ou conversão |
| CPM | Custo por mil impressões |
| ROAS | Retorno sobre investimento em anúncios |
| Ticket médio | Valor médio das operações consideradas |
| Competência | Período de referência de uma receita ou despesa |
| Fluxo de caixa | Movimentação efetiva de entradas e saídas financeiras |
| Hash | Representação de dados produzida por uma função de resumo |
| Salt | Valor aleatório utilizado no processamento das senhas |
| Token | Identificador utilizado no controle da sessão |
| Endpoint | Endereço de uma operação disponibilizada pela API |

---

## 20. Referências

### 20.1 Documentação do projeto

- [Cronograma de desenvolvimento](CRONOGRAMA.md)
- [Diagrama entidade-relacionamento](../gv5_diagrama_eer.pdf)
- [Modelo do banco de dados](../gv5_modelagem.mwb)
- [Estrutura de apoio do banco](../banco/estrutura_apoio.sql)

### 20.2 Documentação das tecnologias

- [Python](https://docs.python.org/3/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [SQLAlchemy](https://docs.sqlalchemy.org/)
- [Pydantic](https://docs.pydantic.dev/)
- [MySQL](https://dev.mysql.com/doc/)
- [Pandas](https://pandas.pydata.org/docs/)
- [OpenPyXL](https://openpyxl.readthedocs.io/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev/)
- [Recharts](https://recharts.org/)
- [Three.js](https://threejs.org/)
- [React Three Fiber](https://r3f.docs.pmnd.rs/)
- [Pytest](https://docs.pytest.org/)
- [Git](https://git-scm.com/doc)

### 20.3 Repositório

[GV5 Analytics — GitHub](https://github.com/Nicoly450/gv5-analytics)

---

GV5 Analytics — Projeto de Atividade Extensionista II  
Análise e Desenvolvimento de Sistemas  
Centro Universitário Internacional UNINTER — 2026