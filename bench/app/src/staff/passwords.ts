import { digest } from "../core/hash";

export function passwordDigest(password: string): string {
  return digest(`pw:${password}`);
}

/** Verification is async so a slow hash can be swapped in. */
export async function verifyPassword(stored: string, password: string): Promise<boolean> {
  return stored === passwordDigest(password);
}
