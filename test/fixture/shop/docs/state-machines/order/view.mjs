// Plain words for the checker's charts.
const words = { waiting: "Waiting for payment", paid: "Paid", shipped: "Shipped", cancelled: "Cancelled" };
export const state = (v) => words[v.status] + (v.refunds > 0 ? ", refunded" + (v.refunds > 1 ? " twice" : "") : "");
export const step = (action) => ({ Pay: "the customer pays", Cancel: "the customer cancels", LatePay: "a late payment arrives", Ship: "the shop ships", Done: "nothing more happens" })[action.replace(/\(.*$/, "")] ?? action;
