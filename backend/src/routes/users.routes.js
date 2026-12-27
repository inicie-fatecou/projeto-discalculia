"use strict";

const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const { query, getPool } = require("../config/db");
const { AppError } = require("../middlewares/errorHandler");
const { VALID_ROLES, authenticateJWT, requireRoles, requireScope } = require("../middlewares/auth");

const router = express.Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CREATABLE_ROLES = {
  ADMIN: ["ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR", "ALUNO"],
  PREFEITURA: ["ESCOLA", "PROFESSOR", "ALUNO"],
  ESCOLA: ["PROFESSOR", "ALUNO"],
  PROFESSOR: ["ALUNO"]
};

const INSCRICAO_PREFIX = {
  ADMIN: "ADM",
  PREFEITURA: "USR-PREF",
  ESCOLA: "USR-ESC",
  PROFESSOR: "PROF",
  ALUNO: "ALU"
};

const USER_SELECT_COLUMNS = `
  u.id, u.inscricao, u.perfil, u.nome, u.login, u.email, u.matricula,
  u.must_change_password, u.prefeitura_id, u.escola_id, u.turma_id,
  u.professor_responsavel_id, u.data_nascimento, u.sexo, u.serie_slug,
  u.responsavel_nome, u.telefone, u.endereco, u.cidade, u.estado,
  u.dificuldades_quadro1, u.observacoes_pedagogicas, u.ultimo_login_em,
  u.ativo, u.created_at, u.updated_at,
  e.nome AS escola_nome,
  t.nome AS turma_nome,
  p.nome AS prefeitura_nome
`;

function isValidUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

function generateInscricao(perfil) {
  const prefix = INSCRICAO_PREFIX[perfil] || "USR";
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return prefix + "-" + year + "-" + suffix;
}

