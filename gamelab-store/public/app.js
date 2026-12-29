import { PRODUCTS } from './catalog.js';
import { WILAYAS, validateOrder } from './validate.js';

const $ = s => document.querySelector(s);
const form = $('#orderForm'), button = $('#submit'), alertBox = $('#alert'), success = $('#success');
const fields = ['fullName', 'phone', 'email', 'wilaya', 'commune', 'address'];
let startedAt = Date.now(), sending = false, attempt = { key: '', id: '' };

WILAYAS.forEach((w, i) => form.wilaya.add(new Option(`${String(i + 1).padStart(2, '0')} - ${w}`, w)));
PRODUCTS.forEach(p => form.product.add(new Option(p.name, p.id)));

const money = n => `${n.toLocaleString('en-US')} DA`;
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const all = (name, fn) => document.querySelectorAll(`[data-p="${name}"],[data-p="${name}2"],[data-p="${name}3"]`).forEach(fn);

function showPrice(node, p) {
  node.classList.toggle('ask', p.price == null);
  if (p.price == null) return node.replaceChildren(el('b', 'Price confirmed by phone'));
  const parts = [el('b', money(p.price))];
  if (p.oldPrice > p.price) {
    const off = el('span', `-${Math.round((1 - p.price / p.oldPrice) * 100)}%`);
    off.className = 'off';
    parts.push(el('s', money(p.oldPrice)), off);
  }
  node.replaceChildren(...parts);
}

function select(id) {
  const p = PRODUCTS.find(x => x.id === id) || PRODUCTS[0];
  all('name', n => n.textContent = p.name);
  all('description', n => n.textContent = p.description);
  all('image', n => {
    n.src = p.image; n.alt = p.name;
    n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap');
  });
  all('price', n => showPrice(n, p));
  all('benefits', n => n.replaceChildren(...p.benefits.map(t => el('li', t))));
  all('features', n => n.replaceChildren(...p.features.map(t => el('li', t))));
  all('specs', n => n.replaceChildren(...Object.entries(p.specs).map(([k, v]) => {
    const row = document.createElement('div'); row.append(el('dt', k), el('dd', v)); return row;
  })));
  form.product.value = p.id;
  document.querySelectorAll('.picker button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === p.id));
}

PRODUCTS.forEach(p => {
  const b = el('button', ''); b.type = 'button'; b.dataset.id = p.id;
  b.append(Object.assign(new Image(), { src: p.image, alt: '' }), p.short);
  b.onclick = () => select(p.id);
  $('.picker').append(b);
});
form.product.onchange = () => select(form.product.value);
select(PRODUCTS[0].id);

function showErrors(errors) {
  fields.forEach(f => {
    $(`#${f}-err`).textContent = errors[f] || '';
    form[f].setAttribute('aria-invalid', Boolean(errors[f]));
  });
  const first = fields.find(f => errors[f]);
  if (first) form[first].focus();
}
fields.forEach(f => form[f].addEventListener('input', () => {
  $(`#${f}-err`).textContent = ''; form[f].removeAttribute('aria-invalid');
}));

function busy(on) {
  sending = on; button.disabled = on; button.classList.toggle('loading', on);
  button.querySelector('.label').textContent = on ? 'Sending your order…' : 'Confirm My Order';
  [...form.elements].forEach(e => { if (e !== button) e.tagName === 'SELECT' ? e.disabled = on : e.readOnly = on; });
}

const MESSAGES = {
  rate_limit: 'Several orders were already sent from this number. Wait 10 minutes, then try again.',
  spam: 'Please check your details and press the button again in a few seconds.',
  offline: 'You seem to be offline. Check your connection and try again. Your details are still here.',
  default: 'We couldn’t confirm your order. Your details are still here, so press “Try again”.'
};

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return; // blocks double clicks and repeated Enter
  alertBox.hidden = true;

  const values = Object.fromEntries(new FormData(form));
  const check = validateOrder(values);
  showErrors(check.errors);
  if (!check.ok) return;

  // Same details = same ID, so a retry can never create a second row.
  const key = JSON.stringify([check.data, values.product]);
  if (attempt.key !== key) attempt = { key, id: crypto.randomUUID() };

  busy(true);
  try {
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, submissionId: attempt.id, elapsed: Date.now() - startedAt }),
      signal: AbortSignal.timeout(15000)
    });
    const data = await res.json();
    if (!res.ok || !data.ok || !data.orderId) {
      if (data.fields) showErrors(data.fields);
      throw new Error(data.error);
    }
    $('#orderId').textContent = data.orderId;
    busy(false);
    form.reset(); form.product.value = values.product; attempt = { key: '', id: '' };
    form.hidden = true; success.hidden = false; success.focus();
  } catch (err) {
    busy(false);
    alertBox.textContent = MESSAGES[navigator.onLine ? err.message : 'offline'] || MESSAGES.default;
    alertBox.hidden = false;
    button.querySelector('.label').textContent = 'Try again';
  }
});

$('#again').onclick = () => {
  success.hidden = true; form.hidden = false; startedAt = Date.now();
  button.querySelector('.label').textContent = 'Confirm My Order';
  form.fullName.focus();
};
