import { bridgeAccess } from "@/lib/auth-server";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{action:string}>}) {return bridgeAccess(request,(await params).action);}
