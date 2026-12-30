# Carrega o arquivo .env da raiz do projeto nesta janela do PowerShell.
# Uso, na raiz do projeto:  . .\ferramentas\carregar_env.ps1

$arquivo = Join-Path (Split-Path $PSScriptRoot -Parent) ".env"

if (-not (Test-Path $arquivo)) {
    Write-Host "Arquivo .env nao encontrado. Copie .env.example para .env e defina a senha." -ForegroundColor Red
    return
}

foreach ($linha in Get-Content $arquivo -Encoding UTF8) {
    if ($linha -match '^\s*(GV5_\w+)\s*=\s*(.*?)\s*$') {
        [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], "Process")
    }
}

Write-Host "Configuracao carregada: banco $env:GV5_DB_NAME em $env:GV5_DB_HOST, porta $env:GV5_DB_PORT."
