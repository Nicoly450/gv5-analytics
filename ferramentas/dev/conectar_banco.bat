@echo off
setlocal

title GV5 Analytics - Configuracao do MySQL

rem Configuracao de acesso ao MySQL para o ambiente de desenvolvimento

set "BIN="

rem Localizacao dos executaveis do MySQL

for /f "delims=" %%p in ('where mysql_config_editor 2^>nul') do (
    if not defined BIN set "BIN=%%~dpp"
)

if not defined BIN set "BIN=C:\Program Files\MySQL\MySQL Server 8.0\bin\"

if not exist "%BIN%mysql_config_editor.exe" (
    echo MySQL Config Editor nao encontrado.
    echo Verifique a instalacao do MySQL.
    pause
    exit /b 1
)

if not exist "%BIN%mysql.exe" (
    echo Cliente MySQL nao encontrado.
    echo Verifique a instalacao do MySQL.
    pause
    exit /b 1
)

rem Configuracao das credenciais

echo.
echo Digite a senha do usuario gv5 do MySQL.
echo A senha nao sera exibida durante a digitacao.
echo.

"%BIN%mysql_config_editor.exe" set --skip-warn --login-path=gv5 --host=localhost --port=3306 --user=gv5 --password

if errorlevel 1 (
    echo.
    echo Erro ao salvar as configuracoes de acesso.
    pause
    exit /b 1
)

rem Teste de conexao com o banco de demonstracao

echo.

"%BIN%mysql.exe" --login-path=gv5 -e "SELECT 1" gv5_demo >nul

if errorlevel 1 (
    echo Nao foi possivel conectar ao banco gv5_demo.
    echo Verifique as credenciais e a disponibilidade do servidor.
    pause
    exit /b 1
)

echo Conexao configurada e verificada com sucesso.
echo.

pause
endlocal
exit /b 0