import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { PatientsView } from "@/components/records/patients-view";
import { CompaniesView } from "@/components/reports/companies-view";
import { CompanyGroups } from "@/components/reports/company-groups";
import { can } from "@/lib/users";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "รายชื่อบริษัท" };

/** /companies?name=... is the report of one company; month=YYYY-MM keeps the month picked in the list */
export default async function Page({ searchParams }: PageProps<"/companies">) {
  const me = await requirePage("reports");
  const { name, month } = await searchParams;
  const initialMonth = typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined;
  // names of people are not for everyone who may see figures
  const staff = can(me.role, "patients");
  const company = staff && typeof name === "string" ? name.trim() : "";
  return (
    <PageEnter key={company}>
      {company ? (
        <PatientsView company={company} initialMonth={initialMonth} />
      ) : staff ? (
        <CompanyGroups initialMonth={initialMonth} />
      ) : (
        <CompaniesView />
      )}
    </PageEnter>
  );
}
