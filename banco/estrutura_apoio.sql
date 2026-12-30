-- GV5 Analytics: tabelas de apoio (IDs e autenticação).
-- Executar depois de etl.py e modelagem.py. Pode ser repetido sem perder dados.
--
-- ATENÇÃO: o script roda no banco selecionado no momento. No Workbench,
-- dê duplo clique no banco certo (gv5_analytics ou gv5_demo) antes de
-- executar e confira o nome na primeira linha do resultado. Sem banco
-- selecionado, o MySQL recusa a primeira tabela e nada é criado.

SELECT DATABASE() AS banco_selecionado;

CREATE TABLE IF NOT EXISTS controle_ids (
    tabela VARCHAR(50) NOT NULL,
    ultimo_id BIGINT NOT NULL,
    PRIMARY KEY (tabela)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS auth_credenciais (
    usuario_id BIGINT NOT NULL,
    email_login VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    atualizado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id),
    UNIQUE KEY uk_auth_email (email_login),
    CONSTRAINT fk_auth_credencial_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS auth_sessoes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    criada_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    expira_em DATETIME NOT NULL,
    revogada_em DATETIME DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_auth_token (token_hash),
    KEY idx_auth_sessao_usuario (usuario_id),
    KEY idx_auth_expiracao (expira_em),
    CONSTRAINT fk_auth_sessao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS auth_acessos (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT DEFAULT NULL,
    evento VARCHAR(40) NOT NULL,
    data_hora TIMESTAMP(6) NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_auth_acesso_usuario (usuario_id),
    KEY idx_auth_acesso_data (data_hora),
    CONSTRAINT fk_auth_acesso_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS auth_limites (
    chave CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    janela_inicio DATETIME NOT NULL,
    tentativas INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (chave),
    KEY idx_auth_limites_janela (janela_inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Contadores: nunca diminuem um valor existente.
INSERT INTO controle_ids (tabela, ultimo_id)
SELECT * FROM (
    SELECT 'usuarios' AS tabela, COALESCE(MAX(id), 0) AS maior FROM usuarios
    UNION ALL SELECT 'empresas', COALESCE(MAX(id), 0) FROM empresas
    UNION ALL SELECT 'clientes', COALESCE(MAX(id), 0) FROM clientes
    UNION ALL SELECT 'contratos', COALESCE(MAX(id), 0) FROM contratos
    UNION ALL SELECT 'negocios', COALESCE(MAX(id), 0) FROM negocios
    UNION ALL SELECT 'negocio_movimentos', COALESCE(MAX(id), 0) FROM negocio_movimentos
    UNION ALL SELECT 'tarefas', COALESCE(MAX(id), 0) FROM tarefas
    UNION ALL SELECT 'tarefa_movimentos', COALESCE(MAX(id), 0) FROM tarefa_movimentos
    UNION ALL SELECT 'reunioes', COALESCE(MAX(id), 0) FROM reunioes
    UNION ALL SELECT 'despesas', COALESCE(MAX(id), 0) FROM despesas
) AS atuais
ON DUPLICATE KEY UPDATE ultimo_id = GREATEST(ultimo_id, atuais.maior);
