const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

(async () => {
    try {
        console.log("DNS servers:", dns.getServers());

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected");

        const email = (process.env.CR_EMAIL || "cr@example.com")
            .toLowerCase()
            .trim();

        const pass = process.env.CR_PASSWORD || "ChangeMe123!";

        let u = await User.findOne({ email });

        if (u) {
            u.name = process.env.CR_NAME || u.name;
            u.passwordHash = await bcrypt.hash(pass, 12);
            await u.save();

            console.log("CR account ready:", email);
        } else {
            await User.create({
                name: process.env.CR_NAME || "Class Representative",
                email,
                passwordHash: await bcrypt.hash(pass, 12)
            });

            console.log("CR account created:", email);
        }
    } catch (e) {
        console.error("SEED ERROR:", e.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
