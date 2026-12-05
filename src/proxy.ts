import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
export function proxy(request:NextRequest) {
  const headers=new Headers(request.headers);
  if (process.env.APP_ENV === "azure") {
    const origin=new URL(process.env.HEALTH_WEB_ORIGIN ?? "");
    headers.delete("forwarded");
    headers.delete("x-forwarded-for");
    headers.set("host",origin.host);
    headers.set("x-forwarded-host",origin.host);
    headers.set("x-forwarded-proto","https");
    headers.set("x-forwarded-port",origin.port || "443");
  }
  // Routing context only; authentication and clinical authorization stay server-side.
  headers.set("x-healthsync-path",request.nextUrl.pathname);
  return NextResponse.next({request:{headers}});
}
export const config={matcher:["/((?!_next/static|_next/image|icon.svg).*)"]};
