import "dotenv/config";
import express from "express";
import cors from "cors";
import { processRouter } from "./routes/process.js";

const app = express();


// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    const allowedOrigins = process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',')
      : ['http://localhost:5173', 'http://localhost:3000'];
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all origins in development
    }
  },
  credentials: true
};
app.use(cors(corsOptions));

// Body parser - only parse JSON if Content-Type is application/json
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Health check
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// API routes
app.use("/api", processRouter);

// Global error handler (VERY important on Vercel)
app.use((err, _req, res, _next) => {
  console.error("Backend error:", err);

  const status =
    Number(err?.status) ||
    (err?.code === "LIMIT_FILE_SIZE" ? 413 : 0) ||
    (err?.code === "LIMIT_UNEXPECTED_FILE" ? 400 : 0) ||
    500;

  res.status(status).json({
    status: "error",
    message: err?.message || "Internal server error"
  });
});

// Start server only if not in Vercel environment
// Use 5001 instead of 5000 to avoid conflict with macOS AirPlay Receiver
const port = Number(process.env.PORT || 5001);
if (process.env.VERCEL !== "1") {
  app.listen(port, "0.0.0.0", () => {
    console.log(`Backend listening on http://0.0.0.0:${port}`);
  });
}

export default app;
