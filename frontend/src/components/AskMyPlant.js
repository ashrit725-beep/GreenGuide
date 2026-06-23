import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Leaf } from "lucide-react";
import api from "../lib/api";

const SESSION = "default";

export default function AskMyPlant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I'm your GreenGuide copilot 🌱 Ask me anything about caring for your plants." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.post("/ai/chat", { message: text, session_id: SESSION });
      setMessages((m) => [...m, { role: "assistant", content: res.data.reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't reach the garden right now. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        data-testid="ask-plant-toggle"
        className="fixed bottom-24 right-6 z-[60] h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 hover:scale-105 transition-all duration-300"
        aria-label="Ask GreenGuide"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" strokeWidth={1.5} />}
      </button>

      {open && (
        <div
          data-testid="ask-plant-panel"
          className="fixed bottom-40 right-6 z-[60] w-[92vw] max-w-sm h-[26rem] bg-card rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden animate-float-up"
        >
          <div className="flex items-center gap-2 px-4 py-3 bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" strokeWidth={1.5} />
            <div>
              <p className="font-serif text-lg leading-none">GreenGuide Copilot</p>
              <p className="text-xs opacity-80">Garden & farm AI assistant</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap ${
                    m.role === "user" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-muted-foreground px-1">GreenGuide is thinking…</div>}
            <div ref={endRef} />
          </div>

          <div className="p-3 border-t border-border flex items-center gap-2">
            <input
              data-testid="ask-plant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about your plants…"
              className="flex-1 bg-muted rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              onClick={send}
              data-testid="ask-plant-send"
              className="h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-50"
              disabled={loading}
            >
              <Send className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
