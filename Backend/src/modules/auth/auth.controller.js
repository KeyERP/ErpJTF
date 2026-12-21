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

        // Check if user account is deactivated
        if (user.is_active !== undefined && (user.is_active === 0 || user.is_active === false)) {
            return res.status(403).json({ error: "Your account is deactivated. Please contact your administrator." });
        }

        // 3. (NEW) Fetch Master ID if customer, supplier, or agent (Safe for offline mode)
        let customerId = null;
        let supplierId = null;
        let agentId = null;
        let agentCode = null;
        let assignedWarehouses = [];
        try {
            if (user.role === 'customer') {
                const [cust] = await db.query("SELECT id FROM customers WHERE customer_email = ? AND deleted_at IS NULL", [user.email]);
                if (cust && cust.length > 0) customerId = cust[0].id;
            } else if (user.role === 'supplier') {
                const [supp] = await db.query("SELECT id FROM suppliers WHERE supplier_email = ? AND deleted_at IS NULL", [user.email]);
                if (supp && supp.length > 0) supplierId = supp[0].id;
            } else if (user.role === 'agent') {
                const [agt] = await db.query("SELECT id, agent_code, agent_name, status FROM agents WHERE user_id = ? AND deleted_at IS NULL", [user.id]);
                if (!agt || agt.length === 0) {
                    return res.status(403).json({ error: "Agent profile not found or has been deactivated. Please contact your administrator." });
                }
                const agentStatus = agt[0].status;
                if (agentStatus && agentStatus.toLowerCase() !== 'active') {
                    return res.status(403).json({ 
                        error: `Your agent account is currently ${agentStatus.toLowerCase()}. Access to the portal is disabled.` 
                    });
                }
                agentId = agt[0].id;
                agentCode = agt[0].agent_code;
                const [whs] = await db.query(`
                    SELECT w.id, w.warehouse_code, w.warehouse_name, aw.is_primary
                    FROM agent_warehouses aw
                    JOIN warehouses w ON aw.warehouse_id = w.id
                    WHERE aw.agent_id = ? 
                      AND (w.deleted_at IS NULL OR w.deleted_at = '0000-00-00 00:00:00')
                      AND LOWER(w.warehouse_code) != 'rtwh'
                      AND LOWER(w.warehouse_name) != 'retail warehouse'
                    ORDER BY aw.is_primary DESC, w.warehouse_name ASC
                `, [agentId]);
                assignedWarehouses = whs || [];
            }
        } catch (dbErr) {
            console.warn("[Auth] DB Fetch failed (Offline Mode?):", dbErr.message);
        }

        // 4. Generate Token
        const payload = {
            id: user.id,
            name: user.name || user.fullname || user.username || user.email || 'Admin User',
            email: user.email,
            role: user.role || 'user',
            customer_id: customerId,
            supplier_id: supplierId,
            agent_id: agentId,
            agent_code: agentCode,
            assigned_warehouses: assignedWarehouses,
            must_change_password: user.must_change_password ? true : false
        };

        const token = jwt.sign(payload, authConfig.jwtSecret, {
            expiresIn: authConfig.jwtExpiresIn,
        });

        // 5. Return user info
        const safeUser = usersModel._omitFields(user);
        safeUser.must_change_password = user.must_change_password ? true : false;
        safeUser.agent_id = agentId;
        safeUser.agent_code = agentCode;
        safeUser.assigned_warehouses = assignedWarehouses;

        return res.json({
            message: "Login successful",
            user: safeUser,
            token,
        });
    } catch (err) {
        console.error("[Auth] Login error details:", {
            message: err.message,
            stack: err.stack,
            body: req.body
        });
        return res.status(500).json({ 
            error: "Internal Server Error", 
            message: err.message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined 
        });
    }
};

