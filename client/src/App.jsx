
import { useEffect, useState, useCallback } from "react";
import {
  Activity, LayoutDashboard, Globe, AlertTriangle,
  Settings, Plus, Search, Bell, ArrowUpRight,
  CheckCircle2, Clock, MoreHorizontal, Zap, LogOut,
  Pause, Play, Trash2, X, RefreshCw
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

import api from "./api/axios";
import { useAuth } from "./context/AuthContext";

function getSslDisplay(ssl) {
  if (!ssl) {
    return {
      label: "Pending",
      color: "bg-slate-100 text-slate-600",
    };
  }

  const styles = {
    valid: {
      label: "Valid",
      color: "bg-emerald-50 text-emerald-700",
    },
    expiring: {
      label: "Expiring",
      color: "bg-amber-50 text-amber-700",
    },
    expired: {
      label: "Expired",
      color: "bg-red-50 text-red-700",
    },
    invalid: {
      label: "Invalid",
      color: "bg-red-50 text-red-700",
    },
    error: {
      label: "Check failed",
      color: "bg-amber-50 text-amber-700",
    },
    not_applicable: {
      label: "HTTP",
      color: "bg-slate-100 text-slate-600",
    },
  };

  return styles[ssl.status] || {
    label: "Pending",
    color: "bg-slate-100 text-slate-600",
  };
}

export default function App() {
  const { user, logout } = useAuth();

  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState([]);
  const [chartHistory, setChartHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    url: "",
    method: "GET",
    expectedStatus: 200,
    intervalSec: 60,
  });

  const fetchDashboard = useCallback(async () => {
    try {
      setError("");
      const [response, historyResponse] = await Promise.all([
        api.get("/monitors"),
        api.get("/monitors/history/uptime?hours=24"),
      ]);
      const monitorList = response.data.monitors || [];
      setChartHistory(historyResponse.data.history || []);

      setMonitors(monitorList);

      const results = await Promise.all(
        monitorList.map(async (monitor) => {
          try {
            const [statResponse, incidentResponse] = await Promise.all([
              api.get(`/monitors/${monitor._id}/stats`),
              api.get(`/monitors/${monitor._id}/incidents`),
            ]);

            return {
              id: monitor._id,
              stats: statResponse.data.stats,
              incidents: incidentResponse.data.incidents || [],
            };
          } catch {
            return {
              id: monitor._id,
              stats: null,
              incidents: [],
            };
          }
        })
      );

      setStats(results);
      setIncidents(results.flatMap((item) => item.incidents));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const addMonitor = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setError("");

    try {
      await api.post("/monitors", {
        ...form,
        expectedStatus: Number(form.expectedStatus),
        intervalSec: Number(form.intervalSec),
      });

      setShowModal(false);
      setForm({
        name: "",
        url: "",
        method: "GET",
        expectedStatus: 200,
        intervalSec: 60,
      });

      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.errors?.[0] ||
        "Could not create monitor"
      );
    } finally {
      setFormLoading(false);
    }
  };

  const updateStatus = async (monitor) => {
    try {
      const status = monitor.status === "active" ? "paused" : "active";

      await api.patch(`/monitors/${monitor._id}/status`, { status });
      await fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Status update failed");
    }
  };

  const deleteMonitor = async (monitorId) => {
    if (!window.confirm("Are you sure you want to delete this monitor?")) {
      return;
    }

    try {
      await api.delete(`/monitors/${monitorId}`);
      await fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed");
    }
  };

  const filteredMonitors = monitors.filter((monitor) =>
    `${monitor.name} ${monitor.url}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalChecks = stats.reduce(
    (sum, item) => sum + (item.stats?.totalChecks || 0), 0
  );

  const successfulChecks = stats.reduce(
    (sum, item) => sum + (item.stats?.successfulChecks || 0), 0
  );

  const avgUptime = totalChecks
    ? ((successfulChecks / totalChecks) * 100).toFixed(2)
    : "0.00";

  const responseSamples = stats.reduce(
    (sum, item) => sum + (item.stats?.responseTimeSampleCount || 0), 0
  );
  const avgResponse = responseSamples
    ? Math.round(stats.reduce(
        (sum, item) => sum + (
          (item.stats?.averageResponseTimeMs || 0) *
          (item.stats?.responseTimeSampleCount || 0)
        ), 0
      ) / responseSamples)
    : 0;

  const activeIncidents = incidents.filter(
    (incident) => !incident.resolvedAt
  ).length;

  const chartData = chartHistory.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    uptime: point.uptime,
    checks: point.totalChecks,
  }));
  const hasChartHistory = chartHistory.some((point) => point.totalChecks > 0);

  const operational = monitors.filter(
    (monitor) => monitor.status === "active"
  ).length;

  return (
    <div className="min-h-screen bg-[#F5F9FE] text-navy">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-7 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="rounded-xl bg-brand-500 p-2.5 text-white">
            <Activity size={23} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Pulse</h1>
            <p className="text-xs text-slate-400">Uptime Monitoring</p>
          </div>
        </div>

        <p className="mb-3 mt-12 px-3 text-xs font-bold uppercase tracking-widest text-slate-400">
          Workspace
        </p>

        <nav className="space-y-2">
          <a href="#" className="flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-3 font-semibold text-brand-600">
            <LayoutDashboard size={19} /> Overview
          </a>
          <a href="#monitors" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-slate-50">
            <Globe size={19} /> Monitors
          </a>
          <a href="#incidents" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-slate-50">
            <AlertTriangle size={19} /> Incidents
          </a>
        </nav>

        <p className="mb-3 mt-10 px-3 text-xs font-bold uppercase tracking-widest text-slate-400">
          Account
        </p>

        <button
          onClick={logout}
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={19} /> Logout
        </button>

        <div className="mt-auto rounded-2xl bg-brand-50 p-4">
          <div className="flex items-center gap-2 font-bold text-brand-700">
            <Zap size={17} /> Pulse Monitoring
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Keeping your services reliable.
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="min-h-screen lg:ml-64">

        {/* Header */}
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs text-slate-400">Workspace / Overview</p>
            <h2 className="mt-1 font-bold">Dashboard</h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboard}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
              title="Refresh dashboard"
            >
              <RefreshCw size={19} />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">
              {(user?.email || "S")[0].toUpperCase()}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">

          {/* Welcome */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Welcome back! 👋
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Here's what's happening with your services.
              </p>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-600"
            >
              <Plus size={18} /> Add Monitor
            </button>
          </section>

          {error && (
            <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
              <button onClick={() => setError("")}><X size={17} /></button>
            </div>
          )}

          {/* Status banner */}
          <section className={`flex items-center gap-4 rounded-2xl border p-5 ${
            activeIncidents > 0
              ? "border-red-200 bg-red-50"
              : "border-emerald-200 bg-emerald-50"
          }`}>
            {activeIncidents > 0
              ? <AlertTriangle className="text-red-600" size={25} />
              : <CheckCircle2 className="text-emerald-600" size={25} />
            }
            <div>
              <h3 className="font-bold">
                {activeIncidents > 0
                  ? `${activeIncidents} active incidents detected`
                  : "No active incidents"}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {activeIncidents > 0
                  ? "Check your affected services below."
                  : "Your monitoring workspace is running."}
              </p>
            </div>
          </section>

          {/* Statistics */}
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { title: "Total Monitors", value: monitors.length, icon: Globe },
              { title: "Active Monitors", value: operational, icon: Activity },
              { title: "Average Uptime", value: `${avgUptime}%`, icon: CheckCircle2 },
              { title: "Avg. Response", value: `${avgResponse} ms`, icon: Clock },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">{item.title}</p>
                  <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                    <item.icon size={19} />
                  </div>
                </div>
                <h2 className="mt-4 text-3xl font-bold">{item.value}</h2>
                <p className="mt-2 text-xs text-slate-400">Based on stored monitor data</p>
              </div>
            ))}
          </section>

          {/* Uptime chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="font-bold">Uptime Overview</h3>
            <p className="mt-1 text-sm text-slate-400">
              Average historical uptime across stored checks
            </p>

            <div className="mt-7 h-64">
              {hasChartHistory ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="uptimeGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1686D9" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#1686D9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9EFF5" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: "#94A3B8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#94A3B8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="uptime" connectNulls={false} stroke="#1686D9" strokeWidth={3} fill="url(#uptimeGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No check history available in the last 24 hours yet.
                </div>
              )}
            </div>
          </section>

          {/* Monitors */}
          <section id="monitors" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h3 className="font-bold">Your Monitors</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Your actual monitored endpoints
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                <Search size={16} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search monitors..."
                  className="w-36 text-sm outline-none"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-slate-400">Loading monitors...</div>
            ) : filteredMonitors.length === 0 ? (
              <div className="p-10 text-center">
                <Globe size={35} className="mx-auto text-brand-300" />
                <p className="mt-3 font-semibold">No monitors found</p>
                <p className="mt-1 text-sm text-slate-400">
                  Add your first website or API to start monitoring.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-6 py-4">Monitor</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Uptime</th>
                      <th className="px-6 py-4">Response</th>
                      <th className="px-6 py-4">SSL Certificate</th>
                      <th className="px-6 py-4">Actions</th>                     
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredMonitors.map((monitor) => {
                      const monitorStats = stats.find(
                        (item) => item.id === monitor._id
                      )?.stats;

                      return (
                        <tr key={monitor._id} className="hover:bg-slate-50">
                         <td className="px-6 py-5">
  <button
    onClick={() => {
      window.location.href = `/monitor/${monitor._id}`;
    }}
    className="text-left font-semibold text-brand-600 hover:underline"
  >
    {monitor.name}
  </button>

  <p className="mt-1 text-xs text-slate-400">
    {monitor.url}
  </p>
</td>

                          <td className="px-6 py-5">
                            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              monitor.status === "active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}>
                              {monitor.status === "active" ? "Active" : "Paused"}
                            </span>
                          </td>

                          <td className="px-6 py-5 font-semibold">
                            {monitorStats
                              ? `${monitorStats.uptimePercentage}%`
                              : "No data"}
                          </td>

                          <td className="px-6 py-5 text-slate-500">
                            {monitorStats
                              ? `${monitorStats.averageResponseTimeMs} ms`
                              : "—"}
                          </td>
                          
<td className="px-6 py-5">
  {(() => {
    const ssl = monitor.ssl;
    const display = getSslDisplay(ssl);

    return (
      <div className="min-w-[145px]">
        <span
          title={ssl?.error || display.label}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${display.color}`}
        >
          {display.label}
        </span>

        {ssl?.daysRemaining !== null &&
          ssl?.daysRemaining !== undefined &&
          ssl.status !== "error" &&
          ssl.status !== "not_applicable" && (
            <p className="mt-2 text-xs text-slate-500">
              {ssl.daysRemaining <= 0
                ? "Certificate expired"
                : `${ssl.daysRemaining} days remaining`}
            </p>
          )}

        {ssl?.expiresAt && (
          <p className="mt-1 text-xs text-slate-400">
            Expires: {new Date(ssl.expiresAt).toLocaleDateString()}
          </p>
        )}

        {ssl?.issuer && (
          <p
            className="mt-1 max-w-[180px] truncate text-xs text-slate-400"
            title={ssl.issuer}
          >
            {ssl.issuer}
          </p>
        )}
      </div>
    );
  })()}
