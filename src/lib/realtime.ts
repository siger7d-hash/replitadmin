// Realtime client stub to prevent errors during restoration
// Realtime functionality should be migrated to Supabase Realtime if needed
export const realtime = {
  connect: async () => { },
  disconnect: () => { },
  isConnected: () => false,
  subscribeToTransactions: (callback: any) => () => { },
  subscribeToUsers: (callback: any) => () => { },
  subscribeToAgents: (callback: any) => () => { },
  subscribeToAuditLogs: (callback: any) => () => { },
  on: (event: string, callback: any) => { },
  off: (event: string, callback?: any) => { },
  emit: (event: string, data: any) => { },
};

export default realtime;
