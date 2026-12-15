
require("dotenv").config();

const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");
const monitorWorker = require("./workers/monitorWorker");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

// Authenticate every Socket.io connection.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication token required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    socket.userId = decoded.userId;
    next();
  } catch (error) {
    next(new Error("Invalid or expired access token"));
  }
});

// Connect each user to their private room.
io.on("connection", (socket) => {
  const room = `user:${socket.userId}`;

  socket.join(room);

  console.log(`Authenticated Socket.io client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`Socket.io client disconnected: ${socket.id}`);
  });
});

// Make Socket.io available to other backend modules.
app.set("io", io);

const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`Pulse API running on port ${PORT}`);
    console.log("Socket.io server started");
    console.log("Monitor worker started");
  });
};

startServer();
