import { redirect } from "next/navigation";

export default function SenaraiDpdRedirect() {
  redirect("/laporan-dpd?tab=senarai");
}
