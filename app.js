import {defaults, edges, estimate, groups, parcelShape} from './estimate.js?v=3';

const form = document.querySelector('#inputs');
const result = document.querySelector('#results');
const format = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
const n = value => format.format(value);
const money = value => n(Math.round(value)) + ' đ';
const storageKey = 'du-toan-tuong-rao-v2';
let saved = {};
try {
  const current = localStorage.getItem(storageKey);
  if (current !== null) {
    saved = JSON.parse(current) || {};
  } else {
    const previous = JSON.parse(localStorage.getItem('du-toan-tuong-rao-v1')) || {};
    saved = {
      ...previous,
      top: (previous.a ?? 17) + (previous.b ?? 27.16),
      right: previous.c,
      bottom: (previous.d ?? 25.91) + (previous.e ?? 17.03),
      left: previous.f,
    };
  }
} catch {}

form.innerHTML = groups.map(([heading, fields], index) => `
  <details ${index < 2 ? 'open' : ''}>
    <summary>${heading}</summary>
    <div class="fields">${fields.map(([key, label, value, min = 0, max = 1e9, step = 'any']) => `
      <label>${label}<input type="number" name="${key}" value="${Number.isFinite(saved[key]) ? saved[key] : value}"
        min="${min}" max="${max}" step="${step}" required inputmode="decimal"></label>`).join('')}</div>
  </details>`).join('');

function plot(p) {
  const canvas = document.querySelector('#plot');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const shape = parcelShape(p);
  if (!shape) {
    const message = 'Bốn cạnh không khép kín. Kiểm tra lại số đo.';
    canvas.setAttribute('aria-label', message);
    ctx.fillStyle = '#163c34';
    ctx.font = '700 22px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(message, canvas.width / 2, canvas.height / 2);
    return false;
  }
  canvas.setAttribute('aria-label', 'Khu đất với bốn cạnh lần lượt ' + edges.map(key => n(p[key])).join(', ') + ' mét');
  const xs = shape.map(([x]) => x);
  const ys = shape.map(([,y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  const scale = Math.min((canvas.width - 190) / width, (canvas.height - 105) / height);
  const originX = (canvas.width - width * scale) / 2;
  const originY = (canvas.height - height * scale) / 2 - 7;
  const points = shape.map(([x,y]) => [originX + (x - minX) * scale, originY + (y - minY) * scale]);
  ctx.lineJoin = 'round';
  const polygon = (color, offset = 0) => {
    ctx.beginPath();
    points.forEach(([x,y], i) => {
      if (i) ctx.lineTo(x,y+offset);
      else ctx.moveTo(x,y+offset);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#25594c';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  polygon('#4a8b74', 13);
  polygon('#a5ddbe');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 19px system-ui';
  edges.forEach((key,i) => {
    const [x1,y1] = points[i];
    const [x2,y2] = points[(i + 1) % points.length];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    const x = (x1 + x2) / 2 + 34 * dy / length;
    const y = (y1 + y2) / 2 - 34 * dx / length;
    const label = n(p[key]) + ' m';
    const width = ctx.measureText(label).width + 18;
    ctx.fillStyle = '#f6fffa';
    ctx.beginPath();
    ctx.roundRect(x-width/2,y-15,width,30,8);
    ctx.fill();
    ctx.fillStyle = '#163c34';
    ctx.fillText(label,x,y);
  });
  return true;
}

function update() {
  const invalid = form.querySelector(':invalid:not(details)');
  if (invalid) {
    result.textContent = 'Kiểm tra mục “' + invalid.closest('label').firstChild.textContent.trim() + '”. ' + invalid.validationMessage;
    return;
  }
  const p = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, Number(value)]));
  try {
    if (!plot(p)) throw new Error('Bốn cạnh phải lớn hơn 0 và cạnh dài nhất phải ngắn hơn tổng ba cạnh còn lại.');
    const r = estimate(p);
    const [low, mid, high] = r.totals;
    result.innerHTML = `
      <div class="total"><span>Tổng ước tính</span><strong>${money(mid)}</strong>
      <span>${money(low)} – ${money(high)}</span></div>
      <dl class="metrics"><div><dt>Chu vi ngoài</dt><dd>${n(r.perimeter)} m</dd></div>
      <div><dt>Diện tích xây</dt><dd>${n(r.area)} m²</dd></div>
      <div><dt>Ngày công</dt><dd>${n(r.days)}</dd></div></dl>
      <p class="spec">Gạch ${n(p.length)} × ${n(p.width)} × ${n(p.brickHeight)} cm · Tường dày ${n(r.thickness * 100)} cm</p>
      <div class="table"><table><thead><tr><th scope="col">Vật tư</th><th scope="col">Số lượng</th><th scope="col">Đơn giá</th><th scope="col">Thành tiền</th></tr></thead>
      <tbody>${r.materials.map(([label, qty, unit, price]) => `<tr><th scope="row">${label}</th><td>${n(qty)} ${unit}</td><td>${money(price)}</td><td>${money(qty*price)}</td></tr>`).join('')}</tbody></table></div>
      <dl class="breakdown"><div><dt>Tổng cát</dt><dd>${n(r.materials[1][1] + r.materials[2][1])} m³</dd></div>
      <div><dt>Tổng vật tư</dt><dd>${money(r.materialCost)}</dd></div>
      <div><dt>Tiền công theo mức giữa</dt><dd>${money(r.days * (p.laborLow + p.laborHigh) / 2)}</dd></div>
      <div><dt>Chi phí bổ sung</dt><dd>${money(p.extra)}</dd></div></dl>`;
    try { localStorage.setItem(storageKey, JSON.stringify(p)); } catch {}
  } catch (error) {
    result.textContent = error.message;
  }
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', update);
document.querySelector('#reset').addEventListener('click', () => {
  Object.entries(defaults).forEach(([key,value]) => { form.elements.namedItem(key).value = value; });
  update();
});
update();