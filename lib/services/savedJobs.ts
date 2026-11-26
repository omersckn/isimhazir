import { getSupabase } from "@/lib/supabase/client";

// RLS: yalnızca kendi kayıtları döner; user_id ayrıca açıkça süzülür.
export async function listSavedJobIds(userId: string): Promise<number[]> {
  const { data, error } = await getSupabase()
    .from("saved_jobs")
    .select("job_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((r) => r.job_id);
}

// Zaten kayıtlıysa sessizce atlanır (ON CONFLICT DO NOTHING; yalnızca insert yetkisi gerekir).
export async function saveJob(userId: string, jobId: number): Promise<void> {
  const { error } = await getSupabase()
    .from("saved_jobs")
    .upsert({ user_id: userId, job_id: jobId }, { onConflict: "user_id,job_id", ignoreDuplicates: true });
  if (error) throw error;
}

// Kayıt yoksa 0 satır silinir; sonuç yine "kaydedilmemiş" olduğu için hata sayılmaz.
export async function unsaveJob(userId: string, jobId: number): Promise<void> {
  const { error } = await getSupabase().from("saved_jobs").delete().eq("user_id", userId).eq("job_id", jobId);
  if (error) throw error;
}
