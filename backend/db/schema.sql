-- ==========================================================================
-- Discalculando — Schema PostgreSQL (Espelho relacional do schema v3)
-- Alinhado a RF01–RF09, RN01–RN08, RNF05/RNF07 e Quadro 1 (Vieira, 2004)
-- Compatível com PostgreSQL 15+
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Tipos enumerados
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'perfil_usuario') THEN
    CREATE TYPE perfil_usuario AS ENUM (
      'ADMIN',
      'PREFEITURA',
      'ESCOLA',
      'PROFESSOR',
      'ALUNO'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'modo_ensino_jogo') THEN
    CREATE TYPE modo_ensino_jogo AS ENUM ('fund1', 'fund2');
  END IF;
END $$;

-- Função auxiliar para manter updated_at sincronizado
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================================================
-- 1. PREFEITURAS (RF02 / RF03 · RN01, RN04, RN05, RN06)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS prefeituras (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscricao               VARCHAR(32)  NOT NULL UNIQUE,
  nome                    VARCHAR(180) NOT NULL,
  cnpj                    CHAR(14)     NOT NULL UNIQUE CHECK (cnpj ~ '^[0-9]{14}$'),
  funcionario_responsavel VARCHAR(160) NOT NULL,
  email                   VARCHAR(180) NOT NULL,
  telefone                VARCHAR(24)  NOT NULL,
  endereco                VARCHAR(220) NOT NULL,
  cidade                  VARCHAR(120) NOT NULL,
  estado                  CHAR(2)      NOT NULL DEFAULT 'SP',
  cep                     CHAR(8)      NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  ativo                   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prefeituras_nome ON prefeituras (LOWER(nome));

DROP TRIGGER IF EXISTS trg_prefeituras_updated_at ON prefeituras;
CREATE TRIGGER trg_prefeituras_updated_at
  BEFORE UPDATE ON prefeituras
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ==========================================================================
-- 2. ESCOLAS (RF04 / RF05 · RN02 vínculo obrigatório com Prefeitura)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS escolas (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prefeitura_id           UUID         NOT NULL REFERENCES prefeituras(id) ON DELETE RESTRICT,
  inscricao               VARCHAR(32)  NOT NULL UNIQUE,
  nome                    VARCHAR(180) NOT NULL,
  cnpj                    CHAR(14)     NOT NULL UNIQUE CHECK (cnpj ~ '^[0-9]{14}$'),
  funcionario_responsavel VARCHAR(160) NOT NULL,
  email                   VARCHAR(180) NOT NULL,
  telefone                VARCHAR(24)  NOT NULL,
  endereco                VARCHAR(220) NOT NULL,
  cidade                  VARCHAR(120) NOT NULL,
  estado                  CHAR(2)      NOT NULL DEFAULT 'SP',
  cep                     CHAR(8)      NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  ativo                   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_escolas_prefeitura ON escolas (prefeitura_id);
CREATE INDEX IF NOT EXISTS idx_escolas_nome ON escolas (LOWER(nome));

DROP TRIGGER IF EXISTS trg_escolas_updated_at ON escolas;
CREATE TRIGGER trg_escolas_updated_at
  BEFORE UPDATE ON escolas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ==========================================================================
-- 3. TURMAS (agrupamento pedagógico para Taxa de Acerto por Turma)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS turmas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  escola_id   UUID        NOT NULL REFERENCES escolas(id) ON DELETE RESTRICT,
  nome        VARCHAR(80) NOT NULL,
  serie_slug  VARCHAR(20) NOT NULL, -- ex.: '1-ano', '2-ano', '3-ano'
  ano_letivo  SMALLINT    NOT NULL CHECK (ano_letivo BETWEEN 2020 AND 2100),
  turno       VARCHAR(24) NOT NULL DEFAULT 'manha',
  ativo       BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_turmas_escola_nome_ano UNIQUE (escola_id, nome, ano_letivo)
);

CREATE INDEX IF NOT EXISTS idx_turmas_escola ON turmas (escola_id);

DROP TRIGGER IF EXISTS trg_turmas_updated_at ON turmas;
CREATE TRIGGER trg_turmas_updated_at
  BEFORE UPDATE ON turmas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ==========================================================================
-- 4. USUÁRIOS (Unifica credenciais e perfis RBAC + RN01/RN04/RN05/RN06)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscricao               VARCHAR(32)    NOT NULL UNIQUE,
  perfil                  perfil_usuario NOT NULL,
  nome                    VARCHAR(180)   NOT NULL,
  login                   VARCHAR(120)   NOT NULL UNIQUE,
  email                   VARCHAR(180),
  matricula               VARCHAR(48),
  password_hash           TEXT           NOT NULL,
  must_change_password    BOOLEAN        NOT NULL DEFAULT FALSE, -- RN01 (1º acesso Prefeitura)
  prefeitura_id           UUID           REFERENCES prefeituras(id) ON DELETE RESTRICT,
  escola_id               UUID           REFERENCES escolas(id) ON DELETE RESTRICT,
  turma_id                UUID           REFERENCES turmas(id) ON DELETE SET NULL,
  professor_responsavel_id UUID          REFERENCES usuarios(id) ON DELETE SET NULL,
  data_nascimento         DATE,
  sexo                    CHAR(1)        CHECK (sexo IS NULL OR sexo IN ('F', 'M', 'O')),
  serie_slug              VARCHAR(20),
  responsavel_nome        VARCHAR(160),
  telefone                VARCHAR(24),
  endereco                VARCHAR(220),
  cidade                  VARCHAR(120),
  estado                  CHAR(2)        DEFAULT 'SP',
  dificuldades_quadro1    JSONB          NOT NULL DEFAULT '[]'::jsonb, -- Quadro 1 (Vieira, 2004)
  observacoes_pedagogicas TEXT,
  ultimo_login_em         TIMESTAMPTZ,
  ativo                   BOOLEAN        NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_usuarios_perfil_matricula UNIQUE (perfil, matricula),
  CONSTRAINT chk_dificuldades_array CHECK (jsonb_typeof(dificuldades_quadro1) = 'array')
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ultimo_login_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_usuarios_perfil ON usuarios (perfil);
CREATE INDEX IF NOT EXISTS idx_usuarios_prefeitura ON usuarios (prefeitura_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_escola ON usuarios (escola_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_turma ON usuarios (turma_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_nome ON usuarios (LOWER(nome));

DROP TRIGGER IF EXISTS trg_usuarios_updated_at ON usuarios;
CREATE TRIGGER trg_usuarios_updated_at
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ==========================================================================
-- 4.1. PROFESSOR ↔ ESCOLAS (RN03 — relacionamento N:N)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS professor_escolas (
  professor_id UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  escola_id    UUID        NOT NULL REFERENCES escolas(id) ON DELETE RESTRICT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (professor_id, escola_id)
);

CREATE INDEX IF NOT EXISTS idx_prof_escolas_escola ON professor_escolas (escola_id);

-- ==========================================================================
-- 5. PASSWORD RESET TOKENS (RF01 / RF03 / RF05 / RF07 — sem expor senha real)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  protocolo   VARCHAR(24) NOT NULL UNIQUE,
  token_hash  TEXT        NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_usuario ON password_reset_tokens (usuario_id);
CREATE INDEX IF NOT EXISTS idx_pwd_reset_expires ON password_reset_tokens (expires_at);

-- ==========================================================================
-- 6. GAME SESSIONS (Espelho exato do schema v3 do front-end)
-- Atividades: 1=Números, 2=Ligar Pontos, 3=Sequência, 4=Adição,
--             5=Subtração, 6=Multiplicação, 7=Divisão
-- ==========================================================================
CREATE TABLE IF NOT EXISTS game_sessions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id     UUID             NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  escola_id      UUID             REFERENCES escolas(id) ON DELETE SET NULL,
  turma_id       UUID             REFERENCES turmas(id) ON DELETE SET NULL,
  atividade_id   SMALLINT         NOT NULL CHECK (atividade_id BETWEEN 1 AND 7),
  atividade_slug VARCHAR(32)      NOT NULL CHECK (
    atividade_slug IN (
      'numeros',
      'ligar-pontos',
      'sequencia',
      'adicao',
      'subtracao',
      'multiplicacao',
      'divisao'
    )
  ),
  modo_ensino    modo_ensino_jogo NOT NULL DEFAULT 'fund1',
  acertos        INTEGER          NOT NULL DEFAULT 0 CHECK (acertos >= 0),
  erros          INTEGER          NOT NULL DEFAULT 0 CHECK (erros >= 0),
  xp_ganho       INTEGER          NOT NULL DEFAULT 0 CHECK (xp_ganho >= 0),
  combo_max      INTEGER          NOT NULL DEFAULT 0 CHECK (combo_max >= 0),
  duracao_seg    INTEGER          NOT NULL DEFAULT 0 CHECK (duracao_seg >= 0),
  payload_json   JSONB            NOT NULL DEFAULT '{}'::jsonb,
  played_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_game_sessions_payload_obj CHECK (jsonb_typeof(payload_json) = 'object')
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_usuario ON game_sessions (usuario_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_sessions_escola ON game_sessions (escola_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_sessions_turma ON game_sessions (turma_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_atividade ON game_sessions (atividade_id);

-- ==========================================================================
-- 7. AUDIT LOGS (Rastreabilidade RN08, troca de senha RN01 e alterações RBAC)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID           REFERENCES usuarios(id) ON DELETE SET NULL,
  actor_perfil  perfil_usuario,
  action        VARCHAR(64)    NOT NULL,
  entity        VARCHAR(48)    NOT NULL,
  entity_id     UUID,
  request_id    VARCHAR(64),
  ip_address    INET,
  metadata_json JSONB          NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity, entity_id);
