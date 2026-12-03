/**
 * Middleware to enforce role-based access control.
 * @param {string[]} allowedRoles - List of roles that can access this route (e.g. ['admin', 'manager'])
 */
const checkRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(403).json({ error: "Access Forbidden: Unknown Role" });
        }

        const { role } = req.user;
        if (allowedRoles.includes(role)) {
            next();
        } else {
            res.status(403).json({ error: "Access Forbidden: Insufficient Permissions" });
        }
    };
};

/**
 * Common Permission Sets based on User Rules:
 * Admin: Full Access (CRUD). Sole permission to DELETE.
 * Manager: Add (Create), Edit (Update), Read. (No Delete).
 * User: Add (Create), Read. (No Edit, No Delete).
 */
const RBAC = {
    isAdmin: checkRole(["admin"]),
    canEdit: checkRole(["admin", "manager"]),
    canCreate: checkRole(["admin", "manager", "user"]),
    canRead: checkRole(["admin", "manager", "user"]),
};

const enforceGlobalRules = (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    const { role } = req.user;

    // DELETE: Admin Only
    if (req.method === 'DELETE' && role !== 'admin') {
        return res.status(403).json({ error: "Access Denied: Only Admin can delete." });
    }

    // PUT/PATCH: Admin or Manager
    // User role cannot edit
    if ((req.method === 'PUT' || req.method === 'PATCH') && role === 'user') {
        return res.status(403).json({ error: "Access Denied: Users cannot edit." });
    }

    next();
};

module.exports = { checkRole, RBAC, enforceGlobalRules };
