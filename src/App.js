import React, { useState, useEffect } from "react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const STORAGE_KEY = "blood_finder_donors";

function getDonors() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function saveDonors(d) { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); }

function daysSince(dateStr) {
  if (!dateStr) return null;
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}
function eligibilityBadge(lastDate) {
  const d = daysSince(lastDate);
  if (d === null) return { label: "Never donated", color: "#22c55e", ok: true };
  if (d >= 90) return { label: `Eligible (${d}d ago)`, color: "#22c55e", ok: true };
  return { label: `Wait ${90 - d}d more`, color: "#f97316", ok: false };
}

export default function BloodFinder() {
  const [tab, setTab] = useState("search");
  const [donors, setDonors] = useState([]);
  const [search, setSearch] = useState({ blood: "", city: "" });
  const [copiedId, setCopiedId] = useState(null);
  const [pulse, setPulse] = useState(true);

  // Register
  const [form, setForm] = useState({ name: "", phone: "", blood: "", city: "", lastDonate: "" });
  const [formErrors, setFormErrors] = useState({});
  const [regSuccess, setRegSuccess] = useState(false);


  useEffect(() => {
    setDonors(getDonors());
    const t = setInterval(() => setPulse(p => !p), 900);
    return () => clearInterval(t);
  }, []);

  const filtered = donors.filter(d => {
    const bg = !search.blood || d.blood === search.blood;
    const cy = !search.city || d.city.toLowerCase().includes(search.city.toLowerCase());
    return bg && cy;
  });

  function validateForm(f) {
    const e = {};
    if (!f.name.trim()) e.name = "Name is required";
    if (!/^\+?[\d\s\-]{7,15}$/.test(f.phone)) e.phone = "Enter a valid phone number";
    if (!f.blood) e.blood = "Select blood group";
    if (!f.city.trim()) e.city = "City is required";
    return e;
  }

  function handleRegister() {
    const e = validateForm(form);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    const newDonor = { ...form, id: Date.now(), registeredAt: new Date().toISOString() };
    const updated = [newDonor, ...donors];
    setDonors(updated); saveDonors(updated);
    setForm({ name: "", phone: "", blood: "", city: "", lastDonate: "" });
    setFormErrors({});
    setRegSuccess(true);
    setTimeout(() => setRegSuccess(false), 3500);
  }

  const TABS = [
    ["search", "🔍 Find"],
    ["register", "➕ Register"],
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0f0a0a", fontFamily: "'Inter', system-ui, sans-serif", color: "#f0e8e8" }}>

      {/* Header */}
      <header style={{ background: "linear-gradient(135deg, #7f0000 0%, #1a0000 100%)", borderBottom: "2px solid #c0392b" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "22px 20px 14px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 36, lineHeight: 1, filter: `drop-shadow(0 0 ${pulse ? 12 : 4}px #ff4444)`, transition: "filter 0.9s" }}>🩸</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#fff" }}>BloodConnect</h1>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#ffaaaa" }}>Find donors · Save lives · Register today</p>
          </div>
          <div style={{ marginLeft: "auto", background: "#c0392b22", border: "1px solid #c0392b", borderRadius: 8, padding: "5px 12px", fontSize: 12, color: "#ff8888", whiteSpace: "nowrap" }}>
            {donors.length} donors
          </div>
        </div>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 20px", display: "flex", gap: 2 }}>
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{
              padding: "9px 16px", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
              background: tab === key ? "#fff" : "transparent",
              color: tab === key ? "#7f0000" : "#ffaaaa",
              borderRadius: "8px 8px 0 0", transition: "all 0.2s",
            }}>{label}</button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: "0 auto", padding: "28px 20px" }}>

        {/* ── FIND TAB ── */}
        {tab === "search" && (
          <div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
              <div style={{ flex: "1 1 160px" }}>
                <label style={labelStyle}>Blood Group</label>
                <select value={search.blood} onChange={e => setSearch(s => ({ ...s, blood: e.target.value }))} style={selectStyle}>
                  <option value="">All groups</option>
                  {BLOOD_GROUPS.map(b => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div style={{ flex: "2 1 220px" }}>
                <label style={labelStyle}>City / Area</label>
                <input value={search.city} onChange={e => setSearch(s => ({ ...s, city: e.target.value }))}
                  placeholder="Search city…" style={{ ...inputStyle(false), boxSizing: "border-box" }} />
              </div>
              {(search.blood || search.city) && (
                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <button onClick={() => setSearch({ blood: "", city: "" })} style={ghostBtn}>Clear</button>
                </div>
              )}
            </div>

            {donors.length === 0 ? (
              <EmptyState icon="🩸" title="No donors yet" sub="Be the first — register as a donor!" />
            ) : filtered.length === 0 ? (
              <EmptyState icon="😔" title="No donors match" sub="Try a different blood group or city." />
            ) : (
              <div>
                <p style={{ fontSize: 13, color: "#7a4a4a", marginBottom: 14 }}>{filtered.length} donor{filtered.length !== 1 ? "s" : ""} found</p>
                <div style={{ display: "grid", gap: 12 }}>
                  {filtered.map(d => {
                    const badge = eligibilityBadge(d.lastDonate);
                    return (
                      <div key={d.id} style={{
                        background: "linear-gradient(135deg,#1a0a0a,#2a0e0e)",
                        border: `1.5px solid ${badge.ok ? "#3a1a1a" : "#3a2a0a"}`,
                        borderRadius: 12, padding: "16px 20px",
                        display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14,
                      }}>
                        <div style={{ width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg,#c0392b,#7f0000)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 800, color: "#fff", flexShrink: 0, boxShadow: "0 0 14px #c0392b55" }}>{d.blood}</div>
                        <div style={{ flex: 1, minWidth: 140 }}>
                          <div style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{d.name}</div>
                          <div style={{ fontSize: 12, color: "#a07070", marginTop: 2 }}>📍 {d.city}</div>
                        </div>
                        <PhoneBox phone={d.phone} id={d.id} copiedId={copiedId} setCopiedId={setCopiedId} />
                        <div style={{ padding: "5px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: badge.ok ? "#0a2a0a" : "#2a1a00", color: badge.color, border: `1px solid ${badge.color}44`, flexShrink: 0 }}>{badge.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── REGISTER TAB ── */}
        {tab === "register" && (
          <div style={{ maxWidth: 520 }}>
            <h2 style={sectionTitle}>Register as a Donor</h2>
            <p style={sectionSub}>Your info appears instantly in the donor list.</p>
            {regSuccess && <Banner color="#22c55e" bg="#0a2a0a">✅ Registered! You're now visible to people searching for donors.</Banner>}
            <FormFields form={form} setForm={setForm} errors={formErrors} />
            <button onClick={handleRegister} style={{ width: "100%", padding: "13px", background: "linear-gradient(135deg,#c0392b,#7f0000)", border: "none", borderRadius: 10, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 18px #c0392b44" }}>
              🩸 Register as Donor
            </button>
            <p style={{ fontSize: 12, color: "#5a3a3a", marginTop: 14, lineHeight: 1.6 }}>By registering, you agree to be contacted by people searching for donors. Your phone number will be visible in search results.</p>
          </div>
        )}

      </main>

      <footer style={{ borderTop: "1px solid #2a0a0a", padding: "16px", textAlign: "center", color: "#5a3a3a", fontSize: 13 }}>
        BloodConnect — Connecting donors with those in need 🩸
      </footer>
    </div>
  );
}

// ── Sub-components ──

function PhoneBox({ phone, id, copiedId, setCopiedId }) {
  return (
    <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
      <span style={{ padding: "7px 10px", background: "#c0392b22", border: "1.5px solid #c0392b", borderRight: "none", borderRadius: "8px 0 0 8px", color: "#ff8888", fontSize: 13 }}>📞</span>
      <input readOnly value={phone} onFocus={e => e.target.select()} onClick={e => e.target.select()}
        style={{ padding: "7px 8px", background: "#1a0505", border: "1.5px solid #c0392b", borderLeft: "none", borderRight: "none", color: "#fff", fontSize: 13, fontWeight: 700, width: 115, outline: "none", cursor: "text" }} />
      <button onClick={e => {
        const input = e.currentTarget.previousSibling;
        input.select(); input.setSelectionRange(0, 99999);
        let ok = false;
        try { ok = document.execCommand("copy"); } catch {}
        if (!ok) try { navigator.clipboard.writeText(phone); } catch {}
        setCopiedId(id); setTimeout(() => setCopiedId(null), 2000);
      }} style={{ padding: "7px 10px", cursor: "pointer", fontSize: 12, fontWeight: 800, background: copiedId === id ? "#14532d" : "#2a0a0a", border: `1.5px solid ${copiedId === id ? "#22c55e" : "#c0392b"}`, borderRadius: "0 8px 8px 0", color: copiedId === id ? "#22c55e" : "#ff8888", transition: "all 0.2s", whiteSpace: "nowrap" }}>
        {copiedId === id ? "✓" : "Copy"}
      </button>
    </div>
  );
}

function FormFields({ form, setForm, errors }) {
  return (
    <>
      <Field label="Full Name" error={errors.name}>
        <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Your full name" style={inputStyle(errors.name)} />
      </Field>
      <Field label="Phone Number" error={errors.phone}>
        <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+880 17XX XXXXXX" style={inputStyle(errors.phone)} />
      </Field>
      <Field label="Blood Group" error={errors.blood}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {BLOOD_GROUPS.map(b => (
            <button key={b} onClick={() => setForm(f => ({ ...f, blood: b }))} style={{ padding: "7px 14px", border: `2px solid ${form.blood === b ? "#c0392b" : "#3a1a1a"}`, borderRadius: 8, background: form.blood === b ? "#c0392b" : "#1a0a0a", color: form.blood === b ? "#fff" : "#a07070", fontWeight: 700, cursor: "pointer", fontSize: 13, transition: "all 0.15s" }}>{b}</button>
          ))}
        </div>
        {errors.blood && <div style={{ color: "#f97316", fontSize: 12, marginTop: 6 }}>{errors.blood}</div>}
      </Field>
      <Field label="City / Area" error={errors.city}>
        <input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Dhaka, Chittagong, Sylhet…" style={inputStyle(errors.city)} />
      </Field>
      <Field label="Last Donation Date (optional)">
        <input type="date" value={form.lastDonate || ""} onChange={e => setForm(f => ({ ...f, lastDonate: e.target.value }))} max={new Date().toISOString().split("T")[0]} style={{ ...inputStyle(false), colorScheme: "dark" }} />
      </Field>
    </>
  );
}

function Field({ label, error, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={labelStyle}>{label}</label>
      {children}
      {error && <div style={{ color: "#f97316", fontSize: 12, marginTop: 5 }}>{error}</div>}
    </div>
  );
}


function Banner({ color, bg, children }) {
  return <div style={{ background: bg, border: `1.5px solid ${color}`, borderRadius: 10, padding: "12px 16px", marginBottom: 18, color, fontWeight: 600, fontSize: 14 }}>{children}</div>;
}

function EmptyState({ icon, title, sub }) {
  return (
    <div style={{ textAlign: "center", padding: "56px 20px", color: "#7a4a4a" }}>
      <div style={{ fontSize: 50, marginBottom: 12 }}>{icon}</div>
      <p style={{ fontSize: 16, margin: 0, color: "#a07070" }}>{title}</p>
      <p style={{ fontSize: 13, margin: "8px 0 0" }}>{sub}</p>
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 11, color: "#ff8888", marginBottom: 7, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 };
const selectStyle = { width: "100%", padding: "10px 12px", background: "#1a0a0a", border: "1.5px solid #5a1a1a", borderRadius: 8, color: "#f0e8e8", fontSize: 14 };
const ghostBtn = { padding: "10px 16px", background: "#1a0a0a", border: "1.5px solid #3a1a1a", borderRadius: 8, color: "#a07070", cursor: "pointer", fontSize: 14, fontWeight: 600 };
const primaryBtn = { padding: "11px 20px", background: "linear-gradient(135deg,#c0392b,#7f0000)", border: "none", borderRadius: 8, color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", boxShadow: "0 3px 14px #c0392b44" };
const sectionTitle = { margin: "0 0 4px", fontSize: 21, fontWeight: 800, color: "#fff" };
const sectionSub = { margin: "0 0 22px", color: "#7a4a4a", fontSize: 13 };

function inputStyle(hasError) {
  return { width: "100%", padding: "10px 13px", background: "#1a0a0a", border: `1.5px solid ${hasError ? "#f97316" : "#3a1a1a"}`, borderRadius: 8, color: "#f0e8e8", fontSize: 14, boxSizing: "border-box", outline: "none" };
}
