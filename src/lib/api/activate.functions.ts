// Garage — one-time links to choose a password (/aktivera/:token).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const activateAccount = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: z.string().min(20).max(200), password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const { clientIp, rateLimit, startSession, usePasswordLink } =
      await import("@/lib/server/auth.server");
    try {
      await rateLimit(`activate:${clientIp()}`, 10, 15 * 60_000);
      const user = await usePasswordLink(data.token, data.password);
      if (!user) {
        return {
          ok: false as const,
          error: "Länken är ogiltig, har redan använts eller har gått ut.",
        };
      }
      await startSession(user.id);
      return { ok: true as const, error: null, role: user.role };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  });
