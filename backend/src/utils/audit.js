const AuditLog = require('../models/auditLog.model');

const createAuditLog = async ({ actor, action, entityType, entityId, metadata }) => {
  await AuditLog.create({
    actor,
    action,
    entityType,
    entityId,
    metadata,
  });
};

module.exports = { createAuditLog };
