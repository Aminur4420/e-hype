import React, { useEffect, useState } from 'react';
import { FileText, Search, Clock, User, Activity, AlertCircle, Shield, Package } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { toast } from 'sonner';
import { AdminActivityLog, fetchAdminLogs } from '../services/dashboardApi';

const AdminLogs: React.FC = () => {
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadLogs = async () => {
      try {
        setLogs(await fetchAdminLogs());
      } catch (error) {
        console.error('Failed to load admin logs:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load admin logs');
      } finally {
        setLoading(false);
      }
    };

    void loadLogs();
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'create': return <Package className="text-green-500" size={16} />;
      case 'update': return <Activity className="text-blue-500" size={16} />;
      case 'delete': return <AlertCircle className="text-red-500" size={16} />;
      case 'auth': return <Shield className="text-purple-500" size={16} />;
      default: return <FileText className="text-zinc-400" size={16} />;
    }
  };

  const filteredLogs = logs.filter(l => 
    l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.adminEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.details.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Activity Logs</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Audit trail of admin actions</p>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-grow md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
              />
            </div>
          </div>
        </div>

        <div className="minimal-card overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                  <th className="px-8 py-5">Action</th>
                  <th className="px-8 py-5">Admin</th>
                  <th className="px-8 py-5">Details</th>
                  <th className="px-8 py-5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filteredLogs.length > 0 ? (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-50 transition-all">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-zinc-50 rounded-lg">
                            {getIcon(log.type)}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{log.action}</p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{log.target}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2">
                          <User size={14} className="text-zinc-400" />
                          <p className="text-xs font-medium text-zinc-600">{log.adminEmail}</p>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-xs text-zinc-400 max-w-xs truncate">{log.details}</p>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2 text-zinc-400">
                          <Clock size={14} />
                          <p className="text-xs font-medium">{new Date(log.timestamp).toLocaleString()}</p>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <FileText size={48} className="text-zinc-100" />
                        <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">No activity logs found</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogs;
