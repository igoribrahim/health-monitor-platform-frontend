import {z} from "zod";
export function clinicalHref(tenantId:string,patientId?:string):string {
 const clinic=z.uuid().parse(tenantId);
 return `/clinicas/${clinic}`+(patientId?`/pacientes/${z.uuid().parse(patientId)}`:"");
}
