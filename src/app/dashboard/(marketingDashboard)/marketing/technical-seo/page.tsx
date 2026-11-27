"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertTriangle, CheckCircle2, Plus, ShieldAlert, Trash2, Wrench, X, XCircle } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  OnPageIssue,
  RedirectRule,
  SchemaCoverageItem,
  StructuredDataTest,
  TechnicalSeoBanner,
  TechnicalSeoSummary,
  TOnPageIssueType,
  TSchemaStatus,
  TSchemaType,
  ValidatorResult,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate, formatDateTime } from "@/lib/utils/date";

type TTab = "snapshot" | "issues" | "redirects" | "schema" | "validators";

const ISSUE_TYPES: TOnPageIssueType[] = [
  "brokenLink",
  "brokenImage",
  "orphanPage",
  "redirectChain",
  "duplicateTitle",
  "duplicateMetaDescription",
  "missingAltText",
  "thinContent",
  "badSlug",
  "missingCanonical",
  "conflictingCanonical",
];

const emptyIssueForm = { type: "brokenLink" as TOnPageIssueType, pageUrl: "", targetUrl: "", detail: "" };
const emptyRedirectForm = { fromPath: "", toPath: "", statusCode: 301 as 301 | 302 };
const emptySnapshotForm = {
  cwvMobileStatus: "unknown",
  cwvDesktopStatus: "unknown",
  indexedPages: "",
  excludedPages: "",
  sslExpiryDate: "",
  notes: "",
};

