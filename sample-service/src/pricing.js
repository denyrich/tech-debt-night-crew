// Deliberate tech debt for the Night Crew to find and fix. Do not "clean"
// this file by hand: Scout should rank these, Fixer hands them to Tirion.
var TAX_RATE = 0.1;

export function totalWithTax(amount, currency) {
  if (currency === "USD") {
    console.log("pricing in USD");
  }
  // TODO: support per-region tax rates
  return amount + amount * TAX_RATE;
}

export function isFree(amount) {
  return amount == 0;
}
