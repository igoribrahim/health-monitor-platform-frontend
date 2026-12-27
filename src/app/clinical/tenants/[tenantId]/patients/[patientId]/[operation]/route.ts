import {bridgeClinical} from "@/lib/clinical-server";
export const dynamic="force-dynamic";
type Context={params:Promise<{tenantId:string;patientId:string;operation:string}>};
export async function POST(request:Request,{params}:Context){return bridgeClinical(request,await params);}
export async function GET(request:Request,{params}:Context){return bridgeClinical(request,await params);}
export const PUT=GET,DELETE=GET,PATCH=GET;
