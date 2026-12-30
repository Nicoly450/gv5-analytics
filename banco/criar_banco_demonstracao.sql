-- GV5 Analytics: cria o banco vazio da demonstração.
-- Executar uma vez no MySQL Workbench, com a conexão root.
-- Não altera o banco gv5_analytics nem nenhuma senha.

CREATE DATABASE IF NOT EXISTS gv5_demo
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

GRANT ALL PRIVILEGES ON gv5_demo.* TO 'gv5'@'localhost';

-- Conferência: deve aparecer uma linha com gv5_demo.
SHOW DATABASES LIKE 'gv5_demo';