const TechnicalSeoPage = () => {
  const [tab, setTab] = useState<TTab>("snapshot");
  const [banner, setBanner] = useState<TechnicalSeoBanner | null>(null);
  const [summary, setSummary] = useState<TechnicalSeoSummary | null>(null);
  const [issues, setIssues] = useState<OnPageIssue[]>([]);
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [schemaCoverage, setSchemaCoverage] = useState<SchemaCoverageItem[]>([]);
  const [showSnapshotForm, setShowSnapshotForm] = useState(false);
  const [snapshotForm, setSnapshotForm] = useState(emptySnapshotForm);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueForm, setIssueForm] = useState(emptyIssueForm);
  const [showRedirectForm, setShowRedirectForm] = useState(false);
  const [redirectForm, setRedirectForm] = useState(emptyRedirectForm);
  const [sdTests, setSdTests] = useState<StructuredDataTest[]>([]);
  const [robotsResult, setRobotsResult] = useState<ValidatorResult | null>(null);
  const [sitemapResult, setSitemapResult] = useState<ValidatorResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [jsErrorMsg, setJsErrorMsg] = useState("");
  const [sdTestForm, setSdTestForm] = useState({ pageUrl: "", schemaType: "Product" as TSchemaType, passed: true });

  const fetchAll = async () => {
    try {
      const [bannerRes, summaryRes, issuesRes, redirectsRes, schemaRes, sdRes] = await Promise.all([
        marketingApi.get("/technical-seo/banner"),
        marketingApi.get("/technical-seo/summary"),
        marketingApi.get("/technical-seo/issues"),
        marketingApi.get("/technical-seo/redirects"),
        marketingApi.get("/technical-seo/schema-coverage"),
        marketingApi.get("/technical-seo/structured-data-tests"),
      ]);
      setBanner(bannerRes.data.data);
      setSummary(summaryRes.data.data);
      setIssues(issuesRes.data.data);
      setSdTests(sdRes.data.data);
      setRedirects(redirectsRes.data.data);
      setSchemaCoverage(schemaRes.data.data);
    } catch {
      toast.error("Failed to load Technical SEO data");
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const submitSnapshot = async () => {
    try {
      await marketingApi.post("/technical-seo/snapshots", {
        ...snapshotForm,
        indexedPages: snapshotForm.indexedPages ? Number(snapshotForm.indexedPages) : undefined,
        excludedPages: snapshotForm.excludedPages ? Number(snapshotForm.excludedPages) : undefined,
      });
      toast.success("Snapshot logged");
      setShowSnapshotForm(false);
      setSnapshotForm(emptySnapshotForm);
      fetchAll();
    } catch {
      toast.error("Failed to log snapshot");
    }
  };

  const submitIssue = async () => {
    if (!issueForm.pageUrl) {
      toast.error("Page URL is required");
      return;
    }
    try {
      await marketingApi.post("/technical-seo/issues", issueForm);
      toast.success("Issue logged");
      setShowIssueForm(false);
      setIssueForm(emptyIssueForm);
      fetchAll();
    } catch {
      toast.error("Failed to log issue");
    }
  };

  const toggleIssueStatus = async (issue: OnPageIssue) => {
    try {
      await marketingApi.put(`/technical-seo/issues/${issue._id}`, {
        status: issue.status === "open" ? "fixed" : "open",
      });
      fetchAll();
    } catch {
      toast.error("Failed to update issue");
    }
  };

  const deleteIssue = async (id: string) => {
    try {
      await marketingApi.delete(`/technical-seo/issues/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete issue");
    }
  };

  const submitRedirect = async () => {
    if (!redirectForm.fromPath || !redirectForm.toPath) {
      toast.error("Both paths are required");
      return;
    }
    try {
      await marketingApi.post("/technical-seo/redirects", redirectForm);
      toast.success("Redirect rule created");
      setShowRedirectForm(false);
      setRedirectForm(emptyRedirectForm);
      fetchAll();
    } catch {
      toast.error("Failed to create redirect");
    }
  };

  const toggleRedirect = async (rule: RedirectRule) => {
    try {
      await marketingApi.put(`/technical-seo/redirects/${rule._id}`, { isActive: !rule.isActive });
      fetchAll();
    } catch {
      toast.error("Failed to update redirect");
    }
  };

  const deleteRedirect = async (id: string) => {
    try {
      await marketingApi.delete(`/technical-seo/redirects/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete redirect");
    }
  };

  const updateSchema = async (schemaType: string, status: TSchemaStatus) => {
    try {
      await marketingApi.put(`/technical-seo/schema-coverage/${schemaType}`, { status });
      fetchAll();
    } catch {
      toast.error("Failed to update schema coverage");
    }
  };

  const runValidators = async () => {
    setValidating(true);
    try {
      const [robotsRes, sitemapRes] = await Promise.all([
        marketingApi.get("/technical-seo/validate/robots"),
        marketingApi.get("/technical-seo/validate/sitemap"),
      ]);
      setRobotsResult(robotsRes.data.data);
      setSitemapResult(sitemapRes.data.data);
    } catch {
      toast.error("Validation failed");
    } finally {
      setValidating(false);
    }
  };

  const submitJsError = async () => {
    if (!jsErrorMsg.trim()) return;
    try {
      await marketingApi.post("/technical-seo/js-errors", { message: jsErrorMsg });
      setJsErrorMsg("");
      toast.success("JS error logged");
      fetchAll();
    } catch {
      toast.error("Failed to log JS error");
    }
  };

  const submitSdTest = async () => {
    if (!sdTestForm.pageUrl) {
      toast.error("Page URL is required");
      return;
    }
    try {
      await marketingApi.post("/technical-seo/structured-data-tests", sdTestForm);
      setSdTestForm({ pageUrl: "", schemaType: "Product", passed: true });
      fetchAll();
    } catch {
      toast.error("Failed to log test");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Technical SEO Health</h1>
        <p className="text-sm text-gray-500">Core Web Vitals, indexing, on-page hygiene, and schema coverage.</p>
      </div>

      {banner && !banner.allDone && banner.total > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert className="text-red-500 shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-sm font-semibold text-red-700">
              {banner.doneCount}/{banner.total} Phase 0 critical fixes done
            </p>
            <p className="text-xs text-red-600">
              CWV/indexing/on-page data may be unreliable until all Phase 0 (JS-rendering) tasks are Done.
            </p>
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={<Wrench />}
            title="CWV Status"
            value={summary.latest ? `${summary.latest.cwvMobileStatus} / ${summary.latest.cwvDesktopStatus}` : "—"}
          />
          <StatCard icon={<AlertTriangle />} title="Open Issues" value={summary.openIssues} color="text-amber-600" />
          <StatCard icon={<Wrench />} title="Active Redirects" value={summary.activeRedirects} />
          <StatCard
            icon={<Wrench />}
            title="Schema Coverage"
            value={`${summary.schemaCoveragePercent}%`}
            color="text-green-600"
          />
        </div>
      )}

      <div className="flex gap-1 border-b border-gray-200">
        {(["snapshot", "issues", "redirects", "schema", "validators"] as TTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize border-b-2 -mb-px ${
              tab === t ? "border-[#F6550C] text-[#F6550C]" : "border-transparent text-gray-500"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "snapshot" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Latest Snapshot</h2>
            <button
              onClick={() => setShowSnapshotForm(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
            >
              <Plus size={15} />
              Log Snapshot
            </button>
          </div>
          {summary?.latest ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-xs text-gray-400">CWV Mobile</p>
                <p className="font-medium capitalize">{summary.latest.cwvMobileStatus}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">CWV Desktop</p>
                <p className="font-medium capitalize">{summary.latest.cwvDesktopStatus}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Indexed Pages</p>
                <p className="font-medium">{summary.latest.indexedPages ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Excluded Pages</p>
                <p className="font-medium">{summary.latest.excludedPages ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">SSL Expiry</p>
                <p className="font-medium">
                  {summary.latest.sslExpiryDate ? formatDate(summary.latest.sslExpiryDate) : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Checked</p>
                <p className="font-medium">{formatDateTime(summary.latest.checkedAt)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No snapshot logged yet.</p>
          )}
        </div>
      )}

      {tab === "issues" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">On-Page & Internal Link Issues</h2>
            <button
              onClick={() => setShowIssueForm(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
            >
              <Plus size={15} />
              Log Issue
            </button>
          </div>
          {issues.length === 0 ? (
            <p className="text-sm text-gray-400">No issues logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-2">Type</th>
                    <th className="py-2 pr-2">Page URL</th>
                    <th className="py-2 pr-2">Detail</th>
                    <th className="py-2 pr-2">Status</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr key={issue._id} className="border-b border-gray-50">
                      <td className="py-2 pr-2">{issue.type}</td>
                      <td className="py-2 pr-2 max-w-[200px] truncate">{issue.pageUrl}</td>
                      <td className="py-2 pr-2 max-w-[200px] truncate text-gray-500">{issue.detail ?? "—"}</td>
                      <td className="py-2 pr-2">
                        <button
                          onClick={() => toggleIssueStatus(issue)}
                          className={`text-xs font-semibold px-2 py-1 rounded-full border ${
                            issue.status === "open"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-green-50 text-green-700 border-green-200"
                          }`}
                        >
                          {issue.status}
                        </button>
                      </td>
                      <td className="py-2">
                        <button onClick={() => deleteIssue(issue._id)} className="text-gray-400 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "redirects" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Redirect Manager</h2>
            <button
              onClick={() => setShowRedirectForm(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
            >
              <Plus size={15} />
              Add Redirect
            </button>
          </div>
          {redirects.length === 0 ? (
            <p className="text-sm text-gray-400">No redirect rules yet.</p>
          ) : (
            <div className="space-y-2">
              {redirects.map((r) => (
                <div key={r._id} className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2 text-sm">
                  <span>
                    {r.fromPath} → {r.toPath} <span className="text-gray-400">({r.statusCode})</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleRedirect(r)}
                      className={`text-xs font-semibold px-2 py-1 rounded-full border ${
                        r.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-500 border-gray-200"
                      }`}
                    >
                      {r.isActive ? "Active" : "Inactive"}
                    </button>
                    <button onClick={() => deleteRedirect(r._id)} className="text-gray-400 hover:text-red-600">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "schema" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
          <h2 className="font-semibold text-gray-800">Schema Markup Coverage Checklist</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {schemaCoverage.map((s) => (
              <div key={s._id} className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2 text-sm">
                <span className="font-medium">{s.schemaType}</span>
                <select
                  value={s.status}
                  onChange={(e) => updateSchema(s.schemaType, e.target.value as TSchemaStatus)}
                  className="border border-gray-200 rounded-md px-2 py-1 text-xs"
                >
                  <option value="missing">Missing</option>
                  <option value="partial">Partial</option>
                  <option value="implemented">Implemented</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "validators" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-800">Robots.txt &amp; Sitemap Validator</h2>
              <button
                onClick={runValidators}
                disabled={validating}
                className="px-3 py-1.5 rounded-lg bg-[#F6550C] text-white text-sm disabled:opacity-50"
              >
                {validating ? "Checking..." : "Run Validators"}
              </button>
            </div>
            {robotsResult && (
              <div className="flex items-start gap-2 text-sm border-b border-gray-50 pb-2 mb-2">
                {robotsResult.passed ? (
                  <CheckCircle2 size={16} className="text-green-600 mt-0.5 shrink-0" />
                ) : (
                  <XCircle size={16} className="text-red-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="font-medium text-gray-700">{robotsResult.url}</p>
                  {robotsResult.issues.map((issue, i) => (
                    <p key={i} className="text-xs text-red-600">
                      {issue}
                    </p>
                  ))}
                </div>
              </div>
            )}
            {sitemapResult && (
              <div className="flex items-start gap-2 text-sm">
                {sitemapResult.passed ? (
                  <CheckCircle2 size={16} className="text-green-600 mt-0.5 shrink-0" />
                ) : (
                  <XCircle size={16} className="text-red-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="font-medium text-gray-700">{sitemapResult.url}</p>
                  {sitemapResult.issues.map((issue, i) => (
                    <p key={i} className="text-xs text-red-600">
                      {issue}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">JavaScript Error Log (manual)</h2>
            <div className="flex gap-2 mb-3">
              <input
                value={jsErrorMsg}
                onChange={(e) => setJsErrorMsg(e.target.value)}
                placeholder="Console error found during audit..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <button onClick={submitJsError} className="px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm">
                Log
              </button>
            </div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {(summary?.latest?.jsErrors ?? []).length === 0 ? (
                <p className="text-xs text-gray-400">No JS errors logged yet.</p>
              ) : (
                summary!.latest!.jsErrors!.map((e, i) => (
                  <p key={i} className="text-xs text-gray-600 border-b border-gray-50 pb-1">
                    {e.message}
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">Structured Data Tester Results (Rich Results Test, manual)</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              <input
                placeholder="Page URL"
                value={sdTestForm.pageUrl}
                onChange={(e) => setSdTestForm({ ...sdTestForm, pageUrl: e.target.value })}
                className="flex-1 min-w-[140px] border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={sdTestForm.schemaType}
                onChange={(e) => setSdTestForm({ ...sdTestForm, schemaType: e.target.value as TSchemaType })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                {(
                  [
                    "Product",
                    "Organization",
                    "Breadcrumb",
                    "FAQ",
                    "LocalBusiness",
                    "Speakable",
                    "QAPage",
                    "Dataset",
                    "Article",
                    "Review",
                    "Website",
                    "ItemList",
                    "HowTo",
                    "Person",
                    "DefinedTerm",
                  ] as TSchemaType[]
                ).map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
              <select
                value={sdTestForm.passed ? "pass" : "fail"}
                onChange={(e) => setSdTestForm({ ...sdTestForm, passed: e.target.value === "pass" })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="pass">Passed</option>
                <option value="fail">Failed</option>
              </select>
              <button onClick={submitSdTest} className="px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm">
                Log
              </button>
            </div>
            <div className="space-y-1">
              {sdTests.length === 0 ? (
                <p className="text-xs text-gray-400">No tests logged yet.</p>
              ) : (
                sdTests.slice(0, 10).map((t) => (
                  <div key={t._id} className="flex items-center gap-2 text-xs border-b border-gray-50 pb-1">
                    {t.passed ? (
                      <CheckCircle2 size={13} className="text-green-600 shrink-0" />
                    ) : (
                      <XCircle size={13} className="text-red-600 shrink-0" />
                    )}
                    <span className="truncate flex-1">
                      {t.pageUrl} — {t.schemaType}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showSnapshotForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Log Technical Snapshot</h2>
              <button onClick={() => setShowSnapshotForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <select
              value={snapshotForm.cwvMobileStatus}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, cwvMobileStatus: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="unknown">CWV Mobile: Unknown</option>
              <option value="pass">CWV Mobile: Pass</option>
              <option value="fail">CWV Mobile: Fail</option>
            </select>
            <select
              value={snapshotForm.cwvDesktopStatus}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, cwvDesktopStatus: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="unknown">CWV Desktop: Unknown</option>
              <option value="pass">CWV Desktop: Pass</option>
              <option value="fail">CWV Desktop: Fail</option>
            </select>
            <input
              type="number"
              placeholder="Indexed pages"
              value={snapshotForm.indexedPages}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, indexedPages: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Excluded pages"
              value={snapshotForm.excludedPages}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, excludedPages: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="date"
              placeholder="SSL expiry"
              value={snapshotForm.sslExpiryDate}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, sslExpiryDate: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Notes"
              value={snapshotForm.notes}
              onChange={(e) => setSnapshotForm({ ...snapshotForm, notes: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowSnapshotForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitSnapshot} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showIssueForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Log Issue</h2>
              <button onClick={() => setShowIssueForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <select
              value={issueForm.type}
              onChange={(e) => setIssueForm({ ...issueForm, type: e.target.value as TOnPageIssueType })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              placeholder="Page URL *"
              value={issueForm.pageUrl}
              onChange={(e) => setIssueForm({ ...issueForm, pageUrl: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Target URL (optional)"
              value={issueForm.targetUrl}
              onChange={(e) => setIssueForm({ ...issueForm, targetUrl: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Detail"
              value={issueForm.detail}
              onChange={(e) => setIssueForm({ ...issueForm, detail: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowIssueForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitIssue} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showRedirectForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Add Redirect Rule</h2>
              <button onClick={() => setShowRedirectForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="From path (e.g. /old-page)"
              value={redirectForm.fromPath}
              onChange={(e) => setRedirectForm({ ...redirectForm, fromPath: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="To path (e.g. /new-page)"
              value={redirectForm.toPath}
              onChange={(e) => setRedirectForm({ ...redirectForm, toPath: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={redirectForm.statusCode}
              onChange={(e) => setRedirectForm({ ...redirectForm, statusCode: Number(e.target.value) as 301 | 302 })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value={301}>301 Permanent</option>
              <option value={302}>302 Temporary</option>
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowRedirectForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitRedirect} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <TechnicalSeoPage />
    </WithAuth>
  );
}
