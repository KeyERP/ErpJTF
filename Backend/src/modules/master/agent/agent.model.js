const BaseModel = require("../_shared/base.model");
const db = require("../../../config/db");

class AgentModel extends BaseModel {
  constructor() {
    super("agents", {
      table: "agents",
      safeOmit: ["deleted_at", "deleted_by"],
      withAudit: true,
      withSoftDelete: true,
    });
  }

  async generateAgentCode(connection = db) {
    const [rows] = await connection.query(
      "SELECT agent_code FROM agents ORDER BY id DESC LIMIT 1"
    );
    let nextNum = 1;
    if (rows && rows.length > 0 && rows[0].agent_code) {
      const match = rows[0].agent_code.match(/AGT-(\d+)/);
      if (match) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `AGT-${String(nextNum).padStart(3, "0")}`;
  }

  async findByUserId(userId) {
    try {
      const [rows] = await db.query(
        "SELECT a.*, u.email, u.is_active as user_active FROM agents a JOIN users u ON a.user_id = u.id WHERE a.user_id = ? AND a.deleted_at IS NULL LIMIT 1",
        [userId]
      );
      if (!rows || rows.length === 0) return null;
      const agent = rows[0];
      agent.warehouses = await this.getAssignedWarehouses(agent.id);
      return agent;
    } catch (err) {
      console.error("[AgentModel] findByUserId error:", err.message);
      return null;
    }
  }

  async getAssignedWarehouses(agentId) {
    try {
      const [rows] = await db.query(
        `SELECT aw.id as mapping_id, aw.is_primary, w.id, w.warehouse_code, w.warehouse_name, w.warehouse_status
         FROM agent_warehouses aw
         JOIN warehouses w ON aw.warehouse_id = w.id
         WHERE aw.agent_id = ? 
           AND (w.deleted_at IS NULL OR w.deleted_at = '0000-00-00 00:00:00')
           AND LOWER(w.warehouse_code) != 'rtwh'
           AND LOWER(w.warehouse_name) != 'retail warehouse'
         ORDER BY aw.is_primary DESC, w.warehouse_name ASC`,
        [agentId]
      );
      return rows || [];
    } catch (err) {
      console.error("[AgentModel] getAssignedWarehouses error:", err.message);
      return [];
    }
  }

  async syncWarehouses(agentId, warehouseIds = [], primaryWarehouseId = null, connection = db) {
    // Remove current mappings for this agent
    await connection.query("DELETE FROM agent_warehouses WHERE agent_id = ?", [agentId]);

    if (!Array.isArray(warehouseIds) || warehouseIds.length === 0) {
      return;
    }

    const uniqueIds = [...new Set(warehouseIds.map(Number).filter(id => !isNaN(id) && id > 0))];
    if (uniqueIds.length === 0) return;

    const values = uniqueIds.map(wId => {
      const isPrimary = (primaryWarehouseId && Number(primaryWarehouseId) === wId) || (uniqueIds.length === 1 && !primaryWarehouseId);
      return [agentId, wId, isPrimary ? 1 : 0];
    });

    await connection.query(
      "INSERT INTO agent_warehouses (agent_id, warehouse_id, is_primary) VALUES ?",
      [values]
    );
  }
}

module.exports = new AgentModel();
