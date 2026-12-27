import {fireEvent,render,screen} from "@testing-library/react";
import {expect,it,vi} from "vitest";
import {ClinicalNavigation} from "@/components/clinical-navigation";
const push=vi.fn();vi.mock("next/navigation",()=>({useRouter:()=>({push})}));
const a="92000000-0000-4000-8000-000000000001",b="92000000-0000-4000-8000-000000000002",patient="92000000-0000-4000-8000-000000000003";
const clinics=[{tenant_id:a,display_name:"Synthetic A"},{tenant_id:b,display_name:"Synthetic B"}];
it("clears chart data immediately during clinic switching and rejects late old-context content",()=>{
 const {rerender}=render(<ClinicalNavigation tenantId={a} patientId={patient} clinics={clinics} patients={[{id:patient,label:"Synthetic self"}]}><p>OLD_CONTEXT_CHART</p></ClinicalNavigation>);
 fireEvent.change(screen.getByLabelText("Clínica"),{target:{value:b}});expect(push).toHaveBeenCalledWith(`/clinicas/${b}`);
 expect(screen.queryByText("OLD_CONTEXT_CHART")).not.toBeInTheDocument();expect(screen.getByRole("status")).toHaveTextContent("Carregando");
 rerender(<ClinicalNavigation tenantId={a} patientId={patient} clinics={clinics} patients={[{id:patient,label:"Synthetic self"}]}><p>LATE_OLD_RESPONSE</p></ClinicalNavigation>);
 expect(screen.queryByText("LATE_OLD_RESPONSE")).not.toBeInTheDocument();expect(screen.getByLabelText("Clínica")).toBeDisabled();
});
it("scopes patient navigation to the current clinic without browser storage",()=>{
 const another="92000000-0000-4000-8000-000000000004";
 const storage=vi.spyOn(Storage.prototype,"setItem");
 render(<ClinicalNavigation tenantId={a} patientId={patient} clinics={clinics} patients={[{id:patient,label:"Synthetic self"},{id:another,label:"Synthetic other"}]}><p>AUTHORIZED_CHART</p></ClinicalNavigation>);
 fireEvent.change(screen.getByLabelText("Paciente"),{target:{value:another}});expect(push).toHaveBeenCalledWith(`/clinicas/${a}/pacientes/${another}`);expect(storage).not.toHaveBeenCalled();expect(screen.queryByText("AUTHORIZED_CHART")).not.toBeInTheDocument();
});
