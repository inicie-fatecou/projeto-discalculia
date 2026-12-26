/* ==========================================================================
   Discalculando — Camada de Persistência Local (assets/js/storage.js)
   Persistência em localStorage com versionamento de schema, seed inicial
   de demonstração e CRUD completo para Prefeituras, Escolas, Professores,
   Alunos e Dificuldades.
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var STORAGE_KEY = "discalculando_db_v1";
  var SESSION_KEY = "discalculando_session_v1";
  var SCHEMA_VERSION = 1;

  var VALID_ENTITIES = [
    "prefeituras",
    "escolas",
    "professores",
    "alunos",
    "dificuldades"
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
      dificuldades: [
        { id: "dif-1", nome: "Identificação de números (ex.: trocar 6 e 9, 2 e 5)", ativo: true },
        { id: "dif-2", nome: "Correspondência recíproca e contagem compreensiva", ativo: true },
        { id: "dif-3", nome: "Sequência numérica e compreensão de conjuntos", ativo: true },
        { id: "dif-4", nome: "Conservação de quantidades", ativo: true },
        { id: "dif-5", nome: "Cálculo básico (adição e subtração)", ativo: true },
        { id: "dif-6", nome: "Operações de multiplicação e divisão", ativo: true },
        { id: "dif-7", nome: "Linguagem matemática e símbolos (+, −, ×, ÷)", ativo: true },
        { id: "dif-8", nome: "Conceito de medida, horas e valor das moedas", ativo: true },
        { id: "dif-9", nome: "Resolução de problemas orais", ativo: true }
      ],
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
            "Identificação de números (ex.: trocar 6 e 9, 2 e 5)",
            "Cálculo básico (adição e subtração)"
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
            "Sequência numérica e compreensão de conjuntos",
            "Linguagem matemática e símbolos (+, −, ×, ÷)"
          ],
          observacoesDificuldade: "Responde muito bem a atividades visuais em lousa.",
          perfil: "aluno",
          ativo: true,
          createdAt: now,
          updatedAt: now
        }
      ]
    };
  }

  function assertEntity(entity) {
    if (VALID_ENTITIES.indexOf(entity) === -1) {
      throw new Error("Entidade inválida no storage: " + entity);
    }
  }

  function save(db) {
    db.schemaVersion = SCHEMA_VERSION;
    db.updatedAt = new Date().toISOString();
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
      if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
        return save(buildSeedData());
      }
      VALID_ENTITIES.forEach(function (key) {
        if (!Array.isArray(parsed[key])) {
          parsed[key] = [];
        }
      });
      if (!parsed.counters) {
        parsed.counters = {
          prefeituras: parsed.prefeituras.length,
          escolas: parsed.escolas.length,
          professores: parsed.professores.length,
          alunos: parsed.alunos.length
        };
      }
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
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession
  };
})(window);
