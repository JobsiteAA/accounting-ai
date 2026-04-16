import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockJobs } from "@/api/mock/jobs";
import { sleep } from "@/lib/utils";
import type { Job } from "@/types";

const QUERY_KEY = ["jobs"] as const;

// ─── Fetch helpers ────────────────────────────────────────────────────────────
async function fetchJobsFromSupabase(): Promise<Job[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(dbJobToJob);
}

async function fetchJobFromSupabase(id: string): Promise<Job | undefined> {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", id)
    .single();
  if (error) return undefined;
  return dbJobToJob(data);
}

// ─── Shape mapper ─────────────────────────────────────────────────────────────
function dbJobToJob(row: any): Job {
  return {
    id: row.id,
    title: row.title,
    client: row.client,
    location: row.location,
    status: row.status,
    startDate: row.start_date ?? "",
    endDate: row.end_date ?? "",
    budget: Number(row.budget),
    spent: Number(row.spent),
    contractorIds: [],
    description: row.description ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── Hooks ────────────────────────────────────────────────────────────────────
export function useJobs() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      if (USE_MOCK) { await sleep(300); return mockJobs; }
      return fetchJobsFromSupabase();
    },
  });
}

export function useJob(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(200); return mockJobs.find((j) => j.id === id); }
      return fetchJobFromSupabase(id);
    },
    enabled: !!id,
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (job: Omit<Job, "id" | "createdAt" | "updatedAt" | "contractorIds">) => {
      if (USE_MOCK) {
        await sleep(500);
        return { ...job, id: `job_${Date.now()}`, contractorIds: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      }
      const { data, error } = await supabase.from("jobs").insert({
        title: job.title,
        client: job.client,
        location: job.location,
        status: job.status,
        start_date: job.startDate || null,
        end_date: job.endDate || null,
        budget: job.budget,
        spent: job.spent,
        description: job.description,
      }).select().single();
      if (error) throw new Error(error.message);
      return dbJobToJob(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updated: Partial<Job> & { id: string }) => {
      if (USE_MOCK) { await sleep(400); return updated; }
      const { error } = await supabase.from("jobs").update({
        title: updated.title,
        client: updated.client,
        location: updated.location,
        status: updated.status,
        start_date: updated.startDate,
        end_date: updated.endDate,
        budget: updated.budget,
        spent: updated.spent,
        description: updated.description,
      }).eq("id", updated.id);
      if (error) throw new Error(error.message);
      return updated;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_MOCK) { await sleep(300); return id; }
      const { error } = await supabase.from("jobs").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
