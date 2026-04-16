import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockContractors } from "@/api/mock/contractors";
import { sleep } from "@/lib/utils";
import type { Contractor } from "@/types";

const QUERY_KEY = ["contractors"] as const;

function dbToContractor(row: any, skills: any[] = []): Contractor {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    status: row.status,
    skills: skills.filter((s) => !s.is_certification).map((s) => s.skill),
    certifications: skills.filter((s) => s.is_certification).map((s) => s.skill),
    hourlyRate: Number(row.hourly_rate),
    location: row.location ?? "",
    joinedDate: row.joined_date ?? "",
    totalJobs: row.total_jobs,
    rating: Number(row.rating),
    avatar: row.avatar_url ?? undefined,
  };
}

export function useContractors() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<Contractor[]> => {
      if (USE_MOCK) { await sleep(250); return mockContractors; }
      const { data, error } = await supabase
        .from("contractors")
        .select("*, contractor_skills(*)")
        .order("name");
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => dbToContractor(row, row.contractor_skills));
    },
  });
}

export function useContractor(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(150); return mockContractors.find((c) => c.id === id); }
      const { data, error } = await supabase
        .from("contractors")
        .select("*, contractor_skills(*)")
        .eq("id", id)
        .single();
      if (error) return undefined;
      return dbToContractor(data, data.contractor_skills);
    },
    enabled: !!id,
  });
}

export function useUpdateContractor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updated: Partial<Contractor> & { id: string }) => {
      if (USE_MOCK) { await sleep(400); return updated; }
      const { error } = await supabase.from("contractors").update({
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        status: updated.status,
        hourly_rate: updated.hourlyRate,
        location: updated.location,
      }).eq("id", updated.id);
      if (error) throw new Error(error.message);
      return updated;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
