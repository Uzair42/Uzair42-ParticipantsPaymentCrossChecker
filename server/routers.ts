import { systemRouter } from "./_core/systemRouter";
import { router } from "./_core/trpc";
import { participantRouter } from "./routers/participant";
import { adminRouter } from "./routers/admin";
import { authRouter } from "./routers/auth";

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  participant: participantRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
