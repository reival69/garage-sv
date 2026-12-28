// Garage — public contact form (/kontakt). No session needed.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const sendDemoRequest = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(200),
      workshop: z.string().trim().max(120).optional(),
      message: z.string().trim().min(1).max(3000),
      extra: z.string().max(500).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { clientIp } = await import("@/lib/server/auth.server");
    const { saveDemoRequest } = await import("@/lib/server/contact.server");
    return saveDemoRequest(data, clientIp());
  });
