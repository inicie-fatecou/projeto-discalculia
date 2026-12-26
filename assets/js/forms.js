/* ==========================================================================
   Discalculando — Camada de Formulários, Máscaras, RBAC e Portabilidade
   (assets/js/forms.js — Etapa 4)
   - Máscaras em tempo real (CNPJ, CEP, telefone, matrícula)
   - Controle de acesso por perfil na UI e submissão (RF01–RF09)
   - Validação acessível em PT-BR com aria-live="polite"
   - Catálogo completo do Quadro 1 (Vieira, 2004) em Alunos
   - Exportação e Importação JSON validada com confirmação (RNF05 / RNF07)
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ========================================================================
  // Máscaras e Normalização
  // ========================================================================
  function maskCNPJ(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 14);
    if (d.length <= 2) return d;
    if (d.length <= 5) return d.slice(0, 2) + "." + d.slice(2);
    if (d.length <= 8) return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5);
    if (d.length <= 12) {
      return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5, 8) + "/" + d.slice(8);
    }
    return (
      d.slice(0, 2) +
      "." +
      d.slice(2, 5) +
      "." +
      d.slice(5, 8) +
      "/" +
      d.slice(8, 12) +
      "-" +
      d.slice(12)
    );
  }

  function maskCEP(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 8);
    if (d.length <= 5) return d;
    return d.slice(0, 5) + "-" + d.slice(5);
  }

  function maskPhone(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  function maskMatricula(value) {
    return String(value || "").toUpperCase().replace(/\s+/g, "").slice(0, 20);
  }

  function bindMasks(root) {
    var scope = root || document;
    var inputs = scope.querySelectorAll("[data-mask]");
    inputs.forEach(function (input) {
      var kind = input.getAttribute("data-mask");
      input.addEventListener("input", function () {
        if (kind === "cnpj") input.value = maskCNPJ(input.value);
        else if (kind === "cep") input.value = maskCEP(input.value);
        else if (kind === "phone") input.value = maskPhone(input.value);
        else if (kind === "matricula") input.value = maskMatricula(input.value);
      });
    });
  }

  // ========================================================================
  // Feedback Acessível & Validação de Campos
  // ========================================================================
  function showFeedback(el, type, message) {
    if (!el) return;
    if (!message) {
      el.className = "d-none";
      el.innerHTML = "";
      return;
    }
    var map = {
      success: "alert alert-success",
      danger: "alert alert-danger",
      warning: "alert alert-warning",
      info: "alert alert-info"
    };
    el.className = (map[type] || "alert alert-info") + " mb-3";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.textContent = message;
  }

  function clearFieldErrors(form) {
    if (!form) return;
    form.querySelectorAll(".is-invalid").forEach(function (el) {
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".js-field-error").forEach(function (el) {
      el.remove();
    });
  }

  function applyFieldErrors(form, errors, fieldMap) {
    clearFieldErrors(form);
    var firstInvalid = null;
    var messages = [];

    Object.keys(errors || {}).forEach(function (key) {
      var msg = errors[key];
      if (!msg) return;
      messages.push(msg);
      var selector = (fieldMap && fieldMap[key]) || '[name="' + key + '"]';
      var field = form.querySelector(selector);
      if (field) {
        field.classList.add("is-invalid");
        field.setAttribute("aria-invalid", "true");
        var fb = document.createElement("div");
        fb.className = "invalid-feedback d-block js-field-error";
        fb.textContent = msg;
        if (field.parentElement) {
          var hostEl = field.parentElement.classList.contains("input-group") && field.parentElement.parentElement
            ? field.parentElement.parentElement
            : field.parentElement;
          hostEl.appendChild(fb);
        }
        if (!firstInvalid && typeof field.focus === "function") {
          firstInvalid = field;
        }
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
    }
    return messages;
  }

  function setFormDisabled(form, disabled) {
    if (!form) return;
    form.querySelectorAll("input, select, textarea, button[type='submit']").forEach(function (el) {
      if (disabled) {
        el.setAttribute("data-rbac-locked", "true");
        el.disabled = true;
      } else if (el.getAttribute("data-rbac-locked") === "true") {
        el.removeAttribute("data-rbac-locked");
        el.disabled = false;
      }
    });
  }

  function renderRbacBanner(entity, form, feedbackEl) {
    if (!form || !App.rules) return { canView: true, canCreate: true };
    var session = App.storage.getSession();
    var viewPerm = App.rules.canPerform(entity, "view", null, session);
    var createPerm = App.rules.canPerform(entity, "create", null, session);

    var banner = document.getElementById("rbac-page-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "rbac-page-banner";
      banner.setAttribute("role", "status");
      banner.setAttribute("aria-live", "polite");
      form.parentElement.insertBefore(banner, form);
    }

    if (!session) {
      banner.className = "alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3";
      banner.innerHTML =
        '<span><strong>Autenticação necessária (RF01):</strong> Faça login com o perfil autorizado para consultar ou alterar registros.</span>' +
        '<a href="../TelaLogin/main.html" class="btn btn-sm btn-brand">Ir para Login</a>';
      setFormDisabled(form, true);
      return { canView: false, canCreate: false };
    }

    if (!viewPerm.allowed) {
      banner.className = "alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3";
      banner.innerHTML =
        "<span><strong>Acesso restrito (" +
        escapeHtml(session.perfil) +
        "):</strong> " +
        escapeHtml(viewPerm.reason) +
        "</span>" +
        '<a href="../TelaRegisterGeral/index.html" class="btn btn-sm btn-outline-danger">Voltar à Central</a>';
      setFormDisabled(form, true);
      return { canView: false, canCreate: false };
    }

    if (!createPerm.allowed) {
      banner.className = "alert alert-info mb-3";
      banner.innerHTML =
        "<strong>Modo restrito para o perfil " +
        escapeHtml(session.perfil) +
        ":</strong> " +
        escapeHtml(createPerm.reason);
      setFormDisabled(form, true);
      return { canView: true, canCreate: false };
    }

    banner.className = "d-none";
    banner.innerHTML = "";
    setFormDisabled(form, false);
    if (feedbackEl && feedbackEl.classList.contains("d-none")) {
      /* keep hidden */
    }
    return { canView: true, canCreate: true };
  }

  // ========================================================================
  // Sessão na Navbar (3 zonas: Marca | Menu filtrado | Entrar ou Dropdown Único)
  // ========================================================================
  function filterCadastrosDropdown(session) {
    var dropdownLi = document.querySelector("[data-nav-cadastros-group]") ||
      (document.getElementById("menuCadastros") ? document.getElementById("menuCadastros").closest("li") : null);
    if (!dropdownLi) return;

    if (session && session.perfil === "aluno") {
      dropdownLi.classList.add("d-none");
      return;
    }
    dropdownLi.classList.remove("d-none");

    var menu = dropdownLi.querySelector(".dropdown-menu");
    if (!menu) return;

    var caps = App.rules.getRoleCapabilities(session);
    var entityHrefMap = {
      prefeituras: "TelaRegisterPrefeitura",
      escolas: "TelaRegisterEscola",
      professores: "TelaRegisterProfessor",
      alunos: "TelaRegisterAluno"
    };

    var visibleCount = 0;
    menu.querySelectorAll("a.dropdown-item").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var matchedEntity = link.getAttribute("data-nav-entity");
      if (!matchedEntity) {
        Object.keys(entityHrefMap).forEach(function (ent) {
          if (href.indexOf(entityHrefMap[ent]) !== -1) matchedEntity = ent;
        });
      }
      if (!matchedEntity) return;

      var li = link.closest("li");
      if (!li) return;
      if (!session) {
        li.classList.remove("d-none");
        visibleCount += 1;
      } else {
        var allowed = Boolean(caps[matchedEntity] && caps[matchedEntity].view);
        li.classList.toggle("d-none", !allowed);
        if (allowed) visibleCount += 1;
      }
    });

    var divider = menu.querySelector(".dropdown-divider");
    if (divider && divider.parentElement) {
      divider.parentElement.classList.toggle("d-none", visibleCount === 0);
    }
  }

  function initNavbarSession() {
    if (!App.storage || !App.rules) return;
    var session = App.storage.getSession();
    var canDash = Boolean(session) && App.rules.canPerform("dashboard", "view", null, session).allowed;

    document.querySelectorAll("[data-nav-dashboard]").forEach(function (el) {
      el.classList.toggle("d-none", !canDash);
    });

    filterCadastrosDropdown(session);

    var navActions = document.querySelector(".nav-actions");
    if (!navActions || !session) return;

    var currentPage = document.body ? document.body.getAttribute("data-page") : "";
    var isAdmin = session.perfil === "administrador";
    var triggerLabelHtml = isAdmin
      ? '<span class="nav-role-tag">Administrador</span>'
      : '<span class="nav-account-name">' +
        escapeHtml(session.login) +
        '</span><span class="nav-role-tag">' +
        escapeHtml(session.perfil) +
        "</span>";

    var hubActive = currentPage === "inicio-perfil" ? " active" : "";
    var perfilActive = currentPage === "perfil" ? " active" : "";
    var userIconSvg =
      '<svg class="nav-user-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
      '<path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/>' +
      '<path fill-rule="evenodd" d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1"/>' +
      "</svg>";

    var dropdown = document.createElement("div");
    dropdown.className = "dropdown nav-user-dropdown";
    dropdown.innerHTML =
      '<button type="button" class="btn nav-user-toggle dropdown-toggle" id="menuUsuarioLogado" data-bs-toggle="dropdown" aria-expanded="false" title="Menu da conta — ' +
      escapeHtml(session.nome) +
      '">' +
      userIconSvg +
      triggerLabelHtml +
      "</button>" +
      '<ul class="dropdown-menu dropdown-menu-end nav-user-menu" aria-labelledby="menuUsuarioLogado">' +
      '  <li class="nav-user-menu-header">' +
      '    <div class="fw-bold small text-truncate" style="color: var(--board-bg-deep);">' + escapeHtml(session.nome) + "</div>" +
      '    <div class="text-muted" style="font-size: 0.76rem;">' + escapeHtml(isAdmin ? "Acesso Global · " + session.login : session.login) + "</div>" +
      "  </li>" +
      '  <li><a class="dropdown-item' + hubActive + '" href="../TelaInicioPerfil/index.html">Atalhos</a></li>' +
      '  <li><a class="dropdown-item' + perfilActive + '" href="../TelaPerfil/index.html">Minha Conta</a></li>' +
      '  <li><hr class="dropdown-divider"></li>' +
      '  <li><button type="button" class="dropdown-item text-danger fw-semibold" id="btn-logout-session">Sair</button></li>' +
      "</ul>";

    navActions.innerHTML = "";
    navActions.appendChild(dropdown);

    var logoutBtn = dropdown.querySelector("#btn-logout-session");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        App.storage.clearSession();
        global.location.reload();
      });
    }
  }

  // ========================================================================
  // Modal Compartilhado de Confirmação por Senha (RN08)
  // ========================================================================
  function ensureRN08Modal() {
    var existing = document.getElementById("modalConfirmarRN08");
    if (existing) return existing;

    var wrapper = document.createElement("div");
    wrapper.innerHTML =
      '<div class="modal fade" id="modalConfirmarRN08" tabindex="-1" aria-labelledby="modalRN08Title" aria-hidden="true">' +
      '  <div class="modal-dialog modal-dialog-centered">' +
      '    <div class="modal-content">' +
      '      <div class="modal-header">' +
      '        <h2 class="modal-title h5 fw-bold" id="modalRN08Title">Confirmação de Segurança (RN08)</h2>' +
      '        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>' +
      "      </div>" +
      '      <form id="formConfirmarRN08" novalidate>' +
      '        <div class="modal-body">' +
      '          <p class="mb-3" id="modalRN08Desc"></p>' +
      '          <div id="modalRN08Feedback" class="d-none" role="status" aria-live="polite"></div>' +
      '          <div id="modalRN08LoginWarn" class="alert alert-warning d-none mb-0">' +
      "            Para inativar ou excluir registros é necessário estar autenticado (RN08)." +
      '            <div class="mt-2"><a href="../TelaLogin/main.html" class="btn btn-sm btn-brand">Ir para Login</a></div>' +
      "          </div>" +
      '          <div id="modalRN08PwdGroup">' +
      '            <label for="rn08-senha" class="form-label">Confirme sua senha (<span id="modalRN08User"></span>) <span class="required-mark">*</span></label>' +
      '            <div class="input-group password-field-group">' +
      '              <input type="password" class="form-control" id="rn08-senha" autocomplete="current-password" placeholder="Digite a senha do usuário logado" required>' +
      '              <button type="button" class="btn btn-password-toggle" data-toggle-password="rn08-senha" aria-pressed="false" aria-label="Mostrar senha" title="Mostrar senha"><i class="bi bi-eye" aria-hidden="true"></i></button>' +
      "            </div>" +
      "          </div>" +
      "        </div>" +
      '        <div class="modal-footer">' +
      '          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>' +
      '          <button type="submit" class="btn btn-danger" id="modalRN08ConfirmBtn">Confirmar</button>' +
      "        </div>" +
      "      </form>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(wrapper.firstElementChild);
    return document.getElementById("modalConfirmarRN08");
  }

  function openRN08Confirm(options) {
    var modalEl = ensureRN08Modal();
    var form = modalEl.querySelector("#formConfirmarRN08");
    var descEl = modalEl.querySelector("#modalRN08Desc");
    var feedbackEl = modalEl.querySelector("#modalRN08Feedback");
    var warnEl = modalEl.querySelector("#modalRN08LoginWarn");
    var pwdGroup = modalEl.querySelector("#modalRN08PwdGroup");
    var userSpan = modalEl.querySelector("#modalRN08User");
    var pwdInput = modalEl.querySelector("#rn08-senha");
    var confirmBtn = modalEl.querySelector("#modalRN08ConfirmBtn");

    showFeedback(feedbackEl, "", "");
    pwdInput.value = "";
    pwdInput.type = "password";
    var rn08Toggle = modalEl.querySelector('[data-toggle-password="rn08-senha"]');
    if (rn08Toggle) {
      rn08Toggle.setAttribute("aria-pressed", "false");
      rn08Toggle.setAttribute("aria-label", "Mostrar senha");
      rn08Toggle.setAttribute("title", "Mostrar senha");
      var rn08Icon = rn08Toggle.querySelector("i");
      if (rn08Icon) rn08Icon.className = "bi bi-eye";
    }
    descEl.textContent = options.description || "Confirme a operação.";

    var session = App.storage.getSession();
    if (!session) {
      warnEl.classList.remove("d-none");
      pwdGroup.classList.add("d-none");
      confirmBtn.classList.add("d-none");
    } else {
      warnEl.classList.add("d-none");
      pwdGroup.classList.remove("d-none");
      confirmBtn.classList.remove("d-none");
      userSpan.textContent = session.login;
      confirmBtn.textContent = options.confirmLabel || "Confirmar";
    }

    var bsModal = global.bootstrap && global.bootstrap.Modal
      ? global.bootstrap.Modal.getOrCreateInstance(modalEl)
      : null;

    form.onsubmit = function (ev) {
      ev.preventDefault();
      var res = options.onConfirm(pwdInput.value);
      if (!res.ok) {
        showFeedback(feedbackEl, "danger", res.error);
        pwdInput.focus();
        return;
      }
      if (bsModal) bsModal.hide();
      if (typeof options.onSuccess === "function") {
        options.onSuccess(res);
      }
    };

    if (bsModal) {
      bsModal.show();
      modalEl.addEventListener(
        "shown.bs.modal",
        function () {
          if (session) pwdInput.focus();
        },
        { once: true }
      );
    }
  }

  // ========================================================================
  // TelaLogin (RF01 + RN01)
  // ========================================================================
  function initLoginPage() {
    var form = document.getElementById("form-login");
    var feedback = document.getElementById("login-feedback");
    var userInput = document.getElementById("login-usuario");
    var pwdInput = document.getElementById("login-senha");
    var firstAccessBox = document.getElementById("rn01-first-access");
    var formChangePwd = document.getElementById("form-rn01-senha");
    var changeFeedback = document.getElementById("rn01-feedback");
    var pendingAccount = null;

    document.querySelectorAll("[data-demo-login]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        userInput.value = btn.getAttribute("data-demo-login") || "";
        pwdInput.value = btn.getAttribute("data-demo-pass") || "";
        showFeedback(feedback, "info", "Credenciais de demonstração preenchidas. Clique em Entrar.");
        userInput.focus();
      });
    });

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        clearFieldErrors(form);

        var idVal = userInput.value.trim();
        var pwVal = pwdInput.value;
        if (!idVal || !pwVal) {
          applyFieldErrors(form, {
            usuario: !idVal ? "Informe seu usuário, matrícula ou e-mail." : undefined,
            senha: !pwVal ? "Informe sua senha." : undefined
          });
          showFeedback(feedback, "danger", "Preencha usuário e senha para continuar.");
          return;
        }

        var result = App.rules.authenticate(idVal, pwVal);
        if (!result.ok) {
          showFeedback(feedback, "danger", result.error);
          return;
        }

        if (result.requiresPasswordChange) {
          pendingAccount = {
            entity: result.session.entity,
            id: result.session.id,
            nome: result.session.nome,
            currentPassword: pwVal
          };
          showFeedback(
            feedback,
            "warning",
            "Primeiro acesso identificado para " +
              result.session.nome +
              " (RN01): defina uma nova senha abaixo para concluir o login."
          );
          if (firstAccessBox) {
            firstAccessBox.classList.remove("d-none");
            var newPwdEl = document.getElementById("rn01-nova-senha");
            if (newPwdEl) newPwdEl.focus();
          }
          return;
        }

        var destination =
          result.session.perfil === "aluno"
            ? "../TelaJogos/index.html"
            : "../TelaInicioPerfil/index.html";
        var destLabel =
          result.session.perfil === "aluno" ? "Jogos" : "Início do Perfil";

        showFeedback(
          feedback,
          "success",
          "Bem-vindo(a), " + result.session.nome + " (" + result.session.perfil + ")! Redirecionando para " + destLabel + "..."
        );
        setTimeout(function () {
          global.location.href = destination;
        }, 700);
      });
    }

    if (formChangePwd) {
      formChangePwd.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (!pendingAccount) return;
        var nova = document.getElementById("rn01-nova-senha").value;
        var conf = document.getElementById("rn01-confirma-senha").value;
        var res = App.rules.changePassword(
          pendingAccount.entity,
          pendingAccount.id,
          pendingAccount.currentPassword,
          nova,
          conf
        );
        if (!res.ok) {
          showFeedback(changeFeedback, "danger", res.error);
          return;
        }
        showFeedback(changeFeedback, "success", res.message + " Redirecionando para o Início do Perfil...");
        setTimeout(function () {
          global.location.href = "../TelaInicioPerfil/index.html";
        }, 900);
      });
    }

    var recoverForm = document.getElementById("form-recuperar-senha");
    var recoverFeedback = document.getElementById("recuperacao-feedback");
    if (recoverForm) {
      recoverForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var emailInput = document.getElementById("recuperacao-email");
        var res = App.rules.recoverPassword(emailInput.value);
        if (!res.ok) {
          showFeedback(recoverFeedback, "danger", res.error);
          return;
        }
        showFeedback(recoverFeedback, "success", res.message);
      });
    }
  }

  // ========================================================================
  // TelaRegisterGeral — Contadores, RBAC visual e Portabilidade JSON (RNF05/RNF07)
  // ========================================================================
  function initRegisterGeralPage() {
    var feedback = document.getElementById("geral-feedback");
    var pendingImport = null;

    function refreshOverview() {
      var session = App.storage.getSession();
      var caps = App.rules.getRoleCapabilities(session);
      var map = [
        ["count-prefeituras", "rbac-prefeituras", "prefeituras"],
        ["count-escolas", "rbac-escolas", "escolas"],
        ["count-professores", "rbac-professores", "professores"],
        ["count-alunos", "rbac-alunos", "alunos"]
      ];

      map.forEach(function (entry) {
        var countEl = document.getElementById(entry[0]);
        var rbacEl = document.getElementById(entry[1]);
        var ent = entry[2];
        var total = App.storage.list(ent, { includeInactive: true }).length;
        var ativos = App.storage.list(ent, { includeInactive: false }).length;
        if (countEl) {
          countEl.textContent = ativos + " ativo(s) / " + total + " total";
        }
        if (rbacEl) {
          var c = caps[ent];
          if (!session) {
            rbacEl.className = "badge text-bg-warning text-dark";
            rbacEl.textContent = "Login necessário (RF01)";
          } else if (c.create || c.update) {
            rbacEl.className = "badge text-bg-success";
            rbacEl.textContent = c.create ? "Gestão completa" : "Edição da própria conta";
          } else if (c.view) {
            rbacEl.className = "badge text-bg-info text-dark";
            rbacEl.textContent = "Somente consulta";
          } else {
            rbacEl.className = "badge text-bg-secondary";
            rbacEl.textContent = "Restrito ao perfil";
          }
        }
      });

      var rbacSummary = document.getElementById("geral-rbac-summary");
      if (rbacSummary) {
        if (!session) {
          rbacSummary.className = "alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3";
          rbacSummary.innerHTML =
            "<span><strong>Sessão não iniciada (RF01):</strong> Faça login para liberar os módulos compatíveis com o seu perfil (Administrador, Prefeitura, Escola ou Professor).</span>" +
            '<a href="../TelaLogin/main.html" class="btn btn-sm btn-brand">Entrar</a>';
        } else {
          rbacSummary.className = "alert alert-success mb-3";
          rbacSummary.innerHTML =
            "<strong>Sessão ativa:</strong> " +
            escapeHtml(session.nome) +
            ' (<span class="text-uppercase">' +
            escapeHtml(session.perfil) +
            "</span>) — permissões aplicadas conforme RF01–RF09.";
        }
      }

      var exportBtn = document.getElementById("btn-export-json");
      var importInput = document.getElementById("input-import-json");
      var importLabel = document.getElementById("label-import-json");
      if (exportBtn) exportBtn.disabled = !caps.portability.export;
      if (importInput) importInput.disabled = !caps.portability.import;
      if (importLabel) importLabel.classList.toggle("disabled", !caps.portability.import);
    }

    refreshOverview();

    // Reset seed
    var resetBtn = document.getElementById("btn-reset-demo");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        App.storage.reset();
        refreshOverview();
        showFeedback(
          feedback,
          "success",
          "Base local restaurada com o seed de demonstração (schema v" + App.storage.SCHEMA_VERSION + ", 11 dificuldades do Quadro 1)."
        );
        initNavbarSession();
      });
    }

    // Exportar JSON (RNF05 / RNF07)
    var exportBtn = document.getElementById("btn-export-json");
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var perm = App.rules.canPerform("portability", "export");
        if (!perm.allowed) {
          showFeedback(feedback, "danger", perm.reason);
          return;
        }
        var payload = App.storage.exportDatabase();
        var json = JSON.stringify(payload, null, 2);
        var blob = new Blob([json], { type: "application/json;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var dateTag = new Date().toISOString().slice(0, 10);
        var a = document.createElement("a");
        a.href = url;
        a.download = "discalculando-backup-" + dateTag + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
          URL.revokeObjectURL(url);
        }, 1000);
        showFeedback(
          feedback,
          "success",
          "Backup JSON exportado com sucesso (schema v" + payload.schemaVersion + " · chave " + payload.storageKey + ")."
        );
      });
    }

    // Importar JSON com validação de schema e confirmação antes de sobrescrever
    var importInput = document.getElementById("input-import-json");
    var importModalEl = document.getElementById("modalConfirmarImportacao");
    var importSummaryEl = document.getElementById("import-preview-summary");
    var confirmImportBtn = document.getElementById("btn-confirmar-importacao");

    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;

        var perm = App.rules.canPerform("portability", "import");
        if (!perm.allowed) {
          showFeedback(feedback, "danger", perm.reason);
          importInput.value = "";
          return;
        }

        var reader = new FileReader();
        reader.onload = function () {
          var validation = App.storage.validateImportPayload(String(reader.result || ""));
          importInput.value = "";
          if (!validation.ok) {
            pendingImport = null;
            showFeedback(
              feedback,
              "danger",
              "Falha na validação do arquivo JSON: " + validation.errors.join(" | ")
            );
            return;
          }

          pendingImport = validation;
          if (importSummaryEl) {
            var s = validation.summary;
            importSummaryEl.innerHTML =
              '<ul class="mb-0 small">' +
              "<li><strong>Arquivo:</strong> " + escapeHtml(file.name) + " (schema v" + escapeHtml(s.schemaVersion) + ")</li>" +
              "<li><strong>Prefeituras:</strong> " + s.prefeituras + "</li>" +
              "<li><strong>Escolas:</strong> " + s.escolas + "</li>" +
              "<li><strong>Professores:</strong> " + s.professores + "</li>" +
              "<li><strong>Alunos:</strong> " + s.alunos + "</li>" +
              "<li><strong>Dificuldades (Quadro 1):</strong> " + s.dificuldades + "</li>" +
              "<li><strong>Partidas registradas (gameSessions):</strong> " + (s.gameSessions || 0) + "</li>" +
              "</ul>";
          }

          if (importModalEl && global.bootstrap && global.bootstrap.Modal) {
            global.bootstrap.Modal.getOrCreateInstance(importModalEl).show();
          }
        };
        reader.onerror = function () {
          showFeedback(feedback, "danger", "Não foi possível ler o arquivo selecionado.");
          importInput.value = "";
        };
        reader.readAsText(file, "utf-8");
      });
    }

    if (confirmImportBtn) {
      confirmImportBtn.addEventListener("click", function () {
        if (!pendingImport) return;
        var res = App.storage.importDatabase(pendingImport);
        pendingImport = null;
        if (importModalEl && global.bootstrap && global.bootstrap.Modal) {
          global.bootstrap.Modal.getOrCreateInstance(importModalEl).hide();
        }
        if (!res.ok) {
          showFeedback(feedback, "danger", (res.errors || []).join(" | "));
          return;
        }
        refreshOverview();
        showFeedback(feedback, "success", res.message);
      });
    }
  }

  // ========================================================================
  // TelaRegisterPrefeitura (RF02/RF03, RN01, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initPrefeituraPage() {
    var form = document.getElementById("form-prefeitura");
    var feedback = document.getElementById("pref-feedback");
    var tbody = document.getElementById("tbody-prefeituras");
    var submitBtn = document.getElementById("btn-pref-submit");
    var cancelBtn = document.getElementById("btn-pref-cancelar");
    var modeBanner = document.getElementById("pref-edit-banner");
    var pwdCol = document.getElementById("pref-senha-wrapper");
    var editingId = null;

    var rbacState = renderRbacBanner("prefeituras", form, feedback);

    var fieldMap = {
      nome: "#pref-nome",
      cnpj: "#pref-cnpj",
      login: "#pref-login",
      senha: "#pref-senha",
      funcionarioResponsavel: "#pref-responsavel",
      email: "#pref-email",
      telefone: "#pref-telefone",
      endereco: "#pref-endereco",
      cidade: "#pref-cidade",
      estado: "#pref-estado",
      cep: "#pref-cep"
    };

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var cnpjEl = document.getElementById("pref-cnpj");
      var loginEl = document.getElementById("pref-login");
      var senhaEl = document.getElementById("pref-senha");

      if (record) {
        setFormDisabled(form, false);
        document.getElementById("pref-nome").value = record.nome || "";
        cnpjEl.value = record.cnpj || "";
        loginEl.value = record.login || "";
        document.getElementById("pref-responsavel").value = record.funcionarioResponsavel || "";
        document.getElementById("pref-email").value = record.email || "";
        document.getElementById("pref-telefone").value = record.telefone || "";
        document.getElementById("pref-endereco").value = record.endereco || "";
        document.getElementById("pref-cidade").value = record.cidade || "";
        document.getElementById("pref-estado").value = record.estado || "";
        document.getElementById("pref-cep").value = record.cep || "";

        // RN05 — CNPJ e Login imutáveis na edição
        cnpjEl.setAttribute("readonly", "readonly");
        cnpjEl.disabled = true;
        loginEl.setAttribute("readonly", "readonly");
        loginEl.disabled = true;
        if (pwdCol) pwdCol.classList.add("d-none");
        if (senhaEl) senhaEl.required = false;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — CNPJ e Login são imutáveis (RN05).";
        }
        document.getElementById("pref-nome").focus();
      } else {
        form.reset();
        cnpjEl.removeAttribute("readonly");
        cnpjEl.disabled = false;
        loginEl.removeAttribute("readonly");
        loginEl.disabled = false;
        if (pwdCol) pwdCol.classList.remove("d-none");
        if (senhaEl) senhaEl.required = true;

        submitBtn.textContent = "Cadastrar Prefeitura";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
        rbacState = renderRbacBanner("prefeituras", form, feedback);
      }
    }

    function renderTable() {
      if (!tbody) return;
      if (!rbacState.canView) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Faça login com um perfil autorizado para visualizar prefeituras.</td></tr>';
        return;
      }
      var items = App.rules.listVisible("prefeituras", { includeInactive: true });
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhuma prefeitura disponível no escopo do seu perfil.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (p) {
          var canEdit = App.rules.canPerform("prefeituras", "update", p).allowed;
          var canInact = App.rules.canPerform("prefeituras", "inactivate", p).allowed;
          var canDel = App.rules.canPerform("prefeituras", "delete", p).allowed;
          var statusBadge = p.ativo !== false
            ? '<span class="badge text-bg-success">Ativa</span>'
            : '<span class="badge text-bg-secondary">Inativa</span>';
          var rn01Badge = p.mustChangePassword
            ? ' <span class="badge text-bg-warning text-dark">1º acesso (RN01)</span>'
            : "";
          var toggleLabel = p.ativo !== false ? "Inativar" : "Reativar";
          var actions =
            (canEdit ? '<button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(p.id) + '">Editar</button>' : "") +
            (canInact ? '<button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(p.id) + '">' + toggleLabel + "</button>" : "") +
            (canDel ? '<button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(p.id) + '">Excluir</button>' : "");

          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(p.nome) + '<div class="small text-muted">' + escapeHtml(p.inscricao) + " · login: " + escapeHtml(p.login) + "</div></td>" +
            "<td>" + escapeHtml(p.cnpj) + "</td>" +
            "<td>" + escapeHtml(p.cidade) + "/" + escapeHtml(p.estado) + "</td>" +
            "<td>" + escapeHtml(p.funcionarioResponsavel) + "</td>" +
            "<td>" + statusBadge + rn01Badge + "</td>" +
            '<td class="text-nowrap">' + (actions || '<span class="small text-muted">Somente leitura</span>') + "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("prefeituras", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar a prefeitura "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("prefeituras", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente a prefeitura "' + rec.nome + '"?',
            confirmLabel: "Excluir Prefeitura",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("prefeituras", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("pref-nome").value,
          cnpj: document.getElementById("pref-cnpj").value,
          login: document.getElementById("pref-login").value,
          senha: document.getElementById("pref-senha").value,
          funcionarioResponsavel: document.getElementById("pref-responsavel").value,
          email: document.getElementById("pref-email").value,
          telefone: document.getElementById("pref-telefone").value,
          endereco: document.getElementById("pref-endereco").value,
          cidade: document.getElementById("pref-cidade").value,
          estado: document.getElementById("pref-estado").value,
          cep: document.getElementById("pref-cep").value
        };

        var res = App.rules.savePrefeitura(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    renderTable();
  }

  // ========================================================================
  // TelaRegisterEscola (RF04/RF05, RN02, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initEscolaPage() {
    var form = document.getElementById("form-escola");
    var feedback = document.getElementById("escola-feedback");
    var prefSelect = document.getElementById("escola-prefeitura");
    var tbody = document.getElementById("tbody-escolas");
    var submitBtn = document.getElementById("btn-escola-submit");
    var cancelBtn = document.getElementById("btn-escola-cancelar");
    var modeBanner = document.getElementById("escola-edit-banner");
    var pwdCol = document.getElementById("escola-senha-wrapper");
    var editingId = null;

    var rbacState = renderRbacBanner("escolas", form, feedback);

    var fieldMap = {
      nome: "#escola-nome",
      cnpj: "#escola-cnpj",
      login: "#escola-login",
      senha: "#escola-senha",
      prefeituraId: "#escola-prefeitura",
      funcionarioResponsavel: "#escola-responsavel",
      email: "#escola-email",
      telefone: "#escola-telefone",
      endereco: "#escola-endereco",
      cidade: "#escola-cidade",
      cep: "#escola-cep"
    };

    function populatePrefeituras(selectedId) {
      if (!prefSelect) return;
      var session = App.storage.getSession();
      var prefs = App.rules.listSorted("prefeituras", { includeInactive: false });
      if (session && session.perfil === "prefeitura") {
        prefs = prefs.filter(function (p) {
          return p.id === session.id;
        });
        if (!selectedId && prefs.length === 1) selectedId = prefs[0].id;
      }

      var html = '<option value=""' + (!selectedId ? " selected" : "") + " disabled>Selecione a prefeitura cadastrada</option>";
      prefs.forEach(function (p) {
        var sel = selectedId === p.id ? " selected" : "";
        html += '<option value="' + escapeHtml(p.id) + '"' + sel + ">" + escapeHtml(p.nome) + " (" + escapeHtml(p.cidade) + "/" + escapeHtml(p.estado) + ")</option>";
      });
      prefSelect.innerHTML = html;
      if (prefs.length === 0 && rbacState.canCreate) {
        showFeedback(
          feedback,
          "warning",
          "Nenhuma prefeitura ativa encontrada. Cadastre uma Prefeitura primeiro para vincular escolas (RN02)."
        );
      }
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var cnpjEl = document.getElementById("escola-cnpj");
      var loginEl = document.getElementById("escola-login");
      var senhaEl = document.getElementById("escola-senha");

      if (record) {
        setFormDisabled(form, false);
        populatePrefeituras(record.prefeituraId);
        document.getElementById("escola-nome").value = record.nome || "";
        cnpjEl.value = record.cnpj || "";
        loginEl.value = record.login || "";
        document.getElementById("escola-responsavel").value = record.funcionarioResponsavel || "";
        document.getElementById("escola-email").value = record.email || "";
        document.getElementById("escola-telefone").value = record.telefone || "";
        document.getElementById("escola-endereco").value = record.endereco || "";
        document.getElementById("escola-cidade").value = record.cidade || "";
        document.getElementById("escola-cep").value = record.cep || "";

        cnpjEl.setAttribute("readonly", "readonly");
        cnpjEl.disabled = true;
        loginEl.setAttribute("readonly", "readonly");
        loginEl.disabled = true;
        if (pwdCol) pwdCol.classList.add("d-none");
        if (senhaEl) senhaEl.required = false;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — CNPJ e Login são imutáveis (RN05).";
        }
        document.getElementById("escola-nome").focus();
      } else {
        form.reset();
        populatePrefeituras("");
        cnpjEl.removeAttribute("readonly");
        cnpjEl.disabled = false;
        loginEl.removeAttribute("readonly");
        loginEl.disabled = false;
        if (pwdCol) pwdCol.classList.remove("d-none");
        if (senhaEl) senhaEl.required = true;

        submitBtn.textContent = "Cadastrar Escola";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
        rbacState = renderRbacBanner("escolas", form, feedback);
      }
    }

    function renderTable() {
      if (!tbody) return;
      if (!rbacState.canView) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Faça login com um perfil autorizado para visualizar escolas.</td></tr>';
        return;
      }
      var items = App.rules.listVisible("escolas", { includeInactive: true });
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhuma escola cadastrada no escopo do seu perfil.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (e) {
          var pref = App.storage.getById("prefeituras", e.prefeituraId);
          var prefName = pref ? pref.nome : "Prefeitura removida";
          var canEdit = App.rules.canPerform("escolas", "update", e).allowed;
          var canInact = App.rules.canPerform("escolas", "inactivate", e).allowed;
          var canDel = App.rules.canPerform("escolas", "delete", e).allowed;
          var statusBadge = e.ativo !== false
            ? '<span class="badge text-bg-success">Ativa</span>'
            : '<span class="badge text-bg-secondary">Inativa</span>';
          var toggleLabel = e.ativo !== false ? "Inativar" : "Reativar";
          var actions =
            (canEdit ? '<button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(e.id) + '">Editar</button>' : "") +
            (canInact ? '<button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(e.id) + '">' + toggleLabel + "</button>" : "") +
            (canDel ? '<button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(e.id) + '">Excluir</button>' : "");

          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(e.nome) + '<div class="small text-muted">' + escapeHtml(e.inscricao) + " · login: " + escapeHtml(e.login) + "</div></td>" +
            "<td>" + escapeHtml(e.cnpj) + "</td>" +
            "<td>" + escapeHtml(prefName) + "</td>" +
            "<td>" + escapeHtml(e.funcionarioResponsavel) + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' + (actions || '<span class="small text-muted">Somente leitura</span>') + "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("escolas", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar a escola "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("escolas", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente a escola "' + rec.nome + '"?',
            confirmLabel: "Excluir Escola",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("escolas", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("escola-nome").value,
          cnpj: document.getElementById("escola-cnpj").value,
          login: document.getElementById("escola-login").value,
          senha: document.getElementById("escola-senha").value,
          prefeituraId: prefSelect.value,
          funcionarioResponsavel: document.getElementById("escola-responsavel").value,
          email: document.getElementById("escola-email").value,
          telefone: document.getElementById("escola-telefone").value,
          endereco: document.getElementById("escola-endereco").value,
          cidade: document.getElementById("escola-cidade").value,
          cep: document.getElementById("escola-cep").value
        };

        var res = App.rules.saveEscola(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    populatePrefeituras("");
    renderTable();
  }

  // ========================================================================
  // TelaRegisterProfessor (RF06/RF07, RN03 N:N, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initProfessorPage() {
    var form = document.getElementById("form-professor");
    var feedback = document.getElementById("prof-feedback");
    var escolasBox = document.getElementById("prof-escolas-list");
    var tbody = document.getElementById("tbody-professores");
    var submitBtn = document.getElementById("btn-prof-submit");
    var cancelBtn = document.getElementById("btn-prof-cancelar");
    var modeBanner = document.getElementById("prof-edit-banner");
    var editingId = null;

    var rbacState = renderRbacBanner("professores", form, feedback);

    var fieldMap = {
      nome: "#prof-nome",
      matricula: "#prof-matricula",
      serieLeciona: "#prof-serie",
      escolaIds: "#prof-escolas-list",
      email: "#prof-email",
      telefone: "#prof-telefone",
      endereco: "#prof-endereco",
      cidade: "#prof-cidade",
      estado: "#prof-estado"
    };

    function renderEscolasCheckboxes(selectedIds) {
      if (!escolasBox) return;
      var session = App.storage.getSession();
      var escolas = App.rules.listSorted("escolas", { includeInactive: false });
      var sel = Array.isArray(selectedIds) ? selectedIds.slice() : [];
      if (session && session.perfil === "escola" && sel.length === 0) {
        sel.push(session.id);
      }

      if (escolas.length === 0) {
        escolasBox.innerHTML =
          '<p class="small text-danger mb-0">Nenhuma escola ativa cadastrada. Cadastre uma escola antes de vincular professores.</p>';
        return;
      }

      escolasBox.innerHTML = escolas
        .map(function (esc) {
          var checked = sel.indexOf(esc.id) !== -1 ? " checked" : "";
          var disabledAttr = !rbacState.canCreate && !editingId ? " disabled" : "";
          var pref = App.storage.getById("prefeituras", esc.prefeituraId);
          var prefLabel = pref ? " — " + pref.cidade + "/" + pref.estado : "";
          var cid = "prof-esc-" + esc.id;
          return (
            '<div class="form-check">' +
            '  <input class="form-check-input js-prof-escola" type="checkbox" value="' + escapeHtml(esc.id) + '" id="' + escapeHtml(cid) + '"' + checked + disabledAttr + ">" +
            '  <label class="form-check-label small" for="' + escapeHtml(cid) + '">' + escapeHtml(esc.nome) + '<span class="text-muted">' + escapeHtml(prefLabel) + "</span></label>" +
            "</div>"
          );
        })
        .join("");
    }

    function getSelectedEscolaIds() {
      var ids = [];
      document.querySelectorAll(".js-prof-escola:checked").forEach(function (cb) {
        ids.push(cb.value);
      });
      return ids;
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var nomeEl = document.getElementById("prof-nome");
      var matEl = document.getElementById("prof-matricula");

      if (record) {
        setFormDisabled(form, false);
        nomeEl.value = record.nome || "";
        matEl.value = record.matricula || "";
        document.getElementById("prof-serie").value = record.serieLeciona || "";
        document.getElementById("prof-email").value = record.email || "";
        document.getElementById("prof-telefone").value = record.telefone || "";
        document.getElementById("prof-endereco").value = record.endereco || "";
        document.getElementById("prof-cidade").value = record.cidade || "";
        document.getElementById("prof-estado").value = record.estado || "";
        renderEscolasCheckboxes(record.escolaIds || []);

        nomeEl.setAttribute("readonly", "readonly");
        nomeEl.disabled = true;
        matEl.setAttribute("readonly", "readonly");
        matEl.disabled = true;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — Nome e Matrícula são imutáveis (RN05).";
        }
        document.getElementById("prof-serie").focus();
      } else {
        form.reset();
        nomeEl.removeAttribute("readonly");
        nomeEl.disabled = false;
        matEl.removeAttribute("readonly");
        matEl.disabled = false;

        submitBtn.textContent = "Cadastrar Professor";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
        rbacState = renderRbacBanner("professores", form, feedback);
        renderEscolasCheckboxes([]);
      }
    }

    function renderTable() {
      if (!tbody) return;
      if (!rbacState.canView) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Faça login com um perfil autorizado para visualizar professores.</td></tr>';
        return;
      }
      var items = App.rules.listVisible("professores", { includeInactive: true });
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum professor cadastrado no escopo do seu perfil.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (p) {
          var canEdit = App.rules.canPerform("professores", "update", p).allowed;
          var canInact = App.rules.canPerform("professores", "inactivate", p).allowed;
          var canDel = App.rules.canPerform("professores", "delete", p).allowed;
          var schoolBadges = (p.escolaIds || [])
            .map(function (eid) {
              var esc = App.storage.getById("escolas", eid);
              return '<span class="badge text-bg-light border text-dark me-1 mb-1">' + escapeHtml(esc ? esc.nome : eid) + "</span>";
            })
            .join("");
          var statusBadge = p.ativo !== false
            ? '<span class="badge text-bg-success">Ativo</span>'
            : '<span class="badge text-bg-secondary">Inativo</span>';
          var toggleLabel = p.ativo !== false ? "Inativar" : "Reativar";
          var actions =
            (canEdit ? '<button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(p.id) + '">Editar</button>' : "") +
            (canInact ? '<button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(p.id) + '">' + toggleLabel + "</button>" : "") +
            (canDel ? '<button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(p.id) + '">Excluir</button>' : "");

          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(p.nome) + '<div class="small text-muted">' + escapeHtml(p.inscricao) + "</div></td>" +
            "<td><code>" + escapeHtml(p.matricula) + "</code></td>" +
            "<td>" + escapeHtml(p.serieLeciona) + "</td>" +
            "<td>" + (schoolBadges || '<span class="text-muted small">—</span>') + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' + (actions || '<span class="small text-muted">Somente leitura</span>') + "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("professores", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar o professor "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("professores", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente o professor "' + rec.nome + '"?',
            confirmLabel: "Excluir Professor",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("professores", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("prof-nome").value,
          matricula: document.getElementById("prof-matricula").value,
          serieLeciona: document.getElementById("prof-serie").value,
          escolaIds: getSelectedEscolaIds(),
          email: document.getElementById("prof-email").value,
          telefone: document.getElementById("prof-telefone").value,
          endereco: document.getElementById("prof-endereco").value,
          cidade: document.getElementById("prof-cidade").value,
          estado: document.getElementById("prof-estado").value
        };

        var res = App.rules.saveProfessor(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    renderEscolasCheckboxes([]);
    renderTable();
  }

  // ========================================================================
  // TelaRegisterAluno (RF08/RF09 + Quadro 1 Vieira 2004)
  // ========================================================================
  function initAlunoPage() {
    var form = document.getElementById("form-aluno");
    var feedback = document.getElementById("aluno-feedback");
    var prefSelect = document.getElementById("aluno-prefeitura");
    var escolaSelect = document.getElementById("aluno-escola");
    var profSelect = document.getElementById("aluno-professor");
    var difBox = document.getElementById("aluno-dificuldades-list");
    var tbody = document.getElementById("tbody-alunos");
    var submitBtn = document.getElementById("btn-aluno-submit");
    var cancelBtn = document.getElementById("btn-aluno-cancelar");
    var modeBanner = document.getElementById("aluno-edit-banner");
    var editingId = null;

    var rbacState = renderRbacBanner("alunos", form, feedback);

    var fieldMap = {
      nome: "#aluno-nome",
      matricula: "#aluno-matricula",
      dataNascimento: "#aluno-nascimento",
      sexo: "#aluno-sexo",
      serie: "#aluno-serie",
      responsavel: "#aluno-responsavel",
      telefone: "#aluno-telefone",
      emailResponsavel: "#aluno-email-responsavel",
      professorId: "#aluno-professor",
      escolaId: "#aluno-escola",
      endereco: "#aluno-endereco",
      cidade: "#aluno-cidade",
      estado: "#aluno-estado",
      dificuldades: "#aluno-dificuldades-list"
    };

    function populateSelects(prefId, escId, profId) {
      var session = App.storage.getSession();
      var prefs = App.rules.listSorted("prefeituras", { includeInactive: false });
      prefSelect.innerHTML =
        '<option value="">Todas as prefeituras ativas</option>' +
        prefs
          .map(function (p) {
            return '<option value="' + escapeHtml(p.id) + '"' + (p.id === prefId ? " selected" : "") + ">" + escapeHtml(p.nome) + "</option>";
          })
          .join("");

      var escolas = App.rules.listSorted("escolas", { includeInactive: false });
      if (session && session.perfil === "escola") {
        escolas = escolas.filter(function (e) { return e.id === session.id; });
        if (!escId && escolas.length === 1) escId = escolas[0].id;
      } else if (session && session.perfil === "professor") {
        var profRec = App.storage.getById("professores", session.id);
        if (profRec && Array.isArray(profRec.escolaIds)) {
          escolas = escolas.filter(function (e) { return profRec.escolaIds.indexOf(e.id) !== -1; });
        }
        if (!profId) profId = session.id;
      } else if (prefId) {
        escolas = escolas.filter(function (e) { return e.prefeituraId === prefId; });
      }

      escolaSelect.innerHTML =
        '<option value=""' + (!escId ? " selected" : "") + " disabled>Selecione a escola</option>" +
        escolas
          .map(function (e) {
            return '<option value="' + escapeHtml(e.id) + '"' + (e.id === escId ? " selected" : "") + ">" + escapeHtml(e.nome) + "</option>";
          })
          .join("");

      var profs = App.rules.listSorted("professores", { includeInactive: false });
      if (session && session.perfil === "professor") {
        profs = profs.filter(function (pr) { return pr.id === session.id; });
      } else if (escId) {
        var filtered = profs.filter(function (pr) {
          return Array.isArray(pr.escolaIds) && pr.escolaIds.indexOf(escId) !== -1;
        });
        if (filtered.length > 0) profs = filtered;
      }

      profSelect.innerHTML =
        '<option value=""' + (!profId ? " selected" : "") + " disabled>Selecione o professor responsável</option>" +
        profs
          .map(function (pr) {
            return '<option value="' + escapeHtml(pr.id) + '"' + (pr.id === profId ? " selected" : "") + ">" + escapeHtml(pr.nome) + " (" + escapeHtml(pr.matricula) + ")</option>";
          })
          .join("");
    }

    function renderDificuldadesCheckboxes(selected) {
      if (!difBox) return;
      var catalog = App.storage.list("dificuldades", { includeInactive: false });
      var sel = Array.isArray(selected) ? selected : [];
      var disabledAttr = !rbacState.canCreate && !editingId ? " disabled" : "";
      difBox.innerHTML = catalog
        .map(function (d, idx) {
          var checked = sel.indexOf(d.nome) !== -1 ? " checked" : "";
          var cid = "aluno-dif-" + idx;
          var hint = d.manifestacao
            ? '<div class="text-muted" style="font-size: 0.76rem;">' + escapeHtml(d.manifestacao) + "</div>"
            : "";
          return (
            '<div class="col-md-6 mb-1">' +
            '  <div class="form-check">' +
            '    <input class="form-check-input js-aluno-dif" type="checkbox" value="' + escapeHtml(d.nome) + '" id="' + cid + '"' + checked + disabledAttr + ">" +
            '    <label class="form-check-label small" for="' + cid + '"><strong>' + escapeHtml(d.nome) + "</strong>" + hint + "</label>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("");
    }

    function getSelectedDificuldades() {
      var list = [];
      document.querySelectorAll(".js-aluno-dif:checked").forEach(function (cb) {
        list.push(cb.value);
      });
      return list;
    }

    if (prefSelect) {
      prefSelect.addEventListener("change", function () {
        populateSelects(prefSelect.value, "", "");
      });
    }
    if (escolaSelect) {
      escolaSelect.addEventListener("change", function () {
        populateSelects(prefSelect.value, escolaSelect.value, "");
      });
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var nomeEl = document.getElementById("aluno-nome");
      var matEl = document.getElementById("aluno-matricula");

      if (record) {
        setFormDisabled(form, false);
        nomeEl.value = record.nome || "";
        matEl.value = record.matricula || "";
        document.getElementById("aluno-nascimento").value = record.dataNascimento || "";
        document.getElementById("aluno-sexo").value = record.sexo || "";
        document.getElementById("aluno-serie").value = record.serie || "";
        document.getElementById("aluno-responsavel").value = record.responsavel || "";
        document.getElementById("aluno-telefone").value = record.telefone || "";
        document.getElementById("aluno-email-responsavel").value = record.emailResponsavel || "";
        document.getElementById("aluno-endereco").value = record.endereco || "";
        document.getElementById("aluno-cidade").value = record.cidade || "";
        document.getElementById("aluno-estado").value = record.estado || "";
        document.getElementById("aluno-dificuldades").value = record.observacoesDificuldade || "";

        populateSelects(record.prefeituraId || "", record.escolaId || "", record.professorId || "");
        renderDificuldadesCheckboxes(record.dificuldades || []);

        nomeEl.setAttribute("readonly", "readonly");
        nomeEl.disabled = true;
        matEl.setAttribute("readonly", "readonly");
        matEl.disabled = true;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — Nome e Matrícula são imutáveis (RN05).";
        }
        document.getElementById("aluno-serie").focus();
      } else {
        form.reset();
        nomeEl.removeAttribute("readonly");
        nomeEl.disabled = false;
        matEl.removeAttribute("readonly");
        matEl.disabled = false;

        submitBtn.textContent = "Cadastrar Aluno";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
        rbacState = renderRbacBanner("alunos", form, feedback);
        populateSelects("", "", "");
        renderDificuldadesCheckboxes([]);
      }
    }

    function renderTable() {
      if (!tbody) return;
      if (!rbacState.canView) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Faça login com um perfil autorizado para visualizar alunos.</td></tr>';
        return;
      }
      var items = App.rules.listVisible("alunos", { includeInactive: true });
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum aluno cadastrado no escopo do seu perfil.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (a) {
          var esc = App.storage.getById("escolas", a.escolaId);
          var prof = App.storage.getById("professores", a.professorId);
          var canEdit = App.rules.canPerform("alunos", "update", a).allowed;
          var canInact = App.rules.canPerform("alunos", "inactivate", a).allowed;
          var canDel = App.rules.canPerform("alunos", "delete", a).allowed;
          var difCount = (a.dificuldades || []).length;
          var difSummary = difCount > 0 ? difCount + " do Quadro 1" : (a.observacoesDificuldade || "—");
          var statusBadge = a.ativo !== false
            ? '<span class="badge text-bg-success">Ativo</span>'
            : '<span class="badge text-bg-secondary">Inativo</span>';
          var toggleLabel = a.ativo !== false ? "Inativar" : "Reativar";
          var actions =
            (canEdit ? '<button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(a.id) + '">Editar</button>' : "") +
            (canInact ? '<button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(a.id) + '">' + toggleLabel + "</button>" : "") +
            (canDel ? '<button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(a.id) + '">Excluir</button>' : "");

          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(a.nome) + '<div class="small text-muted">' + escapeHtml(a.inscricao) + " · RA: " + escapeHtml(a.matricula) + "</div></td>" +
            "<td>" + escapeHtml(a.serie) + "</td>" +
            "<td>" + escapeHtml(esc ? esc.nome : "—") + '<div class="small text-muted">Prof.: ' + escapeHtml(prof ? prof.nome : "—") + "</div></td>" +
            '<td class="small">' + escapeHtml(difSummary) + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' + (actions || '<span class="small text-muted">Somente leitura</span>') + "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("alunos", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar o cadastro do aluno "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("alunos", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente o cadastro do aluno "' + rec.nome + '"?',
            confirmLabel: "Excluir Aluno",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("alunos", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("aluno-nome").value,
          matricula: document.getElementById("aluno-matricula").value,
          dataNascimento: document.getElementById("aluno-nascimento").value,
          sexo: document.getElementById("aluno-sexo").value,
          serie: document.getElementById("aluno-serie").value,
          responsavel: document.getElementById("aluno-responsavel").value,
          telefone: document.getElementById("aluno-telefone").value,
          emailResponsavel: document.getElementById("aluno-email-responsavel").value,
          professorId: profSelect.value,
          escolaId: escolaSelect.value,
          prefeituraId: prefSelect.value,
          endereco: document.getElementById("aluno-endereco").value,
          cidade: document.getElementById("aluno-cidade").value,
          estado: document.getElementById("aluno-estado").value,
          dificuldades: getSelectedDificuldades(),
          observacoesDificuldade: document.getElementById("aluno-dificuldades").value
        };

        var res = App.rules.saveAluno(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    populateSelects("", "", "");
    renderDificuldadesCheckboxes([]);
    renderTable();
  }

  // ========================================================================
  // TelaInicioPerfil — Boas-vindas e Atalhos Dedicados por Perfil Logado
  // ========================================================================
  function initInicioPerfilPage() {
    var guardBox = document.getElementById("inicio-perfil-guard");
    var contentBox = document.getElementById("inicio-perfil-content");
    if (!guardBox || !contentBox || !App.storage || !App.rules) return;

    var session = App.storage.getSession();
    if (!session) {
      contentBox.classList.add("d-none");
      guardBox.classList.remove("d-none");
      guardBox.innerHTML =
        '<div class="d-flex flex-column flex-md-row align-items-center justify-content-between gap-3 p-3 rounded-3 border" style="background-color: var(--surface-soft);">' +
        '  <div class="d-flex align-items-center gap-3">' +
        '    <img src="../assets/img/sprites/coruja-anotando.png" alt="Coruja mascote aguardando login" class="scene-sprite scene-sprite--compact pixel-art flex-shrink-0">' +
        '    <div>' +
        '      <h1 id="titulo-inicio-perfil" class="h4 fw-bold mb-1" style="color: var(--board-bg-deep);">Autenticação necessária (RF01)</h1>' +
        '      <p class="small text-muted mb-0">Faça login para acessar o cartão de boas-vindas e os atalhos personalizados do seu perfil.</p>' +
        "    </div>" +
        "  </div>" +
        '  <div class="profile-hub-actions">' +
        '    <a href="../TelaLogin/main.html" class="btn btn-brand">Ir para Login</a>' +
        '    <a href="../TelaHome/index.html" class="btn btn-outline-neutral">Voltar ao Início</a>' +
        "  </div>" +
        "</div>";
      return;
    }

    guardBox.classList.add("d-none");
    contentBox.classList.remove("d-none");

    var heroBox = document.getElementById("inicio-perfil-hero");
    var kpisBox = document.getElementById("inicio-perfil-kpis");
    var cardsBox = document.getElementById("inicio-perfil-cards");

    var perfil = session.perfil;
    var sessions = App.rules.listVisibleGameSessions();
    var totalXp = 0;
    var maxCombo = 0;
    var totalHits = 0;
    var totalMisses = 0;
    sessions.forEach(function (g) {
      totalXp += Number(g.xp) || 0;
      if ((Number(g.comboMax) || 0) > maxCombo) maxCombo = Number(g.comboMax) || 0;
      totalHits += Number(g.acertos) || 0;
      totalMisses += Number(g.erros) || 0;
    });
    var taxaAcerto = totalHits + totalMisses > 0 ? Math.round((totalHits / (totalHits + totalMisses)) * 100) : null;

    var heroTitleHtml = "";
    var heroSubtitle = "";
    var heroSprite = "../assets/img/sprites/coruja-joinha.png";
    var heroSpriteAlt = "Coruja mascote dando boas-vindas ao painel do perfil";
    var heroButtonsHtml = "";
    var kpiItems = [];
    var quickCards = [];

    if (perfil === "administrador") {
      heroTitleHtml = 'Painel Administrativo — Discalculando <span class="badge text-bg-success text-uppercase ms-1">Admin</span>';
      heroSubtitle = "Acesso global ao ecossistema: acompanhe indicadores consolidados, gerencie prefeituras, escolas, professores, alunos e realize backups JSON.";
      heroButtonsHtml =
        '<a href="../TelaDashboard/index.html" class="btn btn-brand"><i class="bi bi-bar-chart-line me-1" aria-hidden="true"></i>Ir para o Painel</a>' +
        '<a href="../TelaRegisterGeral/index.html" class="btn btn-outline-brand"><i class="bi bi-folder2-open me-1" aria-hidden="true"></i>Central de Cadastros</a>' +
        '<a href="../TelaPerfil/index.html" class="btn btn-outline-neutral"><i class="bi bi-person-circle me-1" aria-hidden="true"></i>Minha Conta</a>';

      kpiItems = [
        { label: "Prefeituras", value: App.rules.listVisible("prefeituras", { includeInactive: false }).length, sub: "Municípios ativos" },
        { label: "Escolas", value: App.rules.listVisible("escolas", { includeInactive: false }).length, sub: "Unidades cadastradas" },
        { label: "Alunos", value: App.rules.listVisible("alunos", { includeInactive: true }).length, sub: "Em acompanhamento" },
        { label: "Partidas Jogadas", value: sessions.length, sub: taxaAcerto !== null ? "Taxa média: " + taxaAcerto + "%" : "Sem partidas", highlight: true }
      ];
      quickCards = [
        { title: "Painel de Acompanhamento", desc: "KPIs globais, gráfico do Quadro 1 (Vieira, 2004), detalhes por aluno e impressão.", href: "../TelaDashboard/index.html", cta: "Abrir Painel", icon: "../assets/img/sprites/livro-verde.png" },
        { title: "Central de Cadastros e JSON", desc: "Gerencie Prefeituras, Escolas, Professores, Alunos e exporte/importe snapshots JSON.", href: "../TelaRegisterGeral/index.html", cta: "Abrir Central", icon: "../assets/img/sprites/livro-azul.png" },
        { title: "Jogos e Atividades (GDD)", desc: "Teste as 7 atividades em Pixel Art com persistência em gameSessions.", href: "../TelaJogos/index.html", cta: "Abrir Jogos", icon: "../assets/img/sprites/coruja-calculadora.png" }
      ];
    } else if (perfil === "prefeitura") {
      heroTitleHtml = 'Bem-vindo(a), ' + escapeHtml(session.nome) + ' <span class="badge text-bg-success text-uppercase ms-1">Prefeitura</span>';
      heroSubtitle = "Acompanhe os indicadores pedagógicos da sua rede municipal, gerencie suas escolas (RF04/RF05) e mantenha seus dados atualizados.";
      heroButtonsHtml =
        '<a href="../TelaDashboard/index.html" class="btn btn-brand"><i class="bi bi-bar-chart-line me-1" aria-hidden="true"></i>Ir para o Painel</a>' +
        '<a href="../TelaRegisterEscola/main.html" class="btn btn-outline-brand"><i class="bi bi-building-add me-1" aria-hidden="true"></i>Gerenciar Escolas</a>' +
        '<a href="../TelaPerfil/index.html" class="btn btn-outline-neutral"><i class="bi bi-person-circle me-1" aria-hidden="true"></i>Minha Conta</a>';

      kpiItems = [
        { label: "Escolas da Rede", value: App.rules.listVisible("escolas", { includeInactive: false }).length, sub: "Unidades ativas" },
        { label: "Professores", value: App.rules.listVisible("professores", { includeInactive: false }).length, sub: "Vinculados à rede" },
        { label: "Alunos", value: App.rules.listVisible("alunos", { includeInactive: true }).length, sub: "Acompanhados" },
        { label: "Partidas da Rede", value: sessions.length, sub: taxaAcerto !== null ? "Taxa média: " + taxaAcerto + "%" : "Sem partidas", highlight: true }
      ];
      quickCards = [
        { title: "Painel da Rede Municipal", desc: "Visualize dificuldades mais recorrentes e o desempenho consolidado das escolas.", href: "../TelaDashboard/index.html", cta: "Abrir Painel", icon: "../assets/img/sprites/livro-verde.png" },
        { title: "Gerenciar Escolas (RN02)", desc: "Cadastre, edite e acompanhe as unidades escolares vinculadas ao município.", href: "../TelaRegisterEscola/main.html", cta: "Gerenciar Escolas", icon: "../assets/img/sprites/livro-azul.png" },
        { title: "Central e Backup JSON", desc: "Consulte professores/alunos da rede e exporte o backup JSON (RNF05).", href: "../TelaRegisterGeral/index.html", cta: "Abrir Central", icon: "../assets/img/sprites/livro-roxo.png" }
      ];
    } else if (perfil === "escola") {
      heroTitleHtml = 'Bem-vindo(a), ' + escapeHtml(session.nome) + ' <span class="badge text-bg-success text-uppercase ms-1">Escola</span>';
      heroSubtitle = "Acompanhe o desempenho dos alunos da sua unidade escolar e gerencie o corpo docente vinculado (N:N — RN03).";
      heroButtonsHtml =
        '<a href="../TelaDashboard/index.html" class="btn btn-brand"><i class="bi bi-bar-chart-line me-1" aria-hidden="true"></i>Ir para o Painel</a>' +
        '<a href="../TelaRegisterProfessor/index.html" class="btn btn-outline-brand"><i class="bi bi-person-plus me-1" aria-hidden="true"></i>Cadastrar Professor</a>' +
        '<a href="../TelaPerfil/index.html" class="btn btn-outline-neutral"><i class="bi bi-person-circle me-1" aria-hidden="true"></i>Minha Conta</a>';

      kpiItems = [
        { label: "Professores", value: App.rules.listVisible("professores", { includeInactive: false }).length, sub: "Atuando na unidade" },
        { label: "Alunos da Unidade", value: App.rules.listVisible("alunos", { includeInactive: true }).length, sub: "Cadastrados" },
        { label: "Partidas Jogadas", value: sessions.length, sub: "Sessões registradas", highlight: true },
        { label: "Taxa Média", value: taxaAcerto !== null ? taxaAcerto + "%" : "—", sub: totalHits + " acerto(s)" }
      ];
      quickCards = [
        { title: "Painel da Unidade Escolar", desc: "Acompanhe indicadores, gráfico do Quadro 1 e detalhes de cada estudante.", href: "../TelaDashboard/index.html", cta: "Abrir Painel", icon: "../assets/img/sprites/livro-verde.png" },
        { title: "Gerenciar Professores", desc: "Cadastre docentes e configure vínculos com a escola (RF06/RF07).", href: "../TelaRegisterProfessor/index.html", cta: "Gerenciar Professores", icon: "../assets/img/sprites/livro-roxo.png" },
        { title: "Consultar Alunos", desc: "Veja a lista de estudantes da unidade escolar (RF05).", href: "../TelaRegisterAluno/main.html", cta: "Ver Alunos", icon: "../assets/img/sprites/livro-vinho.png" }
      ];
    } else if (perfil === "professor") {
      var profRec = App.storage.getById("professores", session.id);
      var escCount = profRec && Array.isArray(profRec.escolaIds) ? profRec.escolaIds.length : 0;
      heroTitleHtml = 'Bem-vindo(a), ' + escapeHtml(session.nome) + ' <span class="badge text-bg-success text-uppercase ms-1">Professor</span>';
      heroSubtitle = "Acompanhe a evolução detalhada dos seus alunos nas atividades e registre as dificuldades do Quadro 1 (Vieira, 2004).";
      heroButtonsHtml =
        '<a href="../TelaDashboard/index.html" class="btn btn-brand"><i class="bi bi-bar-chart-line me-1" aria-hidden="true"></i>Ir para o Painel</a>' +
        '<a href="../TelaRegisterAluno/main.html" class="btn btn-outline-brand"><i class="bi bi-person-plus me-1" aria-hidden="true"></i>Cadastrar Aluno</a>' +
        '<a href="../TelaPerfil/index.html" class="btn btn-outline-neutral"><i class="bi bi-person-circle me-1" aria-hidden="true"></i>Minha Conta</a>';

      kpiItems = [
        { label: "Escolas (N:N)", value: escCount, sub: "Unidades vinculadas" },
        { label: "Meus Alunos", value: App.rules.listVisible("alunos", { includeInactive: true }).length, sub: "Em acompanhamento" },
        { label: "Partidas Jogadas", value: sessions.length, sub: "Sessões dos alunos", highlight: true },
        { label: "Taxa Média", value: taxaAcerto !== null ? taxaAcerto + "%" : "—", sub: totalHits + " acerto(s)" }
      ];
      quickCards = [
        { title: "Painel e Detalhes dos Alunos", desc: "Veja gráficos do Quadro 1, histórico de sessões e abra os detalhes completos de cada aluno.", href: "../TelaDashboard/index.html", cta: "Abrir Painel", icon: "../assets/img/sprites/livro-verde.png" },
        { title: "Cadastro de Alunos (RF08/RF09)", desc: "Cadastre estudantes, atualize observações e selecione as 11 dificuldades do Quadro 1.", href: "../TelaRegisterAluno/main.html", cta: "Gerenciar Alunos", icon: "../assets/img/sprites/livro-vinho.png" },
        { title: "Atividades do Jogo Digital", desc: "Explore as 7 atividades do GDD para planejar intervenções pedagógicas.", href: "../TelaJogos/index.html", cta: "Abrir Jogos", icon: "../assets/img/sprites/coruja-calculadora.png" }
      ];
    } else {
      // ALUNO
      var alunoRec = App.storage.getById("alunos", session.id);
      var qtdDif = alunoRec && Array.isArray(alunoRec.dificuldades) ? alunoRec.dificuldades.length : 0;
      heroSprite = "../assets/img/sprites/coruja-aprovado.png";
      heroSpriteAlt = "Coruja mascote incentivando o aluno";
      heroTitleHtml = 'Olá, ' + escapeHtml(session.nome) + '! <span class="badge text-bg-success text-uppercase ms-1">Aluno</span>';
      heroSubtitle = "Continue praticando matemática no seu ritmo! Suas partidas, pontos e focos de aprendizagem ficam salvos aqui.";
      heroButtonsHtml =
        '<a href="../TelaJogos/index.html" class="btn btn-brand"><i class="bi bi-controller me-1" aria-hidden="true"></i>Continuar Jogando</a>' +
        '<a href="../TelaPerfil/index.html#perfil-aluno-panel" class="btn btn-outline-brand"><i class="bi bi-trophy me-1" aria-hidden="true"></i>Meus Pontos e Dificuldades</a>' +
        '<a href="../TelaPerfil/index.html" class="btn btn-outline-neutral"><i class="bi bi-person-circle me-1" aria-hidden="true"></i>Minha Conta</a>';

      kpiItems = [
        { label: "Pontos / XP", value: totalXp, sub: "Acumulados nos jogos", highlight: true },
        { label: "Melhor Combo", value: "×" + maxCombo, sub: "Sequência de acertos" },
        { label: "Partidas", value: sessions.length, sub: "Atividades jogadas" },
        { label: "Taxa de Acerto", value: taxaAcerto !== null ? taxaAcerto + "%" : "—", sub: qtdDif + " foco(s) Quadro 1" }
      ];
      quickCards = [
        { title: "Jogos e Atividades", desc: "Pratique números, ligar pontos, sequência e as 4 operações com a Coruja Discalculando.", href: "../TelaJogos/index.html", cta: "Jogar Agora", icon: "../assets/img/sprites/coruja-calculadora.png" },
        { title: "Meus Pontos e Dificuldades", desc: "Confira seu XP, combo máximo, histórico recente e as dificuldades acompanhadas (Quadro 1).", href: "../TelaPerfil/index.html#perfil-aluno-panel", cta: "Ver Meu Progresso", icon: "../assets/img/sprites/livro-verde.png" },
        { title: "Sobre o Projeto", desc: "Conheça a iniciativa da FATEC Ourinhos-SP, UNESP Bauru e SME Ourinhos-SP.", href: "../TelaSobre/index.html", cta: "Conhecer Projeto", icon: "../assets/img/sprites/livro-azul.png" }
      ];
    }

    if (heroBox) {
      heroBox.innerHTML =
        '<div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">' +
        '  <div class="d-flex align-items-center gap-3">' +
        '    <img src="' + heroSprite + '" alt="' + escapeHtml(heroSpriteAlt) + '" class="scene-sprite scene-sprite--compact pixel-art flex-shrink-0 d-none d-sm-block">' +
        '    <div>' +
        '      <h1 id="titulo-inicio-perfil" class="h4 fw-bold mb-1" style="color: var(--board-bg-deep);">' + heroTitleHtml + "</h1>" +
        '      <p class="small text-muted mb-0">' + heroSubtitle + "</p>" +
        "    </div>" +
        "  </div>" +
        '  <div class="profile-hub-actions">' + heroButtonsHtml + "</div>" +
        "</div>";
    }

    if (kpisBox) {
      kpisBox.innerHTML = kpiItems
        .map(function (k) {
          var cls = k.highlight ? "kpi-mini-card kpi-mini-card--highlight" : "kpi-mini-card";
          return (
            '<div class="col-6 col-lg-3">' +
            '  <div class="' + cls + '">' +
            '    <div class="kpi-label">' + escapeHtml(k.label) + "</div>" +
            '    <div class="h4 fw-bold my-1" style="color: var(--board-bg-deep);">' + escapeHtml(String(k.value)) + "</div>" +
            '    <div class="small text-muted">' + escapeHtml(k.sub) + "</div>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("");
    }

    if (cardsBox) {
      cardsBox.innerHTML = quickCards
        .map(function (c) {
          return (
            '<div class="col-md-4">' +
            '  <div class="profile-hub-card">' +
            '    <div>' +
            '      <div class="d-flex align-items-center gap-2 mb-2">' +
            '        <img src="' + c.icon + '" alt="" class="pixel-art" style="width: 36px; height: 36px; object-fit: contain;" aria-hidden="true">' +
            '        <h3 class="h6 fw-bold mb-0" style="color: var(--board-bg-deep);">' + escapeHtml(c.title) + "</h3>" +
            "      </div>" +
            '      <p class="small text-muted mb-3">' + escapeHtml(c.desc) + "</p>" +
            "    </div>" +
            '    <a href="' + c.href + '" class="btn btn-outline-brand btn-sm w-100">' + escapeHtml(c.cta) + "</a>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("");
    }
  }

  // ========================================================================
  // TelaPerfil — Minha Conta e Segurança (RN01, RN05, RF03/RF05/RF07, RN08)
  // ========================================================================
  function initPerfilPage() {
    var guardBox = document.getElementById("perfil-guard");
    var contentBox = document.getElementById("perfil-content");
    if (!guardBox || !contentBox) return;

    var session = App.storage.getSession();
    if (!session) {
      contentBox.classList.add("d-none");
      guardBox.classList.remove("d-none");
      guardBox.innerHTML =
        '<div class="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0">' +
        '  <span><strong>Autenticação necessária (RF01):</strong> Faça login para visualizar e gerenciar os dados da sua conta.</span>' +
        '  <a href="../TelaLogin/main.html" class="btn btn-sm btn-brand">Ir para Login</a>' +
        "</div>";
      return;
    }

    guardBox.classList.add("d-none");
    contentBox.classList.remove("d-none");

    var feedback = document.getElementById("perfil-feedback");
    var mascoteImg = document.getElementById("perfil-mascote-img");
    var record = session.entity ? App.storage.getById(session.entity, session.id) : null;

    document.getElementById("perfil-resumo-nome").textContent = session.nome;
    document.getElementById("perfil-resumo-badge").textContent =
      session.perfil === "administrador" ? "Acesso Global" : session.perfil;
    document.getElementById("perfil-resumo-meta").textContent =
      "Login: " + session.login + (record && record.inscricao ? " · Inscrição: " + record.inscricao : " · Conta administrativa demo");

    // Painel exclusivo do Aluno (pontos/XP, combo, partidas, acerto e dificuldades Quadro 1)
    var alunoPanel = document.getElementById("perfil-aluno-panel");
    if (alunoPanel) {
      if (session.perfil === "aluno" && record) {
        var activityLabels = {
          numeros: "Conhecendo os Números",
          "ligar-pontos": "Ligar os Pontos",
          sequencia: "Números em Sequência",
          adicao: "Adição (+)",
          subtracao: "Subtração (−)",
          multiplicacao: "Multiplicação (×)",
          divisao: "Divisão (÷)"
        };
        var mineSessions = App.rules.listVisibleGameSessions().slice().sort(function (a, b) {
          return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
        });
        var totalXp = 0;
        var maxCombo = 0;
        var totalHits = 0;
        var totalMisses = 0;
        mineSessions.forEach(function (gs) {
          totalXp += Number(gs.xp) || 0;
          if ((Number(gs.comboMax) || 0) > maxCombo) maxCombo = Number(gs.comboMax) || 0;
          totalHits += Number(gs.acertos) || 0;
          totalMisses += Number(gs.erros) || 0;
        });
        var totalTry = totalHits + totalMisses;
        var taxaAcerto = totalTry > 0 ? Math.round((totalHits / totalTry) * 100) : 0;

        var catalog = App.storage.QUADRO1_DIFICULDADES || [];
        var catalogMap = {};
        catalog.forEach(function (item) {
          catalogMap[item.nome] = item.manifestacao || "";
        });

        var difList = Array.isArray(record.dificuldades) ? record.dificuldades : [];
        var difHtml = difList.length
          ? difList
              .map(function (nomeDif) {
                var manif = catalogMap[nomeDif] || "Dificuldade registrada no acompanhamento pedagógico.";
                return (
                  '<div class="student-dif-item mb-2">' +
                  '  <div class="fw-semibold small" style="color: var(--board-bg-deep);">' + escapeHtml(nomeDif) + "</div>" +
                  '  <div class="small text-muted">' + escapeHtml(manif) + "</div>" +
                  "</div>"
                );
              })
              .join("")
          : '<p class="small text-muted mb-0">Nenhuma dificuldade registrada no momento pelo professor responsável.</p>';

        var obsHtml = record.observacoesDificuldade
          ? '<div class="alert alert-light border small mt-2 mb-0"><strong>Observação do professor:</strong> ' +
            escapeHtml(record.observacoesDificuldade) +
            "</div>"
          : "";

        var recentRows = mineSessions.slice(0, 6).map(function (gs) {
          var dt = gs.timestamp ? new Date(gs.timestamp).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(activityLabels[gs.atividade] || gs.atividade) + "</td>" +
            "<td>" + (Number(gs.acertos) || 0) + " / " + (Number(gs.erros) || 0) + "</td>" +
            "<td><strong>" + (Number(gs.xp) || 0) + " XP</strong></td>" +
            "<td>×" + (Number(gs.comboMax) || 0) + "</td>" +
            '<td class="text-muted">' + escapeHtml(dt) + "</td>" +
            "</tr>"
          );
        }).join("");

        var historyHtml = recentRows
          ? '<div class="table-responsive mt-3"><table class="table table-sm align-middle crud-table mb-0">' +
            "<thead><tr><th>Atividade</th><th>Acertos / Erros</th><th>XP</th><th>Combo Máx.</th><th>Data</th></tr></thead>" +
            "<tbody>" + recentRows + "</tbody></table></div>"
          : '<p class="small text-muted mt-2 mb-0">Você ainda não concluiu partidas. Clique em "Ir para Jogos" para começar!</p>';

        alunoPanel.className = "p-3 p-md-4 rounded-3 border mb-4";
        alunoPanel.style.backgroundColor = "#ffffff";
        alunoPanel.innerHTML =
          '<div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-3">' +
          '  <div>' +
          '    <h2 id="titulo-evolucao-aluno" class="h5 fw-bold mb-0" style="color: var(--board-bg-deep);">Meus Pontos e Dificuldades</h2>' +
          '    <p class="small text-muted mb-0">Resumo das suas partidas e dos focos pedagógicos acompanhados no Quadro 1 (Vieira, 2004).</p>' +
          "  </div>" +
          '  <a href="../TelaJogos/index.html" class="btn btn-brand btn-sm text-nowrap"><i class="bi bi-controller me-1" aria-hidden="true"></i>Ir para Jogos</a>' +
          "</div>" +
          '<div class="row g-2 mb-3">' +
          '  <div class="col-6 col-md-3"><div class="kpi-mini-card kpi-mini-card--highlight"><div class="kpi-label">Pontos / XP</div><div class="h4 fw-bold mb-0" style="color: var(--board-bg-deep);">' + totalXp + "</div></div></div>" +
          '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Combo Máximo</div><div class="h4 fw-bold mb-0" style="color: var(--board-bg-deep);">×' + maxCombo + "</div></div></div>" +
          '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Partidas</div><div class="h4 fw-bold mb-0" style="color: var(--board-bg-deep);">' + mineSessions.length + "</div></div></div>" +
          '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Taxa de Acerto</div><div class="h4 fw-bold mb-0" style="color: var(--board-bg-deep);">' + (totalTry > 0 ? taxaAcerto + "%" : "—") + '</div><div class="small text-muted">' + totalHits + " acerto(s)</div></div></div>" +
          "</div>" +
          '<div class="mb-3">' +
          '  <h3 class="h6 fw-bold mb-2" style="color: var(--board-bg-deep);">Dificuldades Registradas (Quadro 1 — Vieira, 2004)</h3>' +
          difHtml +
          obsHtml +
          "</div>" +
          '<div>' +
          '  <h3 class="h6 fw-bold mb-1" style="color: var(--board-bg-deep);">Últimas Partidas Jogadas</h3>' +
          historyHtml +
          "</div>";

        if (mascoteImg) {
          mascoteImg.src = "../assets/img/sprites/coruja-aprovado.png";
          mascoteImg.alt = "Coruja mascote parabenizando a evolução do aluno";
        }
      } else {
        alunoPanel.classList.add("d-none");
        alunoPanel.innerHTML = "";
      }
    }

    var fieldsContainer = document.getElementById("perfil-campos-container");
    var dadosActions = document.getElementById("perfil-dados-actions");
    var dadosHint = document.getElementById("perfil-dados-hint");
    var formDados = document.getElementById("form-perfil-dados");
    var formSenha = document.getElementById("form-perfil-senha");
    var senhaFeedback = document.getElementById("perfil-senha-feedback");
    var btnInativar = document.getElementById("btn-perfil-inativar");
    var btnExcluir = document.getElementById("btn-perfil-excluir");
    var dangerHint = document.getElementById("perfil-danger-hint");

    function fieldHtml(id, name, label, value, opts) {
      var o = opts || {};
      var ro = o.immutable ? ' readonly disabled' : "";
      var badge = o.immutable ? ' <span class="badge text-bg-secondary" style="font-size:0.65rem;">Imutável RN05</span>' : "";
      var mask = o.mask ? ' data-mask="' + o.mask + '"' : "";
      var type = o.type || "text";
      var col = o.col || "col-md-6";
      return (
        '<div class="' + col + '">' +
        '  <label for="' + id + '" class="form-label">' + escapeHtml(label) + badge + "</label>" +
        '  <input type="' + type + '" class="form-control" id="' + id + '" name="' + name + '" value="' + escapeHtml(value || "") + '"' + mask + ro + ">" +
        "</div>"
      );
    }

    if (!record) {
      // Administrador demo
      dadosHint.textContent = "A conta Administrador de demonstração é gerenciada em memória e possui acesso global ao sistema.";
      fieldsContainer.innerHTML =
        fieldHtml("pf-nome", "nome", "Nome", session.nome, { immutable: true, col: "col-12" }) +
        fieldHtml("pf-login", "login", "Login", session.login, { immutable: true }) +
        fieldHtml("pf-email", "email", "E-mail", session.email, { immutable: true });
      if (dadosActions) dadosActions.innerHTML = '<a href="../TelaDashboard/index.html" class="btn btn-brand btn-sm">Abrir Painel Global</a>';
      if (formSenha) setFormDisabled(formSenha, true);
      if (btnInativar) btnInativar.disabled = true;
      if (btnExcluir) btnExcluir.disabled = true;
      if (dangerHint) dangerHint.textContent = "A conta Administrador demo não pode ser inativada ou excluída.";
      return;
    }

    if (session.perfil === "prefeitura" || session.perfil === "escola") {
      dadosHint.textContent = "CNPJ e Login são imutáveis após o cadastro (RN05). Os demais dados institucionais podem ser atualizados.";
      fieldsContainer.innerHTML =
        fieldHtml("pf-nome", "nome", "Nome Institucional", record.nome, { immutable: session.perfil === "escola", col: "col-12" }) +
        fieldHtml("pf-cnpj", "cnpj", "CNPJ", record.cnpj, { immutable: true, mask: "cnpj" }) +
        fieldHtml("pf-login", "login", "Login", record.login, { immutable: true }) +
        fieldHtml("pf-resp", "funcionarioResponsavel", "Funcionário Responsável", record.funcionarioResponsavel, { col: "col-12" }) +
        fieldHtml("pf-email", "email", "E-mail", record.email, { type: "email" }) +
        fieldHtml("pf-tel", "telefone", "Telefone", record.telefone, { type: "tel", mask: "phone" }) +
        fieldHtml("pf-end", "endereco", "Endereço", record.endereco, { col: "col-12" }) +
        fieldHtml("pf-cid", "cidade", "Cidade", record.cidade) +
        fieldHtml("pf-cep", "cep", "CEP", record.cep, { mask: "cep" });
    } else if (session.perfil === "professor") {
      dadosHint.textContent = "Nome e Matrícula são imutáveis (RN05). Você pode atualizar série, contato e endereço.";
      fieldsContainer.innerHTML =
        fieldHtml("pf-nome", "nome", "Nome Completo", record.nome, { immutable: true, col: "col-12" }) +
        fieldHtml("pf-mat", "matricula", "Matrícula", record.matricula, { immutable: true }) +
        fieldHtml("pf-serie", "serieLeciona", "Série(s) em que Leciona", record.serieLeciona) +
        fieldHtml("pf-email", "email", "E-mail", record.email, { type: "email" }) +
        fieldHtml("pf-tel", "telefone", "Telefone", record.telefone, { type: "tel", mask: "phone" }) +
        fieldHtml("pf-end", "endereco", "Endereço", record.endereco, { col: "col-12" }) +
        fieldHtml("pf-cid", "cidade", "Cidade", record.cidade) +
        fieldHtml("pf-est", "estado", "Estado (UF)", record.estado);
    } else if (session.perfil === "aluno") {
      dadosHint.textContent = "Conforme RF08/RF09, seus dados cadastrais são gerenciados pelo professor responsável. Você pode acompanhar seu progresso nos jogos.";
      fieldsContainer.innerHTML =
        fieldHtml("pf-nome", "nome", "Nome do Aluno", record.nome, { immutable: true, col: "col-12" }) +
        fieldHtml("pf-mat", "matricula", "Matrícula / RA", record.matricula, { immutable: true }) +
        fieldHtml("pf-serie", "serie", "Ano / Série", record.serie, { immutable: true }) +
        fieldHtml("pf-resp", "responsavel", "Responsável", record.responsavel, { immutable: true, col: "col-12" });
      if (dadosActions) {
        dadosActions.innerHTML = '<a href="../TelaJogos/index.html" class="btn btn-brand">Ir para Jogos</a>';
      }
      if (btnInativar) btnInativar.disabled = true;
      if (btnExcluir) btnExcluir.disabled = true;
      if (dangerHint) dangerHint.textContent = "A inativação ou exclusão de alunos é realizada apenas pelo professor responsável (RF09).";
    }

    bindMasks(fieldsContainer);

    if (formDados && session.perfil !== "aluno") {
      formDados.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var data = {};
        formDados.querySelectorAll("input[name]").forEach(function (inp) {
          data[inp.name] = inp.value;
        });
        var res = App.rules.updateOwnProfile(data);
        if (!res.ok) {
          var msgs = applyFieldErrors(formDados, res.errors);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos informados.");
          return;
        }
        clearFieldErrors(formDados);
        showFeedback(feedback, "success", res.message);
        if (mascoteImg) mascoteImg.src = "../assets/img/sprites/coruja-aprovado.png";
        document.getElementById("perfil-resumo-nome").textContent = App.storage.getSession().nome;
      });
    }

    if (formSenha) {
      formSenha.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var atual = document.getElementById("perfil-senha-atual").value;
        var nova = document.getElementById("perfil-nova-senha").value;
        var conf = document.getElementById("perfil-confirma-senha").value;
        var res = App.rules.changePassword(session.entity, session.id, atual, nova, conf);
        if (!res.ok) {
          showFeedback(senhaFeedback, "danger", res.error);
          return;
        }
        formSenha.reset();
        showFeedback(senhaFeedback, "success", res.message);
        if (mascoteImg) mascoteImg.src = "../assets/img/sprites/coruja-aprovado.png";
      });
    }

    if (btnInativar && !btnInativar.disabled) {
      btnInativar.addEventListener("click", function () {
        openRN08Confirm({
          description: 'Confirmar inativação da sua conta "' + session.nome + '"? Você será desconectado.',
          confirmLabel: "Inativar Minha Conta",
          onConfirm: function (pwd) {
            return App.rules.toggleStatusWithAuth(session.entity, session.id, false, pwd);
          },
          onSuccess: function () {
            App.storage.clearSession();
            global.location.href = "../TelaLogin/main.html";
          }
        });
      });
    }

    if (btnExcluir && !btnExcluir.disabled) {
      btnExcluir.addEventListener("click", function () {
        openRN08Confirm({
          description: 'Excluir permanentemente sua conta "' + session.nome + '"? Esta ação não pode ser desfeita.',
          confirmLabel: "Excluir Permanentemente",
          onConfirm: function (pwd) {
            return App.rules.removeWithAuth(session.entity, session.id, pwd);
          },
          onSuccess: function () {
            App.storage.clearSession();
            global.location.href = "../TelaLogin/main.html";
          }
        });
      });
    }
  }

  // ========================================================================
  // TelaRecuperarSenha — Fluxo dedicado RF01 / RF03 / RF05 / RF07
  // ========================================================================
  function initRecuperarSenhaPage() {
    var formLookup = document.getElementById("form-recuperar-conta");
    var feedbackLookup = document.getElementById("recuperar-feedback");
    var stepReset = document.getElementById("recuperar-etapa-redefinir");
    var protocolBadge = document.getElementById("recuperar-protocolo-codigo");
    var formReset = document.getElementById("form-redefinir-senha");
    var feedbackReset = document.getElementById("redefinir-feedback");
    if (!formLookup || !App.rules) return;

    var pendingRecovery = null;

    formLookup.addEventListener("submit", function (ev) {
      ev.preventDefault();
      clearFieldErrors(formLookup);
      var idInput = document.getElementById("recuperar-identificador");
      var val = idInput ? idInput.value.trim() : "";

      if (!val) {
        applyFieldErrors(formLookup, { identificador: "Informe seu login, CNPJ, e-mail ou matrícula." });
        showFeedback(feedbackLookup, "danger", "Informe um identificador para localizar sua conta.");
        return;
      }

      var res = App.rules.recoverPassword(val);
      if (!res.ok) {
        pendingRecovery = null;
        if (stepReset) stepReset.classList.add("d-none");
        showFeedback(feedbackLookup, "danger", res.error);
        return;
      }

      pendingRecovery = {
        entity: res.entity,
        id: res.accountId,
        protocol: res.protocol
      };

      showFeedback(feedbackLookup, "success", res.message);
      if (protocolBadge) protocolBadge.textContent = res.protocol;
      if (stepReset) {
        stepReset.classList.remove("d-none");
        var protoInput = document.getElementById("redefinir-protocolo");
        if (protoInput) {
          protoInput.value = res.protocol;
          protoInput.focus();
        }
      }
    });

    if (formReset) {
      formReset.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (!pendingRecovery) {
          showFeedback(feedbackReset, "warning", "Localize sua conta primeiro na etapa acima.");
          return;
        }
        var proto = document.getElementById("redefinir-protocolo").value;
        var nova = document.getElementById("redefinir-nova-senha").value;
        var conf = document.getElementById("redefinir-confirma-senha").value;

        var res = App.rules.completePasswordRecovery(
          pendingRecovery.entity,
          pendingRecovery.id,
          proto,
          nova,
          conf
        );
        if (!res.ok) {
          showFeedback(feedbackReset, "danger", res.error);
          return;
        }

        formReset.reset();
        pendingRecovery = null;
        showFeedback(feedbackReset, "success", res.message);
      });
    }
  }

  // ========================================================================
  // Toggle Delegável de Mostrar/Ocultar Senha (data-toggle-password="<id>")
  // ========================================================================
  var passwordToggleBound = false;

  function bindPasswordToggles() {
    if (passwordToggleBound) return;
    passwordToggleBound = true;

    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-toggle-password]") : null;
      if (!btn) return;

      var targetId = btn.getAttribute("data-toggle-password");
      var input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;

      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      var label = show ? "Ocultar senha" : "Mostrar senha";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);

      var icon = btn.querySelector("i");
      if (icon) {
        icon.classList.toggle("bi-eye", !show);
        icon.classList.toggle("bi-eye-slash", show);
      }
    });
  }

  // ========================================================================
  // Bootstrap inicial da camada
  // ========================================================================
  function init() {
    if (App.storage) App.storage.load();
    initNavbarSession();
    bindMasks(document);
    bindPasswordToggles();

    var page = document.body ? document.body.getAttribute("data-page") : "";
    if (page === "inicio-perfil") initInicioPerfilPage();
    else if (page === "perfil") initPerfilPage();
    else if (page === "login") initLoginPage();
    else if (page === "recuperar-senha") initRecuperarSenhaPage();
    else if (page === "register-geral") initRegisterGeralPage();
    else if (page === "register-prefeitura") initPrefeituraPage();
    else if (page === "register-escola") initEscolaPage();
    else if (page === "register-professor") initProfessorPage();
    else if (page === "register-aluno") initAlunoPage();
  }

  App.forms = {
    maskCNPJ: maskCNPJ,
    maskCEP: maskCEP,
    maskPhone: maskPhone,
    maskMatricula: maskMatricula,
    init: init
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
