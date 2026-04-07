import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { parseDateRange } from "@/lib/dateRange";
import { ReportService } from "@/server/services/ReportService";

export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  async export(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      await connectToDatabase();

      const { searchParams } = new URL(req.url);
      const format = (searchParams.get("format") ?? "csv").toLowerCase();
      const includeAllUsers = searchParams.get("includeAllUsers") === "true";
      const { from, to } = parseDateRange(
        searchParams.get("dateFrom"),
        searchParams.get("dateTo")
      );

      const posts = await this.reportService.getPostsForReport({
        ownerUsername: session.username,
        role: session.role,
        includeAllUsers,
        dateFrom: from,
        dateTo: to
      });

      const dateStamp = new Date().toISOString().slice(0, 10);
      const baseName = `sentiment-report-${dateStamp}.${format === "pdf" ? "pdf" : "csv"}`;

      if (format === "pdf") {
        const bytes = await this.reportService.buildPdfReport(posts);
        return new NextResponse(Buffer.from(bytes), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${baseName}"`
          }
        });
      }

      const csv = this.reportService.buildCsvReport(posts);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${baseName}"`
        }
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to export report." },
        { status: 400 }
      );
    }
  }
}
