export const rooms = [
  ['living', 'Phòng khách', 20, '#f4cb77'],
  ['bed', 'Phòng ngủ', 14, '#a5ddbe'],
  ['kitchen', 'Bếp và ăn', 15, '#cddfb0'],
  ['bath', 'WC', 4, '#aed9ed'],
  ['other', 'Phòng khác', 10, '#d9ccee'],
];

export const presets = {
  single: {width: 6, depth: 14, roof: 15, floors: [[1, 2, 1, 1, 0]]},
  townhouse: {width: 5, depth: 15, roof: 50, floors: [[1, 1, 1, 1, 0], [0, 2, 0, 1, 1]]},
  three: {width: 5, depth: 18, roof: 50, floors: [[1, 0, 1, 1, 0], [0, 2, 0, 1, 0], [0, 2, 0, 1, 1]]},
};

export const rates = {
  rough: [3750000, 4000000],
  full: [6300000, 6950000],
};

export const defaults = {
  mode: 'fixed', scope: 'full', width: 5, depth: 15, foundation: 40, roof: 50,
  circulation: 20, low: rates.full[0], high: rates.full[1], contingency: 10, extra: 0,
};

export function estimateHouse(p, floors, sizes) {
  if (p.low > p.high) throw new Error('Đơn giá cao cần lớn hơn hoặc bằng đơn giá thấp.');
  const plans = floors.map(floor => {
    const spaces = rooms.map(([key, label, , color], index) => ({
      label, color, count: floor[index], area: floor[index] * sizes[key],
    }));
    const net = spaces.reduce((sum, room) => sum + room.area, 0);
    const common = net * p.circulation / 100;
    return {spaces, common, required: net + common};
  });
  const suggested = Math.ceil(Math.max(...plans.map(plan => plan.required)));
  const footprint = p.mode === 'auto' ? suggested : p.width * p.depth;
  if (!footprint) throw new Error('Nhập ít nhất một phòng để gợi ý diện tích sàn.');
  const floorArea = footprint * floors.length;
  const foundationArea = footprint * p.foundation / 100;
  const roofArea = footprint * p.roof / 100;
  const adjusted = floorArea + foundationArea + roofArea;
  const totals = [p.low, (p.low + p.high) / 2, p.high].map(rate => {
    const construction = adjusted * rate;
    const reserve = (construction + p.extra) * p.contingency / 100;
    return {construction, reserve, total: construction + p.extra + reserve};
  });
  return {plans, suggested, footprint, floorArea, foundationArea, roofArea, adjusted, totals};
}