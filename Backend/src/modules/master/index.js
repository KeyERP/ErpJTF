const express = require("express");
const router = express.Router();

router.use("/stock-items", require("./stockItem/stockItem.routes"));
router.use("/customers", require("./customer/customer.routes"));
router.use("/suppliers", require("./supplier/supplier.routes"));
router.use("/fleet-registrations", require("./fleetRegistration/fleetRegistration.routes"));
router.use("/departments", require("./department/department.routes"));
router.use("/sections", require("./section/section.routes"));
router.use("/employees", require("./employee/employee.routes"));
router.use("/tax-creations", require("./taxCreation/taxCreation.routes"));
router.use("/plant-registrations", require("./plantRegistration/plantRegistration.routes"));
router.use("/equipment-registrations", require("./equipmentRegistration/equipmentRegistration.routes"));
router.use("/warehouses", require("./warehouse/warehouse.routes"));
router.use("/location-bay-designs", require("./locationBayDesign/locationBayDesign.routes"));
router.use("/location-rack-designs", require("./locationRackDesign/locationRackDesign.routes"));
router.use("/location-row-designs", require("./locationRowDesign/locationRowDesign.routes"));
router.use("/location-shelf-designs", require("./locationShelfDesign/locationShelfDesign.routes"));
router.use("/users", require("./users/users.routes"));

module.exports = router;
