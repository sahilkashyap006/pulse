
import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Activity,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Globe,
  CalendarDays,
  Zap,
  AlertTriangle,
  ExternalLink,
  Server,
  ShieldCheck,
} from "lucide-react";

import api from "../api/axios";

export default function MonitorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [monitor, setMonitor] = useState(null);
  const [stats, setStats] = useState(null);
  const [checks, setChecks] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDetails = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [monitorsRes, statsRes, checksRes, incidentsRes] =
        await Promise.all([
          api.get("/monitors"),
          api.get(`/monitors/${id}/stats`),
          api.get(`/monitors/${id}/checks`),
          api.get(`/monitors/${id}/incidents`),
        ]);

      const found = (monitorsRes.data.monitors || []).find(
        (item) => item._id === id
      );

      if (!found) {
        throw new Error("Monitor not found");
      }

      setMonitor(found);
      setStats(statsRes.data.stats);
      setChecks(checksRes.data.checks || []);
      setIncidents(incidentsRes.data.incidents || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load monitor details"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const latestCheck = checks[0];

  const healthStatus = !latestCheck
    ? "pending"
    : latestCheck.ok
      ? "up"
      : "down";

  const activeIncidents = incidents.filter(
    (incident) => !incident.resolvedAt
  ).length;

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatDuration = (start, end) => {
    if (!start) return "—";

    const seconds = Math.max(
      0,
      Math.floor(
        (new Date(end || Date.now()) - new Date(start)) / 1000
      )
    );

    if (seconds < 60) return `${seconds}s`;

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ${minutes % 60}m`;

    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  };

  if (loading) {
    return (
      <div className="pulse-app min-h-screen grid place-items-center p-6">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 animate-spin text-brand-500" size={30} />
          <p className="text-sm text-slate-400">
            Loading monitor details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !monitor) {
    return (
      <div className="pulse-app min-h-screen p-6 md:p-10">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <button
            onClick={() => navigate("/")}
            className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-brand-500"
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </button>

          <AlertTriangle className="mb-3 text-red-500" size={30} />

          <h2 className="text-xl font-bold text-navy">
            Unable to load monitor
          </h2>

          <p className="mt-2 text-sm text-red-500">
            {error || "Monitor not found"}
          </p>

          <button
            onClick={() => loadDetails()}
            className="mt-6 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pulse-app min-h-screen p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Top navigation */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-brand-500"
          >
            <ArrowLeft size={18} />
            Back to dashboard
          </button>

          <button
            onClick={() => loadDetails(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-brand-400 hover:text-brand-500 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh data"}
          </button>
        </div>

        {/* Monitor heading */}
        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
                <Server size={15} />
                Monitor details
              </div>

              <h1 className="break-words text-2xl font-bold text-navy md:text-3xl">
                {monitor.name}
              </h1>

              <a
                href={monitor.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex max-w-full items-center gap-2 break-all text-sm text-brand-500 hover:underline"
              >
                <Globe size={15} className="shrink-0" />
                {monitor.url}
                <ExternalLink size={13} className="shrink-0" />
              </a>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                  {monitor.method || "GET"}
                </span>

                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                  Every {monitor.intervalSec} seconds
                </span>

                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                  Expected HTTP {monitor.expectedStatus}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <StatusPill
                label={healthStatus === "up" ? "Operational" : healthStatus === "down" ? "Service down" : "Awaiting first check"}
                type={healthStatus}
              />

              <StatusPill
                label={monitor.status === "active" ? "Monitoring active" : "Monitoring paused"}
                type={monitor.status === "active" ? "active" : "paused"}
              />
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
            <InfoItem
              label="Last checked"
              value={formatDate(latestCheck?.ts)}
              icon={<Clock size={17} />}
            />

            <InfoItem
              label="Latest response"
              value={
                latestCheck?.responseTimeMs != null
                  ? `${latestCheck.responseTimeMs} ms`
                  : "—"
              }
              icon={<Zap size={17} />}
            />

            <InfoItem
              label="HTTP status code"
              value={latestCheck?.statusCode ?? "—"}
              icon={<ShieldCheck size={17} />}
            />
          </div>
        </section>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            title="Uptime"
            value={`${stats?.uptimePercentage ?? 0}%`}
            subtitle="Based on recorded checks"
            icon={<Activity size={20} />}
            accent="blue"
          />

          <Metric
            title="Average response"
            value={`${stats?.averageResponseTimeMs ?? 0} ms`}
            subtitle="Average response time"
            icon={<Zap size={20} />}
            accent="purple"
          />

          <Metric
            title="Total checks"
            value={stats?.totalChecks ?? 0}
            subtitle={`${stats?.successfulChecks ?? 0} successful`}
            icon={<CheckCircle2 size={20} />}
            accent="green"
          />

          <Metric
            title="Active incidents"
            value={activeIncidents}
            subtitle={`${incidents.length} incidents recorded`}
            icon={<AlertTriangle size={20} />}
            accent="orange"
          />
        </div>

        {/* Check history */}
        <section className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 md:p-6">
            <div>
              <h2 className="text-lg font-bold text-navy">
                Recent check history
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                The latest {checks.length} monitoring results
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
              Last 50 checks
            </span>
          </div>

          {checks.length === 0 ? (
            <EmptyState
              icon={<Activity size={25} />}
              title="No checks recorded yet"
              description="Check results will appear here after the monitor runs."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Result</th>
                    <th className="px-6 py-4 font-semibold">Status code</th>
                    <th className="px-6 py-4 font-semibold">Response time</th>
                    <th className="px-6 py-4 font-semibold">Checked at</th>
                  </tr>
                </thead>

                <tbody>
                  {checks.map((check) => (
                    <tr
                      key={check._id}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            check.ok
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {check.ok ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <XCircle size={14} />
                          )}
                          {check.ok ? "Success" : "Failed"}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-600">
                        {check.statusCode ?? "—"}
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-600">
                        {check.responseTimeMs != null
                          ? `${check.responseTimeMs} ms`
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-400">
                        {formatDate(check.ts)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Incident history */}
        <section className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 md:p-6">
            <div>
              <h2 className="text-lg font-bold text-navy">
                Incident history
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Downtime events and their resolution
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
              {incidents.length} total
            </span>
          </div>

          {incidents.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck size={25} />}
              title="No incidents recorded"
              description="Great! No downtime incidents have been recorded for this monitor."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {incidents.map((incident) => {
                const resolved = Boolean(incident.resolvedAt);

                return (
                  <div
                    key={incident._id}
                    className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50 md:flex-row md:items-center md:p-6"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 rounded-xl p-2.5 ${
                          resolved
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {resolved ? (
                          <CheckCircle2 size={19} />
                        ) : (
                          <AlertTriangle size={19} />
                        )}
                      </div>

                      <div>
                        <p className="font-semibold text-navy">
                          {incident.reason || "Monitor downtime detected"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Started: {formatDate(incident.startedAt)}
                        </p>

                        {resolved && (
                          <p className="mt-1 text-xs text-slate-400">
                            Resolved: {formatDate(incident.resolvedAt)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 md:justify-end">
                      <span className="text-xs text-slate-400">
                        Duration:{" "}
                        {formatDuration(
                          incident.startedAt,
                          incident.resolvedAt
                        )}
                      </span>

                      <span
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          resolved
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {resolved ? "Resolved" : "Ongoing"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Configuration */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-navy">
              Monitor configuration
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Settings used when checking this service
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Config
              label="HTTP method"
              value={monitor.method}
              icon={<Zap size={17} />}
            />

            <Config
              label="Expected status"
              value={`HTTP ${monitor.expectedStatus ?? 200}`}
              icon={<CheckCircle2 size={17} />}
            />

            <Config
              label="Check interval"
              value={`${monitor.intervalSec} seconds`}
              icon={<Clock size={17} />}
            />

            <Config
              label="Created on"
              value={
                monitor.createdAt
                  ? new Date(monitor.createdAt).toLocaleDateString()
                  : "—"
              }
              icon={<CalendarDays size={17} />}
            />
          </div>
        </section>

        <p className="py-6 text-center text-xs text-slate-400">
          Pulse Monitoring · Monitor details
        </p>
      </div>
    </div>
  );
}

function StatusPill({ label, type }) {
  const styles = {
    up: "bg-emerald-50 text-emerald-600 border-emerald-100",
    down: "bg-red-50 text-red-600 border-red-100",
    pending: "bg-slate-100 text-slate-500 border-slate-200",
    active: "bg-blue-50 text-blue-600 border-blue-100",
    paused: "bg-amber-50 text-amber-600 border-amber-100",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${styles[type]}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          type === "up" || type === "active"
            ? "bg-emerald-500"
            : type === "down"
              ? "bg-red-500"
              : type === "paused"
                ? "bg-amber-500"
                : "bg-slate-400"
        }`}
      />
      {label}
    </span>
  );
}

function Metric({ title, value, subtitle, icon, accent }) {
  const accents = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm font-medium text-slate-400">{title}</p>
        <div className={`rounded-xl p-2.5 ${accents[accent]}`}>
          {icon}
        </div>
      </div>

      <p className="text-2xl font-bold text-navy md:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

function InfoItem({ label, value, icon }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-navy">
          {value}
        </p>
      </div>
    </div>
  );
}

function Config({ label, value, icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="mb-3 flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>

      <p className="break-words text-sm font-bold text-navy">
        {value ?? "—"}
      </p>
    </div>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        {icon}
      </div>

      <p className="font-semibold text-navy">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
    </div>
  );
}
