require("dotenv").config({ override: true });

module.exports = {
    jwtSecret: process.env.JWT_SECRET || "super_secret_jwt_key_123!@#",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
    bcryptSaltRounds: 10,
};
