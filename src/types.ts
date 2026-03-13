export interface Task {
  id: string;
  title: string;
  description?: string;
  category: 'Work' | 'Study' | 'Personal';
  deadline?: string;
  completed: boolean;
  created_at: string;
  completed_at?: string;
}

export interface AISuggestion {
  id: string;
  type: 'priority' | 'breakdown' | 'tip';
  content: string;
  taskId?: string;
}
