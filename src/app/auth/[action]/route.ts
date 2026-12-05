import { bridgeAuth } from "@/lib/auth-server";
export const dynamic="force-dynamic";
async function handle(request:Request,{params}:{params:Promise<{action:string}>}) {return bridgeAuth(request,(await params).action);}
export {handle as GET,handle as POST};
