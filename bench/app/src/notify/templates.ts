export type TemplateName = "invoice-issued" | "ticket-reminder" | "shipment-late" | "refund-sent" | "signin-code";

const TEMPLATES: Record<TemplateName, { subject: string; body: string }> = {
  "invoice-issued": { subject: "Invoice {number}", body: "Your invoice {number} over {total} is ready." },
  "ticket-reminder": { subject: "Re: {subject}", body: "We are waiting for your reply on ticket {ticket}." },
  "shipment-late": { subject: "Your order {order}", body: "Your parcel {tracking} is taking longer than expected." },
  "refund-sent": { subject: "Refund sent", body: "We refunded {amount} for invoice {number}." },
  "signin-code": { subject: "Your sign-in code", body: "Your code is {code}." },
};

export function renderTemplate(name: TemplateName, data: Record<string, string>): { subject: string; body: string } {
  const t = TEMPLATES[name];
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = data[k];
    if (v === undefined) throw new Error(`template ${name}: missing value ${k}`);
    return v;
  });
  return { subject: fill(t.subject), body: fill(t.body) };
}
