-- ==========================================================================
-- Discalculando — Seed Inicial de Demonstração (Dados Fictícios)
-- Espelha as contas de demonstração do Modo Demo (localStorage) para testes
-- locais em PostgreSQL.
--
-- IMPORTANTE: Os valores em `password_hash` abaixo são placeholders bcrypt
-- ilustrativos para ambiente local. Antes de autenticar em produção, gere
-- hashes reais com `bcryptjs` (`bcrypt.hash(senha, 12)`).
--
-- Contas demo correspondentes:
--   ADMIN:       admin            (acesso global)
--   PREFEITURA:  pref.ourinhos    (must_change_password = TRUE -> RN01)
--   PREFEITURA:  pref.saltogrande (ativa)
--   ESCOLA:      esc.adelaide     (EMEF Prof.ª Adelaide Pedroso Racanello)
--   PROFESSOR:   prof.anapaula    (N:N vinculada a 2 escolas — RN03)
--   ALUNO:       ra-2024001       (Lucas Gabriel Oliveira — 3º Ano)
--   ALUNO:       ra-2024002       (Sofia Helena Santos — 2º Ano)
-- ==========================================================================

BEGIN;

-- 1. Prefeituras
INSERT INTO prefeituras (
  id, inscricao, nome, cnpj, funcionario_responsavel, email, telefone, endereco, cidade, estado, cep
) VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'PREF-2024-0001',
    'Prefeitura Municipal de Ourinhos (SME)',
    '46223723000147',
    'Secretaria Municipal de Educação',
    'educacao@ourinhos.sp.gov.br',
    '(14) 3302-6000',
    'Rua Nove de Julho, 520 - Centro',
    'Ourinhos',
    'SP',
    '19900070'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'PREF-2024-0002',
    'Prefeitura Municipal de Salto Grande',
    '46211686000160',
    'Departamento Municipal de Educação',
    'educacao@saltogrande.sp.gov.br',
    '(14) 3378-1500',
    'Rua Rui Barbosa, 300 - Centro',
    'Salto Grande',
    'SP',
    '19920000'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Escolas (RN02 — vinculadas a Prefeituras)
INSERT INTO escolas (
  id, prefeitura_id, inscricao, nome, cnpj, funcionario_responsavel, email, telefone, endereco, cidade, estado, cep
) VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'ESC-2024-0001',
    'EMEF Prof.ª Adelaide Pedroso Racanello',
    '01234567000189',
    'Maria Helena Costa',
    'adelaide@ourinhos.sp.gov.br',
    '(14) 3322-4110',
    'Rua dos Expedicionários, 850 - Vila Odilon',
    'Ourinhos',
    'SP',
    '19905010'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'ESC-2024-0002',
    'EMEF Prof. Carmelino José Dalsenter',
    '02345678000190',
    'José Roberto Almeida',
    'carmelino@ourinhos.sp.gov.br',
    '(14) 3324-2250',
    'Av. Jacinto Ferreira de Sá, 440 - Jardim Matilde',
    'Ourinhos',
    'SP',
    '19907100'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Turmas
