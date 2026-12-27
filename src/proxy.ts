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
  const protectedClinical=request.nextUrl.pathname.startsWith("/clinicas")||request.nextUrl.pathname.startsWith("/clinical/");
  if(protectedClinical&&(["x-tenant-id","x-humantria-tenant","x-humantria-tenant-id","x-clinic-id","x-membership-id","x-humantria-membership-id","x-clinic-roles","x-humantria-roles","x-healthsync-patient"].some(h=>request.headers.has(h))||["tenant_id","clinic_id","membership_id","roles"].some(k=>request.nextUrl.searchParams.has(k)))){
    return new NextResponse(null,{status:400,headers:{"Cache-Control":"private, no-store",Vary:"Cookie, Authorization"}});
  }
  const response=NextResponse.next({request:{headers}});
  if(request.nextUrl.pathname.startsWith("/clinicas")||request.nextUrl.pathname.startsWith("/clinical/")){
    response.headers.set("Cache-Control","private, no-store");
    response.headers.set("Vary","Cookie, Authorization");
  }
  return response;
}
export const config={matcher:["/((?!_next/static|_next/image|icon.svg).*)"]};
