import { Console } from "@/components/agent/Console";
import { getBackend } from "@/lib/agent/backend";
import { consoleUser } from "@/lib/agent/session";

export default async function AgentPage() {
  const email = (await consoleUser()) ?? "";
  const b = getBackend();
  return <Console email={email} mode={b.mode} host={b.host} />;
}
