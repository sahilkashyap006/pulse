
import { useEffect } from "react";
import { io } from "socket.io-client";

export default function RealtimeMonitorSync({ onUpdate }) {
  useEffect(() => {
    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    const socketUrl = (
      import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    ).replace(/\/api\/?$/, "");

    const socket = io(socketUrl, {
      auth: { token },
    });

    socket.on("connect", () => {
      console.log("Pulse real-time connection established");
    });

    socket.on("connect_error", (error) => {
      console.error("Socket.io connection failed:", error.message);
    });

    socket.on("monitor:updated", (data) => {
      console.log("Real-time monitor update received:", data);
      onUpdate(data);
    });

    return () => {
      socket.disconnect();
    };
  }, [onUpdate]);

  return null;
}
