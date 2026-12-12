(function () {
  'use strict';

  // Reutiliza la URL de la API y el borrado de sesión del portal de administración.
  var API_BASE = window.LlegueSession.API_BASE;

  var EMPLOYEE_MESSAGE = 'Tu cuenta la administra tu empresa. Para cualquier solicitud sobre tus datos escribe a privacidad@llegueok.com.';
  var PARTICULAR_EXPLANATION = 'Se eliminarán de inmediato: tu cuenta, tus registros de asistencia, tu foto y tus notificaciones.';
  var ADMIN_EXPLANATION = 'Se eliminarán tu acceso y tus datos de contacto. Los registros de asistencia de la empresa se conservan.';
  var WRONG_PASSWORD_MESSAGE = 'La contraseña no es correcta';
  var NETWORK_ERROR = 'No se pudo conectar con el servidor. Intenta de nuevo.';

  // La sesión de esta página vive solo en memoria: nunca se guarda ni se imprime.
  var session = { accessToken: null, refreshToken: null, user: null };

  function byId(id) {
    return document.getElementById(id);
  }

  function showMessage(element, type, text) {
    element.className = 'form-message form-message--' + type;
    element.textContent = text;
    element.hidden = false;
  }

  function hideMessage(element) {
    element.hidden = true;
    element.textContent = '';
  }

  function formatDate(value) {
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function parseJson(res) {
    return res.json().catch(function () {
      return {};
    }).then(function (data) {
      return { ok: res.ok, status: res.status, data: data || {} };
    });
  }

  function clearWebSession() {
    session.accessToken = null;
    session.refreshToken = null;
    session.user = null;
    window.LlegueSession.clearSession();
  }

  function refreshTokens() {
    if (!session.refreshToken) return Promise.resolve(false);
    return fetch(API_BASE + '/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken })
    })
      .then(parseJson)
      .then(function (result) {
        if (!result.ok || !result.data.accessToken) return false;
        session.accessToken = result.data.accessToken;
        session.refreshToken = result.data.refreshToken || session.refreshToken;
        return true;
      })
      .catch(function () {
        return false;
      });
  }

  // POST autenticado. Si el token de acceso caducó (401 que no es de contraseña),
  // renueva una vez y reintenta.
  function authPost(path, body, retried) {
    return fetch(API_BASE + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + session.accessToken
      },
      body: JSON.stringify(body)
    })
      .then(parseJson)
      .then(function (result) {
        if (result.status === 401 && !retried && result.data.error !== WRONG_PASSWORD_MESSAGE) {
          return refreshTokens().then(function (refreshed) {
            return refreshed ? authPost(path, body, true) : result;
          });
        }
        return result;
      });
  }

  // ─── Paso 1: inicio de sesión ───
  var loginForm = byId('login-form');
  var loginBtn = byId('login-btn');
  var loginMessage = byId('login-message');

  function enterSession(data) {
    session.accessToken = data.accessToken;
    session.refreshToken = data.refreshToken;
    session.user = data.user;
    byId('login-password').value = '';
    showOptions();
  }

  // ─── Paso 1b: elegir cuenta (mismo correo en varias empresas) ───
  // Solo aparece después de comprobar la contraseña; el token de selección dura 5 min.
  var selectStep = byId('select-step');
  var selectForm = byId('select-form');
  var selectOptions = byId('select-options');
  var selectBtn = byId('select-btn');
  var selectMessage = byId('select-message');
  var selectionToken = null;

  function showAccountSelector(token, accounts) {
    selectionToken = token;
    selectOptions.textContent = '';
    accounts.forEach(function (account, index) {
      var label = document.createElement('label');
      label.className = 'checkbox-field';
      var radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'selected-account';
      radio.value = account.userId;
      if (index === 0) radio.checked = true;
      label.appendChild(radio);
      // textContent: el nombre de la empresa nunca se interpreta como HTML.
      label.appendChild(document.createTextNode(' ' + account.companyName + ' — ' + account.roleLabel));
      selectOptions.appendChild(label);
    });
    hideMessage(selectMessage);
    byId('login-step').hidden = true;
    selectStep.hidden = false;
  }

  function backToLogin(errorText) {
    selectionToken = null;
    selectOptions.textContent = '';
    selectStep.hidden = true;
    byId('login-step').hidden = false;
    if (errorText) showMessage(loginMessage, 'error', errorText);
  }

  byId('select-cancel-btn').addEventListener('click', function () {
    backToLogin(null);
  });

  selectForm.addEventListener('submit', function (event) {
    event.preventDefault();
    hideMessage(selectMessage);
    var chosen = selectForm.querySelector('input[name="selected-account"]:checked');
    if (!chosen || !selectionToken) return;

    selectBtn.disabled = true;
    selectBtn.textContent = 'Entrando...';

    fetch(API_BASE + '/auth/select-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectionToken: selectionToken, userId: chosen.value })
    })
      .then(parseJson)
      .then(function (result) {
        if (!result.ok || !result.data.user) {
          backToLogin(result.data.error || 'No se pudo iniciar sesión.');
          return;
        }
        selectStep.hidden = true;
        selectionToken = null;
        enterSession(result.data);
      })
      .catch(function () {
        showMessage(selectMessage, 'error', NETWORK_ERROR);
      })
      .finally(function () {
        selectBtn.disabled = false;
        selectBtn.textContent = 'Entrar';
      });
  });

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    hideMessage(loginMessage);

    var email = byId('login-email').value.trim();
    var password = byId('login-password').value;
    if (!email || !password) {
      showMessage(loginMessage, 'error', 'Escribe tu correo y tu contraseña.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = 'Ingresando...';

    fetch(API_BASE + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    })
      .then(parseJson)
      .then(function (result) {
        if (result.ok && result.data.selectionRequired) {
          byId('login-password').value = '';
          showAccountSelector(result.data.selectionToken, result.data.accounts || []);
          return;
        }
        if (!result.ok || !result.data.user) {
          showMessage(loginMessage, 'error', result.data.error || 'No se pudo iniciar sesión.');
          return;
        }
        enterSession(result.data);
      })
      .catch(function () {
        showMessage(loginMessage, 'error', NETWORK_ERROR);
      })
      .finally(function () {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Iniciar sesión';
      });
  });

  // ─── Paso 2: opciones según rol y tipo de empresa ───
  var optionsStep = byId('options-step');
  var globalMessage = byId('global-message');
  var accountForm = byId('account-form');
  var companyForm = byId('company-form');
  var scheduledBox = byId('scheduled-box');

  function isParticular(user) {
    return user.companyType === 'PARTICULAR' || user.isParticular === true;
  }

  function isBusinessAdmin(user) {
    return user.role === 'BUSINESS_ADMIN' && !isParticular(user);
  }

  function companyName(user) {
    return typeof user.company === 'string' ? user.company : '';
  }

  function renderScheduled(value) {
    if (value) {
      byId('scheduled-text').textContent = 'La empresa se eliminará el ' + formatDate(value) + '.';
      scheduledBox.hidden = false;
      companyForm.hidden = true;
    } else {
      scheduledBox.hidden = true;
      companyForm.hidden = false;
    }
  }

  function showOptions() {
    var user = session.user;
    byId('login-step').hidden = true;
    optionsStep.hidden = false;
    hideMessage(globalMessage);

    var summary = 'Sesión iniciada como ' + (user.email || user.name || '');
    if (companyName(user) && !isParticular(user)) summary += ' · ' + companyName(user);
    byId('account-summary').textContent = summary + '.';

    var particular = (user.role === 'BUSINESS_ADMIN' || user.role === 'SPECTATOR') && isParticular(user);
    var admin = isBusinessAdmin(user);

    byId('employee-box').hidden = particular || admin;
    accountForm.hidden = !(particular || admin);
    byId('account-explanation').textContent = particular ? PARTICULAR_EXPLANATION : ADMIN_EXPLANATION;

    // La eliminación de empresa solo aplica a empresas tipo BUSINESS (igual que la app).
    if (admin && user.companyType !== 'EVENT') {
      renderScheduled(user.companyDeletionScheduledFor || null);
    } else {
      scheduledBox.hidden = true;
      companyForm.hidden = true;
    }

    byId('options-title').focus();
  }

  // Botones habilitados solo con la casilla marcada y la contraseña escrita.
  function bindEnable(checkboxId, passwordId, buttonId) {
    var checkbox = byId(checkboxId);
    var password = byId(passwordId);
    var button = byId(buttonId);
    function update() {
      button.disabled = !(checkbox.checked && password.value.length > 0);
    }
    checkbox.addEventListener('change', update);
    password.addEventListener('input', update);
    update();
    return update;
  }

  var updateAccountBtn = bindEnable('account-confirm', 'account-password', 'account-btn');
  var updateCompanyBtn = bindEnable('company-confirm', 'company-password', 'company-btn');

  function finishLoggedOut(text) {
    clearWebSession();
    accountForm.hidden = true;
    companyForm.hidden = true;
    scheduledBox.hidden = true;
    byId('employee-box').hidden = true;
    byId('logout-btn').hidden = true;
    byId('account-summary').textContent = '';
    showMessage(globalMessage, 'success', text);
    byId('options-title').focus();
  }

  // ─── Eliminar mi cuenta (POST /api/auth/me/delete) ───
  accountForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var accountMessage = byId('account-message');
    var button = byId('account-btn');
    var confirm = byId('account-confirm').checked;
    var passwordInput = byId('account-password');
    if (!confirm || !passwordInput.value) return;

    hideMessage(accountMessage);
    button.disabled = true;
    button.textContent = 'Eliminando...';

    authPost('/auth/me/delete', { password: passwordInput.value, confirm: true })
      .then(function (result) {
        if (result.ok && result.data.deleted === true) {
          passwordInput.value = '';
          finishLoggedOut('Tu cuenta fue eliminada.');
          return;
        }
        showMessage(accountMessage, 'error', result.data.error || 'No se pudo eliminar la cuenta. Intenta de nuevo.');
      })
      .catch(function () {
        showMessage(accountMessage, 'error', NETWORK_ERROR);
      })
      .finally(function () {
        button.textContent = 'Eliminar mi cuenta';
        updateAccountBtn();
      });
  });

  // ─── Eliminar empresa (POST /api/companies/me/deletion) ───
  companyForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var companyMessage = byId('company-message');
    var button = byId('company-btn');
    var confirm = byId('company-confirm').checked;
    var passwordInput = byId('company-password');
    if (!confirm || !passwordInput.value) return;

    hideMessage(companyMessage);
    button.disabled = true;
    button.textContent = 'Programando eliminación...';

    authPost('/companies/me/deletion', {
      password: passwordInput.value,
      companyName: byId('company-name').value.trim(),
      confirm: true
    })
      .then(function (result) {
        if (result.ok && result.data.deletionScheduledFor) {
          passwordInput.value = '';
          byId('company-name').value = '';
          byId('company-confirm').checked = false;
          session.user.companyDeletionScheduledFor = result.data.deletionScheduledFor;
          renderScheduled(result.data.deletionScheduledFor);
          showMessage(globalMessage, 'success', 'La eliminación de la empresa quedó programada para el ' + formatDate(result.data.deletionScheduledFor) + '.');
          byId('options-title').focus();
          return;
        }
        showMessage(companyMessage, 'error', result.data.error || 'No se pudo programar la eliminación. Intenta de nuevo.');
      })
      .catch(function () {
        showMessage(companyMessage, 'error', NETWORK_ERROR);
      })
      .finally(function () {
        button.textContent = 'Eliminar empresa';
        updateCompanyBtn();
      });
  });

  // ─── Cancelar eliminación (POST /api/companies/me/deletion/cancel) ───
  byId('cancel-btn').addEventListener('click', function () {
    var cancelMessage = byId('cancel-message');
    var button = byId('cancel-btn');
    hideMessage(cancelMessage);
    button.disabled = true;
    button.textContent = 'Cancelando...';

    authPost('/companies/me/deletion/cancel', {})
      .then(function (result) {
        if (result.ok && result.data.cancelled === true) {
          session.user.companyDeletionScheduledFor = null;
          renderScheduled(null);
          showMessage(globalMessage, 'success', 'La eliminación de la empresa fue cancelada.');
          return;
        }
        showMessage(cancelMessage, 'error', result.data.error || 'No se pudo cancelar la eliminación. Intenta de nuevo.');
      })
      .catch(function () {
        showMessage(cancelMessage, 'error', NETWORK_ERROR);
      })
      .finally(function () {
        button.disabled = false;
        button.textContent = 'Cancelar eliminación';
      });
  });

  // ─── Cerrar sesión sin eliminar nada ───
  byId('logout-btn').addEventListener('click', function () {
    var refreshToken = session.refreshToken;
    clearWebSession();
    if (!refreshToken) {
      window.location.reload();
      return;
    }
    fetch(API_BASE + '/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refreshToken })
    }).catch(function () {}).finally(function () {
      window.location.reload();
    });
  });
})();
