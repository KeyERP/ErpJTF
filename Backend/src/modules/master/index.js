const express = require("express");
const router = express.Router();

const verifyToken = require("../../middlewares/auth.middleware");
const { enforceGlobalRules } = require("../../middlewares/rbac.middleware");

// Protect all master routes
router.use(verifyToken);
router.use(enforceGlobalRules);

router.use("/stock-items", require("./stockItem/stockItem.routes"));
router.use("/stock-item-groups", require("./stockItemGroup/stockItemGroup.routes"));
router.use("/stock-item-classes", require("./stockItemClass/stockItemClass.routes"));
router.use("/stock-item-subclasses", require("./stockItemSubclass/stockItemSubclass.routes"));
router.use("/customers", require("./customer/customer.routes"));
router.use("/suppliers", require("./supplier/supplier.routes"));
router.use("/fleet-registrations", require("./fleetRegistration/fleetRegistration.routes"));
router.use("/departments", require("./department/department.routes"));
router.use("/sections", require("./section/section.routes"));
router.use("/employees", require("./employee/employee.routes"));
router.use("/leave-types", require("./leaveType/leaveType.routes"));
router.use("/employee-leaves", require("./employeeLeave/employeeLeave.routes"));
router.use("/tax-creations", require("./taxCreation/taxCreation.routes"));
router.use("/plant-registrations", require("./plantRegistration/plantRegistration.routes"));
router.use("/equipment-registrations", require("./equipmentRegistration/equipmentRegistration.routes"));
router.use("/warehouses", require("./warehouse/warehouse.routes"));
router.use("/locations", require("./location/location.routes"));
router.use("/users", require("./users/users.routes"));

module.exports = router;
