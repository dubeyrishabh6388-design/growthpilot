import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { CheckSquare, Plus, Clock, User, Tag, CheckCircle2 } from 'lucide-react';

export const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('MEDIUM');

  const loadTasks = async () => {
    try {
      const data = await api.getTasks(filterStatus || undefined);
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [filterStatus]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await api.updateTaskStatus(taskId, newStatus);
      await loadTasks();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'URGENT':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-orange-100 text-orange-800 border-orange-200';
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
            Campaign Tasks & Workflows
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Accountability tracking: owners, deadlines, priority, and links to SEO findings and content items.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full sm:w-auto px-3.5 sm:px-4 py-2 rounded-full bg-white border border-[#dce5dc] text-xs font-semibold text-[#111814] focus:outline-none shadow-xs"
          >
            <option value="">All Task Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Done</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="bg-[#edf2ee] border border-[#dce5dc] rounded-2xl p-5 hover:border-orange-500/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getPriorityBadge(task.priority)}`}>
                  {task.priority}
                </span>
                {task.linkedEntityType && (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white border border-[#dce5dc] text-[#55635a] font-mono">
                    Linked: {task.linkedEntityType}
                  </span>
                )}
                {task.dueAt && (
                  <span className="text-xs text-[#55635a] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#6b7a70]" />
                    Due {new Date(task.dueAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              <div className="text-sm font-bold text-[#111814]">{task.title}</div>
              {task.description && (
                <div className="text-xs text-[#55635a] line-clamp-1">{task.description}</div>
              )}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-xs text-[#55635a] flex items-center gap-1.5 font-medium">
                <User className="w-3.5 h-3.5 text-orange-500" />
                <span>{task.assigneeName}</span>
              </div>

              <select
                value={task.status}
                onChange={(e) => handleStatusChange(task.id, e.target.value)}
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#dce5dc] text-xs font-bold text-[#111814] focus:outline-none shadow-xs"
              >
                <option value="TODO">TO DO</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="IN_REVIEW">IN REVIEW</option>
                <option value="DONE">DONE</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="p-8 text-center text-[#55635a] bg-white border border-[#dce5dc] rounded-2xl">
            No tasks found.
          </div>
        )}
      </div>
    </div>
  );
};
