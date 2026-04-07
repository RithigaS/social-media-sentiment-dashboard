import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { parseDateRange } from "@/lib/dateRange";
import { AdminService } from "@/server/services/AdminService";

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  async analytics(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }
      if (session.role !== "admin") {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }

      await connectToDatabase();
      const { searchParams } = new URL(req.url);
      const { from, to } = parseDateRange(
        searchParams.get("dateFrom"),
        searchParams.get("dateTo")
      );
      const data = await this.adminService.getAnalytics({ dateFrom: from, dateTo: to });
      return NextResponse.json(data);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to load admin analytics." },
        { status: 500 }
      );
    }
  }
}
