import { getSupabase } from "@/lib/supabase/client";
import { formatDayLabel } from "@/lib/utils";
import type { Application } from "@/types";

const SELECT = "id, job_id, user_id, status, created_at, jobs(title, company)";

type ApplicationWithJob = {
  id: number;
  job_id: number;
  user_id: string;
  status: string;
  created_at: string;
  jobs: { title: string; company: string } | null;
};

function toApplication(row: ApplicationWithJob): Application {
  return {
    id: row.id,
    jobId: row.job_id,
    userId: row.user_id,
    title: row.jobs?.title ?? "Kaldırılmış ilan",
    company: row.jobs?.company ?? "",
    date: `Başvuru: ${formatDayLabel(row.created_at)}`,
    status: row.status,
  };
}

// RLS yöneticiye herkesin başvurusunu gösterir; bu yüzden kullanıcıya göre ayrıca süzülür.
export async function listMyApplications(userId: string): Promise<Application[]> {
  const { data, error } = await getSupabase()
    .from("applications")
    .select(SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as ApplicationWithJob[]).map(toApplication);
}

export class AlreadyAppliedError extends Error {}

// user_id (auth.uid()) ve status ('İnceleniyor') veritabanında atanır.
export async function applyToJob(jobId: number): Promise<Application> {
  const { data, error } = await getSupabase().from("applications").insert({ job_id: jobId }).select(SELECT).single();
  if (error) {
    // unique (job_id, user_id)
    if (error.code === "23505") throw new AlreadyAppliedError("Bu ilana zaten başvurdunuz.");
    throw error;
  }
  return toApplication(data as ApplicationWithJob);
}
