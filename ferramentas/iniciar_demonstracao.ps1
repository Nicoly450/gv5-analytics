# GV5 Analytics: liga a demonstração (banco gv5_demo) e abre o navegador.
# Chamado por INICIAR_DEMONSTRACAO.bat. A senha do MySQL é conferida antes
# de ligar, fica só na memória e chega apenas ao processo da API.

param(
    [int]$PortaApi = 8000,
    [int]$PortaTela = 5173,
    [string]$ConfigVite = "",
    [string]$Banco = "gv5_demo",  # outro nome só nos testes do atalho
    [switch]$SemNavegador         # testes: não abre o navegador
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz
$python = Join-Path $raiz ".venv\Scripts\python.exe"
$vite = Join-Path $raiz "frontend\node_modules\vite\bin\vite.js"
$registro = Join-Path $env:TEMP "gv5_demonstracao"
$Host.UI.RawUI.WindowTitle = "GV5 Analytics - Demonstração"

# Configuração vista pela API e pela tela
$env:GV5_DB_NAME = $Banco
$env:GV5_DADOS_ATE = "2026-12-15"
$env:GV5_API_PORTA = "$PortaApi"
$env:GV5_ORIGENS = "http://localhost:$PortaTela,http://127.0.0.1:$PortaTela"

$script:iniciados = @()

function Escrever($texto, $cor = "Gray") { Write-Host "  $texto" -ForegroundColor $cor }

function Parar($mensagem) {
    Write-Host ""
    Escrever $mensagem "Red"
    throw "parar"
}

# Programas externos rodam sem transformar avisos em erro fatal:
# o resultado é lido pelo código de saída
function Executar-Python([string[]]$argumentos) {
    $anterior = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $saida = & $python @argumentos 2>$null
        return [pscustomobject]@{ Codigo = $LASTEXITCODE; Saida = "$saida".Trim() }
    } finally {
        $ErrorActionPreference = $anterior
    }
}

function Processos-Na-Porta($porta) {
    Get-NetTCPConnection -State Listen -LocalPort $porta -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique |
        ForEach-Object { Get-CimInstance Win32_Process -Filter "ProcessId = $_" }
}

# Um processo é do GV5 se é a API (backend.main:app), se é o Vite da
# pasta frontend do projeto ou se a página servida na porta é a do GV5
function E-Do-GV5($processo, $porta) {
    $linha = "$($processo.CommandLine)"
    if ($linha -match "backend\.main:app") { return $true }
    if ($linha -match "vite" -and $linha -like "*$raiz\frontend*") { return $true }
    try {
        $pagina = Invoke-WebRequest "http://localhost:$porta/" -UseBasicParsing -TimeoutSec 3
        return $pagina.Content -cmatch "GV5 Analytics"
    } catch { return $false }
}

function Encerrar-Iniciados {
    foreach ($processo in $script:iniciados) {
        if ($processo -and -not $processo.HasExited) {
            taskkill /PID $processo.Id /T /F 2>$null | Out-Null
        }
    }
    $script:iniciados = @()
}

function Responde($endereco) {
    try {
        $resposta = Invoke-WebRequest $endereco -UseBasicParsing -TimeoutSec 3
        return $resposta.StatusCode -eq 200
    } catch { return $false }
}