function formatUserRow(row, escolaIdsMap) {
  const mappedSchools = escolaIdsMap && escolaIdsMap[row.id];
  const escolaIds =
    Array.isArray(mappedSchools) && mappedSchools.length > 0
      ? mappedSchools
      : row.escola_id
        ? [row.escola_id]
        : [];

  return {
    id: row.id,
    inscricao: row.inscricao,
    perfil: row.perfil,
    nome: row.nome,
    login: row.login,
    email: row.email || null,
    matricula: row.matricula || null,
    mustChangePassword: Boolean(row.must_change_password),
    prefeituraId: row.prefeitura_id || null,
    prefeituraNome: row.prefeitura_nome || null,
    escolaId: row.escola_id || null,
    escolaNome: row.escola_nome || null,
    escolaIds: escolaIds,
    turmaId: row.turma_id || null,
    turmaNome: row.turma_nome || null,
    professorResponsavelId: row.professor_responsavel_id || null,
    dataNascimento: row.data_nascimento || null,
    sexo: row.sexo || null,
    serieSlug: row.serie_slug || null,
    responsavelNome: row.responsavel_nome || null,
    telefone: row.telefone || null,
    endereco: row.endereco || null,
    cidade: row.cidade || null,
    estado: row.estado || null,
    dificuldadesQuadro1: Array.isArray(row.dificuldades_quadro1) ? row.dificuldades_quadro1 : [],
    observacoesPedagogicas: row.observacoes_pedagogicas || null,
    ultimoLoginEm: row.ultimo_login_em || null,
    ativo: Boolean(row.ativo),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Carrega em lote os vínculos N:N (`professor_escolas`) para uma lista de professores (RN03).
 */
async function loadProfessorSchoolsMap(userRows, dbClient) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const profIds = userRows
    .filter(function (r) {
      return r.perfil === "PROFESSOR";
    })
    .map(function (r) {
      return r.id;
    });

  const map = {};
  if (profIds.length === 0) return map;

  const res = await exec(
    "SELECT professor_id, escola_id FROM professor_escolas WHERE professor_id = ANY($1::uuid[]) ORDER BY escola_id ASC",
    [profIds]
  );

  for (let i = 0; i < res.rows.length; i++) {
    const item = res.rows[i];
    if (!map[item.professor_id]) map[item.professor_id] = [];
    map[item.professor_id].push(item.escola_id);
  }
  return map;
}

/**
 * Verifica se o registro alvo está dentro do escopo RBAC do usuário autenticado.
 */
function canAccessTargetUser(actor, scope, targetRow, targetEscolaIds) {
  if (actor.perfil === "ADMIN") return true;
  if (actor.id === targetRow.id) return true;

  if (actor.perfil === "PREFEITURA") {
    if (targetRow.perfil === "ADMIN") return false;
    return Boolean(scope.prefeituraId && targetRow.prefeitura_id === scope.prefeituraId);
  }

  if (actor.perfil === "ESCOLA") {
    if (targetRow.perfil === "ADMIN" || targetRow.perfil === "PREFEITURA") return false;
    if (targetRow.escola_id && targetRow.escola_id === scope.escolaId) return true;
    if (
      targetRow.perfil === "PROFESSOR" &&
      Array.isArray(targetEscolaIds) &&
      targetEscolaIds.indexOf(scope.escolaId) !== -1
    ) {
      return true;
    }
    return false;
  }

  if (actor.perfil === "PROFESSOR") {
    if (targetRow.perfil !== "ALUNO") return false;
    const allowed = Array.isArray(scope.escolaIds) ? scope.escolaIds : [];
    return Boolean(targetRow.escola_id && allowed.indexOf(targetRow.escola_id) !== -1);
  }

  return false;
}

/**
 * Verifica se o ator pode gerenciar (editar/inativar/excluir) o perfil do alvo.
 */
function canManageTargetUser(actor, scope, targetRow, targetEscolaIds) {
  if (!canAccessTargetUser(actor, scope, targetRow, targetEscolaIds)) return false;
  if (actor.perfil === "ADMIN") return true;
  if (actor.id === targetRow.id) return true;

  const allowedTargets = CREATABLE_ROLES[actor.perfil] || [];
  return allowedTargets.indexOf(targetRow.perfil) !== -1;
}

/**
 * Valida `confirmPassword` contra o `password_hash` do usuário autenticado (RN08).
 */
async function verifyActorPassword(actorId, confirmPassword) {
  const pwd = String(confirmPassword || "");
  if (!pwd) {
    throw new AppError(
      400,
      "RN08_PASSWORD_REQUIRED",
      "Operação sensível exige 'confirmPassword' do usuário autenticado (RN08)."
    );
  }

  const actorRes = await query(
    "SELECT id, password_hash FROM usuarios WHERE id = $1 AND ativo = TRUE LIMIT 1",
    [actorId]
  );
  if (actorRes.rowCount === 0) {
    throw new AppError(401, "AUTH_USER_INACTIVE", "Usuário autenticado não encontrado ou inativo.");
  }

  const ok = await bcrypt.compare(pwd, actorRes.rows[0].password_hash);
  if (!ok) {
    throw new AppError(
      401,
      "RN08_INVALID_PASSWORD",
      "Senha de confirmação inválida para a operação solicitada (RN08)."
    );
  }
}

async function fetchUserById(userId, dbClient) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const res = await exec(
    "SELECT " +
      USER_SELECT_COLUMNS +
      " FROM usuarios u " +
      " LEFT JOIN escolas e ON e.id = u.escola_id " +
      " LEFT JOIN turmas t ON t.id = u.turma_id " +
      " LEFT JOIN prefeituras p ON p.id = u.prefeitura_id " +
      " WHERE u.id = $1 LIMIT 1",
    [userId]
  );
  return res.rows[0] || null;
}

function mapPgError(err) {
  if (!err || !err.code) return err;
  if (err.code === "23505") {
    return new AppError(
      409,
      "RN04_DUPLICATE_RECORD",
      "Já existe um cadastro com o mesmo login, inscrição ou matrícula para este perfil (RN04)."
    );
  }
  if (err.code === "23503") {
    return new AppError(
      409,
      "RN02_REFERENCE_CONFLICT",
      "Referência inválida ou registro protegido por vínculos existentes (Prefeitura/Escola/Turma)."
    );
  }
  if (err.code === "22P02") {
    return new AppError(400, "INVALID_INPUT_FORMAT", "Formato de identificador ou campo inválido.");
  }
  return err;
}

// Todas as rotas de gestão de usuários exigem JWT válido e RN01 concluída
router.use(authenticateJWT());

/**
 * GET /api/v1/users
 * Lista usuários visíveis conforme escopo RBAC (prefeitura_id / escola_id / N:N RN03)
 * ordenados alfabeticamente por nome em pt-BR (RN07).
 */
