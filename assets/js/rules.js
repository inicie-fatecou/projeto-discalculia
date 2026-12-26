/* ==========================================================================
   Discalculando — Regras de Negócio e Controle de Acesso (assets/js/rules.js)
   Etapa 4 — Conformidade completa com RF01–RF09 e RN01–RN08 (Apêndice 2):
   - RBAC por perfil (administrador, prefeitura, escola, professor, aluno)
   - RN01: Troca obrigatória de senha no 1º acesso da Prefeitura
   - RN02: Vínculo obrigatório de Escola a uma Prefeitura existente e ativa
   - RN03: Relacionamento N:N de Professor com múltiplas Escolas
   - RN04: Unicidade (login/CNPJ em Prefeitura/Escola; matrícula/aluno em Professor/Aluno)
   - RN05: Imutabilidade na edição (CNPJ/login; nome/matrícula)
   - RN06: Geração determinística e única de número de inscrição
   - RN07: Consultas ordenadas alfabeticamente por nome (pt-BR)
   - RN08: Autenticação e confirmação de senha para inativação ou exclusão
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var DEMO_ADMIN = {
    id: "admin-1",
    nome: "Administrador do Projeto",
    login: "admin",
    senha: "admin123",
    email: "admin@discalculando.edu.br",
    perfil: "administrador",
    entity: null,
    mustChangePassword: false
  };

  var PREFIX_BY_ENTITY = {
    prefeituras: "PREF",
    escolas: "ESC",
    professores: "PROF",
    alunos: "ALU"
  };

  function onlyDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function normalizeText(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function normalizeLogin(value) {
    return String(value || "").trim().toLowerCase();
  }

  function normalizeMatricula(value) {
    return String(value || "").trim().toUpperCase().replace(/\s+/g, "");
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  }

  function isValidCNPJ(cnpj) {
    return onlyDigits(cnpj).length === 14;
  }

  function isValidCEP(cep) {
    return onlyDigits(cep).length === 8;
  }

  function isValidPhone(phone) {
    var len = onlyDigits(phone).length;
    return len >= 10 && len <= 11;
  }

  function pad4(num) {
    return String(num).padStart(4, "0");
  }

  // ========================================================================
  // RBAC — Controle de Acesso por Perfil (RF01 a RF09)
  // ========================================================================
  function getPrefeituraSchoolIds(prefeituraId) {
    return App.storage
      .list("escolas", { includeInactive: true })
      .filter(function (e) {
        return e.prefeituraId === prefeituraId;
      })
      .map(function (e) {
        return e.id;
      });
  }

  function isRecordInScope(entity, record, session) {
    if (!session) return false;
    if (session.perfil === "administrador") return true;
    if (!record) return true;

    if (session.perfil === "prefeitura") {
      if (entity === "prefeituras") return record.id === session.id;
      if (entity === "escolas") return record.prefeituraId === session.id;
      if (entity === "professores") {
        var escIds = getPrefeituraSchoolIds(session.id);
        return Array.isArray(record.escolaIds) && record.escolaIds.some(function (id) {
          return escIds.indexOf(id) !== -1;
        });
      }
      if (entity === "alunos") {
        if (record.prefeituraId === session.id) return true;
        var escIdsAlu = getPrefeituraSchoolIds(session.id);
        return escIdsAlu.indexOf(record.escolaId) !== -1;
      }
    }

    if (session.perfil === "escola") {
      if (entity === "escolas") return record.id === session.id;
      if (entity === "professores") {
        return Array.isArray(record.escolaIds) && record.escolaIds.indexOf(session.id) !== -1;
      }
      if (entity === "alunos") return record.escolaId === session.id;
      return false;
    }

    if (session.perfil === "professor") {
      if (entity === "alunos") {
        if (record.professorId === session.id) return true;
        var prof = App.storage.getById("professores", session.id);
        return Boolean(prof && Array.isArray(prof.escolaIds) && prof.escolaIds.indexOf(record.escolaId) !== -1);
      }
      return false;
    }

    return false;
  }

  function canPerform(entity, action, record, explicitSession) {
    var session = explicitSession !== undefined ? explicitSession : App.storage.getSession();

    if (!session) {
      return {
        allowed: false,
        requiresLogin: true,
        reason: "Faça login (RF01) para acessar as funções de cadastro e gestão deste módulo."
      };
    }

    var role = session.perfil;

    if (role === "administrador") {
      return { allowed: true };
    }

    if (entity === "dashboard") {
      if (role === "aluno") {
        return {
          allowed: false,
          redirectToGames: true,
          reason: "O perfil Aluno acessa diretamente a área de Jogos e sua evolução pessoal."
        };
      }
      return { allowed: true };
    }

    if (entity === "perfil") {
      return { allowed: true };
    }

    if (entity === "portability") {
      if (action === "export") {
        if (role === "prefeitura" || role === "escola") return { allowed: true };
        return {
          allowed: false,
          reason: "A exportação de backup está disponível para Administrador, Prefeitura ou Escola."
        };
      }
      if (action === "import") {
        if (role === "prefeitura") return { allowed: true };
        return {
          allowed: false,
          reason: "Somente Administrador ou Prefeitura podem importar e sobrescrever a base JSON (RNF05/RNF07)."
        };
      }
    }

    if (role === "aluno") {
      return {
        allowed: false,
        reason: "O perfil Aluno possui acesso exclusivo à área de Jogos, sem permissões administrativas de cadastro (RF01)."
      };
    }

    if (role === "prefeitura") {
      if (entity === "prefeituras") {
        if (action === "create") {
          return {
            allowed: false,
            reason: "Cada prefeitura possui acesso somente à própria conta (RF02). Novas prefeituras são provisionadas pelo Administrador."
          };
        }
        if (record && !isRecordInScope("prefeituras", record, session)) {
          return { allowed: false, reason: "A Prefeitura só pode gerenciar o próprio cadastro (RF02/RF03)." };
        }
        return { allowed: true };
      }
      if (entity === "escolas") {
        if (record && !isRecordInScope("escolas", record, session)) {
          return { allowed: false, reason: "A Prefeitura só pode gerenciar escolas vinculadas a ela (RF04/RF05)." };
        }
        return { allowed: true };
      }
      if (entity === "professores" || entity === "alunos") {
        if (action === "view") return { allowed: true };
        return {
          allowed: false,
          reason:
            entity === "professores"
              ? "A Prefeitura pode consultar professores da sua rede (RF03), mas o cadastro/manutenção é feito pela Escola (RF06/RF07)."
              : "A Prefeitura pode consultar alunos da sua rede (RF03), mas o cadastro/manutenção é feito pelo Professor (RF08/RF09)."
        };
      }
    }

    if (role === "escola") {
      if (entity === "prefeituras") {
        return {
          allowed: false,
          reason: "O perfil Escola não possui acesso ao módulo de Prefeituras (RF02/RF05)."
        };
      }
      if (entity === "escolas") {
        if (action === "view") return { allowed: true };
        return {
          allowed: false,
          reason: "O cadastro e manutenção de Escolas são realizados pela Prefeitura (RF04/RF05)."
        };
      }
      if (entity === "professores") {
        if (record && !isRecordInScope("professores", record, session)) {
          return { allowed: false, reason: "A Escola só pode gerenciar professores vinculados à sua unidade (RF06/RF07)." };
        }
        return { allowed: true };
      }
      if (entity === "alunos") {
        if (record && !isRecordInScope("alunos", record, session)) {
          return { allowed: false, reason: "A Escola só pode acessar alunos matriculados em sua unidade (RF05/RF08)." };
        }
        return { allowed: true };
      }
    }

    if (role === "professor") {
      if (entity === "alunos") {
        if (record && !isRecordInScope("alunos", record, session)) {
          return { allowed: false, reason: "O Professor só pode gerenciar alunos vinculados às suas turmas/escolas (RF08/RF09)." };
        }
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: "Conforme RF06/RF08, o perfil Professor tem acesso administrativo apenas ao módulo de Alunos."
      };
    }

    return { allowed: false, reason: "Perfil sem permissão para esta operação." };
  }

  function getRoleCapabilities(session) {
    var entities = ["prefeituras", "escolas", "professores", "alunos"];
    var caps = {};
    entities.forEach(function (ent) {
      caps[ent] = {
        view: canPerform(ent, "view", null, session).allowed,
        create: canPerform(ent, "create", null, session).allowed,
        update: canPerform(ent, "update", null, session).allowed,
        inactivate: canPerform(ent, "inactivate", null, session).allowed,
        delete: canPerform(ent, "delete", null, session).allowed
      };
    });
    caps.portability = {
      export: canPerform("portability", "export", null, session).allowed,
      import: canPerform("portability", "import", null, session).allowed
    };
    caps.dashboard = {
      view: canPerform("dashboard", "view", null, session).allowed
    };
    return caps;
  }

  // RN06 — Geração determinística e única de número de inscrição
  function generateRegistrationNumber(entity) {
    var prefix = PREFIX_BY_ENTITY[entity] || "REG";
    var year = new Date().getFullYear();
    var existing = App.storage.list(entity, { includeInactive: true });
    var existingSet = {};
    existing.forEach(function (item) {
      if (item.inscricao) existingSet[item.inscricao] = true;
    });

    var code = "";
    var attempts = 0;
    do {
      var seq = App.storage.nextCounter(entity);
      code = prefix + "-" + year + "-" + pad4(seq);
      attempts += 1;
    } while (existingSet[code] && attempts < 1000);

    return code;
  }

  // RN07 — Ordenação alfabética por nome em pt-BR
  function listSorted(entity, options) {
    var items = App.storage.list(entity, options);
    return items.sort(function (a, b) {
      return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR", {
        sensitivity: "base"
      });
    });
  }

  // Listagem ordenada alfabeticamente (RN07) respeitando escopo do perfil logado (RF01–RF09)
  function listVisible(entity, options) {
    var session = App.storage.getSession();
    var perm = canPerform(entity, "view", null, session);
    if (!perm.allowed) return [];
    var items = listSorted(entity, options);
    if (session.perfil === "administrador") return items;
    return items.filter(function (rec) {
      return isRecordInScope(entity, rec, session);
    });
  }

  // Partidas de jogo visíveis conforme RBAC (ordenadas da mais recente para a mais antiga)
  function listVisibleGameSessions() {
    var session = App.storage.getSession();
    if (!session) return [];
    var all = App.storage.list("gameSessions", { includeInactive: true });

    var filtered;
    if (session.perfil === "administrador") {
      filtered = all;
    } else if (session.perfil === "aluno") {
      filtered = all.filter(function (gs) {
        return gs.alunoId === session.id || normalizeLogin(gs.usuarioLogin) === normalizeLogin(session.login);
      });
    } else {
      var visibleAlunoIds = listVisible("alunos", { includeInactive: true }).map(function (a) {
        return a.id;
      });
      filtered = all.filter(function (gs) {
        return (
          (gs.alunoId && visibleAlunoIds.indexOf(gs.alunoId) !== -1) ||
          normalizeLogin(gs.usuarioLogin) === normalizeLogin(session.login)
        );
      });
    }

    return filtered.sort(function (a, b) {
      return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
    });
  }

  // Atualização de dados permitidos do próprio usuário logado (respeitando RN05)
  function updateOwnProfile(payload) {
    var session = App.storage.getSession();
    if (!session) {
      return { ok: false, errors: { _form: "Faça login para editar sua conta." } };
    }
    if (!session.entity) {
      return {
        ok: false,
        errors: { _form: "A conta Administrador de demonstração possui dados fixos em memória." }
      };
    }

    var record = App.storage.getById(session.entity, session.id);
    if (!record) {
      return { ok: false, errors: { _form: "Registro da conta não encontrado." } };
    }

    if (session.perfil === "prefeitura") {
      var mergedPref = Object.assign({}, record, {
        nome: payload.nome !== undefined ? payload.nome : record.nome,
        funcionarioResponsavel: payload.funcionarioResponsavel !== undefined ? payload.funcionarioResponsavel : record.funcionarioResponsavel,
        email: payload.email !== undefined ? payload.email : record.email,
        telefone: payload.telefone !== undefined ? payload.telefone : record.telefone,
        endereco: payload.endereco !== undefined ? payload.endereco : record.endereco,
        cidade: payload.cidade !== undefined ? payload.cidade : record.cidade,
        estado: payload.estado !== undefined ? payload.estado : record.estado,
        cep: payload.cep !== undefined ? payload.cep : record.cep,
        cnpj: payload.cnpj !== undefined ? payload.cnpj : record.cnpj,
        login: payload.login !== undefined ? payload.login : record.login
      });
      var resPref = savePrefeitura(mergedPref, record.id);
      if (resPref.ok) {
        App.storage.setSession(Object.assign({}, session, { nome: resPref.record.nome, email: resPref.record.email }));
      }
      return resPref;
    }

    var errors = {};
    var email = normalizeLogin(payload.email);
    var telefone = normalizeText(payload.telefone);
    var endereco = normalizeText(payload.endereco);
    var cidade = normalizeText(payload.cidade);
    var estado = normalizeText(payload.estado || record.estado || "SP").toUpperCase();

    if (session.perfil === "escola") {
      if (payload.cnpj && onlyDigits(payload.cnpj) !== onlyDigits(record.cnpj)) {
        errors.cnpj = "O CNPJ não pode ser alterado após o cadastro (RN05).";
      }
      if (payload.login && normalizeLogin(payload.login) !== normalizeLogin(record.login)) {
        errors.login = "O login não pode ser alterado após o cadastro (RN05).";
      }
      var respEsc = normalizeText(payload.funcionarioResponsavel);
      var cepEsc = normalizeText(payload.cep);
      if (!respEsc) errors.funcionarioResponsavel = "Informe o funcionário responsável.";
      if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
      if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
      if (!endereco) errors.endereco = "Informe o endereço.";
      if (!cidade) errors.cidade = "Informe a cidade.";
      if (!isValidCEP(cepEsc)) errors.cep = "Informe um CEP válido com 8 dígitos.";
      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updEsc = App.storage.update("escolas", record.id, {
        funcionarioResponsavel: respEsc,
        email: email,
        telefone: telefone,
        endereco: endereco,
        cidade: cidade,
        estado: estado,
        cep: cepEsc
      });
      App.storage.setSession(Object.assign({}, session, { email: updEsc.email }));
      return { ok: true, record: updEsc, message: "Dados da escola atualizados com sucesso." };
    }

    if (session.perfil === "professor") {
      if (payload.nome && normalizeText(payload.nome).toLowerCase() !== normalizeText(record.nome).toLowerCase()) {
        errors.nome = "O nome do professor é imutável (RN05).";
      }
      if (payload.matricula && normalizeMatricula(payload.matricula) !== normalizeMatricula(record.matricula)) {
        errors.matricula = "A matrícula do professor é imutável (RN05).";
      }
      var serie = normalizeText(payload.serieLeciona);
      if (!serie) errors.serieLeciona = "Informe a(s) série(s) em que leciona.";
      if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
      if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
      if (!endereco) errors.endereco = "Informe o endereço.";
      if (!cidade) errors.cidade = "Informe a cidade.";
      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updProf = App.storage.update("professores", record.id, {
        serieLeciona: serie,
        email: email,
        telefone: telefone,
        endereco: endereco,
        cidade: cidade,
        estado: estado
      });
      App.storage.setSession(Object.assign({}, session, { email: updProf.email }));
      return { ok: true, record: updProf, message: "Dados do professor atualizados com sucesso." };
    }

    if (session.perfil === "aluno") {
      return {
        ok: false,
        errors: { _form: "Conforme RF08/RF09, os dados cadastrais do aluno são mantidos pelo professor responsável." }
      };
    }

    return { ok: false, errors: { _form: "Perfil não suportado para edição." } };
  }

  // RN04 — Checagem de unicidade de login em todas as entidades autenticáveis
  function isLoginTaken(login, ignoreEntity, ignoreId) {
    var norm = normalizeLogin(login);
    if (!norm) return false;
    if (norm === DEMO_ADMIN.login) return true;

    var entities = ["prefeituras", "escolas", "professores", "alunos"];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var items = App.storage.list(ent, { includeInactive: true });
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        if (ent === ignoreEntity && item.id === ignoreId) continue;
        if (normalizeLogin(item.login) === norm) {
          return true;
        }
      }
    }
    return false;
  }

  // RN04 — Checagem de unicidade de CNPJ em Prefeituras e Escolas
  function isCnpjTaken(cnpj, ignoreEntity, ignoreId) {
    var digits = onlyDigits(cnpj);
    if (!digits) return false;
    var entities = ["prefeituras", "escolas"];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var items = App.storage.list(ent, { includeInactive: true });
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        if (ent === ignoreEntity && item.id === ignoreId) continue;
        if (onlyDigits(item.cnpj) === digits) {
          return true;
        }
      }
    }
    return false;
  }

  // RN04 — Checagem de unicidade de matrícula (Professor ou Aluno)
  function isMatriculaTaken(entity, matricula, ignoreId) {
    var norm = normalizeMatricula(matricula);
    if (!norm) return false;
    var items = App.storage.list(entity, { includeInactive: true });
    return items.some(function (item) {
      if (item.id === ignoreId) return false;
      return normalizeMatricula(item.matricula) === norm;
    });
  }

  // ========================================================================
  // Autenticação (RF01), RN01 (Troca 1º acesso) e Recuperação de Senha
  // ========================================================================
  function findAccountByLoginOrEmail(identifier) {
    var norm = normalizeLogin(identifier);
    if (!norm) return null;

    if (norm === DEMO_ADMIN.login || norm === DEMO_ADMIN.email) {
      return Object.assign({}, DEMO_ADMIN);
    }

    var entities = ["prefeituras", "escolas", "professores", "alunos"];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var items = App.storage.list(ent, { includeInactive: true });
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        var matchLogin = normalizeLogin(item.login) === norm;
        var matchEmail = item.email && normalizeLogin(item.email) === norm;
        var matchMat = ent === "alunos" && normalizeLogin(item.matricula) === norm;
        if (matchLogin || matchEmail || matchMat) {
          return {
            id: item.id,
            nome: item.nome,
            login: item.login || normalizeLogin(item.matricula),
            email: item.email || item.emailResponsavel || "",
            senha: item.senha || "aluno123",
            perfil: item.perfil || ent.slice(0, -1),
            entity: ent,
            ativo: item.ativo !== false,
            mustChangePassword: Boolean(item.mustChangePassword)
          };
        }
      }
    }
    return null;
  }

  function authenticate(identifier, password) {
    var account = findAccountByLoginOrEmail(identifier);
    if (!account) {
      return { ok: false, error: "Usuário, matrícula ou e-mail não encontrado." };
    }
    if (account.ativo === false) {
      return { ok: false, error: "Este cadastro está inativo. Contate o responsável pelo sistema." };
    }
    if (String(password || "") !== String(account.senha || "")) {
      return { ok: false, error: "Senha incorreta. Verifique e tente novamente." };
    }

    var session = {
      id: account.id,
      nome: account.nome,
      login: account.login,
      email: account.email,
      perfil: account.perfil,
      entity: account.entity,
      mustChangePassword: Boolean(account.mustChangePassword),
      loggedInAt: new Date().toISOString()
    };

    // RN01: Prefeitura com senha provisória precisa trocar antes de liberar sessão completa
    if (account.perfil === "prefeitura" && account.mustChangePassword) {
      return {
        ok: true,
        requiresPasswordChange: true,
        session: session
      };
    }

    App.storage.setSession(session);
    return {
      ok: true,
      requiresPasswordChange: false,
      session: session
    };
  }

  function changePassword(entity, id, currentPassword, newPassword, confirmPassword) {
    if (!entity || !id) {
      return { ok: false, error: "Conta inválida para alteração de senha." };
    }
    var record = App.storage.getById(entity, id);
    if (!record) {
      return { ok: false, error: "Cadastro não encontrado." };
    }
    if (String(currentPassword || "") !== String(record.senha || "")) {
      return { ok: false, error: "A senha atual (ou provisória) informada está incorreta." };
    }
    if (!newPassword || String(newPassword).length < 6) {
      return { ok: false, error: "A nova senha deve ter no mínimo 6 caracteres." };
    }
    if (String(newPassword) === String(record.senha)) {
      return { ok: false, error: "A nova senha deve ser diferente da senha anterior (RN01)." };
    }
    if (String(newPassword) !== String(confirmPassword)) {
      return { ok: false, error: "A confirmação da nova senha não confere." };
    }

    App.storage.update(entity, id, {
      senha: String(newPassword),
      mustChangePassword: false
    });

    var session = {
      id: record.id,
      nome: record.nome,
      login: record.login,
      email: record.email || "",
      perfil: record.perfil || entity.slice(0, -1),
      entity: entity,
      mustChangePassword: false,
      loggedInAt: new Date().toISOString()
    };
    App.storage.setSession(session);

    return {
      ok: true,
      session: session,
      message: "Senha atualizada com sucesso! Primeiro acesso concluído (RN01)."
    };
  }

  function maskEmail(email) {
    var str = String(email || "").trim();
    var parts = str.split("@");
    if (parts.length !== 2) return "";
    var local = parts[0];
    var maskedLocal = local.length <= 2 ? local[0] + "***" : local.slice(0, 2) + "***" + local.slice(-1);
    return maskedLocal + "@" + parts[1];
  }

  function findAccountForRecovery(identifier) {
    var raw = String(identifier || "").trim();
    var norm = normalizeLogin(raw);
    var digits = onlyDigits(raw);
    if (!norm) return null;

    if (norm === DEMO_ADMIN.login || norm === DEMO_ADMIN.email) {
      return Object.assign({}, DEMO_ADMIN, { isDemoAdmin: true });
    }

    var entities = ["prefeituras", "escolas", "professores", "alunos"];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var items = App.storage.list(ent, { includeInactive: true });
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        var matchLogin = item.login && normalizeLogin(item.login) === norm;
        var matchEmail =
          (item.email && normalizeLogin(item.email) === norm) ||
          (item.emailResponsavel && normalizeLogin(item.emailResponsavel) === norm);
        var matchMat = item.matricula && normalizeLogin(item.matricula) === norm;
        var matchCnpj = digits.length === 14 && item.cnpj && onlyDigits(item.cnpj) === digits;
        if (matchLogin || matchEmail || matchMat || matchCnpj) {
          return {
            id: item.id,
            nome: item.nome,
            login: item.login || normalizeLogin(item.matricula),
            email: item.email || item.emailResponsavel || "",
            perfil: item.perfil || ent.slice(0, -1),
            entity: ent,
            ativo: item.ativo !== false
          };
        }
      }
    }
    return null;
  }

  function recoverPassword(identifier) {
    var raw = String(identifier || "").trim();
    if (raw.length < 3) {
      return { ok: false, error: "Informe um login, CNPJ, e-mail ou matrícula válido." };
    }

    var account = findAccountForRecovery(raw);
    if (!account) {
      return {
        ok: false,
        error: "Nenhuma conta foi localizada com o identificador informado no banco local."
      };
    }

    if (account.isDemoAdmin || !account.entity) {
      return {
        ok: false,
        error: "A conta Administrador de demonstração é fixa em memória e não utiliza recuperação local de senha."
      };
    }

    if (account.ativo === false) {
      return {
        ok: false,
        error: "Esta conta encontra-se inativa. Contate a secretaria municipal ou a direção escolar para reativação."
      };
    }

    var protocol = "REC-" + Math.floor(100000 + Math.random() * 900000);
    var expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    App.storage.update(account.entity, account.id, {
      recoveryProtocol: protocol,
      recoveryExpiresAt: expiresAt
    });

    var contactMask = maskEmail(account.email) || "contato institucional vinculado";
    var guidance =
      account.perfil === "aluno"
        ? "Como se trata de conta de Aluno, você pode definir uma nova senha abaixo usando o código de protocolo ou solicitar apoio ao professor responsável."
        : "Solicitação registrada localmente (simulação RF01/RF03/RF05/RF07). Por segurança, nenhuma senha atual é exibida em texto puro — use o protocolo abaixo para cadastrar uma nova senha.";

    return {
      ok: true,
      protocol: protocol,
      entity: account.entity,
      accountId: account.id,
      perfil: account.perfil,
      maskedContact: contactMask,
      message:
        "Conta localizada (" +
        account.perfil +
        ") para " +
        contactMask +
        ". Protocolo de verificação gerado: " +
        protocol +
        ". " +
        guidance
    };
  }

  function completePasswordRecovery(entity, id, protocol, newPassword, confirmPassword) {
    if (!entity || !id) {
      return { ok: false, error: "Solicite primeiro a verificação da conta antes de redefinir a senha." };
    }
    var record = App.storage.getById(entity, id);
    if (!record) {
      return { ok: false, error: "Conta não encontrada para redefinição." };
    }
    var expected = String(record.recoveryProtocol || "").trim().toUpperCase();
    var typed = String(protocol || "").trim().toUpperCase();
    if (!expected || typed !== expected) {
      return { ok: false, error: "Código de protocolo inválido. Confira o código gerado na etapa anterior." };
    }
    if (record.recoveryExpiresAt && Date.now() > Date.parse(record.recoveryExpiresAt)) {
      return { ok: false, error: "O código de protocolo expirou. Solicite uma nova verificação." };
    }
    if (!newPassword || String(newPassword).length < 6) {
      return { ok: false, error: "A nova senha deve ter no mínimo 6 caracteres." };
    }
    if (String(newPassword) !== String(confirmPassword)) {
      return { ok: false, error: "A confirmação da nova senha não confere." };
    }

    App.storage.update(entity, id, {
      senha: String(newPassword),
      mustChangePassword: false,
      recoveryProtocol: null,
      recoveryExpiresAt: null
    });

    return {
      ok: true,
      message: "Senha redefinida com sucesso! Você já pode retornar à tela de Login e entrar com a nova senha."
    };
  }

  // ========================================================================
  // RN08 — Verificação de autenticação e senha para inativar/excluir
  // ========================================================================
  function verifyActionPassword(password) {
    var session = App.storage.getSession();
    if (!session) {
      return {
        ok: false,
        requiresLogin: true,
        error: "É necessário estar autenticado (fazer login) para inativar ou excluir cadastros (RN08)."
      };
    }
    if (!password || !String(password).trim()) {
      return { ok: false, error: "Informe sua senha para confirmar a operação (RN08)." };
    }

    var expectedPassword = null;
    if (session.id === DEMO_ADMIN.id) {
      expectedPassword = DEMO_ADMIN.senha;
    } else if (session.entity) {
      var rec = App.storage.getById(session.entity, session.id);
      expectedPassword = rec ? rec.senha : null;
    }

    if (expectedPassword === null || String(password) !== String(expectedPassword)) {
      return { ok: false, error: "Senha de confirmação incorreta para o usuário logado (" + session.login + ")." };
    }

    return { ok: true, session: session };
  }

  // ========================================================================
  // CRUD com RBAC e Regras — PREFEITURA (RF02/RF03)
  // ========================================================================
  function savePrefeitura(payload, editId) {
    var existing = editId ? App.storage.getById("prefeituras", editId) : null;
    var perm = canPerform("prefeituras", editId ? "update" : "create", existing);
    if (!perm.allowed) {
      return { ok: false, errors: { _form: perm.reason }, requiresLogin: perm.requiresLogin };
    }

    var errors = {};
    var nome = normalizeText(payload.nome);
    var cnpj = normalizeText(payload.cnpj);
    var login = normalizeLogin(payload.login);
    var senha = String(payload.senha || "").trim();
    var responsavel = normalizeText(payload.funcionarioResponsavel);
    var email = normalizeLogin(payload.email);
    var telefone = normalizeText(payload.telefone);
    var endereco = normalizeText(payload.endereco);
    var cidade = normalizeText(payload.cidade);
    var estado = normalizeText(payload.estado).toUpperCase();
    var cep = normalizeText(payload.cep);

    if (!nome) errors.nome = "Informe o nome da prefeitura.";
    if (!responsavel) errors.funcionarioResponsavel = "Informe o funcionário responsável.";
    if (!isValidEmail(email)) errors.email = "Informe um e-mail institucional válido.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD (10 ou 11 dígitos).";
    if (!endereco) errors.endereco = "Informe o endereço.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!estado) errors.estado = "Selecione o estado (UF).";
    if (!isValidCEP(cep)) errors.cep = "Informe um CEP válido com 8 dígitos.";

    if (editId) {
      if (!existing) return { ok: false, errors: { _form: "Prefeitura não encontrada." } };

      // RN05 — CNPJ e login imutáveis
      if (cnpj && onlyDigits(cnpj) !== onlyDigits(existing.cnpj)) {
        errors.cnpj = "O CNPJ da prefeitura não pode ser alterado após o cadastro (RN05).";
      }
      if (login && login !== normalizeLogin(existing.login)) {
        errors.login = "O login da prefeitura não pode ser alterado após o cadastro (RN05).";
      }

      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updated = App.storage.update("prefeituras", editId, {
        nome: nome,
        funcionarioResponsavel: responsavel,
        email: email,
        telefone: telefone,
        endereco: endereco,
        cidade: cidade,
        estado: estado,
        cep: cep
      });
      return { ok: true, record: updated, message: "Prefeitura atualizada com sucesso." };
    }

    if (!isValidCNPJ(cnpj)) {
      errors.cnpj = "Informe um CNPJ válido com 14 dígitos.";
    } else if (isCnpjTaken(cnpj, null, null)) {
      errors.cnpj = "Já existe um cadastro com este CNPJ (RN04).";
    }

    if (!login || login.length < 4) {
      errors.login = "Informe um login de acesso (mínimo 4 caracteres).";
    } else if (isLoginTaken(login, null, null)) {
      errors.login = "Este login já está em uso no sistema (RN04).";
    }

    if (!senha || senha.length < 6) {
      errors.senha = "Informe uma senha provisória com pelo menos 6 caracteres (RN01).";
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

    var created = App.storage.create("prefeituras", {
      inscricao: generateRegistrationNumber("prefeituras"),
      nome: nome,
      cnpj: cnpj,
      login: login,
      senha: senha,
      mustChangePassword: true, // RN01
      funcionarioResponsavel: responsavel,
      email: email,
      telefone: telefone,
      endereco: endereco,
      cidade: cidade,
      estado: estado,
      cep: cep,
      perfil: "prefeitura",
      ativo: true
    });

    return {
      ok: true,
      record: created,
      message:
        "Prefeitura cadastrada com sucesso! Inscrição gerada: " +
        created.inscricao +
        " (troca de senha obrigatória no 1º acesso — RN01)."
    };
  }

  // ========================================================================
  // CRUD com RBAC e Regras — ESCOLA (RF04/RF05)
  // ========================================================================
  function saveEscola(payload, editId) {
    var existing = editId ? App.storage.getById("escolas", editId) : null;
    var perm = canPerform("escolas", editId ? "update" : "create", existing);
    if (!perm.allowed) {
      return { ok: false, errors: { _form: perm.reason }, requiresLogin: perm.requiresLogin };
    }

    var session = App.storage.getSession();
    var errors = {};
    var nome = normalizeText(payload.nome);
    var cnpj = normalizeText(payload.cnpj);
    var login = normalizeLogin(payload.login);
    var senha = String(payload.senha || "").trim();
    var prefeituraId = String(payload.prefeituraId || "").trim();
    var responsavel = normalizeText(payload.funcionarioResponsavel);
    var email = normalizeLogin(payload.email);
    var telefone = normalizeText(payload.telefone);
    var endereco = normalizeText(payload.endereco);
    var cidade = normalizeText(payload.cidade);
    var estado = normalizeText(payload.estado || "SP").toUpperCase();
    var cep = normalizeText(payload.cep);

    if (!nome) errors.nome = "Informe o nome da escola.";

    // RN02 — Vínculo obrigatório com Prefeitura existente e ativa (+ escopo da Prefeitura logada)
    var prefeitura = prefeituraId ? App.storage.getById("prefeituras", prefeituraId) : null;
    if (!prefeitura || prefeitura.ativo === false) {
      errors.prefeituraId = "A escola deve ser vinculada a uma prefeitura cadastrada e ativa (RN02).";
    } else if (session && session.perfil === "prefeitura" && prefeituraId !== session.id) {
      errors.prefeituraId = "A Prefeitura só pode vincular escolas ao seu próprio município (RF04).";
    }

    if (!responsavel) errors.funcionarioResponsavel = "Informe o funcionário responsável ou direção.";
    if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
    if (!endereco) errors.endereco = "Informe o endereço da escola.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!isValidCEP(cep)) errors.cep = "Informe um CEP válido com 8 dígitos.";

    if (editId) {
      if (!existing) return { ok: false, errors: { _form: "Escola não encontrada." } };

      // RN05 — CNPJ e login imutáveis
      if (cnpj && onlyDigits(cnpj) !== onlyDigits(existing.cnpj)) {
        errors.cnpj = "O CNPJ da escola não pode ser alterado após o cadastro (RN05).";
      }
      if (login && login !== normalizeLogin(existing.login)) {
        errors.login = "O login da escola não pode ser alterado após o cadastro (RN05).";
      }

      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updated = App.storage.update("escolas", editId, {
        nome: nome,
        prefeituraId: prefeituraId,
        funcionarioResponsavel: responsavel,
        email: email,
        telefone: telefone,
        endereco: endereco,
        cidade: cidade,
        estado: estado,
        cep: cep
      });
      return { ok: true, record: updated, message: "Escola atualizada com sucesso." };
    }

    if (!isValidCNPJ(cnpj)) {
      errors.cnpj = "Informe um CNPJ válido com 14 dígitos.";
    } else if (isCnpjTaken(cnpj, null, null)) {
      errors.cnpj = "Já existe um cadastro com este CNPJ (RN04).";
    }

    if (!login || login.length < 4) {
      errors.login = "Informe um login de acesso (mínimo 4 caracteres).";
    } else if (isLoginTaken(login, null, null)) {
      errors.login = "Este login já está em uso no sistema (RN04).";
    }

    if (!senha || senha.length < 6) {
      errors.senha = "Informe uma senha com pelo menos 6 caracteres.";
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

    var created = App.storage.create("escolas", {
      inscricao: generateRegistrationNumber("escolas"),
      nome: nome,
      cnpj: cnpj,
      login: login,
      senha: senha,
      mustChangePassword: false,
      prefeituraId: prefeituraId,
      funcionarioResponsavel: responsavel,
      email: email,
      telefone: telefone,
      endereco: endereco,
      cidade: cidade,
      estado: estado,
      cep: cep,
      perfil: "escola",
      ativo: true
    });

    return {
      ok: true,
      record: created,
      message: "Escola cadastrada com sucesso! Inscrição gerada: " + created.inscricao + "."
    };
  }

  // ========================================================================
  // CRUD com RBAC e Regras — PROFESSOR (RF06/RF07, RN03 N:N)
  // ========================================================================
  function saveProfessor(payload, editId) {
    var existing = editId ? App.storage.getById("professores", editId) : null;
    var perm = canPerform("professores", editId ? "update" : "create", existing);
    if (!perm.allowed) {
      return { ok: false, errors: { _form: perm.reason }, requiresLogin: perm.requiresLogin };
    }

    var session = App.storage.getSession();
    var errors = {};
    var nome = normalizeText(payload.nome);
    var matricula = normalizeMatricula(payload.matricula);
    var login = normalizeLogin(payload.login);
    var senha = String(payload.senha || "").trim();
    var serieLeciona = normalizeText(payload.serieLeciona);
    var escolaIds = Array.isArray(payload.escolaIds)
      ? payload.escolaIds.filter(Boolean)
      : [];
    var email = normalizeLogin(payload.email);
    var telefone = normalizeText(payload.telefone);
    var endereco = normalizeText(payload.endereco);
    var cidade = normalizeText(payload.cidade);
    var estado = normalizeText(payload.estado).toUpperCase();

    if (!serieLeciona) errors.serieLeciona = "Informe a(s) série(s) em que leciona.";

    // RN03 — Professor pode atuar em uma ou mais escolas válidas (N:N)
    var validEscolas = App.storage.list("escolas", { includeInactive: false }).map(function (e) {
      return e.id;
    });
    var filteredEscolas = escolaIds.filter(function (id) {
      return validEscolas.indexOf(id) !== -1;
    });
    if (filteredEscolas.length === 0) {
      errors.escolaIds = "Selecione ao menos uma escola ativa para vincular o professor (RN03).";
    } else if (session && session.perfil === "escola" && filteredEscolas.indexOf(session.id) === -1) {
      errors.escolaIds = "O professor deve estar vinculado ao menos à escola logada (RF06).";
    }

    if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
    if (!endereco) errors.endereco = "Informe o endereço.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!estado) errors.estado = "Selecione o estado (UF).";

    if (editId) {
      if (!existing) return { ok: false, errors: { _form: "Professor não encontrado." } };

      // RN05 — Nome e matrícula imutáveis
      if (nome && nome.toLowerCase() !== normalizeText(existing.nome).toLowerCase()) {
        errors.nome = "O nome do professor não pode ser alterado após o cadastro (RN05).";
      }
      if (matricula && matricula !== normalizeMatricula(existing.matricula)) {
        errors.matricula = "A matrícula do professor não pode ser alterada após o cadastro (RN05).";
      }

      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updated = App.storage.update("professores", editId, {
        serieLeciona: serieLeciona,
        escolaIds: filteredEscolas,
        email: email,
        telefone: telefone,
        endereco: endereco,
        cidade: cidade,
        estado: estado
      });
      return { ok: true, record: updated, message: "Professor atualizado com sucesso." };
    }

    if (!nome) errors.nome = "Informe o nome completo do professor.";
    if (!matricula || matricula.length < 3) {
      errors.matricula = "Informe a matrícula funcional (mínimo 3 caracteres).";
    } else if (isMatriculaTaken("professores", matricula, null)) {
      errors.matricula = "Já existe um professor cadastrado com esta matrícula (RN04).";
    }

    var finalLogin = login || ("prof." + matricula.toLowerCase().replace(/[^a-z0-9]/g, ""));
    if (isLoginTaken(finalLogin, null, null)) {
      errors.login = "Este login já está em uso no sistema (RN04).";
    }
    var finalSenha = senha || "prof123";
    if (finalSenha.length < 6) {
      errors.senha = "A senha deve ter no mínimo 6 caracteres.";
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

    var created = App.storage.create("professores", {
      inscricao: generateRegistrationNumber("professores"),
      nome: nome,
      matricula: matricula,
      login: finalLogin,
      senha: finalSenha,
      mustChangePassword: false,
      serieLeciona: serieLeciona,
      escolaIds: filteredEscolas,
      email: email,
      telefone: telefone,
      endereco: endereco,
      cidade: cidade,
      estado: estado,
      perfil: "professor",
      ativo: true
    });

    return {
      ok: true,
      record: created,
      message:
        "Professor cadastrado com sucesso! Inscrição: " +
        created.inscricao +
        " | Vínculo com " +
        filteredEscolas.length +
        " escola(s) (RN03)."
    };
  }

  // ========================================================================
  // CRUD com RBAC e Regras — ALUNO (RF08/RF09)
  // ========================================================================
  function saveAluno(payload, editId) {
    var existing = editId ? App.storage.getById("alunos", editId) : null;
    var perm = canPerform("alunos", editId ? "update" : "create", existing);
    if (!perm.allowed) {
      return { ok: false, errors: { _form: perm.reason }, requiresLogin: perm.requiresLogin };
    }

    var session = App.storage.getSession();
    var errors = {};
    var nome = normalizeText(payload.nome);
    var matricula = normalizeMatricula(payload.matricula);
    var dataNascimento = String(payload.dataNascimento || "").trim();
    var sexo = String(payload.sexo || "").trim();
    var serie = String(payload.serie || "").trim();
    var responsavel = normalizeText(payload.responsavel);
    var telefone = normalizeText(payload.telefone);
    var emailResponsavel = normalizeLogin(payload.emailResponsavel);
    var professorId = String(payload.professorId || "").trim();
    var escolaId = String(payload.escolaId || "").trim();
    var prefeituraId = String(payload.prefeituraId || "").trim();
    var endereco = normalizeText(payload.endereco);
    var cidade = normalizeText(payload.cidade);
    var estado = normalizeText(payload.estado).toUpperCase();
    var dificuldades = Array.isArray(payload.dificuldades)
      ? payload.dificuldades.filter(Boolean)
      : [];
    var observacoesDificuldade = normalizeText(payload.observacoesDificuldade);

    if (!dataNascimento) errors.dataNascimento = "Informe a data de nascimento.";
    if (!sexo) errors.sexo = "Selecione o sexo.";
    if (!serie) errors.serie = "Selecione o ano/série.";
    if (!responsavel) errors.responsavel = "Informe o nome do responsável.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
    if (emailResponsavel && !isValidEmail(emailResponsavel)) {
      errors.emailResponsavel = "Informe um e-mail válido para o responsável.";
    }

    var escola = escolaId ? App.storage.getById("escolas", escolaId) : null;
    if (!escola || escola.ativo === false) {
      errors.escolaId = "Selecione uma escola ativa para o aluno.";
    } else {
      if (session && session.perfil === "escola" && escolaId !== session.id) {
        errors.escolaId = "A Escola só pode cadastrar alunos na sua própria unidade (RF08).";
      }
      if (!prefeituraId) prefeituraId = escola.prefeituraId;
    }

    var professor = professorId ? App.storage.getById("professores", professorId) : null;
    if (!professor || professor.ativo === false) {
      errors.professorId = "Selecione um professor responsável ativo.";
    }

    if (!endereco) errors.endereco = "Informe o endereço.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!estado) errors.estado = "Selecione o estado (UF).";
    if (dificuldades.length === 0 && !observacoesDificuldade) {
      errors.dificuldades = "Selecione ao menos uma dificuldade do Quadro 1 ou descreva nas observações.";
    }

    if (editId) {
      if (!existing) return { ok: false, errors: { _form: "Aluno não encontrado." } };

      // RN05 — Nome e matrícula imutáveis
      if (nome && nome.toLowerCase() !== normalizeText(existing.nome).toLowerCase()) {
        errors.nome = "O nome do aluno não pode ser alterado após o cadastro (RN05).";
      }
      if (matricula && matricula !== normalizeMatricula(existing.matricula)) {
        errors.matricula = "A matrícula do aluno não pode ser alterada após o cadastro (RN05).";
      }

      if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

      var updated = App.storage.update("alunos", editId, {
        dataNascimento: dataNascimento,
        sexo: sexo,
        serie: serie,
        responsavel: responsavel,
        telefone: telefone,
        emailResponsavel: emailResponsavel,
        professorId: professorId,
        escolaId: escolaId,
        prefeituraId: prefeituraId,
        endereco: endereco,
        cidade: cidade,
        estado: estado,
        dificuldades: dificuldades,
        observacoesDificuldade: observacoesDificuldade
      });
      return { ok: true, record: updated, message: "Aluno atualizado com sucesso." };
    }

    if (!nome) errors.nome = "Informe o nome completo do aluno.";
    if (!matricula || matricula.length < 3) {
      errors.matricula = "Informe a matrícula / RA do aluno.";
    } else if (isMatriculaTaken("alunos", matricula, null)) {
      errors.matricula = "Já existe um aluno cadastrado com esta matrícula (RN04).";
    }

    // RN04 — Impedir duplicidade de aluno (mesmo nome + data de nascimento)
    if (nome && dataNascimento) {
      var duplicateStudent = App.storage.list("alunos", { includeInactive: true }).some(function (a) {
        return (
          normalizeText(a.nome).toLowerCase() === nome.toLowerCase() &&
          a.dataNascimento === dataNascimento
        );
      });
      if (duplicateStudent) {
        errors.nome = "Já existe um aluno com o mesmo nome e data de nascimento cadastrado (RN04).";
      }
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors: errors };

    var created = App.storage.create("alunos", {
      inscricao: generateRegistrationNumber("alunos"),
      nome: nome,
      matricula: matricula,
      login: normalizeLogin(matricula),
      senha: "aluno123",
      dataNascimento: dataNascimento,
      sexo: sexo,
      serie: serie,
      responsavel: responsavel,
      telefone: telefone,
      emailResponsavel: emailResponsavel,
      professorId: professorId,
      escolaId: escolaId,
      prefeituraId: prefeituraId,
      endereco: endereco,
      cidade: cidade,
      estado: estado,
      dificuldades: dificuldades,
      observacoesDificuldade: observacoesDificuldade,
      perfil: "aluno",
      ativo: true
    });

    return {
      ok: true,
      record: created,
      message: "Aluno cadastrado com sucesso! Inscrição gerada: " + created.inscricao + "."
    };
  }

  // ========================================================================
  // Inativação / Reativação / Exclusão protegida por RBAC + RN08
  // ========================================================================
  function toggleStatusWithAuth(entity, id, nextActive, password) {
    var record = App.storage.getById(entity, id);
    if (!record) return { ok: false, error: "Registro não encontrado." };

    var perm = canPerform(entity, "inactivate", record);
    if (!perm.allowed) {
      return { ok: false, requiresLogin: perm.requiresLogin, error: perm.reason };
    }

    if (!nextActive) {
      var check = verifyActionPassword(password);
      if (!check.ok) return check;
    }

    var updated = App.storage.setActiveStatus(entity, id, nextActive);
    return {
      ok: true,
      record: updated,
      message: nextActive ? "Cadastro reativado com sucesso." : "Cadastro inativado com sucesso (RN08)."
    };
  }

  function removeWithAuth(entity, id, password) {
    var record = App.storage.getById(entity, id);
    if (!record) return { ok: false, error: "Registro não encontrado." };

    var perm = canPerform(entity, "delete", record);
    if (!perm.allowed) {
      return { ok: false, requiresLogin: perm.requiresLogin, error: perm.reason };
    }

    var check = verifyActionPassword(password);
    if (!check.ok) return check;

    // Proteção de integridade referencial para RN02
    if (entity === "prefeituras") {
      var escolasVinculadas = App.storage.list("escolas", { includeInactive: true }).filter(function (e) {
        return e.prefeituraId === id;
      });
      if (escolasVinculadas.length > 0) {
        return {
          ok: false,
          error:
            "Não é possível excluir esta prefeitura pois existem " +
            escolasVinculadas.length +
            " escola(s) vinculada(s) a ela (RN02). Inative-a ou desvincule as escolas antes."
        };
      }
    }

    var removed = App.storage.remove(entity, id);
    if (!removed) return { ok: false, error: "Registro não encontrado." };
    return { ok: true, message: "Cadastro excluído permanentemente com confirmação de senha (RN08)." };
  }

  App.rules = {
    DEMO_ADMIN: DEMO_ADMIN,
    onlyDigits: onlyDigits,
    normalizeText: normalizeText,
    normalizeLogin: normalizeLogin,
    normalizeMatricula: normalizeMatricula,
    isValidEmail: isValidEmail,
    isValidCNPJ: isValidCNPJ,
    isValidCEP: isValidCEP,
    isValidPhone: isValidPhone,
    canPerform: canPerform,
    getRoleCapabilities: getRoleCapabilities,
    isRecordInScope: isRecordInScope,
    generateRegistrationNumber: generateRegistrationNumber,
    listSorted: listSorted,
    listVisible: listVisible,
    listVisibleGameSessions: listVisibleGameSessions,
    updateOwnProfile: updateOwnProfile,
    authenticate: authenticate,
    changePassword: changePassword,
    recoverPassword: recoverPassword,
    completePasswordRecovery: completePasswordRecovery,
    verifyActionPassword: verifyActionPassword,
    savePrefeitura: savePrefeitura,
    saveEscola: saveEscola,
    saveProfessor: saveProfessor,
    saveAluno: saveAluno,
    toggleStatusWithAuth: toggleStatusWithAuth,
    removeWithAuth: removeWithAuth
  };
})(window);