try {
    Write-Host ""
    Escrever "GV5 ANALYTICS - DEMONSTRAÇÃO" "White"
    Escrever "Banco ${Banco}: dados simulados até 15/12/2026."
    Write-Host ""

    # 1. Requisitos do computador
    if (-not (Test-Path $python)) {
        Parar "Ambiente Python não encontrado (.venv). Veja a seção de instalação na documentação."
    }
    $teste = Executar-Python @("-c", "import fastapi, uvicorn, sqlalchemy, pymysql")
    if ($teste.Codigo -ne 0) {
        Parar "Faltam bibliotecas do Python. Rode: .venv\Scripts\pip install -r requirements.txt"
    }
    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) {
        Parar "Node.js não encontrado. Instale o Node.js para abrir a tela do sistema."
    }
    if (-not (Test-Path $vite)) {
        Parar "Dependências da tela não instaladas. Na pasta frontend, rode: npm install"
    }

    # 2. Portas: só oferece fechar o que for do próprio GV5
    foreach ($porta in @($PortaApi, $PortaTela)) {
        foreach ($processo in @(Processos-Na-Porta $porta)) {
            if (-not $processo) { continue }
            if (-not (E-Do-GV5 $processo $porta)) {
                Parar ("A porta $porta está em uso por outro programa ($($processo.Name), " +
                       "processo $($processo.ProcessId)). Feche esse programa e abra o atalho de novo.")
            }
            Escrever "O GV5 já está aberto na porta $porta ($($processo.Name), processo $($processo.ProcessId))." "Yellow"
            $resposta = Read-Host "  Fechar essa execução e ligar a demonstração? (S/N)"
            if ($resposta -notmatch "^[sS]") { Parar "Nada foi alterado. A execução anterior continua aberta." }
            taskkill /PID $processo.ProcessId /T /F 2>$null | Out-Null
            Start-Sleep -Seconds 2
        }
    }

    # 3. Senha do MySQL, conferida com mensagem para cada problema
    $mensagens = @{
        11 = "O MySQL não está ligado ou não respondeu. Ligue o serviço MySQL e tente de novo."
        12 = "O banco $Banco não existe ou o usuário gv5 não tem acesso a ele. Veja a instalação da base de demonstração na documentação."
        13 = "O banco $Banco está sem alguma tabela. Rode banco/estrutura_apoio.sql nele pelo Workbench."
        14 = "Faltam bibliotecas do Python. Rode: .venv\Scripts\pip install -r requirements.txt"
    }
    $senhaJaDefinida = [bool]$env:GV5_DB_PASSWORD
    while ($true) {
        if (-not $env:GV5_DB_PASSWORD) {
            $segura = Read-Host "  Senha do MySQL, usuário gv5 (em branco para sair)" -AsSecureString
            $ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
            $env:GV5_DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
            if (-not $env:GV5_DB_PASSWORD) { Parar "Demonstração não iniciada." }
        }
        $verificacao = Executar-Python @("ferramentas\verificar_banco.py")
        if ($verificacao.Codigo -eq 0) { break }
        if ($verificacao.Codigo -eq 10 -and -not $senhaJaDefinida) {
            Escrever "Senha do MySQL incorreta. Use a senha do usuário gv5 do MySQL, não a do sistema." "Red"
            Remove-Item Env:GV5_DB_PASSWORD
            continue
        }
        if ($mensagens.ContainsKey($verificacao.Codigo)) { Parar $mensagens[$verificacao.Codigo] }
        if ($verificacao.Codigo -eq 10) { Parar "A senha do MySQL definida no ambiente está incorreta." }
        Parar "Não foi possível conferir o banco ($($verificacao.Saida)). Veja se o MySQL está funcionando."
    }
    Escrever "Conexão com o banco conferida." "Green"

    # 4. Primeiro uso: precisa existir um administrador ativo com acesso
    while ($verificacao.Saida -eq "0") {
        Write-Host ""
        Escrever "PRIMEIRO USO: crie o acesso de administrador." "White"
        Escrever "Informe nome, e-mail e uma senha nova, diferente da senha do MySQL."
        $anterior = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        & $python -m backend.criar_admin
        $ErrorActionPreference = $anterior
        $verificacao = Executar-Python @("ferramentas\verificar_banco.py")
        if ($verificacao.Saida -eq "0") {
            Escrever "O acesso não foi criado. Leia a mensagem acima." "Red"
            if ((Read-Host "  Tentar de novo? (S/N)") -notmatch "^[sS]") { Parar "Demonstração não iniciada." }
        }
    }

    # 5. Liga a API (única que recebe a senha) e depois a tela, sem a senha
    New-Item -ItemType Directory -Force $registro | Out-Null
    $script:iniciados += Start-Process $python -WindowStyle Hidden -PassThru `
        -ArgumentList "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "$PortaApi" `
        -RedirectStandardOutput "$registro\api.txt" -RedirectStandardError "$registro\api_erros.txt"
    Remove-Item Env:GV5_DB_PASSWORD

    $argumentos = @($vite, "--port", "$PortaTela", "--strictPort")
    if ($ConfigVite) { $argumentos += @("--config", $ConfigVite) }
    $script:iniciados += Start-Process $node.Source -WindowStyle Hidden -PassThru `
        -WorkingDirectory (Join-Path $raiz "frontend") -ArgumentList $argumentos `
        -RedirectStandardOutput "$registro\tela.txt" -RedirectStandardError "$registro\tela_erros.txt"

    # 6. Só abre o navegador quando a API e a tela respondem de verdade
    Escrever "Ligando..."
    $limite = (Get-Date).AddSeconds(90)
    while (-not ((Responde "http://127.0.0.1:$PortaApi/api/health") -and
                 (Responde "http://localhost:$PortaTela/"))) {
        if ((Get-Date) -gt $limite -or ($script:iniciados | Where-Object { $_.HasExited })) {
            Parar "O sistema não respondeu. Detalhes técnicos em $registro"
        }
        Start-Sleep -Milliseconds 700
    }

    if (-not $SemNavegador) { Start-Process "http://localhost:$PortaTela" }
    Write-Host ""
    Escrever "Pronto! A demonstração abriu no navegador." "Green"
    Escrever "Endereço: http://localhost:$PortaTela"
    Write-Host ""
    Escrever "Deixe esta janela aberta enquanto usar o sistema." "Yellow"
    Read-Host "  Para desligar a demonstração, aperte Enter aqui"
    Escrever "Demonstração desligada."
    Start-Sleep -Seconds 1
} catch {
    if ("$_" -ne "parar") {
        Write-Host ""
        Escrever "Erro inesperado: $($_.Exception.Message)" "Red"
    }
    Write-Host ""
    Read-Host "  Aperte Enter para fechar"
    exit 2
} finally {
    # Vale para Enter, erro e Ctrl+C. Fechar a janela no X não passa por
    # aqui: na próxima vez, o passo 2 reconhece e oferece fechar o que ficou.
    Encerrar-Iniciados
    Remove-Item Env:GV5_DB_PASSWORD -ErrorAction SilentlyContinue
}