router.get(
  "/",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  async function (req, res, next) {
    try {
      const scope = req.scopeFilter;
      const rawLimit = Number(req.query.limit);
      const rawOffset = Number(req.query.offset);
      const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;
      const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

      const whereClauses = [];
      const params = [];

      if (scope.level === "PREFEITURA") {
        params.push(scope.prefeituraId);
        whereClauses.push("u.prefeitura_id = $" + params.length + " AND u.perfil <> 'ADMIN'");
      } else if (scope.level === "ESCOLA") {
        params.push(scope.escolaId);
        const idx = params.length;
        whereClauses.push(
          "u.perfil NOT IN ('ADMIN', 'PREFEITURA') AND (" +
            "u.escola_id = $" +
            idx +
            " OR (u.perfil = 'PROFESSOR' AND EXISTS (" +
            "SELECT 1 FROM professor_escolas pe WHERE pe.professor_id = u.id AND pe.escola_id = $" +
            idx +
            "))" +
            ")"
        );
      } else if (scope.level === "PROFESSOR") {
        if (!scope.escolaIds || scope.escolaIds.length === 0) {
          return res.status(200).json({
            ok: true,
            total: 0,
            users: [],
            scope: scope.level,
            requestId: req.requestId
          });
        }
        params.push(scope.escolaIds);
        whereClauses.push("u.perfil = 'ALUNO' AND u.escola_id = ANY($" + params.length + "::uuid[])");
      }

      if (req.query.perfil) {
        const perfilFilter = String(req.query.perfil).toUpperCase().trim();
        if (VALID_ROLES.indexOf(perfilFilter) === -1) {
          return next(
            new AppError(400, "INVALID_ROLE_FILTER", "Filtro 'perfil' inválido: " + perfilFilter)
          );
        }
        params.push(perfilFilter);
        whereClauses.push("u.perfil = $" + params.length);
      }

      if (req.query.ativo !== undefined) {
        const ativoStr = String(req.query.ativo).toLowerCase();
        if (ativoStr !== "true" && ativoStr !== "false") {
          return next(
            new AppError(400, "INVALID_STATUS_FILTER", "Filtro 'ativo' deve ser 'true' ou 'false'.")
          );
        }
        params.push(ativoStr === "true");
        whereClauses.push("u.ativo = $" + params.length);
      }

      if (req.query.q && String(req.query.q).trim()) {
        params.push("%" + String(req.query.q).trim() + "%");
        const qIdx = params.length;
        whereClauses.push(
          "(u.nome ILIKE $" +
            qIdx +
            " OR u.login ILIKE $" +
            qIdx +
            " OR COALESCE(u.matricula, '') ILIKE $" +
            qIdx +
            ")"
        );
      }

      const whereSql = whereClauses.length ? "WHERE " + whereClauses.join(" AND ") : "";
      const countRes = await query("SELECT COUNT(*)::int AS total FROM usuarios u " + whereSql, params);
      const total = countRes.rows[0] ? countRes.rows[0].total : 0;

      const listParams = params.concat([limit, offset]);
      const listSql =
        "SELECT " +
        USER_SELECT_COLUMNS +
        " FROM usuarios u " +
        " LEFT JOIN escolas e ON e.id = u.escola_id " +
        " LEFT JOIN turmas t ON t.id = u.turma_id " +
        " LEFT JOIN prefeituras p ON p.id = u.prefeitura_id " +
        whereSql +
        " ORDER BY LOWER(u.nome) ASC, u.nome ASC " +
        " LIMIT $" +
        (params.length + 1) +
        " OFFSET $" +
        (params.length + 2);

      const listRes = await query(listSql, listParams);
      const schoolsMap = await loadProfessorSchoolsMap(listRes.rows);
      const users = listRes.rows.map(function (row) {
        return formatUserRow(row, schoolsMap);
      });

      return res.status(200).json({
        ok: true,
        total: total,
        users: users,
        scope: scope.level,
        requestId: req.requestId
      });
    } catch (err) {
      return next(mapPgError(err));
    }
  }
);

/**
 * GET /api/v1/users/:id
 * Detalha um registro respeitando RBAC e escopo territorial/escolar (RN03).
 */
