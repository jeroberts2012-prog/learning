'use strict';

// Notify parent of height (for Webflow iframe auto-resize)
function sendHeight() {
  const height = document.body.scrollHeight;
  window.parent.postMessage({ type: 'cleanlaundry-height', height }, '*');
}

window.addEventListener('load', sendHeight);
window.addEventListener('resize', sendHeight);

// Observe DOM mutations so height updates after success screen swap
const resizeObserver = new ResizeObserver(sendHeight);
resizeObserver.observe(document.body);

// Conditional "Other" pickup person name field
const pickupRadios = document.querySelectorAll('input[name="pickup_person"]');
const pickupOtherBlock = document.getElementById('pickup-other-name');

pickupRadios.forEach(radio => {
  radio.addEventListener('change', () => {
    if (radio.value === 'Other' && radio.checked) {
      pickupOtherBlock.classList.add('visible');
    } else {
      pickupOtherBlock.classList.remove('visible');
    }
    sendHeight();
  });
});

// Form submission
const form = document.getElementById('laundry-form');
const successScreen = document.getElementById('success-screen');
const globalError = document.getElementById('global-error');
const submitBtn = document.getElementById('submit-btn');

function setFieldError(name, msg) {
  const group = document.querySelector(`[data-field="${name}"]`);
  if (!group) return;
  group.classList.add('has-error');
  const errEl = group.querySelector('.field-error');
  if (errEl) errEl.textContent = msg;
}

function clearErrors() {
  document.querySelectorAll('.field-group.has-error').forEach(g => g.classList.remove('has-error'));
  globalError.classList.remove('visible');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const data = Object.fromEntries(new FormData(form).entries());

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting…';

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        Object.entries(json.errors).forEach(([field, msg]) => setFieldError(field, msg));
      } else {
        globalError.textContent = json.error || 'Something went wrong. Please try again.';
        globalError.classList.add('visible');
      }
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Order';
      return;
    }

    // Show success screen
    document.getElementById('order-number-display').textContent = '#' + json.order_number;
    form.style.display = 'none';
    successScreen.classList.add('visible');
    sendHeight();

  } catch (err) {
    globalError.textContent = 'Network error. Please check your connection and try again.';
    globalError.classList.add('visible');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Order';
  }
});

document.getElementById('new-order-btn').addEventListener('click', () => {
  form.reset();
  pickupOtherBlock.classList.remove('visible');
  form.style.display = '';
  successScreen.classList.remove('visible');
  submitBtn.disabled = false;
  submitBtn.textContent = 'Submit Order';
  sendHeight();
});
