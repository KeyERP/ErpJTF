const db = require("./src/config/db");
const usersModel = require("./src/modules/master/users/users.model");
const bcrypt = require("bcryptjs");

(async () => {
    try {
        console.log("Checking for users...");
        const users = await usersModel.findAll();

        if (users.length === 0) {
            console.log("No users found. Creating default Admin.");
            await usersModel.create({
                name: "Super Admin",
                email: "admin@visErp.com",
                password: "admin123",
                role: "admin",
                is_active: 1
            });
            console.log("Created admin: admin@visErp.com / admin123");
        } else {
            console.log(`Found ${users.length} users.`);
            const admin = users.find(u => u.role === 'admin');
            if (admin) {
                console.log(`Admin exists: ${admin.email}`);
                // Optional: Reset password for ease of testing
                // await usersModel.update(admin.id, { password: 'admin123' });
            } else {
                console.log("No admin found. Promoting the first user to admin.");
                const firstUser = users[0];
                if (firstUser.id) {
                    // Update role and password
                    await usersModel.update(firstUser.id, { role: 'admin', password: 'admin123' });
                    console.log(`Promoted ${firstUser.email} to admin with password 'admin123'.`);
                }
            }
        }
    } catch (err) {
        console.error("Error:", err);
    } finally {
        process.exit();
    }
})();
