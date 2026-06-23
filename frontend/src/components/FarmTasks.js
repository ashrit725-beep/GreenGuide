import { useEffect, useState, useCallback } from "react";
import { Plus, Loader2, Check, Trash2, Wand2, ClipboardList, CircleDashed } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";

const priorityStyle = {
  High: "bg-destructive/15 text-destructive",
  Medium: "bg-accent/20 text-accent",
  Low: "bg-chart-1/15 text-chart-1",
};

export default function FarmTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [adding, setAdding] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/farm/tasks");
      setTasks(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    try {
      await api.post("/farm/tasks", { title, priority });
      setTitle("");
      setPriority("Medium");
      await load();
      toast.success("Task added 🌱");
    } catch {
      toast.error("Couldn't add the task.");
    } finally {
      setAdding(false);
    }
  };

  const toggle = async (t) => {
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    try {
      await api.put(`/farm/tasks/${t.id}`, { done: !t.done });
    } catch {
      toast.error("Couldn't update the task.");
      load();
    }
  };

  const remove = async (t) => {
    setTasks((ts) => ts.filter((x) => x.id !== t.id));
    try {
      await api.delete(`/farm/tasks/${t.id}`);
    } catch {
      toast.error("Couldn't delete the task.");
      load();
    }
  };

  const suggest = async () => {
    setSuggesting(true);
    try {
      const res = await api.post("/farm/tasks/suggest");
      await load();
      if (res.data.count > 0) toast.success(`${res.data.count} smart task${res.data.count > 1 ? "s" : ""} added from field conditions.`);
      else toast.info("Your fields look healthy — no new tasks needed.");
    } catch {
      toast.error("Couldn't generate tasks.");
    } finally {
      setSuggesting(false);
    }
  };

  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <div data-testid="farm-tasks" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl font-semibold">Agronomy tasks</h3>
          <p className="text-sm text-muted-foreground">{open.length} open · {done.length} done · saved to your account</p>
        </div>
        <button
          onClick={suggest}
          disabled={suggesting}
          data-testid="task-suggest-btn"
          className="rounded-full border border-primary/30 bg-primary/5 text-primary px-5 py-2.5 text-sm font-medium hover:bg-primary/10 transition-all duration-300 flex items-center gap-2 disabled:opacity-60"
        >
          {suggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" strokeWidth={1.5} />}
          Suggest from fields
        </button>
      </div>

      <form onSubmit={addTask} className="bg-card rounded-2xl border border-border p-4 flex flex-col sm:flex-row gap-3">
        <input
          data-testid="task-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task — e.g. Soil test the north field"
          className="flex-1 rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        <div className="flex gap-2">
          {["High", "Medium", "Low"].map((p) => (
            <button type="button" key={p} onClick={() => setPriority(p)} className={`text-xs rounded-full px-3 py-1.5 border transition-all ${priority === p ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{p}</button>
          ))}
        </div>
        <button type="submit" disabled={adding} data-testid="task-add-btn" className="bg-primary text-primary-foreground rounded-xl px-5 py-3 text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" strokeWidth={1.5} />} Add
        </button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-14 bg-card rounded-2xl border border-dashed border-border">
          <ClipboardList className="h-11 w-11 mx-auto mb-3 text-secondary" strokeWidth={1.5} />
          <p className="font-serif text-xl font-semibold">No tasks yet</p>
          <p className="text-muted-foreground mt-1 text-sm">Add one above, or let GreenGuide suggest tasks from your field conditions.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {open.map((t, i) => (
            <TaskRow key={t.id} t={t} i={i} onToggle={toggle} onRemove={remove} />
          ))}
          {done.length > 0 && (
            <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground pt-4 pb-1">Completed</p>
          )}
          {done.map((t, i) => (
            <TaskRow key={t.id} t={t} i={i} onToggle={toggle} onRemove={remove} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({ t, i, onToggle, onRemove }) {
  return (
    <div data-testid={`task-row-${i}`} className={`bg-card rounded-2xl border border-border p-4 flex items-center gap-3 transition-all duration-300 ${t.done ? "opacity-55" : "hover:shadow-sm"}`}>
      <button
        onClick={() => onToggle(t)}
        data-testid={`task-toggle-${i}`}
        className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${t.done ? "bg-chart-1 border-chart-1 text-white" : "border-border hover:border-primary text-transparent"}`}
      >
        {t.done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : <CircleDashed className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${t.done ? "line-through" : ""}`}>{t.title}</p>
        {t.field && <p className="text-xs text-muted-foreground">{t.field}</p>}
      </div>
      <span className={`text-xs font-semibold rounded-full px-2.5 py-1 shrink-0 ${priorityStyle[t.priority] || priorityStyle.Medium}`}>{t.priority}</span>
      <button onClick={() => onRemove(t)} data-testid={`task-delete-${i}`} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
