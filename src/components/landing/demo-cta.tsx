import { connection } from "next/server";
import { DemoButton } from "@/components/auth/demo-button";
import { getConfig } from "@/lib/config";

/** "Try the demo shop" on the landing page, when the server allows demo sign-in (DEMO_SIGNIN=1). */
export async function DemoCta({ className, children }: { className?: string; children: React.ReactNode }) {
  await connection();
  if (getConfig().DEMO_SIGNIN !== "1") return null;
  return <DemoButton className={className}>{children}</DemoButton>;
}
