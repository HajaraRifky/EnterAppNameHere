import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Calendar, 
  CheckCircle2, 
  Layers, 
  Plus, 
  Search, 
  Bell, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  Sparkles,
  ChevronRight,
  LogOut,
  User,
  Clock,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isToday, isFuture, parseISO } from 'date-fns';
import { Task, AISuggestion } from './types';
import { getAISuggestions } from './services/geminiService';

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick, count }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-blue-50 text-blue-600 font-medium' : 'text-slate-500 hover:bg-slate-50'
    }`}
  >
    <div className="flex items-center gap-3">
      <Icon size={20} />
      <span>{label}</span>
    </div>
    {count !== undefined && (
      <span className={`text-xs px-2 py-0.5 rounded-full ${active ? 'bg-blue-100' : 'bg-slate-100'}`}>
        {count}
      </span>
    )}
  </button>
);

interface TaskCardProps {
  key?: string | number;
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
}

const TaskCard = ({ task, onToggle, onDelete, onEdit }: TaskCardProps) => {
  const isOverdue = task.deadline && !task.completed && parseISO(task.deadline) < new Date() && !isToday(parseISO(task.deadline));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-card p-4 rounded-2xl task-card-hover group"
    >
      <div className="flex items-start gap-4">
        <button 
          onClick={() => onToggle(task.id)}
          className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
            task.completed ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 hover:border-blue-500'
          }`}
        >
          {task.completed && <CheckCircle2 size={14} />}
        </button>
        
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium text-slate-900 truncate ${task.completed ? 'line-through text-slate-400' : ''}`}>
            {task.title}
          </h3>
          {task.description && (
            <p className="text-sm text-slate-500 mt-1 line-clamp-1">{task.description}</p>
          )}
          
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md ${
              task.category === 'Work' ? 'bg-blue-100 text-blue-600' :
              task.category === 'Study' ? 'bg-purple-100 text-purple-600' :
              'bg-emerald-100 text-emerald-600'
            }`}>
              {task.category}
            </span>
            
            {task.deadline && (
              <div className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                <Clock size={12} />
                <span>{format(parseISO(task.deadline), 'MMM d, yyyy')}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(task)} className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg">
            <Edit2 size={16} />
          </button>
          <button onClick={() => onDelete(task.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestion[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Form state
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    category: 'Work' as Task['category'],
    deadline: ''
  });

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    const res = await fetch('/api/tasks');
    const data = await res.json();
    setTasks(data);
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;

    const task: Task = {
      id: Math.random().toString(36).substr(2, 9),
      ...newTask,
      completed: false,
      created_at: new Date().toISOString()
    };

    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });

    setTasks([task, ...tasks]);
    setNewTask({ title: '', description: '', category: 'Work', deadline: '' });
    setIsAdding(false);
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const updatedTask = { 
      ...task, 
      completed: !task.completed,
      completed_at: !task.completed ? new Date().toISOString() : undefined
    };

    await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedTask)
    });

    setTasks(tasks.map(t => t.id === id ? updatedTask : t));
  };

  const deleteTask = async (id: string) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    setTasks(tasks.filter(t => t.id !== id));
  };

  const getSuggestions = async () => {
    setIsAiLoading(true);
    const suggestions = await getAISuggestions(tasks);
    if (suggestions) setAiSuggestions(suggestions);
    setIsAiLoading(false);
  };

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeTab === 'Today') return matchesSearch && t.deadline && isToday(parseISO(t.deadline));
    if (activeTab === 'Upcoming') return matchesSearch && t.deadline && isFuture(parseISO(t.deadline));
    if (activeTab === 'Completed') return matchesSearch && t.completed;
    return matchesSearch;
  });

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.completed).length,
    today: tasks.filter(t => t.deadline && isToday(parseISO(t.deadline))).length,
    percent: tasks.length > 0 ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white">
            <CheckCircle2 size={24} />
          </div>
          <h1 className="text-xl font-bold font-display tracking-tight">FocusFlow</h1>
        </div>

        <nav className="flex-1 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => setActiveTab('Dashboard')} />
          <SidebarItem icon={Clock} label="Today" active={activeTab === 'Today'} onClick={() => setActiveTab('Today')} count={stats.today} />
          <SidebarItem icon={Calendar} label="Upcoming" active={activeTab === 'Upcoming'} onClick={() => setActiveTab('Upcoming')} />
          <SidebarItem icon={CheckCircle2} label="Completed" active={activeTab === 'Completed'} onClick={() => setActiveTab('Completed')} />
          
          <div className="pt-8 pb-4">
            <h4 className="px-4 text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Categories</h4>
            <SidebarItem icon={Layers} label="Work" onClick={() => {}} />
            <SidebarItem icon={Layers} label="Study" onClick={() => {}} />
            <SidebarItem icon={Layers} label="Personal" onClick={() => {}} />
          </div>
        </nav>

        <div className="pt-6 border-t border-slate-100">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
              <User size={20} className="text-slate-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">Hajara</p>
              <p className="text-xs text-slate-500 truncate">Pro Plan</p>
            </div>
            <button className="text-slate-400 hover:text-red-500">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex-1 max-w-xl relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search tasks..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all outline-none text-sm"
            />
          </div>
          
          <div className="flex items-center gap-4 ml-8">
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <button 
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-500/20"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Add Task</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto grid grid-cols-1 xl:grid-cols-3 gap-8">
            
            {/* Task List Section */}
            <div className="xl:col-span-2 space-y-8">
              {/* Stats Overview */}
              <div className="grid grid-cols-3 gap-4">
                <div className="glass-card p-5 rounded-3xl">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Progress</p>
                  <div className="flex items-end justify-between">
                    <h2 className="text-3xl font-bold text-slate-900 font-display">{stats.percent}%</h2>
                    <div className="w-12 h-12 rounded-full border-4 border-slate-100 flex items-center justify-center relative">
                      <svg className="w-full h-full -rotate-90">
                        <circle 
                          cx="24" cy="24" r="20" 
                          fill="none" stroke="currentColor" strokeWidth="4" 
                          className="text-blue-500"
                          strokeDasharray={`${(stats.percent / 100) * 125.6} 125.6`}
                        />
                      </svg>
                    </div>
                  </div>
                </div>
                <div className="glass-card p-5 rounded-3xl">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Completed</p>
                  <h2 className="text-3xl font-bold text-slate-900 font-display">{stats.completed}</h2>
                  <p className="text-xs text-slate-500 mt-1">Total tasks finished</p>
                </div>
                <div className="glass-card p-5 rounded-3xl">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Remaining</p>
                  <h2 className="text-3xl font-bold text-slate-900 font-display">{stats.total - stats.completed}</h2>
                  <p className="text-xs text-slate-500 mt-1">Tasks to go</p>
                </div>
              </div>

              {/* Task Groups */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 font-display">{activeTab}</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Sort by:</span>
                    <select className="text-xs font-medium bg-transparent border-none outline-none text-slate-600 focus:ring-0">
                      <option>Newest</option>
                      <option>Deadline</option>
                      <option>Priority</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <AnimatePresence mode="popLayout">
                    {filteredTasks.length > 0 ? (
                      filteredTasks.map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onToggle={(id) => { toggleTask(id); }} 
                          onDelete={(id) => { deleteTask(id); }}
                          onEdit={(t) => { console.log('Edit', t); }} 
                        />
                      ))
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200"
                      >
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                          <CheckCircle2 size={32} className="text-slate-300" />
                        </div>
                        <h3 className="text-slate-900 font-medium">No tasks found</h3>
                        <p className="text-slate-500 text-sm mt-1">Time to relax or add something new!</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* AI Assistant Panel */}
            <div className="space-y-6">
              <div className="glass-card p-6 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-none shadow-xl shadow-blue-500/20">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={20} className="text-blue-200" />
                  <h3 className="font-bold font-display">AI Productivity Assistant</h3>
                </div>
                <p className="text-sm text-blue-100 mb-6">
                  Get smart suggestions on how to tackle your day more efficiently.
                </p>
                <button 
                  onClick={getSuggestions}
                  disabled={isAiLoading}
                  className="w-full bg-white text-blue-600 py-3 rounded-xl font-bold text-sm hover:bg-blue-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? (
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Generate Suggestions
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Smart Insights</h4>
                <AnimatePresence>
                  {aiSuggestions.map((suggestion, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="glass-card p-4 rounded-2xl border-l-4 border-l-blue-500"
                    >
                      <div className="flex gap-3">
                        <div className="mt-1">
                          {suggestion.type === 'priority' ? <AlertCircle size={18} className="text-blue-500" /> :
                           suggestion.type === 'breakdown' ? <Layers size={18} className="text-purple-500" /> :
                           <Sparkles size={18} className="text-amber-500" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase mb-1">{suggestion.type}</p>
                          <p className="text-sm text-slate-700 leading-relaxed">{suggestion.content}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                {aiSuggestions.length === 0 && !isAiLoading && (
                  <div className="p-8 text-center bg-slate-100 rounded-3xl border border-slate-200">
                    <p className="text-xs text-slate-500">No suggestions yet. Click the button above to analyze your tasks.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Add Task Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold text-slate-900 font-display mb-6">Create New Task</h2>
                <form onSubmit={addTask} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Task Title</label>
                    <input 
                      autoFocus
                      type="text" 
                      required
                      placeholder="e.g., Design landing page"
                      value={newTask.title}
                      onChange={e => setNewTask({...newTask, title: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Description (Optional)</label>
                    <textarea 
                      placeholder="Add more details..."
                      value={newTask.description}
                      onChange={e => setNewTask({...newTask, description: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all h-24 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Category</label>
                      <select 
                        value={newTask.category}
                        onChange={e => setNewTask({...newTask, category: e.target.value as any})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all appearance-none"
                      >
                        <option>Work</option>
                        <option>Study</option>
                        <option>Personal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Due Date</label>
                      <input 
                        type="date" 
                        value={newTask.deadline}
                        onChange={e => setNewTask({...newTask, deadline: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsAdding(false)}
                      className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all"
                    >
                      Create Task
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
