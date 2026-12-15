
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  RefreshCw,
  Trash2,
  Copy,
  Globe,
  Lock,
  X,
  ArrowLeft,
  Pencil,
} from "lucide-react";

import api from "../api/axios";

const initialForm = {
  title: "",
  slug: "",
  monitorIds: [],
  isPublic: true,
};

export default function StatusPages() {
  const [pages, setPages] = useState([]);
  const [monitors, setMonitors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingPageId, setEditingPageId] = useState(null);

  const [form, setForm] = useState(initialForm);

  const isEditing = Boolean(editingPageId);

  // Fetch status pages and monitors.
  const fetchData = useCallback(async () => {
    try {
      setError("");

      const [pagesResponse, monitorsResponse] = await Promise.all([
        api.get("/status-pages"),
        api.get("/monitors"),
      ]);

      setPages(pagesResponse.data.pages || []);
      setMonitors(monitorsResponse.data.monitors || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load status pages"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Generate URL slug from title.
  const generateSlug = (value) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50);
  };

  // Handle title changes.
  const handleTitleChange = (value) => {
    setForm((previous) => ({
      ...previous,
      title: value,
      slug: generateSlug(value),
    }));
  };

  // Toggle selected monitors.
  const toggleMonitor = (monitorId) => {
    const id = String(monitorId);

    setForm((previous) => ({
      ...previous,
      monitorIds: previous.monitorIds.includes(id)
        ? previous.monitorIds.filter((existingId) => existingId !== id)
        : [...previous.monitorIds, id],
    }));
  };

  // Open create modal.
  const openCreateModal = () => {
    setEditingPageId(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Open edit modal with existing page information.
  const openEditModal = (page) => {
    setEditingPageId(page._id);

    // Keep only monitor IDs that still exist in the current user's monitor list.
    // This removes stale references left behind if a monitor was deleted.
    const ownedMonitorIds = new Set(
      monitors.map((monitor) => String(monitor._id))
    );

    const selectedMonitorIds = (page.monitorIds || [])
      .map((monitor) => String(monitor?._id || monitor))
      .filter((id) => ownedMonitorIds.has(id));

    setForm({
      title: page.title || "",
      slug: page.slug || "",
      monitorIds: selectedMonitorIds,
      isPublic: page.isPublic ?? true,
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Close modal.
  const closeModal = () => {
    if (formLoading) return;

    setShowModal(false);
    setEditingPageId(null);
    setForm(initialForm);
  };

  // Create or update status page.
  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormLoading(true);
    setError("");
    setSuccess("");

    try {
      if (isEditing) {
        const response = await api.put(
          `/status-pages/${editingPageId}`,
          form
        );

        setPages((previous) =>
          previous.map((page) =>
            page._id === editingPageId
              ? response.data.page
              : page
          )
        );

        setSuccess("Status page updated successfully!");
      } else {
        const response = await api.post("/status-pages", form);

        setPages((previous) => [
          response.data.page,
          ...previous,
        ]);

        setSuccess("Status page created successfully!");
      }

      setShowModal(false);
      setEditingPageId(null);
      setForm(initialForm);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${isEditing ? "update" : "create"} status page`
      );
    } finally {
      setFormLoading(false);
    }
  };

  // Delete status page.
  const deleteStatusPage = async (pageId) => {
    if (!window.confirm("Are you sure you want to delete this status page?")) {
      return;
    }

    try {
      await api.delete(`/status-pages/${pageId}`);

      setPages((previous) =>
        previous.filter((page) => page._id !== pageId)
      );

      setSuccess("Status page deleted successfully!");
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete status page"
      );
    }
  };

  // Copy public URL.
  const copyUrl = async (slug) => {
    const url = `${window.location.origin}/status/${slug}`;

    try {
      await navigator.clipboard.writeText(url);
      setSuccess("Public URL copied!");
      setError("");
    } catch {
      setError("Could not copy URL. Please copy it manually.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9FE] p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-3xl font-bold text-slate-900">
              Status Pages
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage and share your service status with the world.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchData}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={18} />
              Create Status Page
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}

            <button onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mt-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}

            <button onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* Status Pages List */}
        {loading ? (
          <div className="mt-10 rounded-2xl bg-white p-12 text-center text-slate-500">
            Loading status pages...
          </div>
        ) : pages.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Globe size={40} className="mx-auto text-blue-400" />

            <h2 className="mt-4 text-xl font-bold text-slate-800">
              No status pages yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Create your first status page and share your service health.
            </p>

            <button
              onClick={openCreateModal}
              className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create Your First Status Page
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {pages.map((page) => (
              <div
                key={page._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      {page.title}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      {(page.monitorIds || []).length} monitored services
                    </p>
                  </div>

                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      page.isPublic
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {page.isPublic ? (
                      <Globe size={13} />
                    ) : (
                      <Lock size={13} />
                    )}

                    {page.isPublic ? "Public" : "Private"}
                  </span>
                </div>

                <div className="mt-5 rounded-xl bg-slate-50 p-3">
                  <p className="break-all text-xs text-slate-500">
                    {window.location.origin}/status/{page.slug}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <button
                    onClick={() => copyUrl(page.slug)}
                    disabled={!page.isPublic}
                    className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Copy size={16} />
                    Copy URL
                  </button>

                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => openEditModal(page)}
                      className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    <button
                      onClick={() => deleteStatusPage(page._id)}
                      className="flex items-center gap-2 text-sm font-semibold text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">

              {/* Modal Header */}
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {isEditing
                      ? "Edit Status Page"
                      : "Create Status Page"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {isEditing
                      ? "Update your status page settings."
                      : "Configure your public status page."}
                  </p>
                </div>

                <button
                  onClick={closeModal}
                  disabled={formLoading}
                >
                  <X size={22} className="text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Page Title */}
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Page Title
                  </label>

                  <input
                    required
                    maxLength={100}
                    value={form.title}
                    onChange={(e) =>
                      handleTitleChange(e.target.value)
                    }
                    placeholder="My Production Status"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {/* URL Slug */}
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    URL Slug
                  </label>

                  <input
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="[a-z0-9-]+"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        slug: e.target.value.toLowerCase(),
                      }))
                    }
                    placeholder="my-production-status"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />

                  <p className="mt-2 break-all text-xs text-slate-400">
                    {window.location.origin}/status/{form.slug || "your-slug"}
                  </p>
                </div>

                {/* Monitor Selection */}
                <div>
                  <label className="mb-3 block text-sm font-semibold">
                    Select Monitors
                  </label>

                  {monitors.length === 0 ? (
                    <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                      You need to create a monitor before adding services to this status page.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-3 overflow-y-auto rounded-xl border border-slate-200 p-4">
                      {monitors.map((monitor) => (
                        <label
                          key={monitor._id}
                          className="flex cursor-pointer items-center gap-3"
                        >
                          <input
                            type="checkbox"
                            checked={form.monitorIds.includes(String(monitor._id))}
                            onChange={() =>
                              toggleMonitor(monitor._id)
                            }
                            className="h-4 w-4 accent-blue-600"
                          />

                          <div>
                            <p className="text-sm font-semibold text-slate-700">
                              {monitor.name}
                            </p>

                            <p className="text-xs text-slate-400">
                              {monitor.url}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Visibility */}
                <div className="rounded-xl bg-slate-50 p-4">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={form.isPublic}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          isPublic: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-blue-600"
                    />

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Make this page public
                      </p>

                      <p className="text-xs text-slate-500">
                        Anyone with the link can view this page.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Modal Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={formLoading}
                    className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      formLoading ||
                      monitors.length === 0
                    }
                    className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {formLoading
                      ? "Saving..."
                      : isEditing
                        ? "Save Changes"
                        : "Create Page"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
 