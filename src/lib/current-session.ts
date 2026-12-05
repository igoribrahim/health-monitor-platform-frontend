import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readAuthSession, sessionCookie } from "./auth-server";
export async function currentSession() {
    const store = await cookies();
    return readAuthSession(store.get(sessionCookie)?.value ?? "");
}
export async function requireSession() {
    const result = await currentSession();
    if (!result.ok)
        redirect("/login?reason=" + result.reason);
    return result.data;
}