router.get("/:id", requireScope(), async function (req, res, next) {
  try {
    const targetId = req.params.id;
    if (!isValidUuid(targetId)) {
      return next(new AppError(400, "INVALID_USER_ID", "Identificador de usuário inválido (UUID esperado)."));
    }

    if (req.user.perfil === "ALUNO" && req.user.id !== targetId) {
      return next(
        new AppError(403, "RBAC_FORBIDDEN", "Aluno só pode consultar o próprio cadastro.")
      );
    }

    const row = await fetchUserById(targetId);
    if (!row) {
      return next(new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado."));
    }

    const schoolsMap = await loadProfessorSchoolsMap([row]);
    const targetSchools = schoolsMap[row.id] || [];

    if (!canAccessTargetUser(req.user, req.scopeFilter, row, targetSchools)) {
      return next(
        new AppError(
          403,
          "SCOPE_ACCESS_DENIED",
          "Você não possui permissão de escopo para acessar este usuário."
        )
      );
    }

    return res.status(200).json({
      ok: true,
      user: formatUserRow(row, schoolsMap),
      requestId: req.requestId
    });
  } catch (err) {
    return next(mapPgError(err));
  }
});

/**
 * POST /api/v1/users
 * Cria novo cadastro respeitando hierarquia RF02–RF09, RN01 (must_change_password = TRUE),
 * RN02 (Escola->Prefeitura), RN03 (Professor N:N), RN04 (unicidade) e RN06 (inscrição única).
 */
router.post(
  "/",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  async function (req, res, next) {
    let client = null;
    try {
      const body = req.body || {};
      const perfil = String(body.perfil || "").toUpperCase().trim();
      const nome = String(body.nome || "").trim();
      const login = String(body.login || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (!perfil || !nome || !login) {
        return next(
          new AppError(
            400,
            "USER_PAYLOAD_INVALID",
            "Campos obrigatórios ausentes: 'perfil', 'nome' e 'login'."
          )
        );
      }

      if (VALID_ROLES.indexOf(perfil) === -1) {
        return next(new AppError(400, "USER_INVALID_ROLE", "Perfil inválido: " + perfil));
      }

      const allowedToCreate = CREATABLE_ROLES[req.user.perfil] || [];
      if (allowedToCreate.indexOf(perfil) === -1) {
        return next(
          new AppError(
            403,
            "RBAC_CREATE_FORBIDDEN",
            "Perfil '" + req.user.perfil + "' não tem permissão para criar '" + perfil + "'."
          )
        );
      }

      if (password.length < 6) {
        return next(
          new AppError(
            400,
            "PASSWORD_VALIDATION_ERROR",
            "Informe 'password' com no mínimo 6 caracteres."
          )
        );
      }

      // Resolver escopo de prefeitura_id / escola_id / escolaIds (RN02 e RN03)
      let prefeituraId = body.prefeituraId || body.prefeitura_id || null;
      let escolaId = body.escolaId || body.escola_id || null;
      let turmaId = body.turmaId || body.turma_id || null;
      let professorResponsavelId =
        body.professorResponsavelId || body.professor_responsavel_id || null;

      let escolaIds = Array.isArray(body.escolaIds || body.escola_ids)
        ? (body.escolaIds || body.escola_ids).filter(Boolean)
        : [];

      if (req.user.perfil === "PREFEITURA") {
        prefeituraId = req.user.prefeituraId;
      } else if (req.user.perfil === "ESCOLA") {
        prefeituraId = req.user.prefeituraId;
        escolaId = req.user.escolaId;
        if (perfil === "PROFESSOR" && escolaIds.length === 0) {
          escolaIds = [req.user.escolaId];
        }
      } else if (req.user.perfil === "PROFESSOR") {
        prefeituraId = req.user.prefeituraId;
        professorResponsavelId = req.user.id;
        const allowedSchools = req.scopeFilter.escolaIds || [];
        if (!escolaId && allowedSchools.length > 0) {
          escolaId = allowedSchools[0];
        }
        if (!escolaId || allowedSchools.indexOf(escolaId) === -1) {
          return next(
            new AppError(
              403,
              "SCOPE_PROFESSOR_DENIED",
              "Professor só pode cadastrar alunos em escolas às quais está vinculado (RN03)."
            )
          );
        }
      }

      if (perfil === "PROFESSOR") {
        if (escolaId && escolaIds.indexOf(escolaId) === -1) {
          escolaIds.unshift(escolaId);
        }
        if (!escolaId && escolaIds.length > 0) {
          escolaId = escolaIds[0];
        }
      }

      const uuidChecks = [
        ["prefeituraId", prefeituraId],
        ["escolaId", escolaId],
        ["turmaId", turmaId],
        ["professorResponsavelId", professorResponsavelId]
      ];
      for (let i = 0; i < uuidChecks.length; i++) {
        if (uuidChecks[i][1] && !isValidUuid(uuidChecks[i][1])) {
          return next(
            new AppError(400, "INVALID_UUID", "Campo '" + uuidChecks[i][0] + "' deve ser um UUID válido.")
          );
        }
      }
      for (let j = 0; j < escolaIds.length; j++) {
        if (!isValidUuid(escolaIds[j])) {
          return next(
            new AppError(400, "INVALID_UUID", "Todos os itens de 'escolaIds' devem ser UUIDs válidos.")
          );
        }
      }

      // Validação de dificuldades_quadro1 (Quadro 1 — Vieira, 2004)
      const dificuldades = body.dificuldadesQuadro1 || body.dificuldades_quadro1 || [];
      if (!Array.isArray(dificuldades)) {
        return next(
          new AppError(
            400,
            "INVALID_DIFICULDADES",
            "Campo 'dificuldadesQuadro1' deve ser um array de strings."
          )
        );
      }

      // RN01: novos cadastros exigem troca de senha no 1º acesso por padrão
      const mustChangePassword =
        body.mustChangePassword !== undefined ? Boolean(body.mustChangePassword) : true;

      const inscricao =
        body.inscricao && String(body.inscricao).trim()
          ? String(body.inscricao).trim()
          : generateInscricao(perfil);
      const passwordHash = await bcrypt.hash(password, env.bcryptRounds || 12);

      const pool = getPool();
      client = await pool.connect();
      await client.query("BEGIN");

      // Validar que as escolas informadas pertencem à prefeitura do ator (quando aplicável)
      const schoolsToVerify = [];
      if (escolaId) schoolsToVerify.push(escolaId);
      for (let k = 0; k < escolaIds.length; k++) {
        if (schoolsToVerify.indexOf(escolaIds[k]) === -1) schoolsToVerify.push(escolaIds[k]);
      }

      if (schoolsToVerify.length > 0) {
        const schRes = await client.query(
          "SELECT id, prefeitura_id FROM escolas WHERE id = ANY($1::uuid[])",
          [schoolsToVerify]
        );
        if (schRes.rowCount !== schoolsToVerify.length) {
          throw new AppError(400, "RN02_SCHOOL_NOT_FOUND", "Uma ou mais escolas informadas não existem.");
        }
        if (req.user.perfil === "PREFEITURA") {
          for (let s = 0; s < schRes.rows.length; s++) {
            if (schRes.rows[s].prefeitura_id !== req.user.prefeituraId) {
              throw new AppError(
                403,
                "SCOPE_PREFEITURA_DENIED",
                "Não é permitido vincular usuário a escola de outro município."
              );
            }
          }
        }
        if (req.user.perfil === "ESCOLA") {
          for (let s = 0; s < schRes.rows.length; s++) {
            if (schRes.rows[s].id !== req.user.escolaId) {
              throw new AppError(
                403,
                "SCOPE_ESCOLA_DENIED",
                "Escola só pode vincular usuários à própria unidade escolar."
              );
            }
          }
        }
        if (!prefeituraId && schRes.rows[0]) {
          prefeituraId = schRes.rows[0].prefeitura_id;
        }
      }

      const insertRes = await client.query(
        `INSERT INTO usuarios (
           inscricao, perfil, nome, login, email, matricula, password_hash,
           must_change_password, prefeitura_id, escola_id, turma_id,
           professor_responsavel_id, data_nascimento, sexo, serie_slug,
           responsavel_nome, telefone, endereco, cidade, estado,
           dificuldades_quadro1, observacoes_pedagogicas
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11,
           $12, $13, $14, $15,
           $16, $17, $18, $19, $20,
           $21::jsonb, $22
         ) RETURNING id`,
        [
          inscricao,
          perfil,
          nome,
          login,
          body.email ? String(body.email).trim() : null,
          body.matricula ? String(body.matricula).trim() : null,
          passwordHash,
          mustChangePassword,
          prefeituraId,
          escolaId,
          turmaId,
          professorResponsavelId,
          body.dataNascimento || body.data_nascimento || null,
          body.sexo || null,
          body.serieSlug || body.serie_slug || null,
          body.responsavelNome || body.responsavel_nome || null,
          body.telefone || null,
          body.endereco || null,
          body.cidade || null,
          body.estado || "SP",
          JSON.stringify(dificuldades),
          body.observacoesPedagogicas || body.observacoes_pedagogicas || null
        ]
      );

      const createdId = insertRes.rows[0].id;

      // RN03: inserir vínculos N:N em professor_escolas
      if (perfil === "PROFESSOR" && escolaIds.length > 0) {
        for (let m = 0; m < escolaIds.length; m++) {
          await client.query(
            "INSERT INTO professor_escolas (professor_id, escola_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
            [createdId, escolaIds[m]]
          );
        }
      }

      await client.query(
        `INSERT INTO audit_logs (
           actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          req.user.id,
          req.user.perfil,
          "CREATE_USER",
          "usuarios",
          createdId,
          req.requestId || null,
          JSON.stringify({ perfil: perfil, login: login, mustChangePassword: mustChangePassword, escolaIds: escolaIds })
        ]
      );

      const fullRow = await fetchUserById(createdId, client);
      const schoolsMap = await loadProfessorSchoolsMap([fullRow], client);

      await client.query("COMMIT");

      return res.status(201).json({
        ok: true,
        user: formatUserRow(fullRow, schoolsMap),
        requestId: req.requestId
      });
    } catch (err) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (_rbErr) {
          // ignora erro secundário de rollback
        }
      }
      return next(mapPgError(err));
    } finally {
      if (client) client.release();
    }
  }
);

/**
 * PATCH /api/v1/users/:id
 * Atualiza campos editáveis respeitando escopo e RN05 (login imutável;
 * nome e matrícula imutáveis em PROFESSOR/ALUNO).
 */
router.patch(
  "/:id",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  async function (req, res, next) {
    let client = null;
    try {
      const targetId = req.params.id;
      if (!isValidUuid(targetId)) {
        return next(new AppError(400, "INVALID_USER_ID", "Identificador de usuário inválido (UUID esperado)."));
      }

      const existing = await fetchUserById(targetId);
      if (!existing) {
        return next(new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado."));
      }

      const existingSchoolsMap = await loadProfessorSchoolsMap([existing]);
      const existingEscolaIds = existingSchoolsMap[existing.id] || [];

      if (!canManageTargetUser(req.user, req.scopeFilter, existing, existingEscolaIds)) {
        return next(
          new AppError(
            403,
            "SCOPE_ACCESS_DENIED",
            "Você não possui permissão para editar este usuário."
          )
        );
      }

      const body = req.body || {};

      // RN05: campos imutáveis na edição
      if (body.login !== undefined && String(body.login).trim().toLowerCase() !== existing.login.toLowerCase()) {
        return next(
          new AppError(400, "RN05_IMMUTABLE_FIELD", "O campo 'login' é imutável após o cadastro (RN05).")
        );
      }
      if (existing.perfil === "PROFESSOR" || existing.perfil === "ALUNO") {
        if (body.nome !== undefined && String(body.nome).trim() !== existing.nome) {
          return next(
            new AppError(
              400,
              "RN05_IMMUTABLE_FIELD",
              "O campo 'nome' é imutável na edição de Professor/Aluno (RN05)."
            )
          );
        }
        if (
          body.matricula !== undefined &&
          String(body.matricula || "").trim() !== String(existing.matricula || "").trim()
        ) {
          return next(
            new AppError(
              400,
              "RN05_IMMUTABLE_FIELD",
              "O campo 'matricula' é imutável na edição de Professor/Aluno (RN05)."
            )
          );
        }
      }

      const updates = [];
      const params = [];
      const changedFields = [];

      function pushUpdate(col, val, isJsonb) {
        params.push(val);
        updates.push(col + " = $" + params.length + (isJsonb ? "::jsonb" : ""));
        changedFields.push(col);
      }

      if (body.nome !== undefined && existing.perfil !== "PROFESSOR" && existing.perfil !== "ALUNO") {
        const cleanNome = String(body.nome).trim();
        if (!cleanNome) {
          return next(new AppError(400, "INVALID_NOME", "O campo 'nome' não pode ficar vazio."));
        }
        pushUpdate("nome", cleanNome, false);
      }

      const simpleFieldMap = [
        ["email", "email"],
        ["telefone", "telefone"],
        ["endereco", "endereco"],
        ["cidade", "cidade"],
        ["estado", "estado"],
        ["sexo", "sexo"],
        ["serieSlug", "serie_slug"],
        ["serie_slug", "serie_slug"],
        ["responsavelNome", "responsavel_nome"],
        ["responsavel_nome", "responsavel_nome"],
        ["dataNascimento", "data_nascimento"],
        ["data_nascimento", "data_nascimento"],
        ["observacoesPedagogicas", "observacoes_pedagogicas"],
        ["observacoes_pedagogicas", "observacoes_pedagogicas"]
      ];

      const seenCols = {};
      for (let i = 0; i < simpleFieldMap.length; i++) {
        const key = simpleFieldMap[i][0];
        const col = simpleFieldMap[i][1];
        if (body[key] !== undefined && !seenCols[col]) {
          seenCols[col] = true;
          pushUpdate(col, body[key] === "" ? null : body[key], false);
        }
      }

      const turmaVal = body.turmaId !== undefined ? body.turmaId : body.turma_id;
      if (turmaVal !== undefined) {
        if (turmaVal !== null && turmaVal !== "" && !isValidUuid(turmaVal)) {
          return next(new AppError(400, "INVALID_UUID", "Campo 'turmaId' deve ser um UUID válido."));
        }
        pushUpdate("turma_id", turmaVal || null, false);
      }

      const difVal =
        body.dificuldadesQuadro1 !== undefined ? body.dificuldadesQuadro1 : body.dificuldades_quadro1;
      if (difVal !== undefined) {
        if (!Array.isArray(difVal)) {
          return next(
            new AppError(400, "INVALID_DIFICULDADES", "Campo 'dificuldadesQuadro1' deve ser um array.")
          );
        }
        pushUpdate("dificuldades_quadro1", JSON.stringify(difVal), true);
      }

      const newEscolaIds = body.escolaIds !== undefined ? body.escolaIds : body.escola_ids;
      const shouldUpdateProfSchools = existing.perfil === "PROFESSOR" && Array.isArray(newEscolaIds);

      if (shouldUpdateProfSchools) {
        for (let e = 0; e < newEscolaIds.length; e++) {
          if (!isValidUuid(newEscolaIds[e])) {
            return next(
              new AppError(400, "INVALID_UUID", "Todos os itens de 'escolaIds' devem ser UUIDs válidos.")
            );
          }
        }
        if (newEscolaIds.length > 0) {
          pushUpdate("escola_id", newEscolaIds[0], false);
        }
      }

      if (updates.length === 0 && !shouldUpdateProfSchools) {
        return next(
          new AppError(400, "NO_UPDATABLE_FIELDS", "Nenhum campo editável válido foi informado.")
        );
      }

      const pool = getPool();
      client = await pool.connect();
      await client.query("BEGIN");

      if (updates.length > 0) {
        params.push(targetId);
        await client.query(
          "UPDATE usuarios SET " + updates.join(", ") + " WHERE id = $" + params.length,
          params
        );
      }

      if (shouldUpdateProfSchools) {
        await client.query("DELETE FROM professor_escolas WHERE professor_id = $1", [targetId]);
        for (let m = 0; m < newEscolaIds.length; m++) {
          await client.query(
            "INSERT INTO professor_escolas (professor_id, escola_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
            [targetId, newEscolaIds[m]]
          );
        }
        changedFields.push("professor_escolas");
      }

      await client.query(
        `INSERT INTO audit_logs (
           actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          req.user.id,
          req.user.perfil,
          "UPDATE_USER",
          "usuarios",
          targetId,
          req.requestId || null,
          JSON.stringify({ fields: changedFields })
        ]
      );

      const updatedRow = await fetchUserById(targetId, client);
      const updatedSchoolsMap = await loadProfessorSchoolsMap([updatedRow], client);

      await client.query("COMMIT");

      return res.status(200).json({
        ok: true,
        user: formatUserRow(updatedRow, updatedSchoolsMap),
        requestId: req.requestId
      });
    } catch (err) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (_rbErr) {
          // ignora erro secundário de rollback
        }
      }
      return next(mapPgError(err));
    } finally {
      if (client) client.release();
    }
  }
);

