
import { useEffect, useState } from "react";
import {
  Send,
  Trash2,
  RefreshCw,
  CheckCircle2,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import api from "../api/axios";

export default function TelegramSettings() {
  const [channels, setChannels] = useState([]);
  const [chatId, setChatId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchChannels = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      setError("");

      const response = await api.get("/alerts");
      setChannels(response.data.channels || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load alert channels."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchChannels();
  }, []);

  const connectTelegram = async (e) => {
    e.preventDefault();

    if (!chatId.trim()) {
      setError("Please enter your Telegram Chat ID.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.post("/alerts/telegram", {
        chatId: chatId.trim(),
      });

      setSuccess(
        response.data.message || "Telegram connected successfully!"
      );
      setChatId("");
      await fetchChannels();
    } catch (err) {
      setError(
        err.response?.data?.message || "Telegram connection failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const removeChannel = async (channelId) => {
    if (!window.confirm("Remove this Telegram alert channel?")) return;

    try {
      setDeleting(channelId);
      setError("");
      setSuccess("");

      await api.delete(`/alerts/${channelId}`);

      setSuccess("Telegram channel removed successfully.");
      await fetchChannels();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not remove Telegram channel."
      );
    } finally {
      setDeleting("");
    }
  };

  const telegramChannels = channels.filter(
    (channel) => channel.type === "telegram"
  );

  return (
    <section id="telegram-alerts" className="telegram-card">
      <div className="telegram-header">
        <div className="telegram-heading">
          <div className="telegram-icon">
            <MessageCircle size={23} />
          </div>

          <div>
            <h3>Telegram Alerts</h3>
            <p>Receive instant downtime and recovery notifications.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchChannels(true)}
          disabled={refreshing}
          className="telegram-refresh"
          title="Refresh alert channels"
        >
          <RefreshCw
            size={18}
            className={refreshing ? "telegram-spinning" : ""}
          />
        </button>
      </div>

      {error && (
        <div className="telegram-message telegram-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="telegram-message telegram-success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      <div className="telegram-connected">
        <h4>Connected Telegram accounts</h4>

        {loading ? (
          <div className="telegram-empty">
            <p>Loading channels...</p>
          </div>
        ) : telegramChannels.length === 0 ? (
          <div className="telegram-empty">
            <MessageCircle size={30} />
            <strong>No Telegram account connected</strong>
            <p>Add your Chat ID below to start receiving alerts.</p>
          </div>
        ) : (
          <div className="telegram-channel-list">
            {telegramChannels.map((channel) => (
              <div key={channel._id} className="telegram-channel">
                <div className="telegram-channel-info">
                  <CheckCircle2 size={21} />

                  <div>
                    <strong>Telegram connected</strong>
                    <p>Chat ID: {channel.target}</p>
                    <span
                      className={
                        channel.verified
                          ? "telegram-verified"
                          : "telegram-unverified"
                      }
                    >
                      {channel.verified ? "Verified" : "Not verified"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeChannel(channel._id)}
                  disabled={deleting === channel._id}
                  className="telegram-remove"
                >
                  <Trash2 size={16} />
                  {deleting === channel._id ? "Removing..." : "Remove"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={connectTelegram} className="telegram-form">
        <label htmlFor="telegram-chat-id">Telegram Chat ID</label>

        <div className="telegram-form-row">
          <input
            id="telegram-chat-id"
            type="text"
            inputMode="numeric"
            value={chatId}
            onChange={(e) => setChatId(e.target.value)}
            placeholder="Enter your numeric Chat ID"
          />

          <button
            type="submit"
            disabled={saving || !chatId.trim()}
            className="telegram-connect"
          >
            <Send size={17} />
            {saving ? "Connecting..." : "Connect Telegram"}
          </button>
        </div>

        <p className="telegram-help">
          Pulse will send a test message to verify your Telegram connection.
        </p>
      </form>
    </section>
  );
}
