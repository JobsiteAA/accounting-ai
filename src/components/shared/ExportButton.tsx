import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Column {
  header: string;
  accessor: string;
}

interface ExportButtonProps {
  data: Record<string, any>[];
  columns: Column[];
  filename?: string;
  formats?: ("xlsx" | "pdf" | "csv")[];
}

export function ExportButton({ data, columns, filename = "export", formats = ["xlsx", "pdf", "csv"] }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);

  async function exportXLSX() {
    setLoading(true);
    try {
      const rows = data.map((row) =>
        columns.reduce((acc, col) => ({ ...acc, [col.header]: row[col.accessor] ?? "" }), {})
      );
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
      XLSX.writeFile(wb, `${filename}.xlsx`);
      toast.success("Excel file exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setLoading(false);
    }
  }

  async function exportPDF() {
    setLoading(true);
    try {
      const doc = new jsPDF();
      doc.setFontSize(14);
      doc.text(filename, 14, 16);
      autoTable(doc, {
        head: [columns.map((c) => c.header)],
        body: data.map((row) => columns.map((c) => String(row[c.accessor] ?? ""))),
        startY: 24,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [245, 158, 11] },
      });
      doc.save(`${filename}.pdf`);
      toast.success("PDF exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setLoading(false);
    }
  }

  async function exportCSV() {
    setLoading(true);
    try {
      const header = columns.map((c) => c.header).join(",");
      const rows = data.map((row) => columns.map((c) => `"${String(row[c.accessor] ?? "").replace(/"/g, '""')}"`).join(","));
      const csv = [header, ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setLoading(false);
    }
  }

  const handlers = { xlsx: exportXLSX, pdf: exportPDF, csv: exportCSV };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {formats.map((fmt) => (
          <DropdownMenuItem key={fmt} onClick={handlers[fmt]} className="cursor-pointer">
            {fmt.toUpperCase()}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
