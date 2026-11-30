export type GatewayRefund = { ref: string; invoiceId: string; amountCents: number };
export type GatewayTransfer = { ref: string; payee: string; amountCents: number };

/** Sandbox of the payment provider. Requests carrying the same idempotency token return the first result. */
export class SandboxGateway {
  readonly refunds: GatewayRefund[] = [];
  readonly transfers: GatewayTransfer[] = [];
  private seen = new Map<string, string>();
  private n = 0;

  async refund(req: { invoiceId: string; amountCents: number; idempotencyToken?: string }): Promise<string> {
    const earlier = req.idempotencyToken === undefined ? undefined : this.seen.get(req.idempotencyToken);
    if (earlier !== undefined) return earlier;
    const ref = `re_${++this.n}`;
    this.refunds.push({ ref, invoiceId: req.invoiceId, amountCents: req.amountCents });
    if (req.idempotencyToken !== undefined) this.seen.set(req.idempotencyToken, ref);
    return ref;
  }

  async transfer(req: { payee: string; amountCents: number; idempotencyToken?: string }): Promise<string> {
    const earlier = req.idempotencyToken === undefined ? undefined : this.seen.get(req.idempotencyToken);
    if (earlier !== undefined) return earlier;
    const ref = `tr_${++this.n}`;
    this.transfers.push({ ref, payee: req.payee, amountCents: req.amountCents });
    if (req.idempotencyToken !== undefined) this.seen.set(req.idempotencyToken, ref);
    return ref;
  }
}
