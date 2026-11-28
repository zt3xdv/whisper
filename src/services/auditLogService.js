export class AuditLogService {
  constructor(client) {
    this.client = client;
    this.maxLogs = 75;
    this.itemsPerPage = 5;
  }

  async add(guildId, author, description) {
    const key = `auditlogs_${guildId}`;
    let logs = (await this.client.db.get(key)) || [];

    logs.push({
      author,
      description,
      timestamp: Date.now()
    });

    if (logs.length > this.maxLogs) {
      logs = logs.slice(-this.maxLogs);
    }

    await this.client.db.set(key, logs);
  }

  async get(guildId) {
    const key = `auditlogs_${guildId}`;
    return (await this.client.db.get(key)) || [];
  }

  async clear(guildId) {
    const key = `auditlogs_${guildId}`;
    await this.client.db.set(key, []);
  }

  getPagination(logs, currentPage) {
    const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const totalPages = Math.ceil(sortedLogs.length / this.itemsPerPage);
    
    const startIndex = currentPage * this.itemsPerPage;
    const endIndex = Math.min(startIndex + this.itemsPerPage, sortedLogs.length);
    const currentLogs = sortedLogs.slice(startIndex, endIndex);

    return {
      currentLogs,
      totalPages,
      totalCount: logs.length,
      hasNext: endIndex < sortedLogs.length,
      hasPrev: currentPage > 0
    };
  }
}

export const auditLogService = null;