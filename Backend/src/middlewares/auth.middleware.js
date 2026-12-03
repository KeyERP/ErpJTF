const jwt = require("jsonwebtoken");
const authConfig = require("../config/auth");

const verifyToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    if (!authHeader) {
        return res.status(401).json({ error: "Access Denied: No Token Provided" });
    }

    const token = authHeader.split(" ")[1]; // Bearer <token>
    if (!token) {
        return res.status(401).json({ error: "Access Denied: Malformed Token" });
    }

    try {
        const decoded = jwt.verify(token, authConfig.jwtSecret);
        req.user = decoded; // { id, email, role, ... }
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid Token" });
    }
};

module.exports = verifyToken;
