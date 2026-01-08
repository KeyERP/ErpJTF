const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const usersModel = require("../master/users/users.model"); // Correct path to users model
const authConfig = require("../../config/auth");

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
        // If user has no password (legacy/dev), you might want to handle that. 
        // For now, assume strict.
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
            role: user.role || 'user', // Default to user if null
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
