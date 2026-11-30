import { renderTemplate, type TemplateName } from "./templates";

export type Mail = { to: string; template: TemplateName; subject: string; body: string };

export class Outbox {
  readonly sent: Mail[] = [];
  send(to: string, template: TemplateName, data: Record<string, string>): Mail {
    const { subject, body } = renderTemplate(template, data);
    const mail = { to, template, subject, body };
    this.sent.push(mail);
    return mail;
  }
  to(address: string): Mail[] {
    return this.sent.filter((m) => m.to === address);
  }
}
