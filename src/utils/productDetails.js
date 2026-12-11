// Shared helpers for the per-product measurement and material lists.
// Stored on each item as itemData[id].measures = [{ label, value }]
// and itemData[id].materials = [{ cat, val }].

export const FABRIC_STANDARD_RATE = 700; // ₹ per metre included in the quoted price

export const FABRIC_NOTE =
  `Standard fabric at ₹${FABRIC_STANDARD_RATE}/m is included in the price. ` +
  `Premium fabric above ₹${FABRIC_STANDARD_RATE}/m will be charged extra at the difference per metre.`;

// One-line version printed under each product, to keep the quotation on one page.
export const FABRIC_SHORT = `Fabric above ₹${FABRIC_STANDARD_RATE}/m: extra at the difference per metre.`;

export const MEASURE_LABEL_SUGGESTIONS = [
  'Seat height', 'Seat depth', 'Arm height', 'Bed height', 'Headboard height', 'Table top', 'Drawer',
];

export const MATERIAL_CATEGORY_SUGGESTIONS = [
  'Wood', 'Plywood', 'HDF', 'Veneer', 'Metal', 'Fabric', 'Rope', 'Cane', 'Finish', 'Hardware', 'Glass', 'Stone',
];

export const MATERIAL_VALUE_SUGGESTIONS = [
  'Teak', 'Mahogany', 'Ash', 'Rosewood', 'Ash Teak', '710 BWR (Waterproof)', '303 MR (Commercial)',
  'PU Matt Polish', 'PU Glossy Polish', 'Duco Paint Finish', 'Renner Italy oil (food-safe)',
  'Standard fabric (₹700/m)', 'Natural rattan', 'Hettich soft-close',
];

// A measurement row is { label, length, width, height } (new) or { label, value } (older quotations).
export function getMeasures(itemData) {
  return (itemData?.measures || []).filter((m) =>
    (m.label || '').trim() || (m.value || '').trim() || (m.length || '').toString().trim() || (m.width || '').toString().trim() || (m.height || '').toString().trim()
  );
}

// Length and width are the only dimensions printed in Items & Dimensions.
// Older free-text rows (e.g. "L - 250 cm , W - 45 cm , H - 85 cm") are parsed for L and W.
export function measureParts(m) {
  const label = (m.label || '').trim();
  const length = (m.length || '').toString().trim();
  const width = (m.width || '').toString().trim();
  if (length || width) return { label, length, width };
  const text = (m.value || '').trim();
  const L = text.match(/\bL\s*[-:=]?\s*(\d+(?:\.\d+)?)/i);
  const W = text.match(/\bW\s*[-:=]?\s*(\d+(?:\.\d+)?)/i);
  if (L || W) return { label, length: L ? L[1] : '', width: W ? W[1] : '' };
  return { label, length: '', width: '', text };
}

// Printable dimension text: "250 cm L × 45 cm W" (or the legacy text when no L/W was found).
export function measureText(p) {
  const parts = [];
  if (p.length) parts.push(`${p.length} cm L`);
  if (p.width) parts.push(`${p.width} cm W`);
  return parts.length ? parts.join(' × ') : (p.text || '');
}

export function getMaterials(itemData) {
  return (itemData?.materials || []).filter((m) => (m.cat || '').trim() || (m.val || '').trim());
}

// Fabric note is shown on any product that lists a fabric material.
export function hasFabric(itemData) {
  return getMaterials(itemData).some((m) => (m.cat || '').trim().toLowerCase() === 'fabric');
}

// Old quotations only have a free-text description (spec). Keep showing that as a fallback.
export function hasStructuredDetails(itemData) {
  return getMeasures(itemData).length > 0 || getMaterials(itemData).length > 0;
}

// Room / category headers the quotation is grouped under.
export const ROOM_OPTIONS = ['Living Room', 'Bedroom', 'Dining', 'Other'];

// Groups item ids by their room, in the order each room first appears.
// Items with no room go under "Other".
export function groupItemsByRoom(itemIds, itemData) {
  const groups = [];
  const byRoom = new Map();
  itemIds.forEach((id) => {
    const room = (itemData[id]?.room || '').trim() || 'Other';
    if (!byRoom.has(room)) {
      const g = { room, ids: [] };
      byRoom.set(room, g);
      groups.push(g);
    }
    byRoom.get(room).ids.push(id);
  });
  return groups;
}

// Print order for materials: structure (wood etc.) first, then fabric, then finish.
const STRUCTURE_CATS = ['wood', 'plywood', 'hdf', 'veneer', 'metal', 'rope', 'cane', 'glass', 'stone'];
export function materialRank(cat) {
  const c = (cat || '').trim().toLowerCase();
  if (STRUCTURE_CATS.includes(c)) return 0;
  if (c === 'fabric') return 1;
  if (c === 'finish') return 2;
  if (c === 'hardware') return 3;
  return 4;
}

// Plain-text lines used by the PDF and preview renderers.
// Materials come back in print order; each one renders as "Category - Value".
export function detailLines(itemData) {
  const materials = getMaterials(itemData)
    .map((m, i) => ({ cat: (m.cat || '').trim(), val: (m.val || '').trim(), i }))
    .sort((a, b) => materialRank(a.cat) - materialRank(b.cat) || a.i - b.i)
    .map(({ cat, val }) => ({ cat, val }));
  return {
    measures: getMeasures(itemData).map((m) => measureParts(m)),
    materials,
    fabric: hasFabric(itemData),
  };
}

// The same product description as plain lines, for places that print text only.
export function descriptionLines(itemData) {
  const d = detailLines(itemData);
  return [
    ...d.measures.map((m) => measureText(m)).filter(Boolean),
    ...d.materials.map((m) => [m.cat, m.val].filter(Boolean).join(' - ')),
  ].filter(Boolean);
}
