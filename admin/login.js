(function () {
  'use strict';

  var form = document.getElementById('login-form');
  var errorBox = document.getElementById('error-box');
  var submitBtn = document.getElementById('submit-btn');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  function hideError() {
    errorBox.style.display = 'none';
  }

  // ─── Mostrar/ocultar contraseña ───
  var passwordInput = document.getElementById('password');
  var passwordToggle = document.getElementById('password-toggle');

  function setPasswordVisible(visible) {
    passwordInput.type = visible ? 'text' : 'password';
    var label = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
    passwordToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
    passwordToggle.setAttribute('aria-label', label);
    passwordToggle.setAttribute('title', label);
    // En <svg> la propiedad .hidden no existe: hay que usar el atributo.
    setHidden(passwordToggle.querySelector('.icon-show'), visible);
    setHidden(passwordToggle.querySelector('.icon-hide'), !visible);
  }

  function setHidden(element, hidden) {
    if (hidden) {
      element.setAttribute('hidden', '');
    } else {
      element.removeAttribute('hidden');
    }
  }

  passwordToggle.addEventListener('click', function () {
    setPasswordVisible(passwordInput.type === 'password');
  });

  // Vuelve a ocultarla al enviar: no queda visible mientras se procesa
  // y el navegador la sigue tratando como contraseña para guardarla.
  form.addEventListener('submit', function () {
    setPasswordVisible(false);
  });

  function enterSession(data) {
    window.LlegueSession.setSession(data.accessToken, data.refreshToken, data.user);
    window.location.href = 'cuenta.html';
  }

  // ─── Selector de cuenta (mismo correo en varias empresas) ───
  // Solo aparece después de comprobar la contraseña; el token de selección dura 5 min.
  var accountForm = document.getElementById('account-form');
  var accountOptions = document.getElementById('account-options');
  var accountSubmitBtn = document.getElementById('account-submit-btn');
  var accountCancelBtn = document.getElementById('account-cancel-btn');
  var selectionToken = null;

  function showAccountSelector(token, accounts) {
    selectionToken = token;
    accountOptions.textContent = '';
    accounts.forEach(function (account, index) {
      var label = document.createElement('label');
      label.style.display = 'flex';
      label.style.alignItems = 'center';
      label.style.gap = '8px';
      label.style.margin = '6px 0';
      var radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'account';
      radio.value = account.userId;
      radio.required = true;
      if (index === 0) radio.checked = true;
      label.appendChild(radio);
      // textContent: el nombre de la empresa nunca se interpreta como HTML.
      label.appendChild(document.createTextNode(account.companyName + ' — ' + account.roleLabel));
      accountOptions.appendChild(label);
    });
    form.style.display = 'none';
    accountForm.style.display = 'block';
  }

  function showLoginForm() {
    selectionToken = null;
    accountOptions.textContent = '';
    accountForm.style.display = 'none';
    form.style.display = 'block';
  }

  accountCancelBtn.addEventListener('click', function () {
    hideError();
    showLoginForm();
  });

  accountForm.addEventListener('submit', function (event) {
    event.preventDefault();
    hideError();
    var chosen = accountForm.querySelector('input[name="account"]:checked');
    if (!chosen || !selectionToken) return;

    accountSubmitBtn.disabled = true;
    accountSubmitBtn.textContent = 'Entrando...';

    fetch(window.LlegueSession.API_BASE + '/auth/select-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectionToken: selectionToken, userId: chosen.value })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          showError(result.data.error || 'No se pudo iniciar sesión.');
          showLoginForm();
          return;
        }
        enterSession(result.data);
      })
      .catch(function () {
        showError('No se pudo conectar con el servidor. Intenta de nuevo.');
      })
      .finally(function () {
        accountSubmitBtn.disabled = false;
        accountSubmitBtn.textContent = 'Entrar';
      });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    hideError();

    var email = document.getElementById('email').value.trim();
    var password = document.getElementById('password').value;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Ingresando...';

    fetch(window.LlegueSession.API_BASE + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          showError(result.data.error || 'No se pudo iniciar sesión.');
          return;
        }
        if (result.data.selectionRequired) {
          showAccountSelector(result.data.selectionToken, result.data.accounts || []);
          return;
        }
        enterSession(result.data);
      })
      .catch(function () {
        showError('No se pudo conectar con el servidor. Intenta de nuevo.');
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Iniciar sesión';
      });
  });
})();
