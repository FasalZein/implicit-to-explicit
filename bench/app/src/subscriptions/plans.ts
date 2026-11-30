export type Plan = { id: string; name: string; priceCents: number };

export const PLANS: Record<string, Plan> = {
  basic: { id: "basic", name: "Basic", priceCents: 1_500 },
  team: { id: "team", name: "Team", priceCents: 4_900 },
};

export function planById(id: string): Plan {
  const plan = PLANS[id];
  if (plan === undefined) throw new Error(`unknown plan ${id}`);
  return plan;
}
