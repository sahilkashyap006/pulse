
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Globe,
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Zap,
  LogOut,
  Pause,
  Play,
  Trash2,
  X,
  RefreshCw,
  Pencil,
  Sun,
  Moon,
  ExternalLink,
  ShieldCheck,
  Settings,
  ArrowUpRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import RealtimeMonitorSync from "./components/RealtimeMonitorSync";
import TelegramSettings from "./components/TelegramSettings";
import api from "./api/axios";
import { useAuth } from "./context/AuthContext";
import "./App.css";

function getSslDisplay(ssl) {
  if (!ssl) return { label: "Pending", type: "pending" };

  const styles = {
    valid: { label: "Valid", type: "success" },
    expiring: { label: "Expiring", type: "warning" },
    expired: { label: "Expired", type: "danger" },
    invalid: { label: "Invalid", type: "danger" },
    error: { label: "Check failed", type: "warning" },
    not_applicable: { label: "HTTP", type: "neutral" },
  };

  return styles[ssl.status] || { label: "Pending", type: "pending" };
}

function StatusBadge({ status }) {
  const normalized = (status || "pending").toLowerCase();

  const labels = {
    up: "Operational",
    down: "Down",
    paused: "Paused",
    pending: "Pending",
    success: "Operational",
    resolved: "Resolved",
    open: "Open",
  };

  return (
    <span className={`pulse-badge pulse-badge-${normalized}`}>
      <span className="pulse-status-dot" />
      {labels[normalized] || status}
    </span>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <article className="pulse-card pulse-stat-card">
      <div className="pulse-stat-top">
        <span className="pulse-stat-label">{title}</span>
        <span className={`pulse-stat-icon ${accent || ""}`}>
          <Icon size={19} />
        </span>
      </div>
      <div className="pulse-stat-value">{value}</div>
      <p className="pulse-stat-subtitle">{subtitle}</p>
    </article>
  );
}

export default function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

