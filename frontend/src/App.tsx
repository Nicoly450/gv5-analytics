import { lazy, Suspense, useEffect, useState } from "react";
import type { ElementType } from "react";

import Sidebar from "./components/Sidebar";
import { paginasPermitidas, type Pagina } from "./components/menu";

import {
  buscarSessao,
  fazerLogout,
} from "./services/authApi";

import type { Usuario } from "./services/authApi";
import { SESSAO_EXPIRADA } from "./services/requisicao";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clientes from "./pages/Clientes";
import Comercial from "./pages/Comercial";
import Marketing from "./pages/Marketing";
import Financeiro from "./pages/Financeiro";
import Tarefas from "./pages/Tarefas";
import Estrategia from "./pages/Estrategia";
import Auditoria from "./pages/Auditoria";
import Usuarios from "./pages/Usuarios";

import {
  menuRecolhido,
  salvarMenu,
} from "./preferencias";

import "./App.css";
import "./padrao.css";

// Carregamento sob demanda do Modo TV
const ModoTV = lazy(() => import("./pages/ModoTV"));

// Mapeamento das páginas
// filtroInicial: o que a tela mostra quando aberta por um alerta
const paginas: Record<
  Exclude<Pagina, "dashboard">,
  ElementType<{ filtroInicial?: string }>
> = {
  clientes: Clientes,
  comercial: Comercial,
  marketing: Marketing,
  financeiro: Financeiro,
  tarefas: Tarefas,
  estrategia: Estrategia,
  auditoria: Auditoria,
  tv: ModoTV,
  usuarios: Usuarios,
};

function App() {
  const [pagina, setPagina] = useState<Pagina>("dashboard");
  const [filtro, setFiltro] = useState("");
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recolhido, setRecolhido] = useState(menuRecolhido);
  const [saindo, setSaindo] = useState(false);
  const [erroSessao, setErroSessao] = useState("");
  const [erroLogout, setErroLogout] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [avisoLogin, setAvisoLogin] = useState("");

  // Verificação inicial da sessão
  useEffect(() => {
    let ativo = true;

    buscarSessao()
      .then((dados) => {
        if (ativo) {
          setUsuario(dados);
          setErroSessao("");
        }
      })
      .catch(() => {
        if (ativo) {
          setErroSessao(
            "Não foi possível conectar ao servidor."
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const usuarioId = usuario?.id;

  // Validação periódica da sessão
  useEffect(() => {
    if (usuarioId === undefined) return;

    let ativo = true;

    async function verificar() {
      try {
        const sessao = await buscarSessao();

        if (ativo) {
          if (sessao === null) {
            setAvisoLogin(
              "Sua sessão expirou. Entre novamente."
            );
          }

          setUsuario(sessao);
        }
      } catch {
        // Preserva a sessão local em falhas temporárias de conexão
      }
    }

    // Aba oculta não consulta a API: a verificação volta com o foco
    const intervalo = window.setInterval(
      () => {
        if (!document.hidden) verificar();
      },
      60000
    );

    window.addEventListener("focus", verificar);

    return () => {
      ativo = false;

      window.clearInterval(intervalo);
      window.removeEventListener("focus", verificar);
    };
  }, [usuarioId]);

  // Tratamento global de sessão expirada
  useEffect(() => {
    function expirou(evento: Event) {
      const mensagem = (
        evento as CustomEvent<string>
      ).detail;

      setAvisoLogin(
        mensagem || "Sua sessão expirou. Entre novamente."
      );

      setUsuario(null);
    }

    window.addEventListener(
      SESSAO_EXPIRADA,
      expirou
    );

    return () => {
      window.removeEventListener(
        SESSAO_EXPIRADA,
        expirou
      );
    };
  }, []);

  // Navegação: o menu abre a tela completa; o alerta, já filtrada
  function irPara(destino: Pagina, filtroInicial = "") {
    setPagina(destino);
    setFiltro(filtroInicial);
  }

  // Autenticação do usuário
  function entrar(dados: Usuario) {
    setAvisoLogin("");
    setErroLogout("");
    setErroSessao("");

    const permitidas = paginasPermitidas(dados.papel);

    setUsuario(dados);
    irPara(permitidas[0] ?? "dashboard");
  }

  // Encerramento da sessão
  async function sair() {
    setSaindo(true);
    setErroLogout("");

    try {
      await fazerLogout();

      setUsuario(null);
      irPara("dashboard");
    } catch {
      setErroLogout(
        "Não foi possível encerrar a sessão. Tente novamente."
      );
    } finally {
      setSaindo(false);
    }
  }

  // Controle do menu lateral
  function alternarMenu() {
    const novoEstado = !recolhido;

    setRecolhido(novoEstado);
    salvarMenu(novoEstado);
  }

  // Carregamento inicial
  if (carregando) {
    return (
      <main className="login-page">
        <div className="login-brand">
          <strong>GV5</strong>
          <span>Analytics</span>
        </div>

        <p>Verificando sessão...</p>
      </main>
    );
  }

  // Indisponibilidade do servidor
  if (erroSessao) {
    return (
      <main className="login-page">
        <div className="login-card">
          <h2>Servidor indisponível</h2>

          <p>{erroSessao}</p>

          <button
            className="login-button"
            onClick={() => {
              setCarregando(true);
              setErroSessao("");
              setTentativa((n) => n + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      </main>
    );
  }

  // Tela de autenticação
  if (!usuario) {
    return (
      <Login
        onLogin={entrar}
        aviso={avisoLogin}
      />
    );
  }

  // Controle de acesso às páginas
  const permitidas = paginasPermitidas(usuario.papel);

  const paginaAtual = permitidas.includes(pagina)
    ? pagina
    : permitidas[0];

  if (!paginaAtual) {
    return (
      <main className="login-page">
        <div className="login-card">
          <h2>Acesso restrito</h2>

          <p>
            Seu perfil não possui módulos disponíveis.
          </p>

          {erroLogout && (
            <p role="alert">{erroLogout}</p>
          )}

          <button
            className="login-button"
            onClick={sair}
            disabled={saindo}
          >
            {saindo ? "Saindo..." : "Sair da conta"}
          </button>
        </div>
      </main>
    );
  }

  const PaginaAtual = paginaAtual === "dashboard"
    ? null
    : paginas[paginaAtual];

  // Estrutura principal da aplicação
  return (
    <div
      className={
        recolhido ? "app menu-recolhido" : "app"
      }
    >
      <Sidebar
        pagina={paginaAtual}
        alterarPagina={irPara}
        usuario={usuario}
        onLogout={sair}
        saindo={saindo}
        recolhido={recolhido}
        alternarMenu={alternarMenu}
      />

      <main className="main-content">
        {erroLogout && (
          <p
            className="login-erro"
            role="alert"
          >
            {erroLogout}
          </p>
        )}

        <Suspense fallback={<p>Carregando...</p>}>
          {PaginaAtual ? (
            <PaginaAtual
              key={`${paginaAtual}-${filtro}`}
              filtroInicial={filtro}
            />
          ) : (
            <Dashboard irPara={irPara} />
          )}
        </Suspense>

        <p className="aviso-demonstracao">
          Ambiente de demonstração: os dados são simulados e não
          representam resultados reais da empresa.
        </p>
      </main>
    </div>
  );
}

export default App;