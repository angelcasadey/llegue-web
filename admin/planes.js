(function () {
  'use strict';

  var user = window.LlegueSession.requireAuth();
  if (!user) return;

  var PLANS = [
    { id: 'TIER_1', name: 'Básico', price: 199, popular: false },
    { id: 'TIER_2', name: 'Crecimiento', price: 449, popular: true },
    { id: 'TIER_3', name: 'Empresa', price: 799, popular: false }
  ];

  var PAY_LABEL = 'Continuar al pago';
  var FREE_MONTH_LABEL = 'Activar mes gratis';

  var selectedPlan = null;
  var appliedCoupon = null;
  var freeMonthActivated = false;

  var errorBox = document.getElementById('error-box');
  var plansGrid = document.getElementById('plans-grid');
  var couponMessage = document.getElementById('coupon-message');
  var discountBox = document.getElementById('discount-box');
  var payBtn = document.getElementById('pay-btn');
  var applyCouponBtn = document.getElementById('apply-coupon-btn');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  function hideError() {
    errorBox.style.display = 'none';
  }

  function clearCouponState() {
    appliedCoupon = null;
    couponMessage.style.display = 'none';
    discountBox.style.display = 'none';
    if (!freeMonthActivated) {
      payBtn.textContent = PAY_LABEL;
    }
  }

  function showCouponMessage(className, message) {
    couponMessage.className = className;
    couponMessage.textContent = message;
    couponMessage.style.display = 'block';
  }

  function apiErrorMessage(data, fallback) {
    if (data && data.error) return data.error;
    if (data && data.errors && data.errors.length && data.errors[0].message) {
      return data.errors[0].message;
    }
    return fallback;
  }

  function findPlan(planId) {
    for (var i = 0; i < PLANS.length; i++) {
      if (PLANS[i].id === planId) return PLANS[i];
    }
    return null;
  }

  function renderPlans() {
    plansGrid.innerHTML = '';
    PLANS.forEach(function (plan) {
      var card = document.createElement('div');
      card.className = 'admin-plan-card' + (selectedPlan === plan.id ? ' selected' : '');
      card.dataset.planId = plan.id;

      if (plan.popular) {
        var badge = document.createElement('span');
        badge.className = 'plan-popular';
        badge.textContent = 'Más popular';
        card.appendChild(badge);
      }

      var name = document.createElement('div');
      name.className = 'plan-name';
      name.textContent = plan.name;
      card.appendChild(name);

      var price = document.createElement('div');
      price.className = 'plan-price';
      price.innerHTML = '$' + plan.price + ' <span>MXN/mes</span>';
      card.appendChild(price);

      var tax = document.createElement('div');
      tax.className = 'plan-tax';
      tax.style.fontSize = '12px';
      tax.style.color = 'var(--text-muted)';
      tax.textContent = 'IVA incluido';
      card.appendChild(tax);

      card.addEventListener('click', function () {
        // No cambiar de plan con un canje/pago en curso ni tras activar el mes gratis.
        if (freeMonthActivated || payBtn.disabled) return;
        selectedPlan = plan.id;
        clearCouponState();
        renderPlans();
      });

      plansGrid.appendChild(card);
    });
  }

  renderPlans();

  applyCouponBtn.addEventListener('click', function () {
    hideError();

    if (freeMonthActivated) return;

    if (!selectedPlan) {
      showError('Selecciona un plan antes de aplicar un cupón.');
      return;
    }

    var code = document.getElementById('coupon-code').value.trim();
    if (!code) {
      showError('Escribe un código de cupón.');
      return;
    }

    applyCouponBtn.disabled = true;

    window.LlegueSession.authFetch('/payments/validate-coupon', {
      method: 'POST',
      body: JSON.stringify({ code: code, plan: selectedPlan })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.data.valid) {
          clearCouponState();
          couponMessage.className = 'admin-error';
          couponMessage.textContent = result.data.error || 'Cupón inválido.';
          couponMessage.style.display = 'block';
          return;
        }

        if (result.data.type === 'FREE_MONTH') {
          clearCouponState();
          appliedCoupon = result.data;
          var plan = findPlan(selectedPlan);
          showCouponMessage('admin-info', 'Cupón de mes gratis válido para el plan ' + plan.name + '. Pulsa "' + FREE_MONTH_LABEL + '" para canjearlo.');
          payBtn.textContent = FREE_MONTH_LABEL;
          return;
        }

        if (result.data.type === 'PERCENTAGE') {
          appliedCoupon = result.data;
          couponMessage.className = 'admin-success';
          couponMessage.textContent = 'Cupón aplicado correctamente.';
          couponMessage.style.display = 'block';

          document.getElementById('discount-original').textContent = '$' + result.data.originalAmount + ' MXN';
          document.getElementById('discount-amount').textContent = '-$' + result.data.discountAmount + ' MXN';
          document.getElementById('discount-final').textContent = '$' + result.data.finalAmount + ' MXN';
          discountBox.style.display = 'block';
        }
      })
      .catch(function () {
        clearCouponState();
        couponMessage.className = 'admin-error';
        couponMessage.textContent = 'No se pudo validar el cupón. Intenta de nuevo.';
        couponMessage.style.display = 'block';
      })
      .finally(function () {
        applyCouponBtn.disabled = false;
      });
  });

  function redeemFreeMonth() {
    var plan = findPlan(selectedPlan);
    var body = {
      code: appliedCoupon.code,
      plan: plan.id,
      originalAmount: plan.price,
      discountAmount: plan.price,
      finalAmount: 0
    };

    payBtn.disabled = true;
    applyCouponBtn.disabled = true;
    payBtn.innerHTML = '<span class="admin-spinner"></span>Activando...';

    window.LlegueSession.authFetch('/payments/redeem-coupon', {
      method: 'POST',
      body: JSON.stringify(body)
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          showCouponMessage('admin-error', apiErrorMessage(result.data, 'No se pudo activar el mes gratis. Intenta de nuevo.'));
          payBtn.disabled = false;
          applyCouponBtn.disabled = false;
          payBtn.textContent = FREE_MONTH_LABEL;
          return;
        }
        // La suscripción la muestra cuenta.html, que consulta /payments/access-level al cargar;
        // dejamos el portal en estado "activado" para evitar un segundo canje o un pago.
        freeMonthActivated = true;
        appliedCoupon = null;
        showCouponMessage('admin-success', '¡Mes gratis activado! Tu suscripción ya está activa.');
        payBtn.style.display = 'none';
        document.getElementById('coupon-code').disabled = true;
      })
      .catch(function () {
        showCouponMessage('admin-error', 'No se pudo conectar con el servidor. Intenta de nuevo.');
        payBtn.disabled = false;
        applyCouponBtn.disabled = false;
        payBtn.textContent = FREE_MONTH_LABEL;
      });
  }

  payBtn.addEventListener('click', function () {
    if (freeMonthActivated || payBtn.disabled) return;
    hideError();

    if (!selectedPlan) {
      showError('Selecciona un plan para continuar.');
      return;
    }

    if (appliedCoupon && appliedCoupon.type === 'FREE_MONTH') {
      redeemFreeMonth();
      return;
    }

    var body = { selectedPlan: selectedPlan, discountedAmount: null };
    if (appliedCoupon && appliedCoupon.type === 'PERCENTAGE') {
      body.discountedAmount = appliedCoupon.finalAmount;
    }

    payBtn.disabled = true;
    payBtn.innerHTML = '<span class="admin-spinner"></span>Procesando...';

    window.LlegueSession.authFetch('/payments/create-preference', {
      method: 'POST',
      body: JSON.stringify(body)
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          showError(result.data.error || 'No se pudo iniciar el pago. Intenta de nuevo.');
          payBtn.disabled = false;
          payBtn.textContent = PAY_LABEL;
          return;
        }
        // sandbox_init_point está deprecado por MercadoPago y causaba el checkout roto en pruebas (doc oficial: usar siempre init_point, sirve para cuentas de prueba y producción según el access token usado).
        window.location.href = result.data.initPoint;
      })
      .catch(function () {
        showError('No se pudo conectar con el servidor. Intenta de nuevo.');
        payBtn.disabled = false;
        payBtn.textContent = PAY_LABEL;
      });
  });
})();
