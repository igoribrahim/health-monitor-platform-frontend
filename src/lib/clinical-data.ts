import "server-only";
import {cookies} from "next/headers";
import {createClinicalClient} from "./clinical-server";
import {sessionCookie} from "./auth-server";
export async function clinicalClient(){return createClinicalClient((await cookies()).get(sessionCookie)?.value??"");}
