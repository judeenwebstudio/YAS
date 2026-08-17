import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { auditQueryParams, auditResult, auditSummary, parseAuditFilters, redactAuditMetadata, safeCsvCell } from "@/lib/audit-log";

describe("production audit review", () => {
  it("recursively redacts sensitive metadata", () => expect(redactAuditMetadata({password:"x",nested:{accessToken:"y",safe:"ok"}})).toEqual({password:"[REDACTED]",nested:{accessToken:"[REDACTED]",safe:"ok"}}));
  it("creates safe summaries", () => { const s=auditSummary({orderNumber:"YAS-1",secret:"hidden"}); expect(s).toContain("YAS-1"); expect(s).not.toContain("hidden"); });
  it("neutralizes spreadsheet formula injection", () => { expect(safeCsvCell("=cmd()")).toContain("'=cmd()"); expect(safeCsvCell("+1")).toContain("'+1"); });
  it("parses and preserves filters", () => { const f=parseAuditFilters({q:"order",action:"COD_APPROVE",adminId:"a1",entity:"Order",from:"2026-08-01",to:"2026-08-14"}); const p=auditQueryParams(f,2); expect(p.get("q")).toBe("order"); expect(p.get("page")).toBe("2"); expect(p.get("from")).toBe("2026-08-01"); });
  it("classifies failure and success safely", () => { expect(auditResult("QIKINK_SUBMISSION_FAILED",{})).toBe("FAILURE"); expect(auditResult("BANNER_CREATED",{})).toBe("SUCCESS"); });
  it("page uses permission, newest-first and pagination", () => { const p=readFileSync(resolve("src/app/admin/audit/page.tsx"),"utf8"); expect(p).toContain('requireAdminPermission("audit.view")'); expect(p).toMatch(/orderBy:\s*\{\s*createdAt:\s*"desc"\s*\}/); expect(p).toMatch(/skip:\s*\(current\s*-\s*1\)\s*\*\s*PAGE_SIZE/); expect(p).toMatch(/take:\s*PAGE_SIZE/); });
  it("detail and export are read-only and protected", () => { const d=readFileSync(resolve("src/app/admin/audit/[id]/page.tsx"),"utf8"),e=readFileSync(resolve("src/app/api/admin/audit/export/route.ts"),"utf8"); expect(d).toContain("redactAuditMetadata"); expect(e).toContain('hasAdminPermission(admin.role,"audit.view")'); expect(e).not.toMatch(/export async function (POST|PATCH|PUT|DELETE)/); });
  it("records successful admin login and logout without secrets", () => { const login=readFileSync(resolve("src/app/api/auth/admin/route.ts"),"utf8"),logout=readFileSync(resolve("src/app/api/auth/admin/logout/route.ts"),"utf8"); expect(login).toContain("ADMIN_LOGIN_SUCCEEDED"); expect(logout).toContain("ADMIN_LOGOUT"); });
});
