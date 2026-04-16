import { useState } from "react";
import { Star, MapPin, Phone, Mail, Briefcase } from "lucide-react";
import { useContractors } from "@/api/hooks/useContractors";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Contractor, ContractorStatus } from "@/types";
import { formatCurrency, formatDate, formatPhoneNumber } from "@/lib/formatters";

const STATUS_COLORS: Record<ContractorStatus, string> = {
  Available: "success",
  "On Site": "warning",
  Unavailable: "secondary",
};

export function ContractorsPage() {
  const { data: contractors = [], isLoading } = useContractors();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ContractorStatus | "All">("All");
  const [selected, setSelected] = useState<Contractor | null>(null);

  const filtered = contractors.filter((c) => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.skills.some((s) => s.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === "All" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contractors</h1>
        <p className="text-muted-foreground">{contractors.length} registered contractors</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <Input
          placeholder="Search name or skill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <div className="flex gap-2">
          {(["All", "Available", "On Site", "Unavailable"] as const).map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </Button>
          ))}
        </div>
        <span className="text-sm text-muted-foreground ml-auto">{filtered.length} shown</span>
      </div>

      {/* Cards */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((c) => (
            <Card
              key={c.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelected(c)}
            >
              <CardContent className="pt-5 pb-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarFallback className="bg-slate-700 text-white text-sm">
                      {c.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{c.name}</p>
                    <Badge variant={STATUS_COLORS[c.status] as any} className="text-xs mt-0.5">
                      {c.status}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {c.skills.slice(0, 3).map((skill) => (
                    <span key={skill} className="text-xs px-2 py-0.5 bg-muted rounded-full">{skill}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-amber-500 fill-amber-500" /> {c.rating}
                  </span>
                  <span>{formatCurrency(c.hourlyRate)}/hr</span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3 w-3" /> {c.totalJobs} jobs
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contractor Profile</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14">
                  <AvatarFallback className="bg-slate-700 text-white text-lg">
                    {selected.name.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-lg font-bold">{selected.name}</p>
                  <Badge variant={STATUS_COLORS[selected.status] as any}>{selected.status}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />{selected.email}</div>
                <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{formatPhoneNumber(selected.phone)}</div>
                <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" />{selected.location}</div>
                <div><span className="font-semibold">{formatCurrency(selected.hourlyRate)}/hr</span></div>
                <div><p className="text-muted-foreground">Joined</p>{formatDate(selected.joinedDate)}</div>
                <div><p className="text-muted-foreground">Total Jobs</p>{selected.totalJobs}</div>
              </div>
              <div>
                <p className="font-medium mb-2">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.skills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
                </div>
              </div>
              <div>
                <p className="font-medium mb-2">Certifications</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.certifications.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
