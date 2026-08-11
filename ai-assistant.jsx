import { useState, useRef, useEffect } from "react";

const C = {
  bg: "#0d0d14", panel: "#13131f", border: "#1f1f32",
  accent: "#6366f1", accentGlow: "#6366f122", accentLight: "#818cf8",
  user: "#1e1b4b", userBorder: "#4338ca",
  text: "#e2e8f0", muted: "#64748b", red: "#ef4444",
  green: "#10b981",
};

function Spinner() {
  const [f, setF] = useState(0);
  const fr = ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"];
  useEffect(() => {
    const t = setInterval(() => setF(x => (x+1) % fr.length), 80);
    return () => clearInterval(t);
  }, []);
  return <span style={{ color: C.accentLight }}>{fr[f]}</span>;
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display: "flex", justifyContent: isUser ? "flex-end" : "flex-start",
      marginBottom: 16, animation: "si 0.25s ease forwards",
    }}>
      {!isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: "50%", background: C.accent,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 14, flexShrink: 0, marginRight: 10, marginTop: 2,
          boxShadow: `0 0 12px ${C.accentGlow}`,
        }}>✦</div>
      )}
      <div style={{
        maxWidth: "75%", padding: "12px 16px", borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
        background: isUser ? C.user : C.panel,
        border: `1px solid ${isUser ? C.userBorder : C.border}`,
        fontSize: 14, lineHeight: 1.7, color: C.text,
        whiteSpace: "pre-wrap", wordBreak: "break-word",
      }}>
        {msg.content}
      </div>
      {isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: "50%", background: C.userBorder,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 12, flexShrink: 0, marginLeft: 10, marginTop: 2, color: "#fff",
        }}>U</div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", marginBottom: 16 }}>
      <div style={{
        width: 32, height: 32, borderRadius: "50%", background: C.accent,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 14, flexShrink: 0, marginRight: 10,
        boxShadow: `0 0 12px ${C.accentGlow}`,
      }}>✦</div>
      <div style={{
        padding: "12px 18px", borderRadius: "18px 18px 18px 4px",
        background: C.panel, border: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", gap: 8,
      }}>
        <Spinner />
        <span style={{ fontSize: 13, color: C.muted }}>thinking...</span>
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  "Explain quantum computing simply",
  "Write a cold email template",
  "Help me plan a startup idea",
  "What is machine learning?",
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  };

  const send = async (text) => {
    const content = (text || input).trim();
    if (!content || loading) return;

    const newMessages = [...messages, { role: "user", content }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setError("");
    if (textareaRef.current) textareaRef.current.style.height = "44px";

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1024,
          system: "You are a helpful, friendly AI assistant. Give clear, concise, and useful responses. Use plain text without excessive markdown.",
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      const reply = data.content.map(b => b.text || "").join("").trim();
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => { setMessages([]); setError(""); };

  const isEmpty = messages.length === 0;

  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column",
      background: C.bg, color: C.text,
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        textarea { resize: none; font-family: inherit; }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        @keyframes si { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .si { animation: si 0.25s ease forwards; }
        button { cursor: pointer; border: none; background: none; }
        button:disabled { cursor: not-allowed; opacity: 0.5; }
      `}</style>

      {/* Header */}
      <div style={{
        padding: "14px 20px", borderBottom: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: C.panel, flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%", background: C.accent,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, boxShadow: `0 0 16px ${C.accentGlow}`,
          }}>✦</div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, letterSpacing: -0.3 }}>
              AI Assistant
            </div>
            <div style={{ fontSize: 11, color: C.green, display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, display: "inline-block" }} />
              Online
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat} style={{
            fontSize: 12, color: C.muted, padding: "5px 12px",
            border: `1px solid ${C.border}`, borderRadius: 6,
            fontFamily: "inherit", transition: "color 0.2s",
          }}>Clear</button>
        )}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 16px" }}>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>

          {/* Welcome */}
          {isEmpty && (
            <div className="si" style={{ textAlign: "center", paddingTop: 40 }}>
              <div style={{
                width: 60, height: 60, borderRadius: "50%", background: C.accent,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26, margin: "0 auto 16px", boxShadow: `0 0 30px ${C.accentGlow}`,
              }}>✦</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
                How can I help?
              </div>
              <div style={{ color: C.muted, fontSize: 14, marginBottom: 32 }}>
                Ask me anything — I'm here to assist.
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {SUGGESTIONS.map((s, i) => (
                  <button key={i} onClick={() => send(s)} style={{
                    padding: "9px 16px", border: `1px solid ${C.border}`,
                    borderRadius: 20, fontSize: 13, color: C.text,
                    background: C.panel, fontFamily: "inherit",
                    transition: "border-color 0.2s, background 0.2s",
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = C.accentLight; e.target.style.background = C.accentGlow; }}
                  onMouseLeave={e => { e.target.style.borderColor = C.border; e.target.style.background = C.panel; }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => <Message key={i} msg={m} />)}
          {loading && <TypingIndicator />}

          {error && (
            <div style={{
              padding: "10px 14px", background: "#ef444411",
              border: `1px solid ${C.red}`, borderRadius: 8,
              color: C.red, fontSize: 13, marginBottom: 12,
            }}>
              ✗ {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{
        padding: "12px 16px", borderTop: `1px solid ${C.border}`,
        background: C.panel, flexShrink: 0,
      }}>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          <div style={{
            display: "flex", alignItems: "flex-end", gap: 10,
            border: `1px solid ${loading ? C.accent : C.border}`,
            borderRadius: 14, padding: "8px 8px 8px 16px",
            background: C.bg, transition: "border-color 0.3s",
            boxShadow: loading ? `0 0 20px ${C.accentGlow}` : "none",
          }}>
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(); }}
              onKeyDown={handleKey}
              disabled={loading}
              placeholder="Message AI Assistant... (Enter to send)"
              style={{
                flex: 1, background: "transparent", border: "none",
                color: C.text, fontSize: 14, lineHeight: 1.6,
                minHeight: 44, paddingTop: 10,
              }}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              style={{
                width: 38, height: 38, borderRadius: 10,
                background: loading || !input.trim() ? C.border : C.accent,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, flexShrink: 0, transition: "background 0.2s",
                boxShadow: !loading && input.trim() ? `0 0 12px ${C.accentGlow}` : "none",
              }}
            >
              {loading ? <Spinner /> : "↑"}
            </button>
          </div>
          <div style={{ textAlign: "center", fontSize: 10, color: C.muted, marginTop: 8 }}>
            Shift+Enter for new line · Powered by Claude
          </div>
        </div>
      </div>
    </div>
  );
}
