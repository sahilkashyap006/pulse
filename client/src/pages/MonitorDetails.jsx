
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
} from "lucide-react";

import api from "../api/axios";

export default function MonitorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [monitor, setMonitor] = useState(null);
  const [stats, setStats] = useState(null);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDetails = useCallback(async () => {
    try {
      setError("");

      const [monitorsRes, statsRes, checksRes] = await Promise.all([
        api.get("/monitors"),
        api.get(`/monitors/${id}/stats`),
        api.get(`/monitors/${id}/checks`),
      ]);

      const found = monitorsRes.data.monitors.find(
        (item) => item._id === id
      );

      if (!found) {
        throw new Error("Monitor not found");
      }

      setMonitor(found);
      setStats(statsRes.data.stats);
      setChecks(checksRes.data.checks || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load monitor details"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-slate-500">
        Loading monitor details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-8">
        <button
          onClick={() => navigate("/")}
          className="text-brand-600 mb-5"
        >
          <ArrowLeft className="inline mr-2" size={18} />
          Dashboard
        </button>

        <p className="text-red-600">{error}</p>

        <button
          onClick={loadDetails}
          className="mt-4 text-brand-600"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* Back button */}
        <button
          onClick={() => navigate("/")}
          className="mb-8 flex items-center gap-2 text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </button>

        {/* Monitor heading */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-navy">
              {monitor.name}
            </h1>

            <a
              href={monitor.url}
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 mt-2 inline-flex items-center gap-2 hover:underline"
            >
              <Globe size={15} />
              {monitor.url}
            </a>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              monitor.status === "active"
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {monitor.status}
          </span>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <Metric
            title="Uptime"
            value={`${stats?.uptimePercentage ?? 0}%`}
            icon={<Activity />}
          />

          <Metric
            title="Average response"
            value={`${stats?.averageResponseTimeMs ?? 0} ms`}
            icon={<Clock />}
          />

          <Metric
            title="Total checks"
            value={stats?.totalChecks ?? 0}
            icon={<CheckCircle2 />}
          />
        </div>

        {/* Check history */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">

          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <div>
              <h2 className="font-bold text-lg text-navy">
                Recent check history
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                Latest monitoring results
              </p>
            </div>

            <button
              onClick={loadDetails}
              className="text-brand-600 flex items-center gap-2 text-sm hover:text-brand-700"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {checks.length === 0 ? (
            <p className="text-slate-500 py-5">
              No checks recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">

                <thead className="text-slate-400 border-b border-slate-200">
                  <tr>
                    <th className="py-3">Result</th>
                    <th className="py-3">Status code</th>
                    <th className="py-3">Response time</th>
                    <th className="py-3">Time</th>
                  </tr>
                </thead>

                <tbody>
                  {checks.map((check) => (
                    <tr
                      key={check._id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="py-4">
                        <span
                          className={`flex items-center gap-2 font-medium ${
                            check.ok
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {check.ok ? (
                            <CheckCircle2 size={16} />
                          ) : (
                            <XCircle size={16} />
                          )}

                          {check.ok ? "Success" : "Failed"}
                        </span>
                      </td>

                      <td className="py-4">
                        {check.statusCode ?? "—"}
                      </td>

                      <td className="py-4">
                        {check.responseTimeMs != null
                          ? `${check.responseTimeMs} ms`
                          : "—"}
                      </td>

                      <td className="py-4 text-slate-500 whitespace-nowrap">
                        {check.ts
                          ? new Date(check.ts).toLocaleString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>

        {/* Monitor configuration */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">

          <h2 className="font-bold text-lg text-navy mb-5">
            Monitor configuration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">

            <Config
              label="HTTP Method"
              value={monitor.method}
              icon={<Zap size={17} />}
            />

            <Config
              label="Expected Status"
              value={monitor.expectedStatus}
              icon={<CheckCircle2 size={17} />}
            />

            <Config
              label="Check Interval"
              value={`${monitor.intervalSec} seconds`}
              icon={<Clock size={17} />}
            />

            <Config
              label="Created"
              value={
                monitor.createdAt
                  ? new Date(monitor.createdAt).toLocaleDateString()
                  : "—"
              }
              icon={<CalendarDays size={17} />}
            />

          </div>
        </div>

      </div>
    </div>
  );
}

function Metric({ title, value, icon }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
      <div className="flex justify-between items-center text-slate-400 mb-4">
        <span className="text-sm">{title}</span>
        {icon}
      </div>

      <p className="text-3xl font-bold text-navy">
        {value}
      </p>
    </div>
  );
}

function Config({ label, value, icon }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-slate-400 mb-2">
        {icon}
        <span className="text-sm">{label}</span>
      </div>

      <p className="font-semibold text-navy">
        {value ?? "—"}
      </p>
    </div>
  );
}