exports.forceChangePassword = async (req, res) => {
    try {
        const { email, currentPassword, newPassword } = req.body;
        if (!email || !currentPassword || !newPassword) {
            return res.status(400).json({ error: "Email, current password, and new password are required" });
        }

        const user = await usersModel.findByEmail(email);
        if (!user) return res.status(404).json({ error: "User not found" });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: "Current password is incorrect" });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({ error: "New password must be different from your current initial password" });
        }

        // Update password and clear must_change_password flag
        await usersModel.update(user.id, {
            password: newPassword,
            must_change_password: 0
        });

        const updatedUser = await usersModel.findById(user.id);
        const safeUser = usersModel._omitFields(updatedUser);
        safeUser.must_change_password = false;

        return res.json({
            message: "Password changed successfully! Full access granted.",
            user: safeUser
        });
    } catch (err) {
        console.error("[Auth] ForceChangePassword error:", err);
        return res.status(500).json({ error: "Internal Server Error", message: err.message });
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

exports.register = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { type, password, ...rest } = req.body;

        if (!type || !password || !rest.email) {
            return res.status(400).json({ error: "Type, email and password are required" });
        }

        if (type !== 'customer' && type !== 'supplier') {
            return res.status(400).json({ error: "Invalid registration type" });
        }

        // 1. Check if user already exists
        const [existingUsers] = await connection.query("SELECT id FROM users WHERE email = ? LIMIT 1", [rest.email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ error: "Email already registered" });
        }

        let masterId;
        let name;

        if (type === 'customer') {
            // Customer Registration
            const customerData = {
                customer_name: rest.name || rest.customer_name,
                customer_email: rest.email,
                customer_address_line1: rest.customer_address_line1 || rest.address,
                customer_mobile_number: rest.customer_mobile_number || rest.mobile,
                customer_type_of_customer: rest.customer_type_of_customer || 'External',
                customer_status: 1,
                is_active: 1
            };

            // Generate customer code
            const [rows] = await connection.query("SELECT customer_code FROM customers ORDER BY id DESC LIMIT 1");
            let nextVal = 1;
            if (rows.length > 0) {
                const match = String(rows[0].customer_code).match(/\d+$/);
                if (match) nextVal = parseInt(match[0], 10) + 1;
            }
            customerData.customer_code = `CUS-${String(nextVal).padStart(4, "0")}`;
            name = customerData.customer_name;

            const [result] = await connection.query("INSERT INTO customers SET ?", [customerData]);
            masterId = result.insertId;
        } else {
            // Supplier Registration
            const supplierData = {
                supplier_name: rest.name || rest.supplier_name,
                supplier_email: rest.email,
                business_organization_type: rest.business_organization_type || rest.bizOrgType || null,
                business_registration_number: rest.business_registration_number || rest.bizRegNo,
                supplier_product_type: rest.supplier_product_type || rest.productType || null,
                supply_role: rest.supply_role || rest.supplyRole || null,
                supplier_address_line1: rest.supplier_address_line1 || rest.address,
                supplier_contact_person_name: rest.supplier_contact_person || rest.contactPerson,
                supplier_mobile_number: rest.supplier_mobile_number || rest.mobile,
                supplier_status: 1,
                is_active: 1
            };

            // Generate supplier code
            const [rows] = await connection.query("SELECT supplier_code FROM suppliers ORDER BY id DESC LIMIT 1");
            let nextVal = 1;
            if (rows.length > 0) {
                const match = String(rows[0].supplier_code).match(/\d+$/);
                if (match) nextVal = parseInt(match[0], 10) + 1;
            }
            supplierData.supplier_code = `SUP-${String(nextVal).padStart(4, "0")}`;
            name = supplierData.supplier_name;

            const [result] = await connection.query("INSERT INTO suppliers SET ?", [supplierData]);
            masterId = result.insertId;
        }

        // 2. Create User record
        const hashedPassword = await bcrypt.hash(password, 10);
        const userData = {
            name: name,
            email: rest.email,
            password: hashedPassword,
            role: type, // 'customer' or 'supplier'
            is_active: 1
        };

        await connection.query("INSERT INTO users SET ?", [userData]);

        await connection.commit();
        return res.status(201).json({ message: "Registration successful" });

    } catch (err) {
        await connection.rollback();
        console.error("[Auth] Registration error:", err);
        return res.status(500).json({ error: "Internal Server Error" });
    } finally {
        connection.release();
    }
};
