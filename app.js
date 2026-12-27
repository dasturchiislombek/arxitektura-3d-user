:root {
  --bg: #070b14;
  --card: rgba(15, 23, 42, 0.86);
  --border: rgba(148, 163, 184, 0.22);
  --text: #f8fafc;
  --muted: #94a3b8;
  --accent: #3b82f6;
  --accent2: #10b981;
}
* { box-sizing: border-box; touch-action: none; }
body {
  margin: 0;
  font-family: "Segoe UI", system-ui, Arial, sans-serif;
  background: radial-gradient(circle at top right, #172554, var(--bg) 55%);
  color: var(--text);
  overflow: hidden;
}
canvas#threeCanvas, body > canvas {
  position: fixed;
  inset: 0;
  z-index: 1;
  display: block;
}
.mb-8 { margin-bottom: 8px; }
.mt-0 { margin-top: 0; }

.modal-backdrop {
  position: fixed; inset: 0; z-index: 100;
  display: grid; place-items: center; padding: 16px;
  background: rgba(2, 6, 23, 0.88); backdrop-filter: blur(12px);
}
.modal-card {
  width: min(520px, 100%); padding: 24px; border-radius: 22px;
  background: var(--card); border: 1px solid var(--border); text-align: center;
}
.modal-badge {
  display: inline-block; padding: 5px 12px; border-radius: 999px;
  background: rgba(59,130,246,0.2); color: #93c5fd; font-size: 12px; font-weight: 700;
}
.modal-card h2 { margin: 12px 0 6px; font-size: 22px; }
.modal-card p { margin: 0 0 18px; color: var(--muted); font-size: 13px; }
.role-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.role-btn {
  padding: 18px 14px; border-radius: 16px; border: 1px solid var(--border);
  background: rgba(30, 41, 59, 0.78); color: var(--text); cursor: pointer;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
}
.role-btn:hover { border-color: #60a5fa; transform: translateY(-2px); }
.role-ico {
  width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center;
  background: rgba(59,130,246,0.22); color: #93c5fd; font-weight: 800; font-size: 15px;
}
.role-btn small { color: var(--muted); font-size: 11px; }

.topbar {
  position: fixed; top: 12px; left: 12px; right: 12px; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  pointer-events: none; flex-wrap: wrap;
}
.brand {
  pointer-events: auto; display: flex; align-items: center; gap: 10px;
  padding: 9px 13px; border-radius: 14px;
  background: var(--card); backdrop-filter: blur(14px); border: 1px solid var(--border);
}
.brand-badge {
  width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center;
  background: linear-gradient(135deg, var(--accent), var(--accent2)); font-weight: 800; font-size: 12px;
}
.brand-title { font-weight: 700; font-size: 13px; }
.brand-sub { font-size: 11px; color: #93c5fd; }

.top-actions { pointer-events: auto; display: flex; gap: 6px; flex-wrap: wrap; }
.pill-btn {
  padding: 9px 12px; border-radius: 11px; border: 1px solid var(--border);
  background: var(--card); color: var(--text); font-weight: 600; font-size: 12px; cursor: pointer;
}
.pill-btn.active { background: linear-gradient(135deg, var(--accent), #1d4ed8); border-color: transparent; }

#panel {
  position: fixed; top: 72px; left: 12px; z-index: 25;
  width: 320px; max-height: calc(100vh - 155px); overflow-y: auto;
  padding: 13px; border-radius: 18px;
  background: var(--card); backdrop-filter: blur(16px); border: 1px solid var(--border);
}
.sec-title {
  font-size: 11px; text-transform: uppercase; letter-spacing: 0.7px;
  color: var(--muted); margin: 10px 0 6px; font-weight: 700;
}
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; }
label { display: block; font-size: 11px; color: var(--muted); margin-bottom: 3px; }
input, select {
  width: 100%; padding: 7px 8px; border-radius: 10px;
  border: 1px solid var(--border); background: rgba(2,6,23,0.7); color: var(--text); font-size: 12px;
}
input[type="color"] { padding: 2px; height: 32px; cursor: pointer; }
.btn {
  width: 100%; padding: 9px 10px; border-radius: 10px; border: 1px solid var(--border);
  background: #1e293b; color: var(--text); font-weight: 600; font-size: 12px; cursor: pointer;
}
.play-btn {
  background: linear-gradient(135deg, var(--accent2), #059669);
  border: none; font-weight: 700; font-size: 13px;
}

body.user-mode .master-only { display: none; }

.smeta-box {
  margin-top: 8px; padding: 11px; border-radius: 14px;
  background: rgba(2,6,23,0.78); border: 1px solid rgba(59,130,246,0.3);
}
.stat-row {
  display: flex; justify-content: space-between; padding: 5px 0;
  border-bottom: 1px dashed rgba(148,163,184,0.16); font-size: 12px;
}
.stat-row:last-child { border-bottom: none; }
.stat-val { font-weight: 700; color: #93c5fd; }
.total-box {
  margin-top: 8px; padding: 9px 10px; border-radius: 11px;
  background: linear-gradient(135deg, rgba(16,185,129,0.2), rgba(59,130,246,0.2));
  display: flex; justify-content: space-between; align-items: center;
}
.total-price { font-size: 14px; font-weight: 800; color: #6ee7b7; }

.plan-card {
  position: fixed;
  right: 12px;
  bottom: 92px;
  z-index: 28;
  width: min(480px, calc(100vw - 24px));
  background: #ffffff;
  color: #0f172a;
  border-radius: 16px;
  border: 2px solid #cbd5e1;
  box-shadow: 0 20px 40px rgba(0,0,0,0.4);
  overflow: hidden;
}
.plan-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 12px;
  font-weight: 700;
}
.mini-close {
  border: none;
  background: #ef4444;
  color: #fff;
  padding: 4px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 11px;
}
#planCanvas {
  width: 100%;
  height: auto;
  display: block;
  background: #fff;
}

.stage-bar {
  position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); z-index: 25;
  width: min(560px, calc(100vw - 24px)); padding: 10px 14px; border-radius: 16px;
  background: var(--card); backdrop-filter: blur(14px); border: 1px solid var(--border);
}
.stage-steps {
  display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); margin-bottom: 6px;
}
.step-dot.active { color: #60a5fa; font-weight: 700; }
#stageRange { padding: 0; accent-color: #3b82f6; cursor: pointer; }

#joyWrap {
  position: fixed; bottom: 92px; right: 20px; z-index: 28;
  width: 108px; height: 108px; border-radius: 50%;
  background: rgba(15,23,42,0.7); border: 1px solid rgba(148,163,184,0.4); display: none;
}
#joyKnob {
  position: absolute; width: 40px; height: 40px; border-radius: 50%;
  background: linear-gradient(135deg, #60a5fa, #2563eb); top: 34px; left: 34px;
}
@media (max-width: 720px) {
  #panel { width: calc(100vw - 24px); max-height: 36vh; top: auto; bottom: 88px; left: 12px; }
  .role-grid { grid-template-columns: 1fr; }
}
