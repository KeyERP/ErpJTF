const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const usersModel = require("../master/users/users.model");
const authConfig = require("../../config/auth");
const mailService = require("../../utils/mail.service");
const db = require("../../config/db");

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        // 1. Find user by email
        const user = await usersModel.findByEmail(email);
        if (!user) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        // 2. Check password
        if (!user.password) {
            return res.status(401).json({ error: "Invalid credentials (no password set)" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        // 3. Generate Token
        const payload = {
            id: user.id,
            email: user.email,
            role: user.role || 'user',
        };

        const token = jwt.sign(payload, authConfig.jwtSecret, {
            expiresIn: authConfig.jwtExpiresIn,
        });

        // 4. Return user info (safely omitted password) and token
        const safeUser = usersModel._omitFields(user);

        return res.json({
            message: "Login successful",
            user: safeUser,
            token,
        });
    } catch (err) {
        console.error("[Auth] Login error:", err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: "Email is required" });

        const user = await usersModel.findByEmail(email);
        if (!user) return res.status(404).json({ error: "User not found with this email" });

        // Generate 6 digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Store OTP in database (MySQL)
        await db.query(
            "INSERT INTO password_resets (email, otp, expires_at) VALUES (?, ?, ?)",
            [email, otp, expiresAt]
        );

        // Send Email
        const sent = await mailService.sendOTP(email, otp);
        if (!sent) return res.status(500).json({ error: "Failed to send OTP email" });

        return res.json({ message: "OTP sent to your email" });
    } catch (err) {
        console.error("[Auth] ForgotPassword error:", err);
        return res.status(500).json({ error: "DEBUG: " + err.message, stack: err.stack });
    }
};

exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) return res.status(400).json({ error: "Email and OTP are required" });

        const [rows] = await db.query(
            "SELECT * FROM password_resets WHERE email = ? AND otp = ? AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
            [email, otp]
        );

        if (rows.length === 0) {
            return res.status(400).json({ error: "Invalid or expired OTP" });
        }

        return res.json({ message: "OTP verified successfully" });
    } catch (err) {
        console.error("[Auth] VerifyOTP error:", err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const { email, otp, password } = req.body;
        if (!email || !otp || !password) return res.status(400).json({ error: "All fields are required" });

        // 1. Verify OTP again for security
        const [rows] = await db.query(
            "SELECT * FROM password_resets WHERE email = ? AND otp = ? AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
            [email, otp]
        );

        if (rows.length === 0) {
            return res.status(400).json({ error: "Invalid or expired OTP" });
        }

        // 2. Find user
        const user = await usersModel.findByEmail(email);
        if (!user) return res.status(404).json({ error: "User not found" });

        // 3. Update password (using model.update which handles hashing)
        await usersModel.update(user.id, { password });

        // 4. Delete all OTPs for this email
        await db.query("DELETE FROM password_resets WHERE email = ?", [email]);

        return res.json({ message: "Password reset successful. You can now login." });
    } catch (err) {
        console.error("[Auth] ResetPassword error:", err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};
