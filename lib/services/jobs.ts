import { getSupabase } from "@/lib/supabase/client";
import type { JobRow } from "@/types/database";
import type { Job, NewJob } from "@/types";

function toJob(row: JobRow): Job {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    pay: row.pay,
    // numeric sütunlar bazı sürümlerde metin olarak gelebilir.
    rating: Number(row.rating),
    reviews: row.reviews,
    category: row.category,
    workType: row.work_type,
    distanceKm: Number(row.distance_km),
    hours: row.hours,
    date: row.date_label,
    difficulty: row.difficulty,
    description: row.description,
  };
}

// RLS: oturum açmış herkes okur.
export async function listJobs(): Promise<Job[]> {
  const { data, error } = await getSupabase().from("jobs").select("*").order("created_at", { ascending: false }).order("id", { ascending: false });
  if (error) throw error;
  return data.map(toJob);
}

// RLS: yalnızca yönetici. Yetkisiz istekte 42501 hatası döner.
export async function createJob(job: NewJob): Promise<Job> {
  const { data, error } = await getSupabase()
    .from("jobs")
    .insert({
      title: job.title,
      company: job.company,
      location: job.location,
      pay: job.pay,
      rating: job.rating,
      reviews: job.reviews,
      category: job.category,
      work_type: job.workType,
      distance_km: job.distanceKm,
      hours: job.hours,
      date_label: job.date,
      difficulty: job.difficulty,
      description: job.description,
    })
    .select("*")
    .single();
  if (error) throw error;
  return toJob(data);
}

// RLS yetkisiz silmeyi hata vermeden 0 satıra indirger; bu yüzden etkilenen satır kontrol edilir.
export async function deleteJob(id: number): Promise<void> {
  const { data, error } = await getSupabase().from("jobs").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("İlan silinemedi (bulunamadı veya yetki yok).");
}