/**
 * PATCH /api/v1/users/:id/status
 * Inativa ou reativa cadastro mediante confirmação de senha do ator (RN08) + registro em `audit_logs`.
 */
router.patch(
  "/:id/status",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  async function (req, res, next) {
    try {
      const targetId = req.params.id;
      if (!isValidUuid(targetId)) {
        return next(new AppError(400, "INVALID_USER_ID", "Identificador de usuário inválido (UUID esperado)."));
      }

      const body = req.body || {};
      if (typeof body.ativo !== "boolean") {
        return next(new AppError(400, "STATUS_INVALID", "Informe o campo booleano 'ativo'."));
      }

      // RN08: confirmação de senha do usuário autenticado obrigatória
      await verifyActorPassword(req.user.id, body.confirmPassword);

      const existing = await fetchUserById(targetId);
      if (!existing) {
        return next(new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado."));
      }

      const existingSchoolsMap = await loadProfessorSchoolsMap([existing]);
      const existingEscolaIds = existingSchoolsMap[existing.id] || [];

      if (!canManageTargetUser(req.user, req.scopeFilter, existing, existingEscolaIds)) {
        return next(
          new AppError(
            403,
            "SCOPE_ACCESS_DENIED",
            "Você não possui permissão para alterar o status deste usuário."
          )
        );
      }

      await query("UPDATE usuarios SET ativo = $1 WHERE id = $2", [body.ativo, targetId]);

      await query(
        `INSERT INTO audit_logs (
           actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          req.user.id,
          req.user.perfil,
          body.ativo ? "REACTIVATE_USER" : "DEACTIVATE_USER",
          "usuarios",
          targetId,
          req.requestId || null,
          JSON.stringify({
            targetLogin: existing.login,
            targetPerfil: existing.perfil,
            ativo: body.ativo
          })
        ]
      );

      const updated = await fetchUserById(targetId);
      const updatedSchoolsMap = await loadProfessorSchoolsMap([updated]);

      return res.status(200).json({
        ok: true,
        user: formatUserRow(updated, updatedSchoolsMap),
        requestId: req.requestId
      });
    } catch (err) {
      return next(mapPgError(err));
    }
  }
);

/**
 * DELETE /api/v1/users/:id
 * Exclusão definitiva mediante confirmação de senha do ator (RN08), integridade RN02 e `audit_logs`.
 */
router.delete(
  "/:id",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  async function (req, res, next) {
    try {
      const targetId = req.params.id;
      if (!isValidUuid(targetId)) {
        return next(new AppError(400, "INVALID_USER_ID", "Identificador de usuário inválido (UUID esperado)."));
      }

      const body = req.body || {};
      // RN08: confirmação de senha obrigatória
      await verifyActorPassword(req.user.id, body.confirmPassword);

      const existing = await fetchUserById(targetId);
      if (!existing) {
        return next(new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado."));
      }

      const existingSchoolsMap = await loadProfessorSchoolsMap([existing]);
      const existingEscolaIds = existingSchoolsMap[existing.id] || [];

      if (!canManageTargetUser(req.user, req.scopeFilter, existing, existingEscolaIds)) {
        return next(
          new AppError(
            403,
            "SCOPE_ACCESS_DENIED",
            "Você não possui permissão para excluir este usuário."
          )
        );
      }

      await query("DELETE FROM usuarios WHERE id = $1", [targetId]);

      await query(
        `INSERT INTO audit_logs (
           actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          req.user.id,
          req.user.perfil,
          "DELETE_USER",
          "usuarios",
          targetId,
          req.requestId || null,
          JSON.stringify({
            targetLogin: existing.login,
            targetPerfil: existing.perfil,
            targetNome: existing.nome
          })
        ]
      );

      return res.status(200).json({
        ok: true,
        deletedId: targetId,
        requestId: req.requestId
      });
    } catch (err) {
      return next(mapPgError(err));
    }
  }
);

module.exports = router;
