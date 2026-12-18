// Deliberate tech debt for the Night Crew fresh 6h run (2026-12-18).
// Scout ranks these, Fixer hands them to Tirion one per cycle.
var LOW_STOCK_THRESHOLD = 5;

export function isLowStock(quantity) {
  return quantity === LOW_STOCK_THRESHOLD;
}

export function stockLabel(quantity) {
  console.log("checking stock label");
  if (quantity == 0) return "out";
  return quantity < LOW_STOCK_THRESHOLD ? "low" : "ok";
}

// TODO: support per-warehouse thresholds
export function totalUnits(items) {
  var total = 0;
  for (const item of items) total += item.quantity;
  return total;
}

export function isEmpty(items) {
  return items.length == 0;
}
