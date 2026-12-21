const BaseModel = require("../_shared/base.model");
const db = require("../../../config/db");

class LocationModel extends BaseModel {
    constructor() {
        super("locations", {
            table: "locations",
            safeOmit: [],
            withAudit: false,
            withSoftDelete: false
        });
    }

    _normalizeForDb(data) {
        if (!data) return {};
        const normalized = super._normalizeForDb(data);
        if (normalized.description !== undefined) {
            normalized.location_name = normalized.description;
            delete normalized.description;
        }
        delete normalized.created_by;
        delete normalized.updated_by;
        delete normalized.deleted_by;
        delete normalized.deleted_at;
        return normalized;
    }

    _normalizeFromDb(row) {
        if (!row) return row;
        const normalized = super._normalizeFromDb(row);
        normalized.description = normalized.location_name;
        return normalized;
    }

    async delete(id) {
        const [result] = await db.query("DELETE FROM `locations` WHERE id = ?", [id]);
        return result;
    }
}

module.exports = new LocationModel();