INSERT INTO turmas (id, escola_id, nome, serie_slug, ano_letivo, turno) VALUES
  (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '3º Ano A — Sala de Recurso',
    '3-ano',
    2026,
    'manha'
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    '2º Ano B — Sala de Recurso',
    '2-ano',
    2026,
    'tarde'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Usuários (ADMIN, PREFEITURA, ESCOLA, PROFESSOR, ALUNO)
INSERT INTO usuarios (
  id, inscricao, perfil, nome, login, email, matricula, password_hash,
  must_change_password, prefeitura_id, escola_id, turma_id,
  professor_responsavel_id, data_nascimento, sexo, serie_slug,
  responsavel_nome, telefone, cidade, estado,
  dificuldades_quadro1, observacoes_pedagogicas
) VALUES
  (
    '40000000-0000-4000-8000-000000000001',
    'ADM-2024-0001',
    'ADMIN',
    'Administrador do Projeto',
    'admin',
    'admin@discalculando.fatec.sp.gov.br',
    NULL,
    '$2b$12$DEMOPLACEHOLDERHASHADMIN000000000000000000000000000000',
    FALSE,
    NULL, NULL, NULL, NULL,
    NULL, NULL, NULL, NULL,
    '(14) 3322-0000', 'Ourinhos', 'SP',
    '[]'::jsonb,
    NULL
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    'USR-PREF-0001',
    'PREFEITURA',
    'Prefeitura Municipal de Ourinhos (SME)',
    'pref.ourinhos',
    'educacao@ourinhos.sp.gov.br',
    NULL,
    '$2b$12$DEMOPLACEHOLDERHASHPREF1000000000000000000000000000000',
    TRUE, -- RN01: exige troca de senha no 1º acesso
    '10000000-0000-4000-8000-000000000001', NULL, NULL, NULL,
    NULL, NULL, NULL, NULL,
    '(14) 3302-6000', 'Ourinhos', 'SP',
    '[]'::jsonb,
    NULL
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    'USR-PREF-0002',
    'PREFEITURA',
    'Prefeitura Municipal de Salto Grande',
    'pref.saltogrande',
    'educacao@saltogrande.sp.gov.br',
    NULL,
    '$2b$12$DEMOPLACEHOLDERHASHPREF2000000000000000000000000000000',
    FALSE,
    '10000000-0000-4000-8000-000000000002', NULL, NULL, NULL,
    NULL, NULL, NULL, NULL,
    '(14) 3378-1500', 'Salto Grande', 'SP',
    '[]'::jsonb,
    NULL
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    'USR-ESC-0001',
    'ESCOLA',
    'EMEF Prof.ª Adelaide Pedroso Racanello',
    'esc.adelaide',
    'adelaide@ourinhos.sp.gov.br',
    NULL,
    '$2b$12$DEMOPLACEHOLDERHASHESC10000000000000000000000000000000',
    FALSE,
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    NULL, NULL,
    NULL, NULL, NULL, NULL,
    '(14) 3322-4110', 'Ourinhos', 'SP',
    '[]'::jsonb,
    NULL
  ),
  (
    '40000000-0000-4000-8000-000000000005',
    'PROF-2024-0001',
    'PROFESSOR',
    'Ana Paula Ferreira',
    'prof.anapaula',
    'anapaula@ourinhos.sp.gov.br',
    'PROF-1001',
    '$2b$12$DEMOPLACEHOLDERHASHPROF1000000000000000000000000000000',
    FALSE,
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    NULL, NULL,
    NULL, NULL, '1-ano', NULL,
    '(14) 99711-2233', 'Ourinhos', 'SP',
    '[]'::jsonb,
    NULL
  ),
  (
    '40000000-0000-4000-8000-000000000006',
    'ALU-2024-0001',
    'ALUNO',
    'Lucas Gabriel Oliveira',
    'ra-2024001',
    'mariana.oliveira@exemplo.com',
    'RA-2024001',
    '$2b$12$DEMOPLACEHOLDERHASHALU10000000000000000000000000000000',
    FALSE,
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000005',
    '2015-04-12', 'M', '3-ano',
    'Mariana Oliveira', '(14) 99812-3344', 'Ourinhos', 'SP',
    '["Dificuldade na identificação de números","Dificuldade no cálculo"]'::jsonb,
    'Confunde os algarismos 6 e 9 em exercícios rápidos.'
  ),
  (
    '40000000-0000-4000-8000-000000000007',
    'ALU-2024-0002',
    'ALUNO',
    'Sofia Helena Santos',
    'ra-2024002',
    'roberto.santos@exemplo.com',
    'RA-2024002',
    '$2b$12$DEMOPLACEHOLDERHASHALU20000000000000000000000000000000',
    FALSE,
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000005',
    '2016-08-25', 'F', '2-ano',
    'Roberto Santos', '(14) 99788-9900', 'Ourinhos', 'SP',
    '["Dificuldade na leitura e escrita de números","Dificuldade na compreensão de conceitos matemáticos"]'::jsonb,
    'Responde muito bem ao apoio visual com bolinhas e leitura em voz alta.'
  )
ON CONFLICT (id) DO NOTHING;

-- 4.1. Vínculo N:N Professor ↔ Escolas (RN03)
INSERT INTO professor_escolas (professor_id, escola_id) VALUES
  ('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002')
ON CONFLICT DO NOTHING;

-- 5. Sessões iniciais de jogo (espelho schema v3)
INSERT INTO game_sessions (
  id, usuario_id, escola_id, turma_id, atividade_id, atividade_slug,
  modo_ensino, acertos, erros, xp_ganho, combo_max, duracao_seg, payload_json
) VALUES
  (
    '50000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    4, 'adicao', 'fund1', 5, 1, 75, 4, 140,
    '{"usouComoFazer": true, "usouTts": false}'::jsonb
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    2, 'ligar-pontos', 'fund1', 2, 0, 50, 2, 95,
    '{"desenhosConcluidos": ["numero-0-oval", "numero-1"]}'::jsonb
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000002',
    3, 'sequencia', 'fund1', 6, 2, 90, 3, 165,
    '{"tamanhoSequencia": 6, "usouTts": true}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Registro inicial em audit_logs
INSERT INTO audit_logs (id, actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json) VALUES
  (
    '60000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'ADMIN',
    'SEED_INIT',
    'system',
    NULL,
    'seed-initial-v3',
    '{"schemaVersion": 3, "origem": "db/seed.sql"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
