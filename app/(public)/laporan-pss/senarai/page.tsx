import { redirect } from "next/navigation";

export default function SenaraiPssRedirect() {
  redirect("/laporan-pss?tab=senarai");
}
