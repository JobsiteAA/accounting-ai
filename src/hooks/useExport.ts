import { useCallback } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";

export function useExport() {
  const toXLSX = useCallback((data: Record<string, any>[], filename: string) => {
    try {
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Data");
      XLSX.writeFile(wb, `${filename}.xlsx`);
      toast.success("Excel exported successfully");
    } catch {
      toast.error("Excel export failed");
    }
  }, []);

  const toPDF = useCallback((
    headers: string[],
    rows: (string | number)[][],
    title: string,
    filename: string
  ) => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(title, 14, 18);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 26);
      autoTable(doc, {
        head: [headers],
        body: rows.map((r) => r.map(String)),
        startY: 32,
        styles: { fontSize: 8.5 },
        headStyles: { fillColor: [245, 158, 11], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });
      doc.save(`${filename}.pdf`);
      toast.success("PDF exported successfully");
    } catch {
      toast.error("PDF export failed");
    }
  }, []);

  const toCSV = useCallback((data: Record<string, any>[], filename: string) => {
    try {
      const headers = Object.keys(data[0] ?? {});
      const rows = data.map((row) => headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(","));
      const csv = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("CSV export failed");
    }
  }, []);

  return { toXLSX, toPDF, toCSV };
}
