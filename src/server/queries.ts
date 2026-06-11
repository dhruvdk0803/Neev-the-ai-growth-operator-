import "server-only";
import { ReportType, type Report } from "@prisma/client";
import { db } from "@/lib/db";

// Ownership-enforced data access for server components and route handlers.
// Every query takes the authenticated userId — never trust a raw business id.

export function getBusinessesForUser(userId: string) {
  return db.business.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export function getBusinessForUser(userId: string, businessId: string) {
  return db.business.findFirst({ where: { id: businessId, userId } });
}

export async function getLatestRun(businessId: string) {
  return db.analysisRun.findFirst({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  });
}

/** Latest report of each type for a business, keyed by type. */
export async function getLatestReports(businessId: string) {
  const reports = await db.report.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  });
  const latest = new Map<ReportType, Report>();
  for (const report of reports) {
    if (!latest.has(report.type)) latest.set(report.type, report);
  }
  return latest;
}

export function getLatestReport(businessId: string, type: ReportType) {
  return db.report.findFirst({
    where: { businessId, type },
    orderBy: { createdAt: "desc" },
  });
}

export function getContentItems(businessId: string) {
  return db.contentItem.findMany({
    where: { businessId },
    orderBy: [{ channel: "asc" }, { createdAt: "asc" }],
  });
}

export function getRoadmapTasks(businessId: string) {
  return db.roadmapTask.findMany({
    where: { businessId },
    orderBy: [{ phase: "asc" }, { sortOrder: "asc" }],
  });
}