</td>

                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => updateStatus(monitor)}
                                title={monitor.status === "active" ? "Pause" : "Resume"}
                                className="text-brand-600 hover:text-brand-800"
                              >
                                {monitor.status === "active"
                                  ? <Pause size={18} />
                                  : <Play size={18} />
                                }
                              </button>

                              <button
                                onClick={() => deleteMonitor(monitor._id)}
                                title="Delete monitor"
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Incidents */}
          <section id="incidents" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold">Recent Incidents</h3>
                <p className="mt-1 text-sm text-slate-400">Incident history from your monitors</p>
              </div>
              <AlertTriangle className="text-brand-500" size={21} />
            </div>

            {incidents.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">No incidents recorded yet.</p>
            ) : (
              <div className="mt-5 space-y-3">
                {incidents.slice(0, 5).map((incident) => (
                  <div key={incident._id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                    <div>
                      <p className="text-sm font-semibold">{incident.reason}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {new Date(incident.startedAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      incident.resolvedAt
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}>
                      {incident.resolvedAt ? "Resolved" : "Open"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="pb-4 text-center text-xs text-slate-400">
            Pulse Monitoring · Built for reliability.
          </footer>
        </div>
      </main>

      {/* Add Monitor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Add New Monitor</h2>
                <p className="mt-1 text-sm text-slate-400">Configure a website or API endpoint.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={addMonitor} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">Monitor Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="My Website"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Website URL</label>
                <input
                  required
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">Method</label>
                  <select
                    value={form.method}
                    onChange={(e) => setForm({ ...form, method: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                  >
                    <option>GET</option>
                    <option>HEAD</option>
                    <option>POST</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Expected Status</label>
                  <input
                    type="number"
                    required
                    value={form.expectedStatus}
                    onChange={(e) => setForm({ ...form, expectedStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Check Interval</label>
                <select
                  value={form.intervalSec}
                  onChange={(e) => setForm({ ...form, intervalSec: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                >
                  <option value={60}>Every 1 minute</option>
                  <option value={300}>Every 5 minutes</option>
                  <option value={600}>Every 10 minutes</option>
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {formLoading ? "Creating..." : "Create Monitor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
