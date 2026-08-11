import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are a task execution agent. Given a task, respond with ONLY a JSON object (no markdown, no extra text):

{
  "steps": [
    {"title": "Step title", "result": "Detailed content for this step"},
    {"title": "Step 2 title", "result": "Detailed content"},
    {"title": "Step 3 title", "result": "Detailed content"}
  ],
  "summary": "A one-paragraph summary of the complete task output"
}

Use 3-5 steps. Keep each result concise (under 150 words). No markdown fences, just raw JSON.`;

const C = {
  bg: "#0a0a0f", panel: "#111118", border: "#1e1e2e",
  accent: "#7c3aed", accentGlow: "#7c3aed33", accentLight: "#a78bfa",
  green: "#10b981", greenGlow: "#10b98122", text: "#e2e8f0",
  muted: "#64748b", yellow: "#f59e0b", red: "#ef4444",
};

function Spinner() {
  const [f, setF] = useState(0);
  const fr = ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"];
  useEffect(() => {
    const t = setInterval(() => setF(x => (x+1)%fr.length), 80);
    return () => clearInterval(t);
  }, []);
  return <span style={{ color: C.accentLight }}>{fr[f]}</span>;
}

function StepCard({ step, index, visible }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (visible) {
      const t = setTimeout(() => setShow(true), index * 150);
      return () => clearTimeout(t);
    }
  }, [visible]);

  if (!show) return null;
  return (
    <div style={{ border: `1px solid ${C.green}`, borderRadius: 8, overflow: "hidden",
      animation: "si 0.35s ease forwards", marginBottom: 8 }}>
      <div style={{ background: C.greenGlow, padding: "10px 14px",
        borderBottom: `1px solid ${C.border}`, display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ width: 22, height: 22, borderRadius: "50%", background: C.green,
          color: "#fff", fontSize: 11, fontWeight: 700, display: "flex",
          alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✓</div>
        <span style={{ fontFamily: "monospace", fontSize: 13, color: C.text, fontWeight: 700 }}>
          {step.title}
        </span>
      </div>
      <div style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: 12,
        lineHeight: 1.75, color: C.text, whiteSpace: "pre-wrap", background: "#0d1117" }}>
        {step.result}
      </div>
    </div>
  );
}

export default function Agent() {
  const [task, setTask] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | loading | done | error
  const [data, setData] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [rawErr, setRawErr] = useState("");
  const bottom = useRef(null);

  useEffect(() => {
    if (phase === "done") bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [phase]);

  const run = async () => {
    if (!task.trim()) return;
    setPhase("loading"); setData(null); setErrMsg(""); setRawErr("");

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 4000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: task }],
        }),
      });

      const json = await res.json();

      if (json.error) throw new Error(json.error.message);

      const text = (json.content || []).map(b => b.text || "").join("").trim();
      setRawErr(text); // store for debug

      // Extract JSON
      let parsed;
      try { parsed = JSON.parse(text); } catch {
        const m = text.match(/\{[\s\S]*\}/);
        if (m) parsed = JSON.parse(m[0]);
        else throw new Error("No JSON found in response");
      }

      if (!parsed.steps?.length) throw new Error("Response missing steps array");
      setData(parsed);
      setPhase("done");
    } catch (e) {
      setErrMsg(e.message);
      setPhase("error");
    }
  };

  const reset = () => {
    setPhase("idle"); setTask(""); setData(null); setErrMsg(""); setRawErr("");
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text,
      fontFamily: "'JetBrains Mono','Fira Code',monospace", padding: "28px 16px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@800&family=JetBrains+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        textarea { resize: none; }
        textarea:focus { outline: none; }
        @keyframes si { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .si { animation: si 0.35s ease forwards; }
        button:hover { filter: brightness(1.15); }
      `}</style>

      <div style={{ maxWidth: 680, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, letterSpacing: -1 }}>
            <span style={{ color: C.accentLight }}>MULTI</span>
            <span style={{ color: C.text }}>-STEP</span>
            <span style={{ color: C.muted }}> AGENT</span>
          </div>
          <div style={{ color: C.muted, fontSize: 10, letterSpacing: 2, marginTop: 4 }}>
            POWERED BY CLAUDE · PLAN → EXECUTE → COMPLETE
          </div>
        </div>

        {/* Input Panel */}
        <div style={{ border: `1px solid ${phase === "loading" ? C.accent : C.border}`,
          borderRadius: 10, padding: 16, marginBottom: 16, background: C.panel,
          transition: "all 0.3s", boxShadow: phase === "loading" ? `0 0 24px ${C.accentGlow}` : "none" }}>
          <div style={{ fontSize: 10, color: C.muted, letterSpacing: 1, marginBottom: 8 }}>TASK</div>
          <textarea rows={3} value={task} onChange={e => setTask(e.target.value)}
            disabled={phase === "loading"}
            placeholder="e.g. Create a 30-day fitness plan for a beginner..."
            style={{ width: "100%", background: "transparent", border: "none",
              color: C.text, fontSize: 14, fontFamily: "inherit", lineHeight: 1.6 }} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
            {(phase === "done" || phase === "error") && (
              <button onClick={reset}
                style={{ background: "transparent", border: `1px solid ${C.border}`,
                  color: C.muted, padding: "7px 16px", borderRadius: 6, cursor: "pointer",
                  fontSize: 11, fontFamily: "inherit", letterSpacing: 1 }}>RESET</button>
            )}
            <button onClick={run} disabled={phase === "loading" || !task.trim()}
              style={{ background: phase === "loading" ? "transparent" : C.accent,
                border: `1px solid ${C.accent}`,
                color: phase === "loading" ? C.accentLight : "#fff",
                padding: "7px 20px", borderRadius: 6,
                cursor: phase === "loading" || !task.trim() ? "not-allowed" : "pointer",
                fontSize: 11, fontFamily: "inherit", fontWeight: 700, letterSpacing: 1,
                opacity: !task.trim() ? 0.5 : 1,
                display: "flex", alignItems: "center", gap: 7 }}>
              {phase === "loading" ? <><Spinner /> RUNNING...</> : "▶ RUN AGENT"}
            </button>
          </div>
        </div>

        {/* Loading State */}
        {phase === "loading" && (
          <div className="si" style={{ border: `1px solid ${C.border}`, borderRadius: 8,
            padding: "16px 20px", background: C.panel, display: "flex", gap: 12, alignItems: "center" }}>
            <Spinner />
            <div>
              <div style={{ fontSize: 13, color: C.accentLight }}>Agent is working...</div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                Planning and executing your task
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {phase === "done" && data && (
          <div className="si">
            <div style={{ fontSize: 10, color: C.muted, letterSpacing: 1, marginBottom: 12 }}>
              STEPS — {data.steps.length} COMPLETED
            </div>
            {data.steps.map((s, i) => (
              <StepCard key={i} step={s} index={i} visible={true} />
            ))}

            {/* Summary */}
            {data.summary && (
              <div style={{ border: `1px solid ${C.green}`, borderRadius: 10, padding: 18,
                background: C.greenGlow, marginTop: 8, animation: "si 0.4s ease forwards" }}>
                <div style={{ fontSize: 10, color: C.green, letterSpacing: 2, marginBottom: 10 }}>
                  ✓ SUMMARY
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.8 }}>{data.summary}</div>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {phase === "error" && (
          <div style={{ border: `1px solid ${C.red}`, borderRadius: 8, padding: 16,
            background: "#ef444411", color: C.red, fontSize: 13 }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>✗ Error</div>
            <div>{errMsg}</div>
            {rawErr && (
              <details style={{ marginTop: 12 }}>
                <summary style={{ cursor: "pointer", color: C.muted, fontSize: 11 }}>
                  Raw response (debug)
                </summary>
                <pre style={{ marginTop: 8, fontSize: 10, color: C.muted,
                  whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{rawErr}</pre>
              </details>
            )}
          </div>
        )}

        <div ref={bottom} />
      </div>
    </div>
  );
}
