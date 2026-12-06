import {defaults, estimateHouse, presets, rates, rooms} from './house-estimate.js?v=1';

const form = document.querySelector('#house-inputs');
const controls = form.elements;
const floorList = document.querySelector('#house-floors');
const output = document.querySelector('#house-results');
const planOutput = document.querySelector('#house-plan');
const floorSelect = document.querySelector('#house-floor-view');
const storageKey = 'du-toan-xay-nha-v1';
const number = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
const n = value => number.format(value);
const dong = value => n(Math.round(value)) + ' đ';
const floorName = index => index === 0 ? 'Tầng trệt' : 'Lầu ' + index;
const blankFloor = () => rooms.map(() => 0);
const validCount = value => Number.isInteger(value) && value >= 0 && value <= 20;
let remembered = {};
try { remembered = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
let floors = Array.isArray(remembered.floors) && remembered.floors.length >= 1 && remembered.floors.length <= 8
  && remembered.floors.every(row => Array.isArray(row) && row.length === rooms.length && row.every(validCount))
  ? remembered.floors : structuredClone(presets.townhouse.floors);

for (const [key, value] of Object.entries(defaults)) {
  controls[key].value = remembered.settings?.[key] ?? value;
}

const sizesContainer = document.querySelector('#house-room-sizes');
sizesContainer.innerHTML = rooms.map(([key, label, value]) => `
  <label>${label} · m²/phòng<input name="size-${key}" type="number" min="1" max="250" step="any" required value="${value}"></label>`).join('');
for (const [key, , value] of rooms) {
  controls['size-' + key].value = Number.isFinite(remembered.sizes?.[key]) ? remembered.sizes[key] : value;
}

function renderFloors() {
  controls.stories.value = floors.length;
  floorList.innerHTML = floors.map((floor, index) => `
    <fieldset><legend>${floorName(index)}</legend><div class="room-fields">${rooms.map(([,label], room) => `
      <label>${label}<input type="number" min="0" max="20" step="1" required data-floor="${index}"
      data-room="${room}" value="${floor[room]}"></label>`).join('')}</div></fieldset>`).join('');
  const previous = Number(floorSelect.value);
  floorSelect.innerHTML = floors.map((_,index) => `<option value="${index}">${floorName(index)}</option>`).join('');
  floorSelect.value = Math.min(previous, floors.length - 1);
}

function applyPreset(name) {
  const preset = presets[name];
  if (!preset) return;
  floors = structuredClone(preset.floors);
  for (const key of ['width', 'depth', 'roof']) controls[key].value = preset[key];
  controls.mode.value = 'fixed';
  renderFloors();
  floorSelect.value = '0';
  update();
}

function renderPlan(r) {
  const plan = r.plans[Number(floorSelect.value)];
  const free = r.footprint - plan.required;
  const segments = [
    ...plan.spaces.filter(room => room.area > 0),
    {label: 'Tường, thang và lối đi', area: plan.common, color: '#e2e8e3'},
    {label: 'Sàn chưa phân bổ', area: Math.max(free, 0), color: '#f6faf7'},
  ].filter(segment => segment.area > 0);
  planOutput.innerHTML = `
    <div class="area-strip" aria-hidden="true">${segments.map(({area, color}) =>
      `<span style="flex:${area};background:${color}"></span>`).join('')}</div>
    <ul class="room-key">${segments.map(({label, area, color, count}) =>
      `<li><span style="background:${color}"></span>${label}${count ? ' × ' + count : ''}<strong>${n(area)} m²</strong></li>`).join('')}</ul>
    ${free < -1e-8 ? `<p class="house-alert">Tầng này thiếu ${n(-free)} m² so với diện tích phân bổ. Anh có thể tăng diện tích sàn, đổi số phòng hoặc chỉnh diện tích mỗi phòng.</p>` : ''}`;
}

function update() {
  const auto = controls.mode.value === 'auto';
  for (const key of ['width', 'depth']) {
    controls[key].disabled = auto;
    controls[key].closest('label').hidden = auto;
  }
  const invalid = form.querySelector('input:invalid,select:invalid');
  if (invalid) {
    output.textContent = 'Kiểm tra lại giá trị ở ô “' + invalid.closest('label').textContent.trim() + '”.';
    planOutput.textContent = '';
    return;
  }
  const p = Object.fromEntries(Object.keys(defaults).map(key => [key,
    controls[key].type === 'number' ? controls[key].valueAsNumber : controls[key].value]));
  const sizes = Object.fromEntries(rooms.map(([key]) => [key, controls['size-' + key].valueAsNumber]));
  try {
    const r = estimateHouse(p, floors, sizes);
    const [low, mid, high] = r.totals;
    output.innerHTML = `
      <div class="total"><span>${p.scope === 'full' ? 'Xây trọn gói' : 'Phần thô và nhân công hoàn thiện'}</span>
      <strong>${dong(mid.total)}</strong><span>${dong(low.total)} – ${dong(high.total)}</span></div>
      <dl class="metrics">
        <div><dt>Mỗi sàn</dt><dd>${n(r.footprint)} m²</dd></div>
        <div><dt>Tổng sàn</dt><dd>${n(r.floorArea)} m²</dd></div>
        <div><dt>Diện tích tính giá</dt><dd>${n(r.adjusted)} m²</dd></div></dl>
      <dl class="breakdown">
        <div><dt>Sàn gợi ý theo số phòng</dt><dd>${n(r.suggested)} m²/tầng</dd></div>
        <div><dt>Móng quy đổi</dt><dd>${n(r.foundationArea)} m²</dd></div>
        <div><dt>Mái quy đổi</dt><dd>${n(r.roofArea)} m²</dd></div>
        <div><dt>Chi phí thi công theo giá giữa</dt><dd>${dong(mid.construction)}</dd></div>
        <div><dt>Chi phí ngoài gói</dt><dd>${dong(p.extra)}</dd></div>
        <div><dt>Dự phòng</dt><dd>${dong(mid.reserve)}</dd></div></dl>
      ${r.plans.some(plan => plan.required - r.footprint > 1e-8) ? '<p class="house-alert">Có tầng thiếu diện tích cho công năng đã nhập. Ngân sách đang tính theo kích thước sàn anh nhập.</p>' : ''}`;
    renderPlan(r);
    try { localStorage.setItem(storageKey, JSON.stringify({settings:p, sizes, floors})); } catch {}
  } catch (error) {
    output.textContent = error.message;
    planOutput.textContent = '';
  }
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', event => {
  const input = event.target;
  if (input === controls.stories && input.validity.valid) {
    const count = input.valueAsNumber;
    floors = Array.from({length:count}, (_,index) => floors[index] ?? blankFloor());
    renderFloors();
  }
  if (input.hasAttribute('data-floor') && input.validity.valid) {
    floors[Number(input.dataset.floor)][Number(input.dataset.room)] = input.valueAsNumber;
  }
  if (input === controls.scope) {
    [controls.low.value, controls.high.value] = rates[input.value];
  }
  update();
});
document.querySelector('#house-presets').addEventListener('click', event => {
  const name = event.target.dataset.preset;
  if (name) applyPreset(name);
});
floorSelect.addEventListener('change', update);
renderFloors();
update();