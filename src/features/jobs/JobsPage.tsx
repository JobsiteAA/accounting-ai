import { useState } from "react";
import { Plus, Eye } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useJobs } from "@/api/hooks/useJobs";
import type { Job, JobStatus } from "@/types";
import { formatCurrency, formatDate } from "@/lib/formatters";

const STATUS_VARIANTS: Record<JobStatus, "success" | "info" | "warning" | "secondary" | "destructive"> = {
  Active: "success",
  Completed: "info",
  Invoiced: "warning",
  Draft: "secondary",
};

const PIPELINE: JobStatus[] = ["Draft", "Active", "Completed", "Invoiced"];

export function JobsPage() {
  const { data: jobs = [], isLoading } = useJobs();
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const columns: ColumnDef<Job, any>[] = [
    {
      accessorKey: "title",
      header: "Job",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{row.original.title}</p>
          <p className="text-xs text-muted-foreground">{row.original.id}</p>
        </div>
      ),
    },
    { accessorKey: "client", header: "Client" },
    { accessorKey: "location", header: "Location" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <Badge variant={STATUS_VARIANTS[getValue() as JobStatus]}>{getValue()}</Badge>,
    },
    {
      accessorKey: "budget",
      header: "Budget",
      cell: ({ getValue }) => <span className="font-medium">{formatCurrency(getValue())}</span>,
    },
    {
      id: "progress",
      header: "Progress",
      cell: ({ row }) => {
        const pct = Math.min(100, Math.round((row.original.spent / row.original.budget) * 100));
        return (
          <div className="w-24 space-y-1">
            <Progress value={pct} className="h-1.5" />
            <p className="text-xs text-muted-foreground">{pct}%</p>
          </div>
        );
      },
    },
    {
      accessorKey: "startDate",
      header: "Start",
      cell: ({ getValue }) => formatDate(getValue()),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedJob(row.original)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  // Status pipeline summary counts
  const counts = PIPELINE.reduce((acc, s) => {
    acc[s] = jobs.filter((j) => j.status === s).length;
    return acc;
  }, {} as Record<JobStatus, number>);

  const exportCols = [
    { header: "ID", accessor: "id" },
    { header: "Title", accessor: "title" },
    { header: "Client", accessor: "client" },
    { header: "Status", accessor: "status" },
    { header: "Budget", accessor: "budget" },
    { header: "Location", accessor: "location" },
    { header: "Start Date", accessor: "startDate" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Job Management</h1>
          <p className="text-muted-foreground">Track and manage all active job sites</p>
        </div>
        <div className="flex gap-2">
          <ExportButton data={jobs} columns={exportCols} filename="jobs-export" />
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" /> New Job
          </Button>
        </div>
      </div>

      {/* Pipeline */}
      <div className="grid grid-cols-4 gap-4">
        {PIPELINE.map((status) => (
          <Card key={status}>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">{status}</p>
              <p className="text-2xl font-bold mt-1">{counts[status]}</p>
              <Badge variant={STATUS_VARIANTS[status]} className="mt-2">{status}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Jobs ({jobs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <DataTable data={jobs} columns={columns} filterPlaceholder="Search jobs..." />
          )}
        </CardContent>
      </Card>

      {/* Job Detail Dialog */}
      <Dialog open={!!selectedJob} onOpenChange={() => setSelectedJob(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedJob?.title}</DialogTitle>
            <DialogDescription>{selectedJob?.client} · {selectedJob?.location}</DialogDescription>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-muted-foreground">Status</p><Badge variant={STATUS_VARIANTS[selectedJob.status]}>{selectedJob.status}</Badge></div>
                <div><p className="text-muted-foreground">Budget</p><p className="font-semibold">{formatCurrency(selectedJob.budget)}</p></div>
                <div><p className="text-muted-foreground">Spent</p><p className="font-semibold">{formatCurrency(selectedJob.spent)}</p></div>
                <div><p className="text-muted-foreground">Remaining</p><p className="font-semibold text-green-600">{formatCurrency(selectedJob.budget - selectedJob.spent)}</p></div>
                <div><p className="text-muted-foreground">Start Date</p><p>{formatDate(selectedJob.startDate)}</p></div>
                <div><p className="text-muted-foreground">End Date</p><p>{formatDate(selectedJob.endDate)}</p></div>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Progress</p>
                <Progress value={Math.min(100, Math.round((selectedJob.spent / selectedJob.budget) * 100))} />
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Description</p>
                <p>{selectedJob.description}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
