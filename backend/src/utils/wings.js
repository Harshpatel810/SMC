const WINGS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));

const normalizeWing = (value) => String(value || '').trim().toUpperCase();

const normalizeWingList = (items = []) => {
  const cleaned = items
    .map((item) => normalizeWing(item))
    .filter((wing) => WINGS.includes(wing));
  return [...new Set(cleaned)];
};

module.exports = {
  WINGS,
  normalizeWing,
  normalizeWingList,
};
