/* ==========================================================================
   Discalculando — Camada de Regras de Negócio (assets/js/rules.js)
   Implementa RN01 a RN08 conforme docs/CONTEXTO.md e Apêndice 2 do Readme.pdf:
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

  // RN04 — Checagem de unicidade de login em todas as entidades autenticáveis
  function isLoginTaken(login, ignoreEntity, ignoreId) {
    var norm = normalizeLogin(login);
    if (!norm) return false;
    if (norm === DEMO_ADMIN.login) return true;

    var entities = ["prefeituras", "escolas", "professores"];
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
  // Autenticação, RN01 (Troca de senha no 1º acesso) e RF01 (Recuperação)
  // ========================================================================
  function findAccountByLoginOrEmail(identifier) {
    var norm = normalizeLogin(identifier);
    if (!norm) return null;

    if (norm === DEMO_ADMIN.login || norm === DEMO_ADMIN.email) {
      return Object.assign({}, DEMO_ADMIN);
    }

    var entities = ["prefeituras", "escolas", "professores"];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var items = App.storage.list(ent, { includeInactive: true });
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        if (normalizeLogin(item.login) === norm || normalizeLogin(item.email) === norm) {
          return {
            id: item.id,
            nome: item.nome,
            login: item.login,
            email: item.email,
            senha: item.senha,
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
      return { ok: false, error: "Usuário ou e-mail não encontrado." };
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
      return { ok: false, error: "A nova senha deve ser diferente da senha provisória (RN01)." };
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
      email: record.email,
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

  function recoverPassword(email) {
    var norm = normalizeLogin(email);
    if (!isValidEmail(norm)) {
      return { ok: false, error: "Informe um e-mail válido para recuperação." };
    }
    var account = findAccountByLoginOrEmail(norm);
    if (!account || !account.entity) {
      return { ok: false, error: "Nenhuma conta cadastrada com esse e-mail." };
    }

    var randomCode = Math.floor(1000 + Math.random() * 9000);
    var tempPassword = "DISC-" + randomCode;
    App.storage.update(account.entity, account.id, {
      senha: tempPassword,
      mustChangePassword: account.perfil === "prefeitura"
    });

    return {
      ok: true,
      tempPassword: tempPassword,
      login: account.login,
      message:
        "Recuperação simulada (RF01): nova senha temporária gerada para " +
        account.email +
        " — Login: " +
        account.login +
        " | Senha temporária: " +
        tempPassword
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
  // CRUD com Regras — PREFEITURA (RF02/RF03)
  // ========================================================================
  function savePrefeitura(payload, editId) {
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
      var existing = App.storage.getById("prefeituras", editId);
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

    // Criação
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
  // CRUD com Regras — ESCOLA (RF04/RF05)
  // ========================================================================
  function saveEscola(payload, editId) {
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

    // RN02 — Vínculo obrigatório com Prefeitura existente e ativa
    var prefeitura = prefeituraId ? App.storage.getById("prefeituras", prefeituraId) : null;
    if (!prefeitura || prefeitura.ativo === false) {
      errors.prefeituraId = "A escola deve ser vinculada a uma prefeitura cadastrada e ativa (RN02).";
    }

    if (!responsavel) errors.funcionarioResponsavel = "Informe o funcionário responsável ou direção.";
    if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
    if (!endereco) errors.endereco = "Informe o endereço da escola.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!isValidCEP(cep)) errors.cep = "Informe um CEP válido com 8 dígitos.";

    if (editId) {
      var existing = App.storage.getById("escolas", editId);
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
  // CRUD com Regras — PROFESSOR (RF06/RF07, RN03 N:N)
  // ========================================================================
  function saveProfessor(payload, editId) {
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
    }

    if (!isValidEmail(email)) errors.email = "Informe um e-mail válido.";
    if (!isValidPhone(telefone)) errors.telefone = "Informe um telefone válido com DDD.";
    if (!endereco) errors.endereco = "Informe o endereço.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!estado) errors.estado = "Selecione o estado (UF).";

    if (editId) {
      var existing = App.storage.getById("professores", editId);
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
  // CRUD com Regras — ALUNO (RF08/RF09)
  // ========================================================================
  function saveAluno(payload, editId) {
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
    } else if (!prefeituraId) {
      prefeituraId = escola.prefeituraId;
    }

    var professor = professorId ? App.storage.getById("professores", professorId) : null;
    if (!professor || professor.ativo === false) {
      errors.professorId = "Selecione um professor responsável ativo.";
    }

    if (!endereco) errors.endereco = "Informe o endereço.";
    if (!cidade) errors.cidade = "Informe a cidade.";
    if (!estado) errors.estado = "Selecione o estado (UF).";
    if (dificuldades.length === 0 && !observacoesDificuldade) {
      errors.dificuldades = "Selecione ao menos uma dificuldade de aprendizagem ou descreva nas observações.";
    }

    if (editId) {
      var existing = App.storage.getById("alunos", editId);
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
  // Inativação / Reativação / Exclusão protegida por RN08
  // ========================================================================
  function toggleStatusWithAuth(entity, id, nextActive, password) {
    if (!nextActive) {
      var check = verifyActionPassword(password);
      if (!check.ok) return check;
    } else {
      var session = App.storage.getSession();
      if (!session) {
        return {
          ok: false,
          requiresLogin: true,
          error: "Faça login para reativar cadastros."
        };
      }
    }
    var updated = App.storage.setActiveStatus(entity, id, nextActive);
    if (!updated) return { ok: false, error: "Registro não encontrado." };
    return {
      ok: true,
      record: updated,
      message: nextActive ? "Cadastro reativado com sucesso." : "Cadastro inativado com sucesso (RN08)."
    };
  }

  function removeWithAuth(entity, id, password) {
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
    generateRegistrationNumber: generateRegistrationNumber,
    listSorted: listSorted,
    authenticate: authenticate,
    changePassword: changePassword,
    recoverPassword: recoverPassword,
    verifyActionPassword: verifyActionPassword,
    savePrefeitura: savePrefeitura,
    saveEscola: saveEscola,
    saveProfessor: saveProfessor,
    saveAluno: saveAluno,
    toggleStatusWithAuth: toggleStatusWithAuth,
    removeWithAuth: removeWithAuth
  };
})(window);
