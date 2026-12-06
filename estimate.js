export const groups = [
  ['Kích thước khu đất', [
    ['top','Cạnh trên · m',44.16], ['right','Cạnh phải · m',11.42],
    ['bottom','Cạnh dưới · m',42.94], ['left','Cạnh trái · m',11.64],
  ]],
  ['Hình học tường và bê tông', [
    ['gate','Tổng chiều rộng cổng · m',0], ['height','Chiều cao xây · m',1.8,0.01],
    ['voidArea','Diện tích trụ và ô thoáng · m²',0], ['concrete','Tổng bê tông móng, trụ, giằng · m³',5.78],
    ['length','Gạch dài · cm',18,0.01], ['brickHeight','Gạch cao · cm',8,0.01],
    ['width','Gạch rộng · cm',8,0.01], ['joint','Mạch vữa · cm',1],
    ['layers','Số lớp gạch theo bề dày',1,1,2,1],
  ]],
  ['Định mức và năng suất', [
    ['waste','Hao hụt vật tư · %',5,0,100],
    ['mortarSand','Cát cho 1 m³ vữa · m³',1.1],
    ['mortarCement','Xi măng cho 1 m³ vữa · kg',300],
    ['concreteSand','Cát cho 1 m³ bê tông · m³',0.48],
    ['concreteStone','Đá cho 1 m³ bê tông · m³',0.88],
    ['concreteCement','Xi măng cho 1 m³ bê tông · kg',350],
    ['productivity','Năng suất xây · m²/ngày công',7,0.01],
    ['concreteProductivity','Năng suất bê tông · m³/ngày công',2,0.01],
    ['laborOverride','Ngày công theo báo giá · 0 để tự tính',0],
    ['bag','Khối lượng bao xi măng · kg',50,0.01],
  ]],
  ['Đơn giá và chi phí bổ sung', [
    ['brickPrice','Gạch · đ/viên',1700], ['sandPrice','Cát xây tô · đ/m³',360000],
    ['concreteSandPrice','Cát bê tông · đ/m³',430000], ['stonePrice','Đá 1×2 · đ/m³',860000],
    ['cementPrice','Xi măng · đ/bao',85000], ['laborLow','Công thấp · đ/ngày',500000],
    ['laborHigh','Công cao · đ/ngày',600000], ['extra','Chi phí bổ sung · đ',0],
  ]],
];

export const defaults = Object.fromEntries(groups.flatMap(([, fields]) =>
  fields.map(([key, , value]) => [key, value])));
export const edges = ['top','right','bottom','left'];

function roundUp(value, scale = 1) {
  return Math.max(0, Math.ceil(value * scale - 1e-9)) / scale;
}

export function estimate(p) {
  const perimeter = edges.reduce((sum, key) => sum + p[key], 0);
  if (p.gate > perimeter) throw new Error('Chiều rộng cổng phải nhỏ hơn hoặc bằng chu vi.');
  const grossArea = (perimeter - p.gate) * p.height;
  if (p.voidArea > grossArea) throw new Error('Diện tích trụ và ô thoáng vượt diện tích tường.');
  if (p.laborLow > p.laborHigh) throw new Error('Đơn giá công cao phải lớn hơn hoặc bằng đơn giá công thấp.');
  const area = grossArea - p.voidArea;
  const [l, h, w, j] = [p.length, p.brickHeight, p.width, p.joint].map(cm => cm / 100);
  const brickNet = area * p.layers / ((l + j) * (h + j));
  const thickness = p.layers * w + (p.layers - 1) * j;
  const mortar = Math.max(0, area * thickness - brickNet * l * h * w);
  const waste = 1 + p.waste / 100;
  const materials = [
    ['Gạch', roundUp(brickNet * waste), 'viên', p.brickPrice],
    ['Cát xây tô', roundUp(mortar * p.mortarSand * waste, 100), 'm³', p.sandPrice],
    ['Cát bê tông', roundUp(p.concrete * p.concreteSand * waste, 100), 'm³', p.concreteSandPrice],
    ['Đá 1×2', roundUp(p.concrete * p.concreteStone * waste, 100), 'm³', p.stonePrice],
    ['Xi măng', roundUp((mortar * p.mortarCement + p.concrete * p.concreteCement) * waste / p.bag), 'bao', p.cementPrice],
  ];
  const materialCost = materials.reduce((sum, [, qty, , price]) => sum + qty * price, 0);
  const days = p.laborOverride || roundUp(area / p.productivity + p.concrete / p.concreteProductivity, 10);
  const totals = [p.laborLow, (p.laborLow + p.laborHigh) / 2, p.laborHigh]
    .map(price => materialCost + days * price + p.extra);
  return {perimeter, area, thickness, mortar, materials, materialCost, days, totals};
}
export function parcelShape(p) {
  const [a, b, c, d] = edges.map(key => p[key]);
  const minDiagonal = Math.max(Math.abs(a - b), Math.abs(c - d));
  const maxDiagonal = Math.min(a + b, c + d);
  if (Math.min(a, b, c, d) <= 0 || minDiagonal >= maxDiagonal) return null;

  const diagonal = (minDiagonal + maxDiagonal) / 2;
  const corner = (near, far, side) => {
    const x = (near ** 2 - far ** 2 + diagonal ** 2) / (2 * diagonal);
    return [x, side * Math.sqrt(Math.max(0, near ** 2 - x ** 2))];
  };
  const topRight = corner(a, b, -1);
  const bottomLeft = corner(d, c, 1);
  const angle = -Math.PI / 12 - Math.atan2(topRight[1], topRight[0]);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [[0, 0], topRight, [diagonal, 0], bottomLeft]
    .map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
}