const handleNavigation = (section) => {
  if (section === "status") {
    navigate("/status-pages");
    return;
  }

  if (section === "overview") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  document.getElementById(section)?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
};
  const [theme, setTheme] = useState(
    () => localStorage.getItem("pulse-theme") || "dark"
  );

  const [monitors, setMonitors] = useState([]);
  const [liveHealth, setLiveHealth] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState([]);
  const [chartHistory, setChartHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingMonitorId, setEditingMonitorId] = useState(null);
  const [search, setSearch] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    url: "",
    method: "GET",
    expectedStatus: 200,
    intervalSec: 60,
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("pulse-theme", theme);
  }, [theme]);

  const fetchDashboard = useCallback(async () => {
    try {
      setError("");

      const [response, historyResponse] = await Promise.all([
        api.get("/monitors"),
        api.get("/monitors/history/uptime?hours=24"),
      ]);

      const monitorList = response.data.monitors || [];

      setMonitors(monitorList);
      setChartHistory(historyResponse.data.history || []);

      const results = await Promise.all(
        monitorList.map(async (monitor) => {
          try {
            const [statResponse, incidentResponse, checkResponse] =
              await Promise.all([
                api.get(`/monitors/${monitor._id}/stats`),
                api.get(`/monitors/${monitor._id}/incidents`),
                api.get(`/monitors/${monitor._id}/checks`),
              ]);

            return {
              id: monitor._id,
              stats: statResponse.data.stats,
              incidents: incidentResponse.data.incidents || [],
              latestCheck: checkResponse.data.checks?.[0],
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

      setLiveHealth((previous) => {
        const updated = { ...previous };

        results.forEach((item) => {
          if (item.latestCheck) {
            updated[item.id] = {
              status: item.latestCheck.ok ? "up" : "down",
              statusCode: item.latestCheck.statusCode,
              responseTimeMs: item.latestCheck.responseTimeMs,
              lastCheckedAt: item.latestCheck.ts,
            };
          }
        });

        return updated;
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRealtimeUpdate = useCallback(
    (data) => {
      setLiveHealth((previous) => ({
        ...previous,
        [data.monitorId]: data,
      }));

      fetchDashboard();
    },
    [fetchDashboard]
  );

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const resetForm = () => {
    setForm({
      name: "",
      url: "",
      method: "GET",
      expectedStatus: 200,
      intervalSec: 60,
    });
  };

  const openCreateModal = () => {
    setEditingMonitorId(null);
    resetForm();
    setError("");
    setShowModal(true);
  };

  const openEditModal = (monitor) => {
    setEditingMonitorId(monitor._id);
    setForm({
      name: monitor.name || "",
      url: monitor.url || "",
      method: monitor.method || "GET",
      expectedStatus: monitor.expectedStatus ?? 200,
      intervalSec: monitor.intervalSec ?? 60,
    });
    setError("");
    setShowModal(true);
  };

  const closeMonitorModal = () => {
    setShowModal(false);
    setEditingMonitorId(null);
    resetForm();
  };

  const saveMonitor = async (event) => {
    event.preventDefault();
    setFormLoading(true);
    setError("");

    const payload = {
      ...form,
      expectedStatus: Number(form.expectedStatus),
      intervalSec: Number(form.intervalSec),
    };

    try {
      if (editingMonitorId) {
        await api.put(`/monitors/${editingMonitorId}`, payload);
      } else {
        await api.post("/monitors", payload);
      }

      closeMonitorModal();
      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0] ||
          "Unable to save monitor"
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
    `${monitor.name} ${monitor.url}`.toLowerCase().includes(search.toLowerCase())
  );

  const totalChecks = stats.reduce(
    (sum, item) => sum + (item.stats?.totalChecks || 0),
    0
  );

  const successfulChecks = stats.reduce(
    (sum, item) => sum + (item.stats?.successfulChecks || 0),
    0
  );

  const avgUptime = totalChecks
    ? ((successfulChecks / totalChecks) * 100).toFixed(2)
    : "0.00";

  const responseSamples = stats.reduce(
    (sum, item) => sum + (item.stats?.responseTimeSampleCount || 0),
    0
  );

  const avgResponse = responseSamples
    ? Math.round(
        stats.reduce(
          (sum, item) =>
            sum +
            (item.stats?.averageResponseTimeMs || 0) *
              (item.stats?.responseTimeSampleCount || 0),
          0
        ) / responseSamples
      )
    : 0;

  const activeIncidents = incidents.filter(
    (incident) => !incident.resolvedAt
  ).length;

  const operational = monitors.filter(
    (monitor) => monitor.status === "active"
  ).length;

  const chartData = chartHistory.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    uptime: point.uptime,
  }));

  const hasChartHistory = chartHistory.some(
    (point) => point.totalChecks > 0
  );

  const navItems = [
    { label: "Overview", icon: LayoutDashboard, href: "/", active: true },
    { label: "Monitors", icon: Globe, href: "/#monitors" },
    { label: "Incidents", icon: AlertTriangle, href: "/#incidents" },
    { label: "Status Pages", icon: ExternalLink, href: "/status-pages" },
  ];

  return (
    <div className="pulse-app">
      <RealtimeMonitorSync onUpdate={handleRealtimeUpdate} />

      <aside className="pulse-sidebar">
        <Link to="/" className="pulse-brand">
          <span className="pulse-brand-icon">
            <Activity size={23} />
          </span>
          <span>
            <strong>Pulse</strong>
            <small>Uptime Monitoring</small>
          </span>
        </Link>

        <div className="pulse-workspace">
          <span className="pulse-workspace-dot" />
          Personal workspace
        </div>

        <p className="pulse-nav-heading">WORKSPACE</p>
<nav className="pulse-nav">
  {navItems.map((item) => {
    const Icon = item.icon;

    return (
      <button
        key={item.label}
        type="button"
        title={item.label}
        aria-label={item.label}
        onClick={() =>
          handleNavigation(
            item.label === "Overview"
              ? "overview"
              : item.label === "Monitors"
                ? "monitors"
                : item.label === "Incidents"
                  ? "incidents"
                  : "status"
          )
        }
        className={`pulse-nav-tile ${item.active ? "active" : ""}`}
      >
        <Icon size={21} />

        {item.label === "Incidents" && activeIncidents > 0 && (
          <span className="pulse-nav-count">{activeIncidents}</span>
        )}
      </button>
    );
  })}
</nav>

        <p className="pulse-nav-heading pulse-account-heading">ACCOUNT</p>

        <button
          onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
          className="pulse-nav-item pulse-nav-button"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === "dark" ? "Light appearance" : "Dark appearance"}</span>
        </button>

        <Link to="/status-pages" className="pulse-nav-item">
          <Settings size={18} />
          <span>Manage status pages</span>
        </Link>

        <button
          onClick={logout}
          className="pulse-nav-item pulse-nav-button pulse-logout"
        >
          <LogOut size={18} />
          <span>Log out</span>
        </button>

        <div className="pulse-sidebar-bottom">
          <div className="pulse-sidebar-promo">
            <div className="pulse-promo-icon">
              <Zap size={17} />
            </div>
            <strong>Stay ahead of downtime.</strong>
            <p>Pulse keeps an eye on your services around the clock.</p>
          </div>

          <div className="pulse-user">
            <div className="pulse-avatar">
              {(user?.email || "U")[0].toUpperCase()}
            </div>
            <div className="pulse-user-info">
              <strong>{user?.email || "Your account"}</strong>
              <small>Workspace owner</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="pulse-main">
        <header className="pulse-header">
          <div>
            <div className="pulse-breadcrumb">Workspace / Overview</div>
            <h1>Dashboard</h1>
          </div>

          <div className="pulse-header-actions">
            <span className="pulse-live-indicator">
              <span className="pulse-status-dot online" />
              Live monitoring
            </span>

            <button
              className="pulse-icon-button"
              onClick={fetchDashboard}
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
            >
              <RefreshCw size={18} />
            </button>

            <button
              className="pulse-icon-button"
              onClick={() =>
                setTheme((current) => current === "dark" ? "light" : "dark")
              }
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="pulse-avatar pulse-header-avatar">
              {(user?.email || "U")[0].toUpperCase()}
            </div>
          </div>
        </header>

        <div className="pulse-content">
          <section className="pulse-welcome">
            <div>
              <div className="pulse-eyebrow">YOUR INFRASTRUCTURE AT A GLANCE</div>
              <h2>Welcome back 👋</h2>
              <p>Here's what's happening with your services today.</p>
            </div>

            <button className="pulse-primary-button" onClick={openCreateModal}>
              <Plus size={18} />
              Add monitor
            </button>
          </section>

          {error && (
            <div className="pulse-alert pulse-alert-danger">
              <AlertTriangle size={18} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={17} />
              </button>
            </div>
          )}

          <section
            className={`pulse-health-banner ${
              activeIncidents > 0 ? "has-incident" : ""
            }`}
          >
            <div className="pulse-health-icon">
              {activeIncidents > 0 ? (
                <AlertTriangle size={22} />
              ) : (
                <CheckCircle2 size={22} />
              )}
            </div>
            <div className="pulse-health-copy">
              <strong>
                {activeIncidents > 0
                  ? `${activeIncidents} active incident${activeIncidents > 1 ? "s" : ""} detected`
                  : "All monitored systems are stable"}
              </strong>
              <p>
                {activeIncidents > 0
                  ? "Some services need your attention."
                  : "No active incidents have been reported by your monitors."}
              </p>
            </div>
            <span className="pulse-health-label">
              {activeIncidents > 0 ? "ACTION NEEDED" : "SYSTEM HEALTHY"}
            </span>
          </section>

          <section className="pulse-stats-grid">
            <StatCard
              title="Total monitors"
              value={monitors.length}
              subtitle="Configured endpoints"
              icon={Globe}
              accent="blue"
            />
            <StatCard
              title="Active monitors"
              value={operational}
              subtitle="Currently enabled"
              icon={Activity}
              accent="green"
            />
            <StatCard
              title="Average uptime"
              value={`${avgUptime}%`}
              subtitle="Based on recorded checks"
              icon={CheckCircle2}
              accent="purple"
            />
            <StatCard
              title="Avg. response time"
              value={`${avgResponse} ms`}
              subtitle="Across available samples"
              icon={Clock}
              accent="orange"
            />
          </section>

          <section className="pulse-card pulse-chart-card">
            <div className="pulse-section-heading">
              <div>
                <h3>Uptime overview</h3>
                <p>Historical uptime across your monitored services · 24 hours</p>
              </div>
              <span className="pulse-chart-tag">LAST 24 HOURS</span>
            </div>

            <div className="pulse-chart">
              {hasChartHistory ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="pulseUptimeGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#648cff" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#648cff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="var(--border)"
                      strokeDasharray="4 5"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        color: "var(--text)",
                      }}
                      formatter={(value) => [`${value}%`, "Uptime"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="uptime"
                      stroke="#648cff"
                      strokeWidth={2.5}
                      fill="url(#pulseUptimeGradient)"
                      connectNulls={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="pulse-empty-chart">
                  <Activity size={28} />
                  <strong>No uptime history yet</strong>
                  <span>Historical data will appear as your monitors run checks.</span>
                </div>
              )}
            </div>
          </section>

          <section id="monitors" className="pulse-card pulse-monitors-card">
            <div className="pulse-section-heading pulse-monitor-heading">
              <div>
                <h3>Your monitors</h3>
                <p>Manage and monitor your website and API endpoints.</p>
              </div>

              <label className="pulse-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search monitors..."
                />
              </label>
            </div>

            {loading ? (
              <div className="pulse-empty-state">
                <RefreshCw size={24} className="pulse-loading-icon" />
                <p>Loading your monitors...</p>
              </div>
            ) : filteredMonitors.length === 0 ? (
              <div className="pulse-empty-state">
                <Globe size={30} />
                <strong>
                  {search ? "No matching monitors" : "No monitors yet"}
                </strong>
                <p>
                  {search
                    ? "Try searching with a different name or URL."
                    : "Add your first website or API to start monitoring."}
                </p>
                {!search && (
                  <button className="pulse-primary-button" onClick={openCreateModal}>
                    <Plus size={17} /> Add your first monitor
                  </button>
                )}
              </div>
            ) : (
              <div className="pulse-table-wrap">
                <table className="pulse-table">
                  <thead>
                    <tr>
                      <th>Monitor</th>
                      <th>Status</th>
                      <th>Uptime</th>
                      <th>Response</th>
                      <th>SSL</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMonitors.map((monitor) => {
                      const monitorStats = stats.find(
                        (item) => item.id === monitor._id
                      )?.stats;

                      const health = liveHealth[monitor._id];
                      const status =
                        monitor.status === "paused"
                          ? "paused"
                          : health?.status || "pending";

                      const ssl = monitor.ssl;
                      const sslDisplay = getSslDisplay(ssl);

                      return (
                        <tr key={monitor._id}>
                          <td>
                            <Link
                              to={`/monitor/${monitor._id}`}
                              className="pulse-monitor-name"
                            >
                              {monitor.name}
                              <ArrowUpRight size={14} />
                            </Link>
                            <span className="pulse-monitor-url">{monitor.url}</span>
                          </td>

                          <td>
                            <StatusBadge status={status} />
                            {health?.lastCheckedAt && (
                              <span className="pulse-last-check">
                                Checked {new Date(health.lastCheckedAt).toLocaleTimeString()}
                              </span>
                            )}
                          </td>

                          <td className="pulse-table-strong">
                            {monitorStats
                              ? `${monitorStats.uptimePercentage}%`
                              : "—"}
                          </td>

                          <td>
                            {monitorStats
                              ? `${monitorStats.averageResponseTimeMs} ms`
                              : "—"}
                          </td>

                          <td>
                            <span className={`pulse-badge pulse-badge-${sslDisplay.type}`}>
                              {sslDisplay.label}
                            </span>
                            {ssl?.daysRemaining != null &&
                              ssl.status !== "error" &&
                              ssl.status !== "not_applicable" && (
                                <span className="pulse-last-check">
                                  {ssl.daysRemaining <= 0
                                    ? "Certificate expired"
                                    : `${ssl.daysRemaining} days remaining`}
                                </span>
                              )}
                          </td>

                          <td>
                            <div className="pulse-row-actions">
                              <button
                                className="pulse-action-button"
                                onClick={() => updateStatus(monitor)}
                                title={monitor.status === "active" ? "Pause" : "Resume"}
                              >
                                {monitor.status === "active" ? (
                                  <Pause size={16} />
                                ) : (
                                  <Play size={16} />
                                )}
                              </button>
                              <button
                                className="pulse-action-button"
                                onClick={() => openEditModal(monitor)}
                                title="Edit monitor"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                className="pulse-action-button danger"
                                onClick={() => deleteMonitor(monitor._id)}
                                title="Delete monitor"
                              >
                                <Trash2 size={16} />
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

          <section id="incidents" className="pulse-card pulse-incidents-card">
            <div className="pulse-section-heading">
              <div>
                <h3>Recent incidents</h3>
                <p>Latest events reported by your monitors.</p>
              </div>
              <AlertTriangle size={20} className="pulse-heading-icon" />
            </div>

            {incidents.length === 0 ? (
              <div className="pulse-incidents-empty">
                <CheckCircle2 size={22} />
                <span>No incidents recorded yet. That's good news!</span>
              </div>
            ) : (
              <div className="pulse-incident-list">
                {incidents.slice(0, 5).map((incident) => (
                  <div className="pulse-incident-row" key={incident._id}>
                    <div className="pulse-incident-icon">
                      <AlertTriangle size={17} />
                    </div>
                    <div className="pulse-incident-info">
                      <strong>{incident.reason}</strong>
                      <span>
                        {new Date(incident.startedAt).toLocaleString()}
                      </span>
                    </div>
                    <StatusBadge
                      status={incident.resolvedAt ? "resolved" : "open"}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <TelegramSettings />

          <footer className="pulse-footer">
            <span>Pulse Monitoring</span>
            <span>Built for reliability.</span>
          </footer>
        </div>
      </main>

      {showModal && (
        <div className="pulse-modal-backdrop" onMouseDown={closeMonitorModal}>
          <div
            className="pulse-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="pulse-modal-heading">
              <div>
                <span className="pulse-eyebrow">MONITOR CONFIGURATION</span>
                <h2>{editingMonitorId ? "Edit monitor" : "Add new monitor"}</h2>
                <p>Configure the endpoint you want Pulse to monitor.</p>
              </div>
              <button
                className="pulse-icon-button"
                onClick={closeMonitorModal}
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveMonitor} className="pulse-form">
              <label>
                Monitor name
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="My production API"
                />
              </label>

              <label>
                Website or API URL
                <input
                  required
                  type="url"
                  value={form.url}
                  onChange={(event) =>
                    setForm({ ...form, url: event.target.value })
                  }
                  placeholder="https://example.com"
                />
              </label>

              <div className="pulse-form-grid">
                <label>
                  HTTP method
                  <select
                    value={form.method}
                    onChange={(event) =>
                      setForm({ ...form, method: event.target.value })
                    }
                  >
                    <option>GET</option>
                    <option>HEAD</option>
                    <option>POST</option>
                  </select>
                </label>

                <label>
                  Expected status
                  <input
                    type="number"
                    required
                    value={form.expectedStatus}
                    onChange={(event) =>
                      setForm({ ...form, expectedStatus: event.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                Check interval
                <select
                  value={form.intervalSec}
                  onChange={(event) =>
                    setForm({ ...form, intervalSec: event.target.value })
                  }
                >
                  <option value={60}>Every 1 minute</option>
                  <option value={300}>Every 5 minutes</option>
                  <option value={600}>Every 10 minutes</option>
                </select>
              </label>

              <div className="pulse-modal-actions">
                <button
                  type="button"
                  className="pulse-secondary-button"
                  onClick={closeMonitorModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pulse-primary-button"
                  disabled={formLoading}
                >
                  {formLoading
                    ? "Saving..."
                    : editingMonitorId
                      ? "Save changes"
                      : "Create monitor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
