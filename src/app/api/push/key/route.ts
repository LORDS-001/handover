import { connection } from "next/server";
import { handler } from "@/server/api";
import { coreServices } from "@/server/services";

/** The server's public VAPID key, which browsers need to subscribe to its pushes. */
export const GET = handler(async () => {
  await connection();
  return Response.json({ publicKey: coreServices().push.publicKey() });
});
