
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  ArrowLeft,
} from "lucide-react";

import api from "../api/axios";

export default function PublicStatusPage() {
  const { slug } = useParams();

  const [statusPage, setStatusPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchStatusPage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          `/status-pages/public/${slug}`
        );

        if (!cancelled) {
          setStatusPage(
            response.data.statusPage ||
            response.data
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Unable to load this status page."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStatusPage();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <Activity
            size={35}
            className="mx-auto animate-pulse text-blue-600"
          />
          <p className="mt-4 text-slate-500">
            Loading system status...
          </p>
        </div>
      </div>
    );
  }

  if (error || !statusPage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-sm">
          <AlertTriangle
            className="mx-auto text-red-500"
            size={40}
          />

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Status Page Not Found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {error || "This status page does not exist or is not public."}
          </p>
        </div>
      </div>
    );
  }

  const services = statusPage.services || [];
  const incidents = statusPage.incidents || [];

  const serviceIsDown = services.some(
    (service) => service.status === "down"
  );

  const serviceIsUnknown =
    services.length === 0 ||
    services.some(
      (service) =>
        service.status === "unknown" ||
        service.status === "paused"
    );

  const overallStatus = serviceIsDown
    ? {
        label: "Service Disruption Detected",
        icon: XCircle,
        style: "border-red-200 bg-red-50 text-red-700",
      }
    : serviceIsUnknown
      ? {
          label: "System Status Unknown",
          icon: AlertTriangle,
          style: "border-amber-200 bg-amber-50 text-amber-700",
        }
      : {
          label: "All Systems Operational",
          icon: CheckCircle2,
          style: "border-emerald-200 bg-emerald-50 text-emerald-700",
        };

  const OverallIcon = overallStatus.icon;

  const serviceStyles = {
    operational: "bg-emerald-100 text-emerald-700",
    down: "bg-red-100 text-red-700",
    paused: "bg-slate-100 text-slate-600",
    unknown: "bg-amber-100 text-amber-700",
  };

  const serviceLabels = {
    operational: "Operational",
    down: "Down",
    paused: "Paused",
    unknown: "Unknown",
  };

  return (
    <div className="min-h-screen bg-[#F5F9FE] text-slate-900">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-5">
          <div className="rounded-xl bg-blue-600 p-2.5 text-white">
            <Activity size={23} />
          </div>

          <div>
            <h1 className="text-lg font-extrabold">
              Pulse
            </h1>

            <p className="text-xs text-slate-400">
              Service Status
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-7 px-5 py-10">

        {/* Page Title */}
        <section>
          <p className="text-sm font-medium text-slate-400">
            Public Status Page
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            {statusPage.title}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Current health and availability of our services.
          </p>
        </section>

        {/* Overall Status */}
        <section
          className={`flex items-center gap-4 rounded-2xl border p-6 ${overallStatus.style}`}
        >
          <OverallIcon size={32} />

          <div>
            <h3 className="text-lg font-bold">
              {overallStatus.label}
            </h3>

            <p className="mt-1 text-sm opacity-80">
              Based on the latest reported service health.
            </p>
          </div>
        </section>

        {/* Services */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold">
            Services
          </h3>

          {services.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No services have been added to this status page.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {services.map((service) => {
                const status =
                  serviceLabels[service.status]
                    ? service.status
                    : "unknown";

                return (
                  <div
                    key={service.id || service._id}
                    className="flex flex-wrap items-center justify-between gap-4 py-5"
                  >
                    <div>
                      <h4 className="font-semibold">
                        {service.name}
                      </h4>

                      <p className="mt-1 text-xs text-slate-400">
                        Last checked:{" "}
                        {service.lastCheckedAt
                          ? new Date(
                              service.lastCheckedAt
                            ).toLocaleString()
                          : "Not checked yet"}
                      </p>
                    </div>

                    <div className="flex items-center gap-5">
                      <div className="text-right">
                        <p className="text-xs text-slate-400">
                          30-day uptime
                        </p>

                        <p className="font-semibold">
                          {service.uptimePercentage != null
                            ? `${service.uptimePercentage}%`
                            : "No data"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${serviceStyles[status]}`}
                      >
                        {serviceLabels[status]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Incidents */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Clock size={19} className="text-blue-600" />

            <h3 className="text-lg font-bold">
              Recent Incidents
            </h3>
          </div>

          {incidents.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No recent incidents reported.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {incidents.map((incident) => (
                <div
                  key={incident.id || incident._id}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">
                      {incident.monitorName}
                    </p>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        incident.resolvedAt
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {incident.resolvedAt
                        ? "Resolved"
                        : "Ongoing"}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-600">
                    {incident.reason || "Service incident"}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Started:{" "}
                    {incident.startedAt
                      ? new Date(
                          incident.startedAt
                        ).toLocaleString()
                      : "Unknown"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="pb-5 text-center text-xs text-slate-400">
          Powered by Pulse Monitoring
        </footer>

      </main>
    </div>
  );
}
