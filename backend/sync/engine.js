export class SyncEngine {
  pull() {
    return { status: 'ok', data: [], timestamp: null };
  }

  push(data) {
    return { status: 'ok', applied: (data?.changes || []).length };
  }

  status() {
    return { status: 'idle', last_sync: null, pending: 0 };
  }
}
