# GV5 Analytics — Frontend

Interface web do GV5 Analytics, desenvolvida com React e TypeScript
para visualização de indicadores, gestão de clientes e acompanhamento
dos processos comerciais, financeiros e operacionais.

## Tecnologias

| Tecnologia | Finalidade |
|---|---|
| React | Desenvolvimento da interface |
| TypeScript | Tipagem e organização do código |
| Vite | Ambiente de desenvolvimento e compilação |
| CSS | Estilização e responsividade |
| Recharts | Gráficos e indicadores |
| Lucide React | Biblioteca de ícones |
| Three.js | Renderização tridimensional |
| React Three Fiber | Integração dos elementos 3D com React |
| ESLint | Análise estática do código |

## Funcionalidades

- Autenticação de usuários;
- Dashboard executivo;
- Gestão de clientes (CRM);
- Funil de vendas em formato Kanban;
- Monitoramento de campanhas de marketing;
- Gestão financeira;
- Controle de tarefas e reuniões;
- Acompanhamento de metas;
- Previsão de faturamento;
- Modo TV com visualizações tridimensionais;
- Auditoria de acessos;
- Administração de usuários.

## Estrutura do projeto

```text
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── 3d/
│   │   └── tv/
│   ├── pages/
│   ├── services/
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   ├── main.tsx
│   ├── padrao.css
│   └── preferencias.ts
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## Organização dos diretórios

| Diretório | Responsabilidade |
|---|---|
| public | Arquivos públicos e identidade visual |
| components | Componentes reutilizáveis |
| components/3d | Elementos tridimensionais |
| components/tv | Componentes e visualizações do Modo TV |
| pages | Páginas dos módulos |
| services | Comunicação com a API |

## Instalação

É necessário possuir o Node.js e o npm instalados.

A partir da raiz do projeto, acessar o diretório do frontend:

```bash
cd frontend
```

Instalar as dependências:

```bash
npm install
```

## Execução

Para iniciar o ambiente de desenvolvimento:

```bash
npm run dev
```

A aplicação estará disponível em:

```text
http://localhost:5173
```

O backend deve estar em execução para disponibilizar os dados
e realizar a autenticação dos usuários.

## Integração com a API

A comunicação com o backend é realizada por meio de requisições
HTTP, utilizando o formato JSON.

O servidor de desenvolvimento do Vite utiliza um proxy para
encaminhar as requisições iniciadas por `/api` ao servidor FastAPI.

| Serviço | Endereço padrão |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:8000 |
| Documentação da API | http://localhost:8000/docs |

A porta da API pode ser configurada pela variável de ambiente
`GV5_API_PORTA`.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica os tipos e gera os arquivos de produção |
| `npm run lint` | Executa a análise estática do código |
| `npm run preview` | Realiza a pré-visualização do build |

## Modo TV

O Modo TV foi desenvolvido para apresentação contínua dos
indicadores em televisores e monitores corporativos.

O módulo disponibiliza sete ambientes:

- Executivo;
- Financeiro;
- Comercial;
- Marketing;
- Metas;
- Produtividade;
- Destaques.

A apresentação permite alternância automática entre ambientes,
controle do intervalo de exibição, navegação manual e visualização
em tela cheia.

Os elementos tridimensionais são renderizados utilizando
Three.js e React Three Fiber.

## Identidade visual

A interface utiliza tema escuro, componentes padronizados e
indicadores com diferenciação visual por cores.

Os gráficos, cartões e tabelas foram organizados de acordo
com as informações de cada módulo, priorizando a leitura
e o acompanhamento dos resultados.

## Documentação complementar

- [Documentação técnica](../docs/DOCUMENTACAO.md)
- [Cronograma de desenvolvimento](../docs/CRONOGRAMA.md)