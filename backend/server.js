const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const authRoutes = require("./routes/auth");
const apiRoutes = require("./routes/api");

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// JWT authentication middleware
function auth(req, res, next) {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
    }

    const token = header.slice(7);

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected API routes
app.use("/api", auth, apiRoutes);

// Health check
app.get("/health", (req, res) => {
    res.json({
        ok: true,
        message: "CR Attendance Pro API is running"
    });
});

// Frontend
const frontendPath = path.join(__dirname, "..", "frontend");

app.use(express.static(frontendPath));

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
});

// Start server after MongoDB connection
async function startServer() {
    try {
        console.log("DNS servers:", dns.getServers());

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected");

        app.listen(PORT, () => {
            console.log("");
            console.log("====================================");
            console.log("ðŸš€ CR Attendance Pro");
            console.log(`ðŸŒ Local: http://localhost:${PORT}`);
            console.log(`â¤ï¸ Health: http://localhost:${PORT}/health`);
            console.log("ðŸ—„ï¸ MongoDB: Connected");
            console.log("====================================");
            console.log("");
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
}

startServer();
