/* ==========================================================================
   Discalculando — Camada de Persistência Local e Portabilidade (storage.js)
   - Persistência em localStorage (`discalculando_db_v1`) com schema v2
     (migração automática não destrutiva de v1 -> v2)
   - Catálogo completo das 11 dificuldades do Quadro 1 (Vieira, 2004, p. 116)
   - CRUD completo + Exportação/Importação JSON validada (RNF05 / RNF07)
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var STORAGE_KEY = "discalculando_db_v1";
  var SESSION_KEY = "discalculando_session_v1";
  var SCHEMA_VERSION = 3;

  var VALID_ENTITIES = [
    "prefeituras",
    "escolas",
    "professores",
    "alunos",
    "dificuldades",
    "gameSessions"
  ];

  // Quadro 1 – Dificuldades relacionadas à Discalculia (Vieira, 2004, p. 116 — Readme.pdf págs. 23–24)
  var QUADRO1_DIFICULDADES = [
    {
      id: "dif-1",
      nome: "Dificuldade na identificação de números",
      manifestacao: "Trocar os algarismos 6 e 9, 2 e 5, ou dizer dois quando o algarismo é quatro.",
      ativo: true
    },
    {
      id: "dif-2",
      nome: "Incapacidade para estabelecer correspondência recíproca",
      manifestacao: "Dizer o número em uma velocidade e expressar, oralmente, em outra.",
      ativo: true
    },
    {
      id: "dif-3",
      nome: "Escassa habilidade para contar compreensivamente",
      manifestacao: "Decorar rotina dos números, déficit de memória, nomear incorretamente números de dias/estações/férias.",
      ativo: true
    },
    {
      id: "dif-4",
      nome: "Dificuldade na compreensão dos conjuntos",
      manifestacao: "Compreender de maneira equivocada o significado de um grupo ou coleção de objetos.",
      ativo: true
    },
    {
      id: "dif-5",
      nome: "Dificuldade na conservação",
      manifestacao: "Não compreender que os valores 6 e 4 + 2 ou 5 + 1 se correspondem.",
      ativo: true
    },
    {
      id: "dif-6",
      nome: "Dificuldade no cálculo",
      manifestacao: "Déficit de memória e confusão na direcionalidade ou apresentação das operações a realizar.",
      ativo: true
    },
    {
      id: "dif-7",
      nome: "Dificuldade na compreensão do conceito de medida",
      manifestacao: "Não conseguir fazer estimativas acertadas ao dispor medidas em unidades precisas.",
      ativo: true
    },
    {
      id: "dif-8",
      nome: "Dificuldade para aprender a dizer as horas",
      manifestacao: "Dificuldade na compreensão de minutos e segundos ao ler relógios.",
      ativo: true
    },
    {
      id: "dif-9",
      nome: "Dificuldade na compreensão do valor das moedas",
      manifestacao: "Problemas na conservação da quantidade em moedas (ex.: 1 moeda de 25 = 5 moedas de 5).",
      ativo: true
    },
    {
      id: "dif-10",
      nome: "Dificuldade na compreensão da linguagem matemática e dos símbolos",
      manifestacao: "Confusão com adição, subtração, multiplicação, divisão e símbolos (+, −, ×, ÷).",
      ativo: true
    },
    {
      id: "dif-11",
      nome: "Dificuldade em resolver problemas orais",
      manifestacao: "Déficit de decodificação e compreensão leitora que impede interpretar problemas orais.",
      ativo: true
    }
  ];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function buildSeedData() {
    var now = new Date().toISOString();
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: now,
      counters: {
        prefeituras: 2,
        escolas: 3,
        professores: 2,
        alunos: 2
      },
      dificuldades: clone(QUADRO1_DIFICULDADES),
      prefeituras: [
        {
          id: "pref-1",
          inscricao: "PREF-2024-0001",
          nome: "Prefeitura Municipal de Ourinhos",
          cnpj: "46.223.764/0001-47",
          login: "pref.ourinhos",
          senha: "ourinhos2024",
          mustChangePassword: true,
          funcionarioResponsavel: "Secretaria Municipal de Educação",
          email: "educacao@ourinhos.sp.gov.br",
          telefone: "(14) 3302-6000",
          endereco: "Rua Euclides da Cunha, 520 - Centro",
          cidade: "Ourinhos",
          estado: "SP",
          cep: "19900-000",
          perfil: "prefeitura",
          ativo: true,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "pref-2",
          inscricao: "PREF-2024-0002",
          nome: "Prefeitura Municipal de Salto Grande",
          cnpj: "46.223.913/0001-78",
          login: "pref.saltogrande",
          senha: "salto2024",
          mustChangePassword: false,
          funcionarioResponsavel: "Coordenação Pedagógica Municipal",
          email: "educacao@saltogrande.sp.gov.br",
          telefone: "(14) 3378-1500",
          endereco: "Av. Rangel Pestana, 449 - Centro",
          cidade: "Salto Grande",
          estado: "SP",
          cep: "19920-000",
          perfil: "prefeitura",
          ativo: true,
          createdAt: now,
          updatedAt: now
        }
      ],
      escolas: [
        {
          id: "esc-1",
          inscricao: "ESC-2024-0001",
          nome: "EMEF Prof.ª Adelaide Pedroso Racanello",
          cnpj: "01.234.567/0001-89",
          login: "esc.adelaide",
          senha: "escola123",
          mustChangePassword: false,
          prefeituraId: "pref-1",
          funcionarioResponsavel: "Maria Helena Costa",
          email: "adelaide@ourinhos.sp.gov.br",
          telefone: "(14) 3322-1100",
          endereco: "Rua José Bonifácio, 310 - Vila Odilon",
          cidade: "Ourinhos",
          estado: "SP",
          cep: "19905-010",
          perfil: "escola",
          ativo: true,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "esc-2",
          inscricao: "ESC-2024-0002",
          nome: "EMEF Prof. Jorge Herkrath",
          cnpj: "02.345.678/0001-90",
          login: "esc.jorge",
          senha: "escola123",
          mustChangePassword: false,
          prefeituraId: "pref-1",
          funcionarioResponsavel: "José Roberto Almeida",
          email: "jorgeherkrath@ourinhos.sp.gov.br",
          telefone: "(14) 3324-2200",
          endereco: "Rua Antônio Prado, 845 - Jardim Matilde",
          cidade: "Ourinhos",
          estado: "SP",
          cep: "19901-230",
          perfil: "escola",
          ativo: true,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "esc-3",
          inscricao: "ESC-2024-0003",
          nome: "EMEF José Augusto de Carvalho",
          cnpj: "03.456.789/0001-01",
          login: "esc.joseaugusto",
          senha: "escola123",
          mustChangePassword: false,
          prefeituraId: "pref-2",
          funcionarioResponsavel: "Cláudia Regina Silva",
          email: "joseaugusto@saltogrande.sp.gov.br",
          telefone: "(14) 3378-1820",
          endereco: "Rua Tiradentes, 120 - Centro",
          cidade: "Salto Grande",
          estado: "SP",
          cep: "19920-000",
          perfil: "escola",
          ativo: true,
          createdAt: now,
          updatedAt: now
        }
      ],
      professores: [
        {
          id: "prof-1",
          inscricao: "PROF-2024-0001",
          nome: "Ana Paula Ferreira",
          matricula: "PROF-1001",
          login: "prof.anapaula",
          senha: "prof123",
          mustChangePassword: false,
          serieLeciona: "1º ao 5º ano — Fundamental I",
          escolaIds: ["esc-1", "esc-2"],
          email: "anapaula@ourinhos.sp.gov.br",
          telefone: "(14) 99711-2233",
          endereco: "Rua Paraná, 412 - Centro",
          cidade: "Ourinhos",
          estado: "SP",
          perfil: "professor",
          ativo: true,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "prof-2",
          inscricao: "PROF-2024-0002",
          nome: "Carlos Eduardo Mendes",
          matricula: "PROF-1002",
          login: "prof.carlos",
          senha: "prof123",
          mustChangePassword: false,
          serieLeciona: "3º ao 5º ano — Fundamental I",
          escolaIds: ["esc-1"],
          email: "carlos.mendes@ourinhos.sp.gov.br",
          telefone: "(14) 99644-5566",
          endereco: "Rua Rio de Janeiro, 215 - Vila Perino",
          cidade: "Ourinhos",
          estado: "SP",
          perfil: "professor",
          ativo: true,
          createdAt: now,
          updatedAt: now
        }
      ],
      alunos: [
        {
          id: "alu-1",
          inscricao: "ALU-2024-0001",
          nome: "Lucas Gabriel Oliveira",
          matricula: "RA-2024001",
          login: "ra-2024001",
          senha: "aluno123",
          dataNascimento: "2015-04-12",
          sexo: "M",
          serie: "3-ano",
          responsavel: "Mariana Oliveira",
          telefone: "(14) 99812-3344",
          emailResponsavel: "mariana.oliveira@exemplo.com",
          professorId: "prof-1",
          escolaId: "esc-1",
          prefeituraId: "pref-1",
          endereco: "Rua São Paulo, 190 - Vila Nova",
          cidade: "Ourinhos",
          estado: "SP",
          dificuldades: [
            "Dificuldade na identificação de números",
            "Dificuldade no cálculo"
          ],
          observacoesDificuldade: "Confunde os algarismos 6 e 9 em exercícios rápidos.",
          perfil: "aluno",
          ativo: true,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "alu-2",
          inscricao: "ALU-2024-0002",
          nome: "Sofia Helena Santos",
          matricula: "RA-2024002",
          login: "ra-2024002",
          senha: "aluno123",
          dataNascimento: "2016-08-25",
          sexo: "F",
          serie: "2-ano",
          responsavel: "Roberto Santos",
          telefone: "(14) 99788-9900",
          emailResponsavel: "roberto.santos@exemplo.com",
          professorId: "prof-1",
          escolaId: "esc-2",
          prefeituraId: "pref-1",
          endereco: "Rua Amazonas, 78 - Jardim Matilde",
          cidade: "Ourinhos",
          estado: "SP",
          dificuldades: [
            "Dificuldade na compreensão dos conjuntos",
            "Dificuldade na compreensão da linguagem matemática e dos símbolos"
          ],
          observacoesDificuldade: "Responde muito bem a atividades visuais em lousa.",
          perfil: "aluno",
          ativo: true,
          createdAt: now,
          updatedAt: now
        }
      ],
      gameSessions: [
        {
          id: "gs-1",
          alunoId: "alu-1",
          usuarioLogin: "ra-2024001",
          usuarioNome: "Lucas Gabriel Oliveira",
          perfil: "aluno",
          atividade: "adicao",
          nivel: "fund1",
          acertos: 5,
          erros: 1,
          xp: 75,
          comboMax: 3,
          timestamp: "2026-12-23T14:20:00.000Z"
        },
        {
          id: "gs-2",
          alunoId: "alu-1",
          usuarioLogin: "ra-2024001",
          usuarioNome: "Lucas Gabriel Oliveira",
          perfil: "aluno",
          atividade: "ligar-pontos",
          nivel: "fund1",
          acertos: 2,
          erros: 0,
          xp: 50,
          comboMax: 2,
          timestamp: "2026-12-24T10:15:00.000Z"
        },
        {
          id: "gs-3",
          alunoId: "alu-2",
          usuarioLogin: "ra-2024002",
          usuarioNome: "Sofia Helena Santos",
          perfil: "aluno",
          atividade: "sequencia",
          nivel: "fund1",
          acertos: 3,
          erros: 1,
          xp: 75,
          comboMax: 2,
          timestamp: "2026-12-24T15:40:00.000Z"
        },
        {
          id: "gs-4",
          alunoId: "alu-2",
          usuarioLogin: "ra-2024002",
          usuarioNome: "Sofia Helena Santos",
          perfil: "aluno",
          atividade: "subtracao",
          nivel: "fund1",
          acertos: 4,
          erros: 2,
          xp: 60,
          comboMax: 2,
          timestamp: "2026-12-25T11:05:00.000Z"
        }
      ]
    };
  }

  function extractMaxSequence(items) {
    var maxSeq = items.length;
    items.forEach(function (item) {
      var m = String(item.inscricao || "").match(/(\d+)$/);
      if (m) {
        var n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxSeq) maxSeq = n;
      }
    });
    return maxSeq;
  }

  function normalizeCounters(db) {
    db.counters = db.counters || {};
    ["prefeituras", "escolas", "professores", "alunos"].forEach(function (ent) {
      var current = Number(db.counters[ent]) || 0;
      var computed = extractMaxSequence(db[ent] || []);
      db.counters[ent] = Math.max(current, computed);
    });
    return db;
  }

  function migrateSchema(parsed) {
    var migrated = clone(parsed);
    VALID_ENTITIES.forEach(function (key) {
      if (!Array.isArray(migrated[key])) {
        migrated[key] = [];
      }
    });

    // Migração v1 -> v2 -> v3: catálogo Quadro 1 (Vieira, 2004), credenciais aluno e gameSessions
    var origVer = Number(migrated.schemaVersion) || 1;
    if (migrated.dificuldades.length < QUADRO1_DIFICULDADES.length) {
      migrated.dificuldades = clone(QUADRO1_DIFICULDADES);
    }
    if (origVer < 2) {
      migrated.alunos = migrated.alunos.map(function (a) {
        if (!a.login && a.matricula) {
          a.login = String(a.matricula).toLowerCase();
        }
        if (!a.senha) {
          a.senha = "aluno123";
        }
        return a;
      });
    }

    if (origVer < 3) {
      if (!Array.isArray(migrated.gameSessions)) {
        migrated.gameSessions = [];
      }
    }

    migrated.schemaVersion = SCHEMA_VERSION;
    normalizeCounters(migrated);
    return migrated;
  }

  function assertEntity(entity) {
    if (VALID_ENTITIES.indexOf(entity) === -1) {
      throw new Error("Entidade inválida no storage: " + entity);
    }
  }

  function save(db) {
    db.schemaVersion = SCHEMA_VERSION;
    db.updatedAt = new Date().toISOString();
    normalizeCounters(db);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return clone(db);
  }

  function load() {
    var raw = global.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return save(buildSeedData());
    }
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return save(buildSeedData());
      }
      if (parsed.schemaVersion !== SCHEMA_VERSION) {
        return save(migrateSchema(parsed));
      }
      VALID_ENTITIES.forEach(function (key) {
        if (!Array.isArray(parsed[key])) {
          parsed[key] = [];
        }
      });
      normalizeCounters(parsed);
      return parsed;
    } catch (_err) {
      return save(buildSeedData());
    }
  }

  function reset() {
    var seeded = save(buildSeedData());
    clearSession();
    return seeded;
  }

  function list(entity, options) {
    assertEntity(entity);
    var opts = options || {};
    var includeInactive = opts.includeInactive !== false;
    var db = load();
    var items = db[entity] || [];
    if (!includeInactive) {
      items = items.filter(function (item) {
        return item.ativo !== false;
      });
    }
    return clone(items);
  }

  function getById(entity, id) {
    assertEntity(entity);
    var db = load();
    var found = (db[entity] || []).find(function (item) {
      return item.id === id;
    });
    return found ? clone(found) : null;
  }

  function create(entity, record) {
    assertEntity(entity);
    var db = load();
    var now = new Date().toISOString();
    var newRecord = clone(record);
    if (!newRecord.id) {
      newRecord.id = entity.slice(0, 4) + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    }
    if (typeof newRecord.ativo === "undefined") {
      newRecord.ativo = true;
    }
    newRecord.createdAt = newRecord.createdAt || now;
    newRecord.updatedAt = now;
    db[entity].push(newRecord);
    save(db);
    return clone(newRecord);
  }

  function update(entity, id, patch) {
    assertEntity(entity);
    var db = load();
    var idx = db[entity].findIndex(function (item) {
      return item.id === id;
    });
    if (idx === -1) {
      return null;
    }
    var updated = Object.assign({}, db[entity][idx], clone(patch), {
      id: id,
      updatedAt: new Date().toISOString()
    });
    db[entity][idx] = updated;
    save(db);
    return clone(updated);
  }

  function setActiveStatus(entity, id, active) {
    return update(entity, id, { ativo: Boolean(active) });
  }

  function remove(entity, id) {
    assertEntity(entity);
    var db = load();
    var initialLen = db[entity].length;
    db[entity] = db[entity].filter(function (item) {
      return item.id !== id;
    });
    if (db[entity].length === initialLen) {
      return false;
    }
    save(db);
    return true;
  }

  function nextCounter(entity) {
    var db = load();
    db.counters = db.counters || {};
    var next = (db.counters[entity] || 0) + 1;
    db.counters[entity] = next;
    save(db);
    return next;
  }

  // ========================================================================
  // Portabilidade de Dados — Exportação e Importação JSON (RNF05 / RNF07)
  // ========================================================================
  function exportDatabase() {
    var db = load();
    return {
      app: "Discalculando",
      storageKey: STORAGE_KEY,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: clone(db)
    };
  }

  function validateImportPayload(rawInput) {
    var errors = [];
    var parsed = rawInput;

    if (typeof rawInput === "string") {
      try {
        parsed = JSON.parse(rawInput);
      } catch (e) {
        return { ok: false, errors: ["Arquivo JSON inválido: " + e.message] };
      }
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, errors: ["Estrutura raiz inválida: esperado um objeto JSON."] };
    }

    // Aceita envelope { app, storageKey, schemaVersion, data } ou snapshot direto do DB
    var candidate = parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;

    if (parsed.storageKey && parsed.storageKey !== STORAGE_KEY) {
      errors.push("Chave de armazenamento incompatível: esperado '" + STORAGE_KEY + "'.");
    }

    var ver = Number(candidate.schemaVersion || parsed.schemaVersion);
    if (!Number.isInteger(ver) || (ver !== 1 && ver !== 2 && ver !== 3)) {
      errors.push("Versão de schema não suportada (" + String(candidate.schemaVersion || parsed.schemaVersion || "ausente") + "). Suportadas: v1, v2 ou v3.");
    }

    var idIndex = {
      prefeituras: {},
      escolas: {},
      professores: {},
      alunos: {}
    };

    function isNonEmptyString(v) {
      return typeof v === "string" && v.trim().length > 0;
    }

    function isNonNegNumber(v) {
      return typeof v === "number" && Number.isFinite(v) && v >= 0;
    }

    ["prefeituras", "escolas", "professores", "alunos"].forEach(function (col) {
      if (!Array.isArray(candidate[col])) {
        errors.push("Coleção obrigatória ausente ou inválida: '" + col + "' (esperado array).");
        return;
      }

      candidate[col].forEach(function (rec, idx) {
        if (!rec || typeof rec !== "object" || Array.isArray(rec)) {
          errors.push("Registro inválido em '" + col + "' posição " + idx + ".");
          return;
        }
        if (!isNonEmptyString(rec.id)) {
          errors.push("Campo 'id' ausente ou inválido em '" + col + "' posição " + idx + ".");
        } else if (idIndex[col][rec.id]) {
          errors.push("ID duplicado '" + rec.id + "' em '" + col + "'.");
        } else {
          idIndex[col][rec.id] = true;
        }
        if (!isNonEmptyString(rec.nome)) {
          errors.push("Campo 'nome' ausente ou inválido em '" + col + "' posição " + idx + ".");
        }
        if (rec.ativo !== undefined && typeof rec.ativo !== "boolean") {
          errors.push("Campo 'ativo' deve ser booleano em '" + col + "' posição " + idx + ".");
        }

        // Validações específicas por entidade
        if (col === "escolas" && !isNonEmptyString(rec.prefeituraId)) {
          errors.push("Escola na posição " + idx + " sem 'prefeituraId' válido (RN02).");
        }
        if (col === "professores") {
          if (!isNonEmptyString(rec.matricula)) {
            errors.push("Professor na posição " + idx + " sem 'matricula' válida.");
          }
          if (rec.escolaIds !== undefined) {
            if (!Array.isArray(rec.escolaIds) || rec.escolaIds.some(function (eid) { return !isNonEmptyString(eid); })) {
              errors.push("Campo 'escolaIds' inválido no professor posição " + idx + " (esperado array de IDs).");
            }
          }
        }
        if (col === "alunos") {
          if (!isNonEmptyString(rec.matricula)) {
            errors.push("Aluno na posição " + idx + " sem 'matricula' válida.");
          }
          if (!isNonEmptyString(rec.escolaId)) {
            errors.push("Aluno na posição " + idx + " sem 'escolaId' válido.");
          }
          if (rec.dificuldades !== undefined) {
            if (!Array.isArray(rec.dificuldades) || rec.dificuldades.some(function (d) { return typeof d !== "string"; })) {
              errors.push("Campo 'dificuldades' inválido no aluno posição " + idx + " (esperado array de strings).");
            }
          }
        }
      });
    });

    // Integridade referencial entre entidades (RN02 / vínculos)
    if (Array.isArray(candidate.escolas) && Array.isArray(candidate.prefeituras)) {
      candidate.escolas.forEach(function (esc, idx) {
        if (esc && isNonEmptyString(esc.prefeituraId) && !idIndex.prefeituras[esc.prefeituraId]) {
          errors.push("Escola na posição " + idx + " referencia 'prefeituraId' inexistente ('" + esc.prefeituraId + "').");
        }
      });
    }
    if (Array.isArray(candidate.alunos) && Array.isArray(candidate.escolas)) {
      candidate.alunos.forEach(function (alu, idx) {
        if (alu && isNonEmptyString(alu.escolaId) && !idIndex.escolas[alu.escolaId]) {
          errors.push("Aluno na posição " + idx + " referencia 'escolaId' inexistente ('" + alu.escolaId + "').");
        }
      });
    }

    if (candidate.dificuldades !== undefined) {
      if (!Array.isArray(candidate.dificuldades)) {
        errors.push("Coleção 'dificuldades' deve ser um array.");
      } else {
        candidate.dificuldades.forEach(function (d, idx) {
          if (!d || typeof d !== "object" || Array.isArray(d)) {
            errors.push("Item inválido em 'dificuldades' posição " + idx + ".");
          }
        });
      }
    }

    if (candidate.gameSessions !== undefined) {
      if (!Array.isArray(candidate.gameSessions)) {
        errors.push("Coleção 'gameSessions' deve ser um array.");
      } else {
        var seenGsIds = {};
        candidate.gameSessions.forEach(function (gs, idx) {
          if (!gs || typeof gs !== "object" || Array.isArray(gs)) {
            errors.push("Registro inválido em 'gameSessions' posição " + idx + ".");
            return;
          }
          if (gs.id !== undefined) {
            if (!isNonEmptyString(gs.id)) {
              errors.push("Campo 'id' inválido em 'gameSessions' posição " + idx + ".");
            } else if (seenGsIds[gs.id]) {
              errors.push("ID duplicado '" + gs.id + "' em 'gameSessions'.");
            } else {
              seenGsIds[gs.id] = true;
            }
          }
          if (!isNonEmptyString(gs.atividade)) {
            errors.push("Campo 'atividade' ausente ou inválido em 'gameSessions' posição " + idx + ".");
          }
          if (gs.alunoId !== undefined && gs.alunoId !== null && !isNonEmptyString(gs.alunoId)) {
            errors.push("Campo 'alunoId' inválido em 'gameSessions' posição " + idx + ".");
          }
          if (!isNonNegNumber(gs.acertos)) {
            errors.push("Campo 'acertos' deve ser número >= 0 em 'gameSessions' posição " + idx + ".");
          }
          if (!isNonNegNumber(gs.erros)) {
            errors.push("Campo 'erros' deve ser número >= 0 em 'gameSessions' posição " + idx + ".");
          }
          if (!isNonNegNumber(gs.xp)) {
            errors.push("Campo 'xp' deve ser número >= 0 em 'gameSessions' posição " + idx + ".");
          }
          if (gs.comboMax !== undefined && !isNonNegNumber(gs.comboMax)) {
            errors.push("Campo 'comboMax' deve ser número >= 0 em 'gameSessions' posição " + idx + ".");
          }
          if (!isNonEmptyString(gs.timestamp) || isNaN(Date.parse(gs.timestamp))) {
            errors.push("Campo 'timestamp' ausente ou inválido em 'gameSessions' posição " + idx + ".");
          }
        });
      }
    }

    if (errors.length > 0) {
      var capped = errors.length > 10 ? errors.slice(0, 10).concat(["... e mais " + (errors.length - 10) + " inconsistência(s)."]) : errors;
      return { ok: false, errors: capped };
    }

    var normalizedDb = migrateSchema(candidate);
    if (normalizedDb.dificuldades.length === 0) {
      normalizedDb.dificuldades = clone(QUADRO1_DIFICULDADES);
    }

    var summary = {
      schemaVersion: normalizedDb.schemaVersion,
      prefeituras: normalizedDb.prefeituras.length,
      escolas: normalizedDb.escolas.length,
      professores: normalizedDb.professores.length,
      alunos: normalizedDb.alunos.length,
      dificuldades: normalizedDb.dificuldades.length,
      gameSessions: normalizedDb.gameSessions.length
    };

    return {
      ok: true,
      errors: [],
      summary: summary,
      normalizedDb: normalizedDb
    };
  }

  function importDatabase(rawOrValidated) {
    var validation =
      rawOrValidated && rawOrValidated.normalizedDb
        ? { ok: true, normalizedDb: rawOrValidated.normalizedDb, summary: rawOrValidated.summary }
        : validateImportPayload(rawOrValidated);

    if (!validation.ok) {
      return validation;
    }

    save(validation.normalizedDb);

    // Se a sessão atual pertencer a um usuário inexistente no novo snapshot, limpa a sessão
    var session = getSession();
    if (session && session.entity) {
      var exists = getById(session.entity, session.id);
      if (!exists) {
        clearSession();
      }
    }

    return {
      ok: true,
      summary: validation.summary,
      message:
        "Dados importados com sucesso (" +
        validation.summary.prefeituras +
        " prefeitura(s), " +
        validation.summary.escolas +
        " escola(s), " +
        validation.summary.professores +
        " professor(es), " +
        validation.summary.alunos +
        " aluno(s), " +
        validation.summary.gameSessions +
        " partida(s))."
    };
  }

  function getSession() {
    var raw = global.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  function setSession(session) {
    global.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return clone(session);
  }

  function clearSession() {
    global.localStorage.removeItem(SESSION_KEY);
  }

  App.storage = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    QUADRO1_DIFICULDADES: clone(QUADRO1_DIFICULDADES),
    load: load,
    save: save,
    reset: reset,
    list: list,
    getById: getById,
    create: create,
    update: update,
    setActiveStatus: setActiveStatus,
    remove: remove,
    nextCounter: nextCounter,
    exportDatabase: exportDatabase,
    validateImportPayload: validateImportPayload,
    importDatabase: importDatabase,
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession
  };
})(window);
