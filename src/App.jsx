import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import {
  collection, onSnapshot, doc, setDoc,
  updateDoc, deleteDoc, query, orderBy, getDoc
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut, onAuthStateChanged,
  sendPasswordResetEmail
} from "firebase/auth";

// ═══════════════════════════════════════════════════════════════
//  DATOS INICIALES
// ═══════════════════════════════════════════════════════════════
const ADMIN_CREDENTIALS = { email: "admin@pelusastore.com", password: "pelusa123" };
const LOGO_URL = "/logo.jpeg";
const STORE_NAME = "Pelusa Store";

const BASE_CATEGORIES = ["Perfumes", "Ropa", "Calzado", "Belleza", "Consumibles", "Hogar", "Otros"];

const initProducts = [
  { id: 1, name: "Perfume Elegance 100ml", category: "Perfumes", priceContado: 320, priceCredito: 420, stock: 20, image: "https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&h=400&fit=crop", description: "Fragancia floral con notas de jazmín y vainilla.", active: true, offer: true },
  { id: 2, name: "Tenis Sport Air", category: "Calzado", priceContado: 650, priceCredito: 820, stock: 12, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop", description: "Comodidad y estilo para el día a día.", active: true, offer: false },
  { id: 3, name: "Blusa Casual Flores", category: "Ropa", priceContado: 280, priceCredito: 360, stock: 15, image: "https://images.unsplash.com/photo-1564557287817-3785e38ec1f5?w=400&h=400&fit=crop", description: "Tela suave, colores vivos, tallas S-XL.", active: true, offer: false },
  { id: 4, name: "Crema Hidratante Premium", category: "Belleza", priceContado: 180, priceCredito: 240, stock: 30, image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&h=400&fit=crop", description: "Hidratación profunda para todo tipo de piel.", active: true, offer: true },
  { id: 5, name: "Café Premium 250g", category: "Consumibles", priceContado: 120, priceCredito: 155, stock: 50, image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop", description: "Café de origen 100% mexicano.", active: true, offer: false },
];

const initUsers = [
  { id: "u1", name: "María López", email: "maria@mail.com", password: "123456", phone: "9981234567", address: "Calle 10 #25, Col. Centro", joinDate: "2026-04-01", role: "user" },
  { id: "u2", name: "Carlos Pérez", email: "carlos@mail.com", password: "123456", phone: "9987654321", address: "Av. Insurgentes #88", joinDate: "2026-04-15", role: "user" },
];

const initOrders = [
  {
    id: "ORD-001", userId: "u1", customerName: "María López",
    items: [{ productId: 1, name: "Perfume Elegance 100ml", qty: 1, price: 420, type: "credito" }],
    total: 420, type: "credito", status: "activo", date: "2026-05-01",
    abonos: [{ date: "2026-05-08", amount: 100, note: "Pago semana 1" }],
    saldoPendiente: 320, semanasTotal: 5, semanaActual: 1,
  },
  {
    id: "ORD-002", userId: "u2", customerName: "Carlos Pérez",
    items: [{ productId: 4, name: "Crema Hidratante Premium", qty: 2, price: 240, type: "contado" }],
    total: 480, type: "contado", status: "pagado", date: "2026-05-10",
    abonos: [{ date: "2026-05-10", amount: 480, note: "Pago completo contado" }],
    saldoPendiente: 0, semanasTotal: 1, semanaActual: 1,
  },
];

// ═══════════════════════════════════════════════════════════════
//  TEMA — Pelusa Store: negro elegante + dorado
// ═══════════════════════════════════════════════════════════════
const GOLD = "#C9A84C";
const GOLD_LIGHT = "#E2C06A";
const GOLD_DIM = "rgba(201,168,76,0.13)";
const WA_NUMBER = "528148137033"; // Pelusa Store
const buildWALink = (msg, number) => {
  const clean = (number || "").replace(/\D/g, "");
  const num = clean.length >= 10 ? clean : WA_NUMBER;
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
};

const C = {
  bg: "#070707",
  surface: "#111111",
  border: "#2a2410",
  accent: GOLD,
  accentDim: GOLD_DIM,
  accentHover: GOLD_LIGHT,
  green: "#4ade80",
  greenDim: "rgba(74,222,128,0.12)",
  blue: "#93c5fd",
  blueDim: "rgba(147,197,253,0.12)",
  red: "#f87171",
  redDim: "rgba(248,113,113,0.12)",
  yellow: GOLD_LIGHT,
  yellowDim: GOLD_DIM,
  text: "#f5f0e8",
  muted: "#7a7060",
  subtle: "#1e1c14",
};

const G = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{background:${C.bg};color:${C.text};font-family:'DM Sans',sans-serif;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-track{background:${C.surface};}
::-webkit-scrollbar-thumb{background:#2a2410;border-radius:4px;}
input,textarea,select{
  background:#0a0a0a !important;color:${C.text} !important;
  border:1px solid ${C.border} !important;border-radius:8px !important;
  padding:10px 14px !important;font-family:'DM Sans',sans-serif !important;
  font-size:14px !important;width:100%;outline:none;transition:border-color .2s;
}
input:focus,textarea:focus,select:focus{border-color:${GOLD} !important;}
button{cursor:pointer;font-family:'DM Sans',sans-serif;}
a{color:inherit;text-decoration:none;}
`;

// ═══════════════════════════════════════════════════════════════
//  UTILS
// ═══════════════════════════════════════════════════════════════
const uid = () => "u" + Date.now();
const ordId = () => "ORD-" + String(Date.now()).slice(-5);
const fmt = n => "$" + Number(n).toLocaleString("es-MX");
const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const weekAbono = (total, weeks) => Math.ceil(total / weeks);

// Devuelve el próximo sábado desde una fecha dada (o hoy si ya es sábado)
const nextSaturday = (fromDateStr) => {
  const d = fromDateStr ? new Date(fromDateStr + "T12:00:00") : new Date();
  const day = d.getDay(); // 0=dom, 6=sab
  const daysUntilSat = day === 6 ? 7 : (6 - day); // si ya es sábado, el siguiente
  d.setDate(d.getDate() + daysUntilSat);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};

// Imagen de un producto dentro de un pedido (usa la del pedido o la del catálogo)
const itemImage = (item, products) => {
  const p = products?.find(x => String(x.id) === String(item.productId));
  return item.image || p?.images?.filter(Boolean)[0] || p?.image || "";
};

// Texto con producto + enlace de imagen para mensajes de WhatsApp
// (WhatsApp no deja adjuntar fotos desde un enlace; el enlace https se muestra con vista previa)
const productsImagesText = (order, products) => {
  const lines = (order.items || []).map(i => {
    const url = itemImage(i, products);
    const name = `${i.name}${i.selectedSize != null ? ` (Talla ${i.selectedSize})` : ""}`;
    return /^https?:\/\//.test(url) ? `🛍️ ${name}\n${url}` : `🛍️ ${name}`;
  });
  return lines.join("\n\n");
};

// Devuelve firstPayDate válido: si ya pasó, calcula el siguiente sábado
const validFirstPayDate = (date) => {
  if (!date) return nextSaturday();
  return date >= today() ? date : nextSaturday();
};

// ═══════════════════════════════════════════════════════════════
//  COMPONENTES BASE
// ═══════════════════════════════════════════════════════════════
const Chip = ({ children, color = C.accent, small }) => (
  <span style={{
    background: color + "22", color, border: `1px solid ${color}44`,
    borderRadius: 999, padding: small ? "2px 8px" : "3px 12px",
    fontSize: small ? 10 : 12, fontWeight: 700, whiteSpace: "nowrap",
    letterSpacing: "0.04em",
  }}>{children}</span>
);

const Btn = ({ children, onClick, variant = "primary", size = "md", disabled, full, style: sx = {} }) => {
  const map = {
    primary: { bg: C.accent, color: "#fff", border: "none" },
    ghost: { bg: "transparent", color: C.muted, border: `1px solid ${C.border}` },
    danger: { bg: C.redDim, color: C.red, border: `1px solid ${C.red}44` },
    success: { bg: C.greenDim, color: C.green, border: `1px solid ${C.green}44` },
    blue: { bg: C.blueDim, color: C.blue, border: `1px solid ${C.blue}44` },
  };
  const v = map[variant];
  return (
    <button disabled={disabled} onClick={onClick} style={{
      background: v.bg, color: v.color, border: v.border,
      borderRadius: 9, padding: size === "sm" ? "6px 14px" : size === "lg" ? "14px 28px" : "9px 20px",
      fontSize: size === "sm" ? 12 : 14, fontWeight: 600,
      display: "inline-flex", alignItems: "center", gap: 6,
      width: full ? "100%" : "auto", justifyContent: full ? "center" : "flex-start",
      opacity: disabled ? 0.5 : 1, transition: "opacity .2s, transform .15s",
      ...sx,
    }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.opacity = "0.82")}
      onMouseLeave={e => !disabled && (e.currentTarget.style.opacity = "1")}
    >{children}</button>
  );
};

const Card = ({ children, style: sx = {}, onClick }) => (
  <div onClick={onClick} style={{
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 14, padding: 20, ...sx,
    cursor: onClick ? "pointer" : "default",
    transition: onClick ? "border-color .2s, transform .2s" : "none",
  }}
    onMouseEnter={e => onClick && (e.currentTarget.style.borderColor = C.accent)}
    onMouseLeave={e => onClick && (e.currentTarget.style.borderColor = C.border)}
  >{children}</div>
);

const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)",
      zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: C.surface, border: `1px solid ${C.border}`,
        borderRadius: 18, padding: "24px 20px", width: "100%",
        maxWidth: wide ? 780 : 460, maxHeight: "92vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <h2 style={{ fontFamily: "Cinzel", fontSize: 20, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.muted, fontSize: 22, lineHeight: 1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
};

const Field = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <label style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>{label}</label>
    {children}
  </div>
);

const Divider = () => <div style={{ borderTop: `1px solid ${C.border}`, margin: "4px 0" }} />;

const StatCard = ({ label, value, color = C.accent, sub, icon }) => (
  <Card>
    <div style={{ fontSize: 22, marginBottom: 8 }}>{icon}</div>
    <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{label}</div>
    <div style={{ fontFamily: "JetBrains Mono", fontSize: 26, fontWeight: 700, color }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{sub}</div>}
  </Card>
);

// Progress bar for credit
const CreditBar = ({ paid, total }) => {
  const pct = Math.min(100, Math.round((paid / total) * 100));
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.muted, marginBottom: 4 }}>
        <span>Pagado: {fmt(paid)}</span><span>{pct}%</span>
      </div>
      <div style={{ background: C.border, borderRadius: 999, height: 7 }}>
        <div style={{ background: pct >= 100 ? C.green : C.accent, width: pct + "%", height: "100%", borderRadius: 999, transition: "width .5s" }} />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  AUTH — Login / Registro
// ═══════════════════════════════════════════════════════════════
const AuthScreen = ({ onLogin, onRegister, users, setUsers, blockedError }) => {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", address: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleLogin = async () => {
    setErr(""); setLoading(true);
    try {
      await onLogin(form.email, form.password);
    } catch (e) {
      setErr("Correo o contraseña incorrectos.");
    }
    setLoading(false);
  };

  const handleRegister = async () => {
    setErr(""); setLoading(true);
    if (!form.name || !form.email || !form.password || !form.phone) {
      setErr("Completa todos los campos."); setLoading(false); return;
    }
    try {
      await onRegister(form);
    } catch (e) {
      setErr(e.code === "auth/email-already-in-use" ? "Este correo ya está registrado." : "Error al registrar. Intenta de nuevo.");
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: `radial-gradient(ellipse at 60% 20%, ${C.accent}18 0%, transparent 60%), ${C.bg}`,
      padding: 20,
    }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 110, height: 110, background: "#000",
            border: `2px solid ${GOLD}55`, borderRadius: 24, overflow: "hidden", marginBottom: 14,
          }}>
            <img src={LOGO_URL} alt="Pelusa Store" style={{ width: "90%", height: "90%", objectFit: "contain" }} />
          </div>
          <h1 style={{ fontFamily: "Cinzel", fontSize: 26, fontWeight: 800,
            background: `linear-gradient(135deg, ${GOLD}, ${GOLD_LIGHT}, ${GOLD})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            PELUSA STORE
          </h1>
          <p style={{ color: C.muted, fontSize: 13, marginTop: 4, letterSpacing: "0.12em" }}>TIENDA EXCLUSIVA PARA MIEMBROS</p>
        </div>

        <Card style={{ padding: 28 }}>
          {/* Tabs */}
          <div style={{ display: "flex", background: C.bg, borderRadius: 10, padding: 4, marginBottom: 24 }}>
            {[["login", "Iniciar sesión"], ["register", "Registrarme"]].map(([m, l]) => (
              <button key={m} onClick={() => { setMode(m); setErr(""); }} style={{
                flex: 1, background: mode === m ? C.accent : "transparent",
                border: "none", color: mode === m ? "#fff" : C.muted,
                borderRadius: 7, padding: "8px", fontSize: 13, fontWeight: 600,
              }}>{l}</button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {blockedError && mode === "login" && (
              <div style={{
                background: C.redDim, border: `1px solid ${C.red}66`,
                borderRadius: 12, padding: "16px 18px", textAlign: "center",
              }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>🔒</div>
                <div style={{ fontWeight: 700, color: C.red, fontSize: 15, marginBottom: 8 }}>
                  Sesión suspendida por atraso de pago
                </div>
                <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.7 }}>
                  Ponerse en contacto al WhatsApp{" "}
                  <a href="https://wa.me/528148137033?text=Hola%2C%20mi%20sesión%20fue%20suspendida%20en%20Pelusa%20Store%20y%20quisiera%20regularizar%20mi%20cuenta."
                    target="_blank" rel="noreferrer"
                    style={{ color: "#25D366", fontWeight: 700 }}>
                    814 813 7033
                  </a>
                </div>
                <div style={{ fontSize: 13, color: GOLD, fontWeight: 600, marginTop: 8, fontStyle: "italic" }}>
                  "Recuerde que su crédito vale mucho" 🌟
                </div>
              </div>
            )}
            {mode === "register" && (
              <>
                <Field label="Nombre completo"><input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Tu nombre" /></Field>
                <Field label="Teléfono / WhatsApp">
                  <div style={{ display: "flex", gap: 6 }}>
                    <div style={{
                      background: "#0a0a0a", border: `1px solid ${C.border}`, borderRadius: 8,
                      padding: "10px 12px", fontSize: 14, color: GOLD, fontWeight: 700,
                      whiteSpace: "nowrap", display: "flex", alignItems: "center",
                    }}>🇲🇽 +52</div>
                    <input value={form.phone} onChange={e => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="10 dígitos" style={{ flex: 1 }} />
                  </div>
                </Field>
                <Field label="Dirección de entrega"><input value={form.address} onChange={e => set("address", e.target.value)} placeholder="Calle, colonia, número" /></Field>
              </>
            )}
            <Field label="Correo electrónico"><input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="tu@correo.com" /></Field>
            <Field label="Contraseña"><input type="password" value={form.password} onChange={e => set("password", e.target.value)} placeholder="••••••••" /></Field>

            {err && <div style={{ background: C.redDim, border: `1px solid ${C.red}44`, borderRadius: 8, padding: "10px 14px", fontSize: 13, color: C.red }}>{err}</div>}

            <Btn full size="lg" onClick={mode === "login" ? handleLogin : handleRegister} disabled={loading} style={{ marginTop: 4 }}>
              {loading ? "⏳ Cargando..." : mode === "login" ? "🔑 Entrar" : "✨ Crear mi cuenta"}
            </Btn>
          </div>


        </Card>
      </div>
    </div>
  );
};

// ─── DETALLE PRODUCTO (componente separado para usar useState correctamente) ──
const ProductDetail = ({ detail, selectedSizes, setSelectedSizes, onAddToCart, onClose }) => {
  const [activeImg, setActiveImg] = useState(0);
  const imgs = (detail.images?.filter(Boolean).length > 0
    ? detail.images.filter(Boolean)
    : [detail.image]).filter(Boolean);
  const selKey = `size_modal_${detail.id}`;
  const selectedSize = selectedSizes[selKey];
  const isNumeric = detail.sizes?.length > 0 && typeof detail.sizes[0] === "number";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Imagen principal */}
      <div style={{ width: "100%", borderRadius: 14, overflow: "hidden", background: "#0a0a0a",
        display: "flex", alignItems: "center", justifyContent: "center", minHeight: 240, maxHeight: 320 }}>
        <img src={imgs[activeImg] || imgs[0]} alt={detail.name} style={{
          width: "100%", height: "100%", objectFit: "contain", maxHeight: 320, display: "block",
        }} />
      </div>

      {/* Miniaturas */}
      {imgs.length > 1 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {imgs.map((url, idx) => (
            <div key={idx} onClick={() => setActiveImg(idx)} style={{
              width: 64, height: 64, flexShrink: 0,
              border: `2px solid ${activeImg === idx ? GOLD : C.border}`,
              borderRadius: 8, overflow: "hidden", cursor: "pointer", background: "#0a0a0a",
            }}>
              <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
          ))}
        </div>
      )}

      {/* Info */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Chip color={C.blue}>{detail.category}</Chip>
        {detail.description && <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.7 }}>{detail.description}</p>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {(detail.payMode || "ambos") !== "credito" && (
            <div style={{ background: C.bg, borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ fontSize: 10, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Precio Contado</div>
              <div style={{ fontFamily: "JetBrains Mono", fontSize: 22, fontWeight: 700, color: C.green }}>{fmt(detail.priceContado)}</div>
            </div>
          )}
          {(detail.payMode || "ambos") !== "contado" && (
            <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ fontSize: 10, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Crédito · máx {detail.maxWeeks || 5} sem.
              </div>
              <div style={{ fontFamily: "JetBrains Mono", fontSize: 22, fontWeight: 700, color: C.accent }}>{fmt(detail.priceCredito)}</div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>≈ {fmt(weekAbono(detail.priceCredito, detail.maxWeeks || 5))}/sem</div>
            </div>
          )}
        </div>

        {/* Tallas */}
        {detail.sizes?.length > 0 && (
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {isNumeric ? "👟" : "👕"} Selecciona tu talla
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {detail.sizes.map(s => {
                const label = isNumeric
                  ? (Number.isInteger(Number(s)) ? Number(s) : Number(s).toFixed(1))
                  : s;
                const isSel = String(selectedSize) === String(s);
                return (
                  <button key={s} onClick={() => setSelectedSizes(sv => ({ ...sv, [selKey]: s }))} style={{
                    background: isSel ? GOLD : "#0a0a0a",
                    border: `1px solid ${isSel ? GOLD : C.border}`,
                    color: isSel ? "#000" : C.muted,
                    borderRadius: 8, padding: "7px 12px",
                    fontSize: 13, fontWeight: isSel ? 700 : 400,
                    cursor: "pointer", minWidth: isNumeric ? 46 : 40,
                    transition: "all 0.15s",
                  }}>{label}</button>
                );
              })}
            </div>
            {!selectedSize && (
              <div style={{ fontSize: 11, color: C.yellow, marginTop: 6 }}>⚠️ Selecciona una talla para continuar</div>
            )}
          </div>
        )}

        <Btn full
          disabled={detail.sizes?.length > 0 && !selectedSize}
          onClick={() => {
            onAddToCart({ ...detail, selectedSize }, detail.priceMode || "contado");
            onClose();
          }}>
          {detail.sizes?.length > 0 && !selectedSize
            ? `${isNumeric ? "👟" : "👕"} Elige una talla`
            : "🛒 Agregar al carrito"}
        </Btn>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  CATÁLOGO (vista cliente)
// ═══════════════════════════════════════════════════════════════
const Catalog = ({ products, onAddToCart, cart, categories }) => {
  const [cat, setCat] = useState("Todo");
  const allCats = ["Todo", ...categories];
  const [search, setSearch] = useState("");
  const [priceMode, setPriceMode] = useState("contado");
  const [detail, setDetail] = useState(null);
  const [selectedSizes, setSelectedSizes] = useState({});

  const isOfferActive = (p) => {
    if (!p.offer) return false;
    if (!p.offerHours || p.offerHours === 0) return true;
    if (!p.offerStartTime) return true;
    return Date.now() < p.offerStartTime + p.offerHours * 3600000;
  };

  const offerTimeLeft = (p) => {
    if (!p.offerHours || !p.offerStartTime) return null;
    const left = p.offerStartTime + p.offerHours * 3600000 - Date.now();
    if (left <= 0) return "Expirada";
    const h = Math.floor(left / 3600000);
    const m = Math.floor((left % 3600000) / 60000);
    return `${h}h ${m}m restantes`;
  };

  const visible = products.filter(p => p.active &&
    (cat === "Todo" || p.category === cat) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const cartCount = (id) => cart.find(i => i.productId === id)?.qty || 0;

  return (
    <div>
      {/* Header catálogo */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20, alignItems: "center" }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Buscar producto..." style={{ maxWidth: 240 }} />
        <div style={{ display: "flex", background: C.bg, borderRadius: 9, padding: 3, gap: 0 }}>
          {["contado", "credito"].map(m => (
            <button key={m} onClick={() => setPriceMode(m)} style={{
              background: priceMode === m ? C.accent : "transparent",
              border: "none", color: priceMode === m ? "#fff" : C.muted,
              borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 700, textTransform: "capitalize",
            }}>{m === "contado" ? "💵 Contado" : "📅 Crédito"}</button>
          ))}
        </div>
      </div>

      {/* Categorías */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8, marginBottom: 20 }}>
        {allCats.map(c => (
          <button key={c} onClick={() => setCat(c)} style={{
            background: cat === c ? C.accent : C.surface,
            border: `1px solid ${cat === c ? C.accent : C.border}`,
            color: cat === c ? "#fff" : C.muted,
            borderRadius: 999, padding: "5px 16px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
          }}>{c}</button>
        ))}
      </div>

      {/* Obsequios activos */}
      <GiveawayDisplay />

      {/* Grid productos */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
        {visible.map(p => {
          const pm = p.payMode || "ambos";
          // Si el modo actual no está disponible, usar el que sí está
          const effectiveMode = pm === "contado" ? "contado"
            : pm === "credito" ? "credito"
            : priceMode;
          const price = effectiveMode === "contado" ? p.priceContado : p.priceCredito;
          const inCart = cartCount(p.id);
          return (
            <Card key={p.id} style={{ padding: 0, overflow: "hidden", position: "relative" }}>
              {p.offer && isOfferActive(p) && (
                <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1,
                  background: C.red, color: "#fff", borderRadius: 999, padding: "2px 10px",
                  fontSize: 10, fontWeight: 800 }}>🔥 OFERTA</div>
              )}
              {p.offer && isOfferActive(p) && offerTimeLeft(p) && offerTimeLeft(p) !== "Expirada" && (
                <div style={{ position: "absolute", bottom: 8, left: 8, zIndex: 1,
                  background: "rgba(0,0,0,0.8)", color: C.yellow, borderRadius: 6,
                  padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>
                  ⏱️ {offerTimeLeft(p)}
                </div>
              )}
              {inCart > 0 && (
                <div style={{ position: "absolute", top: 10, right: 10, zIndex: 1,
                  background: C.accent, color: "#fff", borderRadius: 999,
                  width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 800 }}>{inCart}</div>
              )}
              <div style={{ background: "#0a0a0a", height: 180, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                <img src={(p.images?.filter(Boolean)[0]) || p.image} alt={p.name}
                  style={{ width: "100%", height: 180, objectFit: "contain", cursor: "pointer", display: "block" }}
                  onClick={() => setDetail({ ...p, priceMode })} />
              </div>
              <div style={{ padding: "14px 16px 16px" }}>
                <Chip color={C.blue} small>{p.category}</Chip>
                <div style={{ fontFamily: "Cinzel", fontSize: 15, fontWeight: 700,
                  margin: "8px 0 4px", lineHeight: 1.3 }}>{p.name}</div>
                <div style={{ fontFamily: "JetBrains Mono", fontSize: 20, fontWeight: 700,
                  color: C.accent, marginBottom: 4 }}>{fmt(price)}</div>
                {pm === "ambos" && effectiveMode === "credito" && (
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 10 }}>
                    ≈ {fmt(weekAbono(p.priceCredito, p.maxWeeks || 5))}/sem · máx {p.maxWeeks || 5} semanas
                  </div>
                )}
                {pm === "contado" && (
                  <div style={{ fontSize: 11, color: C.green, marginBottom: 10, fontWeight: 600 }}>
                    💵 Solo contado
                  </div>
                )}
                {pm === "credito" && (
                  <div style={{ fontSize: 11, color: C.accent, marginBottom: 10 }}>
                    📅 Solo crédito · ≈ {fmt(weekAbono(p.priceCredito, p.maxWeeks || 5))}/sem · máx {p.maxWeeks || 5} sem
                  </div>
                )}
                {pm === "ambos" && effectiveMode === "contado" && (
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 10 }}>
                    Crédito: {fmt(p.priceCredito)}
                  </div>
                )}
                <div style={{ fontSize: 11, color: p.stock > 0 ? C.green : C.red, marginBottom: 12 }}>
                  {p.stock > 0 ? `✓ ${p.stock} disponibles` : "✗ Agotado"}
                </div>
                {p.sizes?.length > 0 && (() => {
                  const selKey = `size_${p.id}`;
                  const selectedSize = selectedSizes[selKey];
                  const isNumeric = typeof p.sizes[0] === "number";
                  return (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 10, color: C.muted, marginBottom: 6,
                        textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {isNumeric ? "👟" : "👕"} Selecciona tu talla
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {p.sizes.map(s => {
                          const label = isNumeric
                            ? (Number.isInteger(Number(s)) ? Number(s) : Number(s).toFixed(1))
                            : s;
                          const isSelected = String(selectedSize) === String(s);
                          return (
                            <button key={s} onClick={() => setSelectedSizes(sv => ({ ...sv, [selKey]: s }))} style={{
                              background: isSelected ? GOLD : "#0a0a0a",
                              border: `1px solid ${isSelected ? GOLD : C.border}`,
                              color: isSelected ? "#000" : C.muted,
                              borderRadius: 7, padding: "5px 10px",
                              fontSize: 12, fontWeight: isSelected ? 700 : 400,
                              cursor: "pointer", minWidth: isNumeric ? 42 : 36,
                              transition: "all 0.15s",
                            }}>{label}</button>
                          );
                        })}
                      </div>
                      {!selectedSize && (
                        <div style={{ fontSize: 11, color: C.yellow, marginTop: 5 }}>
                          ⚠️ Selecciona una talla para continuar
                        </div>
                      )}
                    </div>
                  );
                })()}
                <Btn full disabled={p.stock === 0 || (p.sizes?.length > 0 && !selectedSizes[`size_${p.id}`])}
                  onClick={() => {
                    const size = selectedSizes[`size_${p.id}`];
                    onAddToCart({ ...p, selectedSize: size }, priceMode);
                  }}>
                  {p.stock === 0 ? "✗ Sin stock"
                    : p.sizes?.length > 0 && !selectedSizes[`size_${p.id}`]
                      ? `${typeof p.sizes[0] === "number" ? "👟" : "👕"} Elige una talla`
                    : inCart > 0 ? "➕ Agregar otro" : "🛒 Agregar"}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal detalle */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name} wide>
        {detail && (
          <ProductDetail
            detail={detail}
            selectedSizes={selectedSizes}
            setSelectedSizes={setSelectedSizes}
            onAddToCart={onAddToCart}
            onClose={() => setDetail(null)}
          />
        )}
      </Modal>
    </div>
  );
};

// ─── BANK INFO DISPLAY (cliente) ─────────────────────────────────────────────
const BankInfoDisplay = () => {
  const [banks, setBanks] = useState([]);
  useEffect(() => {
    getDoc(doc(db, "config", "bankInfo")).then(snap => {
      if (snap.exists() && snap.data().banks) setBanks(snap.data().banks);
    });
  }, []);
  if (!banks.length) return <div style={{ color: C.muted, fontSize: 13 }}>Sin cuentas registradas aún.</div>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "8px 0" }}>
      {banks.map((b, i) => (
        <div key={i} style={{ background: C.bg, borderRadius: 8, padding: "10px 14px", fontSize: 13 }}>
          <div style={{ fontWeight: 700, color: GOLD, marginBottom: 4 }}>{b.bank} {b.alias ? `— ${b.alias}` : ""}</div>
          {b.clabe && <div>CLABE: <strong>{b.clabe}</strong></div>}
          {b.account && <div>Tarjeta: <strong>{b.account}</strong></div>}
          {b.holder && <div>Titular: <strong>{b.holder}</strong></div>}
        </div>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  CARRITO + CHECKOUT
// ═══════════════════════════════════════════════════════════════
const Cart = ({ cart, setCart, user, orders, setOrders, setProducts, products, onClose }) => {
  const [step, setStep] = useState("cart");
  const [payType, setPayType] = useState("contado");
  const [weeks, setWeeks] = useState(5);
  const [note, setNote] = useState("");

  // ── Recalcular precio según payType ──────────────────────────
  const cartWithCorrectPrices = cart.map(i => {
    const prod = products?.find(p => String(p.id) === String(i.productId));
    if (!prod) return i;
    const price = payType === "credito"
      ? (prod.priceCredito || i.price)
      : (prod.priceContado || i.price);
    return { ...i, price, type: payType };
  });

  const total = cartWithCorrectPrices.reduce((s, i) => s + i.price * i.qty, 0);
  const abonoSem = payType === "credito" ? weekAbono(total, weeks) : total;

  const updateQty = (id, delta) => {
    setCart(c => c.map(i => i.productId === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));
  };
  const remove = (id) => setCart(c => c.filter(i => i.productId !== id));

  const [payDueDate, setPayDueDate] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const confirm = () => {
    // Tomar firstPayDate y config de interés del primer producto a crédito
    const creditItems = cartWithCorrectPrices.filter(i => i.payMode !== "contado");
    const firstProd = products?.find(p => String(p.id) === String(creditItems[0]?.productId));
    const order = {
      id: ordId(), userId: user.id, customerName: user.name,
      customerPhone: user.phone || "",
      items: cartWithCorrectPrices.map(i => ({ ...i, type: payType })),
      total, type: payType,
      status: payType === "contado" ? "pendiente_pago" : "activo",
      date: today(),
      payDueDate: payType === "contado" ? payDueDate : null,
      firstPayDate: payType === "credito" ? validFirstPayDate(firstProd?.firstPayDate || null) : null,
      lateFeEnabled: payType === "credito" ? (firstProd?.lateFeEnabled || false) : false,
      lateFeeDays: payType === "credito" ? (firstProd?.lateFeeDays || 1) : 0,
      abonos: [],
      saldoPendiente: total,
      semanasTotal: payType === "contado" ? 1 : weeks,
      semanaActual: 0,
      note,
    };
    setOrders(o => [order, ...o]);
    // ── Descontar stock por cada producto del pedido ──
    setProducts(ps => ps.map(p => {
      const item = cart.find(i => i.productId === p.id);
      if (!item) return p;
      const newStock = Math.max(0, (p.stock || 0) - item.qty);
      const updated = { ...p, stock: newStock, active: newStock > 0 ? p.active : false };
      // Sincronizar con Firebase
      const { id, ...data } = updated;
      setDoc(doc(db, "products", String(id)), data).catch(() => {});
      return updated;
    }));
    setConfirmedOrder({ ...order, cartSnapshot: [...cart] });
    setCart([]);
    setStep("done");
  };

  if (step === "done" && confirmedOrder) return (
    <div style={{ textAlign: "center", padding: "20px 0" }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
      <h3 style={{ fontFamily: "Cinzel", fontSize: 20, marginBottom: 8, color: GOLD }}>¡Pedido registrado!</h3>
      <p style={{ color: C.muted, marginBottom: 24 }}>
        {confirmedOrder.type === "contado"
          ? confirmedOrder.payDueDate
            ? `Fecha límite de pago: ${confirmedOrder.payDueDate}`
            : "Pendiente de pago — coordina con Pelusa Store."
          : `Abono semanal de ${fmt(abonoSem)} por ${weeks} semanas.`}
      </p>
      {(() => {
        const snap = confirmedOrder.cartSnapshot || [];
        const itemsText = snap.length > 0
          ? snap.map(i => {
              const sizeStr = i.selectedSize != null ? ` (Talla ${Number.isInteger(Number(i.selectedSize)) ? Number(i.selectedSize) : Number(i.selectedSize).toFixed(1)})` : "";
              return `• ${i.name}${sizeStr} x${i.qty} — $${(i.price * i.qty).toLocaleString()}`;
            }).join("\n")
          : "Ver detalle en la app";
        const msg = confirmedOrder.type === "contado"
          ? `¡Hola Pelusa Store! 🛍️\n\nAcabo de realizar un pedido:\n\n${itemsText}\n\n💵 *Total: $${confirmedOrder.total.toLocaleString()} MXN*${confirmedOrder.payDueDate ? `\n📅 Fecha límite de pago: ${confirmedOrder.payDueDate}` : ""}\n\n¿Me confirman el pedido? Gracias 🙏`
          : `¡Hola Pelusa Store! 🛍️\n\nAcabo de realizar un pedido a crédito:\n\n${itemsText}\n\n📅 *Total: $${confirmedOrder.total.toLocaleString()} MXN*\n💰 Abono semanal: $${weekAbono(confirmedOrder.total, weeks).toLocaleString()} MXN x ${weeks} semanas\n\n¿Me confirman? Gracias 🙏`;
        return (
          <a href={buildWALink(msg)} target="_blank" rel="noreferrer" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "#25D366", color: "#fff", borderRadius: 10,
            padding: "12px 24px", fontSize: 14, fontWeight: 700, textDecoration: "none",
            marginBottom: 16,
          }}>
            <svg width={18} height={18} viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Confirmar por WhatsApp
          </a>
        );
      })()}
      <br />
      <Btn variant="ghost" onClick={onClose}>Ver mis pedidos →</Btn>
    </div>
  );

  if (step === "confirm") return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ background: C.accentDim, borderRadius: 10, padding: 16 }}>
        {cartWithCorrectPrices.map(i => (
          <div key={i.productId} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
            <span style={{ fontSize: 14 }}>
              {i.name}
              {i.selectedSize != null && (
                <span style={{ color: GOLD, fontWeight: 700, fontSize: 12, marginLeft: 6 }}>
                  Talla {Number.isInteger(Number(i.selectedSize)) ? Number(i.selectedSize) : Number(i.selectedSize).toFixed(1)}
                </span>
              )}
              {" "}× {i.qty}
            </span>
            <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(i.price * i.qty)}</span>
          </div>
        ))}
        <Divider />
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
          <span>Total</span><span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(total)}</span>
        </div>
      </div>

      <Field label="Forma de pago">
        <div style={{ display: "flex", gap: 8 }}>
          {(() => {
            // Determinar qué modos están disponibles según los productos del carrito
            const modes = new Set(cart.map(i => i.payMode || "ambos"));
            const showContado = [...modes].every(m => m !== "credito");
            const showCredito = [...modes].every(m => m !== "contado");
            const opts = [];
            if (showContado || modes.has("ambos") || modes.has("contado")) opts.push(["contado", "💵 Contado"]);
            if (showCredito || modes.has("ambos") || modes.has("credito")) opts.push(["credito", "📅 Crédito semanal"]);
            // Si solo hay un modo, seleccionarlo automáticamente
            const available = cart.every(i => (i.payMode || "ambos") === "contado") ? ["contado"]
              : cart.every(i => (i.payMode || "ambos") === "credito") ? ["credito"]
              : ["contado", "credito"];
            return available.map(v => (
              <button key={v} onClick={() => setPayType(v)} style={{
                flex: 1, background: payType === v ? C.accent : C.surface,
                border: `1px solid ${payType === v ? C.accent : C.border}`,
                color: payType === v ? "#fff" : C.muted,
                borderRadius: 8, padding: "10px", fontSize: 13, fontWeight: 600,
              }}>{v === "contado" ? "💵 Contado" : "📅 Crédito semanal"}</button>
            ));
          })()}
        </div>
      </Field>

      {payType === "contado" && (
        <Field label="📅 Fecha límite de pago (el admin la confirmará)">
          <input type="date" value={payDueDate} onChange={e => setPayDueDate(e.target.value)}
            min={today()} />
        </Field>
      )}

      {payType === "credito" && (
        <Field label={`Semanas para pagar (abono: ${fmt(weekAbono(total, weeks))}/sem)`}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(() => {
              const maxW = Math.max(...cart.map(i => i.maxWeeks || 8));
              const opts = [2,3,4,5,6,7,8,9,10,12].filter(w => w <= maxW);
              return opts.map(w => (
                <button key={w} onClick={() => setWeeks(w)} style={{
                  flex: 1, background: weeks === w ? C.accent : C.surface,
                  border: `1px solid ${weeks === w ? C.accent : C.border}`,
                  color: weeks === w ? "#fff" : C.muted,
                  borderRadius: 8, padding: "8px", fontSize: 13, fontWeight: 700,
                }}>{w}</button>
              ));
            })()}
          </div>
        </Field>
      )}

      {payType === "credito" && (() => {
        const creditItems = cartWithCorrectPrices.filter(i => (i.payMode || "ambos") !== "contado");
        const firstProd = products?.find(p => String(p.id) === String(creditItems[0]?.productId));
        const firstDate = firstProd?.firstPayDate;
        const hasLateFee = firstProd?.lateFeEnabled;
        const lateFeeDays = firstProd?.lateFeeDays || 1;
        if (!firstDate && !hasLateFee) return null;
        return (
          <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 10, padding: 14, fontSize: 13 }}>
            {firstDate && (
              <div style={{ marginBottom: hasLateFee ? 8 : 0 }}>
                📅 <strong>Fecha de tu primer abono:</strong>{" "}
                <span style={{ color: GOLD, fontWeight: 700 }}>{firstDate}</span>
              </div>
            )}
            {hasLateFee && (
              <div style={{ color: C.muted, fontSize: 12 }}>
                ⚠️ Se aplicará un <strong style={{ color: C.yellow }}>5% de interés</strong> sobre el abono si el pago se realiza con más de {lateFeeDays} día{lateFeeDays !== 1 ? "s" : ""} de retraso.
              </div>
            )}
          </div>
        );
      })()}

      {(payType === "credito" || payType === "contado") && (
        <div style={{ background: C.accentDim, border: `1px solid ${GOLD}33`, borderRadius: 10, padding: 14 }}>
          <div style={{ fontSize: 12, color: GOLD, fontWeight: 700, marginBottom: 6 }}>🏦 Datos para transferencia / abono</div>
          <BankInfoDisplay />
        </div>
      )}

      <Field label="Nota (opcional)">
        <input value={note} onChange={e => setNote(e.target.value)} placeholder="Indicaciones de entrega..." />
      </Field>

      <div style={{ display: "flex", gap: 10 }}>
        <Btn variant="ghost" onClick={() => setStep("cart")}>← Atrás</Btn>
        <Btn full onClick={confirm}>✅ Confirmar pedido</Btn>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {cart.length === 0 && (
        <div style={{ textAlign: "center", padding: "30px 0", color: C.muted }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
          Tu carrito está vacío
        </div>
      )}
      {cart.map(i => (
        <div key={i.productId} style={{ display: "flex", alignItems: "center", gap: 12,
          padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
          <img src={i.image} alt={i.name} style={{ width: 52, height: 52, borderRadius: 8, objectFit: "cover" }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{i.name}</div>
            <div style={{ fontSize: 12, color: C.muted }}>
              {i.type === "credito" ? "Crédito" : "Contado"}
              {i.selectedSize != null && (
                <span style={{ color: GOLD, fontWeight: 700, marginLeft: 6 }}>
                  · Talla {Number.isInteger(Number(i.selectedSize)) ? Number(i.selectedSize) : Number(i.selectedSize).toFixed(1)}
                </span>
              )}
            </div>
            <div style={{ fontFamily: "JetBrains Mono", color: C.accent, fontSize: 14 }}>{fmt(i.price)}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button onClick={() => updateQty(i.productId, -1)} style={{ background: C.border, border: "none", color: C.text, borderRadius: 6, width: 26, height: 26, fontWeight: 700 }}>−</button>
            <span style={{ fontFamily: "JetBrains Mono", minWidth: 20, textAlign: "center" }}>{i.qty}</span>
            <button onClick={() => updateQty(i.productId, 1)} style={{ background: C.border, border: "none", color: C.text, borderRadius: 6, width: 26, height: 26, fontWeight: 700 }}>+</button>
          </div>
          <button onClick={() => remove(i.productId)} style={{ background: "none", border: "none", color: C.red, fontSize: 18 }}>✕</button>
        </div>
      ))}
      {cart.length > 0 && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", fontWeight: 700, fontSize: 16 }}>
            <span>Total</span>
            <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(total)}</span>
          </div>
          <Btn full size="lg" onClick={() => setStep("confirm")}>Continuar →</Btn>
        </>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  MIS PEDIDOS (vista cliente)
// ═══════════════════════════════════════════════════════════════
const OrderThumbs = ({ items, products, size = 44, max = 4 }) => {
  const list = (items || []).map(i => ({ i, url: itemImage(i, products) }));
  const shown = list.slice(0, max);
  const extra = list.length - shown.length;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
      {shown.map(({ i, url }, idx) => (
        <div key={idx} title={i.name} style={{
          width: size, height: size, borderRadius: 8, overflow: "hidden", flexShrink: 0,
          background: "#0a0a0a", border: `1px solid ${C.border}`,
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.45,
        }}>
          {url ? <img src={url} alt={i.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : "🛍️"}
        </div>
      ))}
      {extra > 0 && <span style={{ fontSize: 11, color: C.muted, fontWeight: 700 }}>+{extra}</span>}
    </div>
  );
};

const MyOrders = ({ orders, userId, products }) => {
  const myOrders = orders.filter(o => o.userId === userId);
  const [sel, setSel] = useState(null);

  const statusColor = { pendiente_pago: C.yellow, activo: C.accent, pagado: C.green, cancelado: C.red };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {myOrders.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.muted }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>📋</div>
          Aún no tienes pedidos
        </div>
      )}
      {myOrders.map(o => (
        <Card key={o.id} onClick={() => setSel(o)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div>
              <div style={{ fontFamily: "JetBrains Mono", fontSize: 13, color: C.muted }}>{o.id}</div>
              <div style={{ fontSize: 14, color: C.muted, marginTop: 2, marginBottom: 8 }}>{o.date}</div>
              <OrderThumbs items={o.items} products={products} size={48} />
            </div>
            <Chip color={statusColor[o.status] || C.muted}>
              {o.status === "activo" ? "⏳ En crédito"
                : o.status === "pagado" ? "✅ Pagado"
                : o.status === "pendiente_pago" ? "💵 Pago pendiente"
                : "❌ Cancelado"}
            </Chip>
          </div>
          <div style={{ fontFamily: "JetBrains Mono", fontSize: 20, fontWeight: 700, color: C.accent, marginBottom: 8 }}>
            {fmt(o.total)}
          </div>
          {o.type === "credito" && (
            <CreditBar paid={o.total - o.saldoPendiente} total={o.total} />
          )}
          {o.type === "credito" && o.firstPayDate && o.status === "activo" && o.semanaActual === 0 && (
            <div style={{ fontSize: 13, color: GOLD, marginTop: 8, fontWeight: 600 }}>
              📅 Fecha de tu primer abono: <strong>{o.firstPayDate}</strong>
            </div>
          )}
          {o.type === "credito" && o.lateFeEnabled && o.status === "activo" && (
            <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
              ⚠️ Se aplica 5% de interés por pago tardío (tolerancia: {o.lateFeeDays || 1} día{o.lateFeeDays !== 1 ? "s" : ""})
            </div>
          )}
          {o.type === "contado" && o.status === "pendiente_pago" && o.saldoPendiente < o.total && (
            <div style={{ marginTop: 10, fontSize: 13, color: C.muted }}>
              ⏩ Adelantos: <strong style={{ color: C.green }}>{fmt(o.total - o.saldoPendiente)}</strong>
              {" · "}Te resta: <strong style={{ color: C.red }}>{fmt(o.saldoPendiente)}</strong>
            </div>
          )}
          {o.type === "contado" && o.payDueDate && o.status === "pendiente_pago" && (
            <div style={{
              marginTop: 10, padding: "8px 12px", borderRadius: 8,
              background: new Date(o.payDueDate) < new Date() ? C.redDim : C.yellowDim,
              border: `1px solid ${new Date(o.payDueDate) < new Date() ? C.red : C.yellow}44`,
              fontSize: 13,
            }}>
              {new Date(o.payDueDate) < new Date()
                ? `⚠️ Pago vencido — fecha límite: ${o.payDueDate}`
                : `⏰ Fecha límite de pago: ${o.payDueDate}`}
            </div>
          )}
          {o.type === "credito" && o.saldoPendiente > 0 && (
            <div style={{ marginTop: 10, fontSize: 13, color: C.muted }}>
              Pendiente: <strong style={{ color: C.red }}>{fmt(o.saldoPendiente)}</strong>
              {" · "}Abono sem: <strong style={{ color: C.accent }}>{fmt(weekAbono(o.total, o.semanasTotal))}</strong>
            </div>
          )}
        </Card>
      ))}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Pedido ${sel?.id}`} wide>
        {sel && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Chip color={statusColor[sel.status]}>{sel.status}</Chip>
              <Chip color={sel.type === "credito" ? C.accent : C.green}>
                {sel.type === "credito" ? "Crédito semanal" : "Contado"}
              </Chip>
            </div>
            {sel.items.map((i, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: "space-between",
                alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ flex: 1, fontSize: 14 }}>
                  {i.name}
                  {i.selectedSize != null && (
                    <span style={{ color: GOLD, fontWeight: 700, fontSize: 12, marginLeft: 6 }}>
                      Talla {Number.isInteger(Number(i.selectedSize)) ? Number(i.selectedSize) : Number(i.selectedSize).toFixed(1)}
                    </span>
                  )}
                  {" "}× {i.qty}
                </span>
                {editingOrder ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: C.muted }}>$</span>
                    <input type="number"
                      value={editForm.itemPrices?.[idx] ?? i.price}
                      onChange={e => setEditForm(f => ({
                        ...f, itemPrices: { ...(f.itemPrices || {}), [idx]: +e.target.value }
                      }))}
                      style={{ width: 90, textAlign: "right", fontFamily: "JetBrains Mono", fontSize: 14 }}
                    />
                    <span style={{ fontSize: 11, color: C.muted }}>c/u</span>
                  </div>
                ) : (
                  <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(i.price * i.qty)}</span>
                )}
              </div>
            ))}
            {editingOrder && editForm.itemPrices && (
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700,
                padding: "8px 0", fontSize: 15, color: GOLD }}>
                <span>Nuevo total</span>
                <span style={{ fontFamily: "JetBrains Mono" }}>
                  {fmt(sel.items.reduce((s, i, idx) => s + (editForm.itemPrices?.[idx] ?? i.price) * i.qty, 0))}
                </span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 16 }}>
              <span>Total</span>
              <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(sel.total)}</span>
            </div>
            {sel.type === "credito" && (
              <>
                <CreditBar paid={sel.total - sel.saldoPendiente} total={sel.total} />
                <div style={{ fontSize: 13, color: C.muted }}>
                  Saldo pendiente: <strong style={{ color: C.red }}>{fmt(sel.saldoPendiente)}</strong>
                  {" · "}Abono semanal: <strong style={{ color: C.accent }}>{fmt(weekAbono(sel.total, sel.semanasTotal))}</strong>
                </div>
              </>
            )}

            {/* Cuentas para transferencia */}
            {(sel.status === "activo" || sel.status === "pendiente_pago") && (
              <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, color: GOLD, fontWeight: 700, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  🏦 Datos para tu transferencia / abono
                </div>
                <BankInfoDisplay />
                {/* Botón enviar comprobante */}
                {(() => {
                  const msg = `Pedido ${sel.id} — envió comprobante de abono`;
                  return (
                    <a href={buildWALink(msg)} target="_blank" rel="noreferrer" style={{
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                      background: "#25D366", color: "#fff", borderRadius: 10,
                      padding: "12px 20px", fontSize: 14, fontWeight: 700,
                      textDecoration: "none", marginTop: 14,
                      boxShadow: "0 4px 16px rgba(37,211,102,0.3)",
                    }}>
                      <svg width={18} height={18} viewBox="0 0 24 24" fill="white">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      📎 Enviar comprobante
                    </a>
                  );
                })()}
              </div>
            )}

            <div>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em" }}>Historial de pagos</div>
              {sel.abonos?.map((a, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0",
                  borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                  <span style={{ color: C.muted }}>{a.date} — {a.note}</span>
                  <span style={{ fontFamily: "JetBrains Mono", color: C.green }}>+{fmt(a.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  ADMIN: PRODUCTOS
// ═══════════════════════════════════════════════════════════════
const AdminProducts = ({ products, setProducts, categories, setCategories }) => {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [newCatInput, setNewCatInput] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const openNew = () => {
    setForm({ name: "", category: categories[0] || "Perfumes", priceContado: "", priceCredito: "", stock: "", image: "", description: "", active: true, offer: false });
    setShowNewCat(false);
    setNewCatInput("");
    setModal("new");
  };
  const openEdit = (p) => { setForm({ ...p }); setShowNewCat(false); setModal("edit"); };

  const saveNewCategory = async () => {
    const trimmed = newCatInput.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    const updated = [...categories, trimmed];
    await setDoc(doc(db, "config", "categories"), { list: updated });
    setCategories(updated);
    set("category", trimmed);
    setShowNewCat(false);
    setNewCatInput("");
  };

  const save = async () => {
    const p = {
      ...form,
      priceContado: +form.priceContado || 0,
      priceCredito: +form.priceCredito || 0,
      stock: +form.stock || 0,
      offerHours: +form.offerHours || 0,
      offerStartTime: form.offer && form.offerHours > 0 ? Date.now() : null,
      firstPayDate: form.firstPayDate || null,
      lateFeEnabled: !!form.lateFeEnabled,
      lateFeeDays: +form.lateFeeDays || 1,
    };
    const id = modal === "new" ? String(Date.now()) : String(p.id);
    const { id: _id, ...data } = { ...p, id };
    try {
      await setDoc(doc(db, "products", id), data);
    } catch (e) {
      console.error("Error guardando producto:", e);
    }
    if (modal === "new") setProducts(ps => [...ps, { ...data, id }]);
    else setProducts(ps => ps.map(x => String(x.id) === id ? { ...data, id } : x));
    setModal(null);
  };

  const del = async (id) => {
    if (!confirm("¿Eliminar este producto?")) return;
    try {
      await deleteDoc(doc(db, "products", String(id)));
    } catch (e) {
      console.error("Error eliminando producto:", e);
    }
    setProducts(ps => ps.filter(p => p.id !== id));
  };
  const toggle = async (id) => {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const newActive = !p.active;
    try {
      await setDoc(doc(db, "products", String(id)), { active: newActive }, { merge: true });
    } catch (e) {}
    setProducts(ps => ps.map(x => x.id === id ? { ...x, active: newActive } : x));
  };

  const [filterCat, setFilterCat] = useState("Todos");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [search, setSearch] = useState("");

  const filtered = products.filter(p => {
    const matchCat = filterCat === "Todos" || p.category === filterCat;
    const matchStatus = filterStatus === "todos"
      ? true : filterStatus === "activos" ? p.active : !p.active;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchSearch;
  });

  const allCats = ["Todos", ...new Set(products.map(p => p.category).filter(Boolean))];

  return (
    <div>
      {/* Barra superior */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Buscar producto..." style={{ maxWidth: 220 }} />
        <div style={{ flex: 1 }} />
        <Btn onClick={openNew}>＋ Nuevo producto</Btn>
      </div>

      {/* Filtros por categoría */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 12 }}>
        {allCats.map(c => (
          <button key={c} onClick={() => setFilterCat(c)} style={{
            background: filterCat === c ? GOLD : C.surface,
            border: `1px solid ${filterCat === c ? GOLD : C.border}`,
            color: filterCat === c ? "#000" : C.muted,
            borderRadius: 999, padding: "5px 16px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
            cursor: "pointer",
          }}>{c}</button>
        ))}
      </div>

      {/* Filtros por estado */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
        {[["todos","Todos"], ["activos","✅ Publicados"], ["ocultos","👁️ Ocultos"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilterStatus(v)} style={{
            background: filterStatus === v ? C.surface : "transparent",
            border: `1px solid ${filterStatus === v ? GOLD : C.border}`,
            color: filterStatus === v ? GOLD : C.muted,
            borderRadius: 8, padding: "5px 14px", fontSize: 12, fontWeight: 600,
            cursor: "pointer",
          }}>{l} ({v === "todos" ? products.length : v === "activos" ? products.filter(p => p.active).length : products.filter(p => !p.active).length})</button>
        ))}

        {/* Botón publicar todos los ocultos del filtro actual */}
        {filtered.some(p => !p.active) && (
          <Btn size="sm" variant="success" onClick={() => {
            if (!confirm(`¿Publicar ${filtered.filter(p => !p.active).length} producto(s) oculto(s)?`)) return;
            setProducts(ps => ps.map(p => {
              const inFilter = filtered.find(f => f.id === p.id);
              return inFilter && !p.active ? { ...p, active: true } : p;
            }));
          }}>
            ✅ Publicar ocultos ({filtered.filter(p => !p.active).length})
          </Btn>
        )}
        {filtered.some(p => p.active) && (
          <Btn size="sm" variant="ghost" onClick={() => {
            if (!confirm(`¿Ocultar ${filtered.filter(p => p.active).length} producto(s) publicado(s)?`)) return;
            setProducts(ps => ps.map(p => {
              const inFilter = filtered.find(f => f.id === p.id);
              return inFilter && p.active ? { ...p, active: false } : p;
            }));
          }}>
            👁️ Ocultar visibles ({filtered.filter(p => p.active).length})
          </Btn>
        )}

        <span style={{ fontSize: 12, color: C.muted, marginLeft: 4 }}>
          {filtered.length} producto{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {filtered.map(p => (
          <Card key={p.id} style={{ opacity: p.active ? 1 : 0.5, padding: 0, overflow: "hidden" }}>
            <div style={{ position: "relative", background: "#0a0a0a", height: 150 }}>
              <img src={(p.images?.filter(Boolean)[0]) || p.image || "https://via.placeholder.com/400"} alt={p.name}
                style={{ width: "100%", height: 150, objectFit: "contain", display: "block" }} />
              {p.offer && <div style={{ position: "absolute", top: 8, left: 8, background: C.red, color: "#fff",
                borderRadius: 999, padding: "2px 8px", fontSize: 10, fontWeight: 800 }}>OFERTA</div>}
            </div>
            <div style={{ padding: "14px 16px" }}>
              <Chip color={C.blue} small>{p.category}</Chip>
              <div style={{ fontFamily: "Cinzel", fontSize: 15, fontWeight: 700, margin: "8px 0 6px" }}>{p.name}</div>
              <div style={{ display: "flex", gap: 16, marginBottom: 6 }}>
                {(p.payMode || "ambos") !== "credito" && (
                  <div><div style={{ fontSize: 10, color: C.muted }}>CONTADO</div>
                    <div style={{ fontFamily: "JetBrains Mono", color: C.green, fontWeight: 700 }}>{fmt(p.priceContado)}</div></div>
                )}
                {(p.payMode || "ambos") !== "contado" && (
                  <div><div style={{ fontSize: 10, color: C.muted }}>CRÉDITO</div>
                    <div style={{ fontFamily: "JetBrains Mono", color: C.accent, fontWeight: 700 }}>{fmt(p.priceCredito)}</div></div>
                )}
                <div><div style={{ fontSize: 10, color: C.muted }}>STOCK</div>
                  <div style={{ fontFamily: "JetBrains Mono", color: p.stock < 5 ? C.red : C.text, fontWeight: 700 }}>{p.stock}</div></div>
              </div>
              <div style={{ marginBottom: 8 }}>
                {p.payMode === "contado" && <Chip color={C.green} small>💵 Solo contado</Chip>}
                {p.payMode === "credito" && <Chip color={C.accent} small>📅 Solo crédito</Chip>}
                {(!p.payMode || p.payMode === "ambos") && <Chip color={C.blue} small>💵📅 Contado y crédito</Chip>}
              </div>
              {p.sizes?.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>TALLAS</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {p.sizes.map((s, i) => {
                      const isNum = !isNaN(Number(s));
                      const label = isNum
                        ? (Number.isInteger(Number(s)) ? Number(s) : Number(s).toFixed(1))
                        : s;
                      return (
                        <span key={i} style={{ background: C.accentDim, color: C.accent,
                          border: `1px solid ${C.accent}33`,
                          borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 600 }}>
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Btn size="sm" onClick={() => openEdit(p)}>✏️ Editar</Btn>
                <Btn size="sm" variant={p.active ? "ghost" : "success"} onClick={() => toggle(p.id)}>
                  {p.active ? "Ocultar" : "Publicar"}
                </Btn>
                <Btn size="sm" variant="danger" onClick={() => del(p.id)}>🗑️</Btn>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === "new" ? "Nuevo Producto" : "Editar Producto"} wide>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="Nombre" ><input value={form.name || ""} onChange={e => set("name", e.target.value)} /></Field>
          <Field label="Categoría">
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <select value={showNewCat ? "__nueva__" : (form.category || "")}
                onChange={e => {
                  if (e.target.value === "__nueva__") { setShowNewCat(true); }
                  else { setShowNewCat(false); set("category", e.target.value); }
                }}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                <option value="__nueva__">＋ Nueva categoría...</option>
              </select>
              {showNewCat && (
                <div style={{ display: "flex", gap: 6 }}>
                  <input value={newCatInput} onChange={e => setNewCatInput(e.target.value)}
                    placeholder="Nombre de la nueva categoría" style={{ flex: 1 }} />
                  <Btn size="sm" onClick={saveNewCategory}>✅ Agregar</Btn>
                </div>
              )}
              {showNewCat && <div style={{ fontSize: 11, color: C.muted }}>
                La categoría se guardará y aparecerá en el menú del cliente automáticamente.
              </div>}
            </div>
          </Field>
          <Field label="Modalidad de pago disponible">
            <div style={{ display: "flex", gap: 8 }}>
              {[
                { val: "ambos", label: "💵📅 Contado y Crédito" },
                { val: "contado", label: "💵 Solo Contado" },
                { val: "credito", label: "📅 Solo Crédito" },
              ].map(opt => (
                <button key={opt.val} onClick={() => set("payMode", opt.val)} style={{
                  flex: 1, background: (form.payMode || "ambos") === opt.val ? GOLD : "#0a0a0a",
                  border: `1px solid ${(form.payMode || "ambos") === opt.val ? GOLD : C.border}`,
                  color: (form.payMode || "ambos") === opt.val ? "#000" : C.muted,
                  borderRadius: 8, padding: "8px 6px", fontSize: 11, fontWeight: 600,
                  cursor: "pointer", textAlign: "center", lineHeight: 1.4,
                  transition: "all 0.15s",
                }}>{opt.label}</button>
              ))}
            </div>
          </Field>

          {(form.payMode || "ambos") !== "credito" && (
            <Field label="Precio contado">
              <input type="number" value={form.priceContado || ""} onChange={e => set("priceContado", e.target.value)} />
            </Field>
          )}
          {(form.payMode || "ambos") !== "contado" && (
            <>
              <Field label="Precio crédito">
                <input type="number" value={form.priceCredito || ""} onChange={e => set("priceCredito", e.target.value)} />
              </Field>
              <Field label="Máximo de semanas a crédito">
                <select value={form.maxWeeks || 8} onChange={e => set("maxWeeks", +e.target.value)}>
                  {[2,3,4,5,6,7,8,9,10,12].map(w => <option key={w} value={w}>{w} semanas</option>)}
                </select>
              </Field>
              <Field label="📅 Fecha del primer abono">
                <input type="date" value={form.firstPayDate || ""} onChange={e => set("firstPayDate", e.target.value)}
                  min={today()} />
              </Field>
              <div style={{ gridColumn: "1/-1" }}>
                <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 10, padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: GOLD, marginBottom: 10 }}>⚠️ Interés por pago tardío</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: C.text }}>
                      <input type="checkbox" checked={!!form.lateFeEnabled} onChange={e => set("lateFeEnabled", e.target.checked)} style={{ width: "auto" }} />
                      Aplicar 5% de interés por atraso
                    </label>
                    {form.lateFeEnabled && (
                      <Field label="Días de tolerancia antes de aplicar">
                        <select value={form.lateFeeDays || 1} onChange={e => set("lateFeeDays", +e.target.value)}>
                          {[0,1,2,3,5,7].map(d => <option key={d} value={d}>{d === 0 ? "Sin tolerancia" : `${d} día${d > 1 ? "s" : ""}`}</option>)}
                        </select>
                      </Field>
                    )}
                  </div>
                  {form.lateFeEnabled && (
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                      💡 Si el cliente no paga en la fecha acordada + días de tolerancia, se aplicará automáticamente un 5% extra sobre el abono.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
          <Field label="Stock"><input type="number" value={form.stock || ""} onChange={e => set("stock", e.target.value)} /></Field>
        </div>

        {/* Tallas para calzado */}
        {(form.category || "").toLowerCase() === "calzado" && (() => {
          const allSizes = [];
          for (let s = 2; s <= 32; s += 0.5) allSizes.push(s);
          const selected = form.sizes || [];
          const toggle = (size) => {
            const updated = selected.includes(size)
              ? selected.filter(s => s !== size)
              : [...selected, size].sort((a,b) => a-b);
            set("sizes", updated);
          };
          return (
            <div style={{ gridColumn: "1/-1", marginTop: 4 }}>
              <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase",
                letterSpacing: "0.06em", marginBottom: 10, fontWeight: 600 }}>
                👟 Tallas disponibles (toca para seleccionar)
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {allSizes.map(size => {
                  const isSelected = selected.includes(size);
                  return (
                    <button key={size} onClick={() => toggle(size)} style={{
                      background: isSelected ? GOLD : "#0a0a0a",
                      border: `1px solid ${isSelected ? GOLD : C.border}`,
                      color: isSelected ? "#000" : C.muted,
                      borderRadius: 8, padding: "6px 10px",
                      fontSize: 12, fontWeight: isSelected ? 700 : 400,
                      cursor: "pointer", minWidth: 44,
                      transition: "all 0.15s",
                    }}>
                      {Number.isInteger(size) ? size : size.toFixed(1)}
                    </button>
                  );
                })}
              </div>
              {selected.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 12, color: GOLD }}>
                  ✅ Seleccionadas: {selected.map(s => Number.isInteger(s) ? s : s.toFixed(1)).join(", ")}
                </div>
              )}
            </div>
          );
        })()}

        {/* Tallas para ropa */}
        {(form.category || "").toLowerCase() === "ropa" && (() => {
          const clothSizes = ["CH", "M", "L", "XL", "XXL", "XXXL"];
          const selected = form.sizes || [];
          const toggle = (size) => {
            const updated = selected.includes(size)
              ? selected.filter(s => s !== size)
              : [...selected, size];
            set("sizes", updated);
          };
          return (
            <div style={{ gridColumn: "1/-1", marginTop: 4 }}>
              <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase",
                letterSpacing: "0.06em", marginBottom: 10, fontWeight: 600 }}>
                👕 Tallas disponibles (toca para seleccionar)
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {clothSizes.map(size => {
                  const isSelected = selected.includes(size);
                  return (
                    <button key={size} onClick={() => toggle(size)} style={{
                      background: isSelected ? GOLD : "#0a0a0a",
                      border: `1px solid ${isSelected ? GOLD : C.border}`,
                      color: isSelected ? "#000" : C.muted,
                      borderRadius: 8, padding: "8px 16px",
                      fontSize: 13, fontWeight: isSelected ? 700 : 400,
                      cursor: "pointer", minWidth: 54,
                      transition: "all 0.15s",
                    }}>{size}</button>
                  );
                })}
              </div>
              {selected.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 12, color: GOLD }}>
                  ✅ Seleccionadas: {selected.join(", ")}
                </div>
              )}
            </div>
          );
        })()}

        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, textTransform: "none", fontSize: 14, color: C.text }}>
            <input type="checkbox" checked={!!form.active} onChange={e => set("active", e.target.checked)} style={{ width: "auto !important" }} />
            Publicado
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, textTransform: "none", fontSize: 14, color: C.text }}>
            <input type="checkbox" checked={!!form.offer} onChange={e => set("offer", e.target.checked)} style={{ width: "auto !important" }} />
            Oferta
          </label>
        </div>
        {form.offer && (
          <Field label="⏱️ Horas que durará la oferta (0 = sin límite)">
            <input type="number" value={form.offerHours || 0} onChange={e => set("offerHours", +e.target.value)}
              placeholder="Ej: 24 horas" min={0} />
          </Field>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="Descripción"><textarea rows={3} value={form.description || ""} onChange={e => set("description", e.target.value)} style={{ resize: "vertical" }} /></Field>
        </div>

        {/* Multi-imagen */}
        <div>
          <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10, fontWeight: 600 }}>
            🖼️ Fotos del producto (agrega hasta 6 ángulos)
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(form.images || [form.image || ""]).map((url, idx) => (
              <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ fontSize: 12, color: C.muted, minWidth: 20 }}>#{idx + 1}</div>
                <input
                  value={url}
                  onChange={e => {
                    const imgs = [...(form.images || [form.image || ""])];
                    imgs[idx] = e.target.value;
                    set("images", imgs);
                    if (idx === 0) set("image", e.target.value);
                  }}
                  placeholder="https://... (URL de la imagen)"
                  style={{ flex: 1 }}
                />
                {url && (
                  <img src={url} alt="" style={{ width: 44, height: 44, objectFit: "contain",
                    borderRadius: 6, background: "#0a0a0a", border: `1px solid ${C.border}` }} />
                )}
                {(form.images || []).length > 1 && (
                  <button onClick={() => {
                    const imgs = (form.images || []).filter((_, i) => i !== idx);
                    set("images", imgs);
                    if (idx === 0) set("image", imgs[0] || "");
                  }} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 16 }}>✕</button>
                )}
              </div>
            ))}
            {(form.images || [form.image || ""]).length < 6 && (
              <Btn size="sm" variant="ghost" onClick={() => {
                const imgs = [...(form.images || [form.image || ""])];
                imgs.push("");
                set("images", imgs);
              }}>＋ Agregar otra foto</Btn>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
          <Btn variant="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
          <Btn onClick={save}>💾 Guardar</Btn>
        </div>
      </Modal>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  ADMIN: PEDIDOS + ABONOS
// ═══════════════════════════════════════════════════════════════
const AdminOrders = ({ orders, setOrders, users, products }) => {
  const [filter, setFilter] = useState("todos");
  const [sel, setSel] = useState(null);
  const [abonoAmt, setAbonoAmt] = useState("");
  const [adelantoAmt, setAdelantoAmt] = useState("");
  const [abonoNote, setAbonoNote] = useState("");
  const [editingOrder, setEditingOrder] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [newOrderModal, setNewOrderModal] = useState(false);
  const [newOrder, setNewOrder] = useState({ userId: "", items: [], type: "contado", payDueDate: "", semanasTotal: 5, note: "" });
  const [newItem, setNewItem] = useState({ productId: "", name: "", price: "", qty: 1 });

  const [clientFilter, setClientFilter] = useState("todos");
  const clientOptions = Object.values(orders.reduce((acc, o) => {
    const k = o.userId || o.customerName;
    if (!acc[k]) acc[k] = { key: k, name: o.customerName || "Sin nombre", n: 0 };
    acc[k].n++;
    return acc;
  }, {})).sort((x, y) => x.name.localeCompare(y.name));
  const byStatus = filter === "todos" ? orders : orders.filter(o =>
    filter === "credito" ? o.type === "credito" && o.status === "activo" : o.status === filter
  );
  const filtered = clientFilter === "todos" ? byStatus
    : byStatus.filter(o => (o.userId || o.customerName) === clientFilter);

  const addAbono = async (orderId) => {
    const amt = +abonoAmt;
    if (!amt || amt <= 0) return;
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const newSaldo = Math.max(0, order.saldoPendiente - amt);
    const newStatus = newSaldo === 0 ? "pagado" : "activo";
    const newAbonos = [...(order.abonos || []), {
      date: today(), amount: amt,
      note: abonoNote || `Abono semana ${(order.semanaActual || 0) + 1}`,
    }];
    const updated = {
      ...order,
      saldoPendiente: newSaldo,
      status: newStatus,
      semanaActual: (order.semanaActual || 0) + 1,
      abonos: newAbonos,
    };
    // Sync Firestore primero
    try {
      await setDoc(doc(db, "orders", String(orderId)), updated);
    } catch (e) {
      console.error("Error sincronizando abono:", e);
    }
    setOrders(os => os.map(o => o.id === orderId ? updated : o));
    setSel(updated);
    setAbonoAmt(""); setAbonoNote("");
  };

  const saveOrderEdit = async () => {
    const updatedItems = sel.items.map((i, idx) => ({
      ...i,
      price: editForm.itemPrices?.[idx] ?? i.price,
      type: editForm.type || i.type,
    }));
    const newTotal = updatedItems.reduce((s, i) => s + i.price * i.qty, 0);
    const paidSoFar = (sel.abonos || []).reduce((s, a) => s + a.amount, 0);
    const newSaldo = Math.max(0, newTotal - paidSoFar);
    const updated = {
      ...sel,
      items: updatedItems,
      total: newTotal,
      saldoPendiente: newSaldo,
      status: newSaldo === 0 ? "pagado"
        : editForm.type === "contado" ? "pendiente_pago"
        : "activo",
      type: editForm.type || sel.type,
      semanasTotal: +editForm.semanasTotal || sel.semanasTotal,
      payDueDate: editForm.payDueDate || sel.payDueDate || null,
    };
    try {
      await setDoc(doc(db, "orders", String(sel.id)), updated);
    } catch (e) {}
    setOrders(os => os.map(o => o.id === sel.id ? updated : o));
    setSel(updated);
    setEditingOrder(false);
  };

  const [createdOrder, setCreatedOrder] = useState(null);

  const createOrder = () => {
    if (!newOrder.userId || newOrder.items.length === 0) {
      alert("Selecciona un cliente y agrega al menos un producto."); return;
    }
    const user = users.find(u => u.id === newOrder.userId);
    const total = newOrder.items.reduce((s, i) => s + i.price * i.qty, 0);
    const order = {
      id: ordId(), userId: newOrder.userId,
      customerName: user?.name || "Cliente",
      customerPhone: user?.phone || "",
      items: newOrder.items,
      total, type: newOrder.type,
      status: newOrder.type === "contado" ? "pendiente_pago" : "activo",
      date: today(),
      payDueDate: newOrder.payDueDate || null,
      abonos: [],
      saldoPendiente: total,
      semanasTotal: +newOrder.semanasTotal || 5,
      semanaActual: 0,
      note: newOrder.note,
    };
    setOrders(os => [order, ...os]);
    setNewOrderModal(false);
    setNewOrder({ userId: "", items: [], type: "contado", payDueDate: "", semanasTotal: 5, note: "" });
    setNewItem({ productId: "", name: "", price: "", qty: 1, image: "" });
    setCreatedOrder({ ...order, clientPhone: user?.phone || "" });
  };

  const addItemToNewOrder = () => {
    if (!newItem.name || !newItem.price) { alert("Agrega nombre y precio del producto."); return; }
    const item = {
      productId: newItem.productId || String(Date.now()),
      name: newItem.name, price: +newItem.price, qty: +newItem.qty || 1,
      type: newOrder.type,
      image: newItem.image || "",
    };
    setNewOrder(o => ({ ...o, items: [...o.items, item] }));
    setNewItem({ productId: "", name: "", price: "", qty: 1, image: "" });
  };

  const statusColor = { pendiente_pago: C.yellow, activo: C.accent, pagado: C.green, cancelado: C.red };
  const totalCredito = orders.filter(o => o.type === "credito" && o.status === "activo").reduce((s, o) => s + o.saldoPendiente, 0);

  // ── Detectar pedidos con pago próximo ──────────────────────
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const todayStr = today();
  const in3Days = new Date(); in3Days.setDate(in3Days.getDate() + 3);
  const in3Str = in3Days.toISOString().slice(0, 10);

  const getNextAbonoDate = (order) => {
    if (order.type !== "credito" || order.status !== "activo") return null;
    if (order.firstPayDate && order.semanaActual === 0) return validFirstPayDate(order.firstPayDate);
    const lastAbono = order.abonos?.slice(-1)[0];
    const lastDate = lastAbono?.date || order.date;
    return nextSaturday(lastDate);
  };

  const reminders = orders.filter(o => {
    if (o.status === "pagado" || o.status === "cancelado") return false;
    if (o.type === "contado" && o.payDueDate) {
      return o.payDueDate >= todayStr && o.payDueDate <= in3Str;
    }
    if (o.type === "credito") {
      const next = getNextAbonoDate(o);
      return next && next >= todayStr && next <= in3Str;
    }
    return false;
  });

  const buildReminderMsg = (o) => {
    const clientUser = users.find(u => u.id === o.userId);
    const name = o.customerName?.split(" ")[0] || "amig@";
    if (o.type === "contado") {
      const dias = o.payDueDate === todayStr ? "hoy" : o.payDueDate === tomorrowStr ? "mañana" : `el ${o.payDueDate}`;
      return `Hola ${name} 👋 Te escribimos de *Pelusa Store* 🛍️\n\nSolo un recordatorio amistoso: tu pago del pedido *${o.id}* es *${dias}* 😊\n\n💵 Monto: *${fmt(o.saldoPendiente ?? o.total)}*\n\nSi ya realizaste tu transferencia, manda tu comprobante y con gusto lo confirmamos. ¡Cualquier duda aquí estamos! 🙌`;
    }
    const abono = weekAbono(o.total, o.semanasTotal);
    const nextDate = getNextAbonoDate(o);
    const dias = nextDate === todayStr ? "hoy" : nextDate === tomorrowStr ? "mañana" : `el ${nextDate}`;
    return `Hola ${name} 👋 Te saludamos de *Pelusa Store* 🛍️\n\nTe recordamos con mucho cariño que tu abono semanal del pedido *${o.id}* cae *${dias}* 😊\n\n💰 Abono: *${fmt(abono)}*\n📊 Saldo pendiente: *${fmt(o.saldoPendiente)}*\n\nSi tienes alguna duda o necesitas ajustar algo, con confianza nos dices. ¡Aquí estamos para apoyarte! 🤝`;
  };

  return (
    <div>
      {totalCredito > 0 && (
        <div style={{ background: C.accentDim, border: `1px solid ${C.accent}44`, borderRadius: 12,
          padding: "14px 18px", marginBottom: 20, fontSize: 14 }}>
          💰 Cartera de crédito activa: <strong style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(totalCredito)}</strong>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <Btn onClick={() => setNewOrderModal(true)}>➕ Generar pedido para cliente</Btn>
      </div>

      {/* ── PANEL DE RECORDATORIOS ── */}
      {reminders.length > 0 && (
        <div style={{ background: C.yellowDim, border: `1px solid ${C.yellow}44`, borderRadius: 14, padding: 18, marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 20 }}>⏰</span>
            <div>
              <div style={{ fontFamily: "Cinzel", fontWeight: 700, color: C.yellow, fontSize: 15 }}>
                Recordatorios de pago
              </div>
              <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                {reminders.length} cliente{reminders.length !== 1 ? "s" : ""} con pago en los próximos 3 días
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {reminders.map(o => {
              const clientUser = users.find(u => u.id === o.userId);
              const clientPhone = o.customerPhone || clientUser?.phone || "";
              const nextDate = o.type === "contado" ? o.payDueDate : getNextAbonoDate(o);
              const isToday = nextDate === todayStr;
              const isTomorrow = nextDate === tomorrowStr;
              const urgency = isToday ? C.red : isTomorrow ? C.yellow : C.accent;
              const label = isToday ? "🔴 HOY" : isTomorrow ? "🟡 Mañana" : `🟢 ${nextDate}`;
              return (
                <div key={o.id} style={{
                  background: C.surface, border: `1px solid ${urgency}44`,
                  borderRadius: 10, padding: "12px 16px",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  flexWrap: "wrap", gap: 10,
                }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{o.customerName}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                      {o.id} · {o.type === "contado" ? "Contado" : `Abono ${fmt(weekAbono(o.total, o.semanasTotal))}`}
                      {o.type === "credito" && <span style={{ color: C.muted }}> · Saldo: {fmt(o.saldoPendiente)}</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ background: urgency + "22", color: urgency, border: `1px solid ${urgency}44`,
                      borderRadius: 999, padding: "3px 12px", fontSize: 12, fontWeight: 700 }}>
                      {label}
                    </span>
                    <a href={buildWALink(buildReminderMsg(o), clientPhone)} target="_blank" rel="noreferrer"
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                        borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700, textDecoration: "none",
                      }}>
                      <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      Enviar recordatorio
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>👤 Cliente:</span>
        <select value={clientFilter} onChange={e => setClientFilter(e.target.value)} style={{ maxWidth: 260 }}>
          <option value="todos">Todos los clientes</option>
          {clientOptions.map(c => <option key={c.key} value={c.key}>{c.name} ({c.n})</option>)}
        </select>
        {clientFilter !== "todos" && (
          <button onClick={() => setClientFilter("todos")} style={{
            background: "none", border: `1px solid ${C.border}`, color: C.muted,
            borderRadius: 999, padding: "5px 14px", fontSize: 12, cursor: "pointer",
          }}>✕ Quitar filtro</button>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[["todos", "Todos"], ["pendiente_pago", "Pago pendiente"], ["activo", "En crédito"], ["pagado", "Pagados"], ["cancelado", "Cancelados"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{
            background: filter === v ? C.accent : C.surface,
            border: `1px solid ${filter === v ? C.accent : C.border}`,
            color: filter === v ? "#fff" : C.muted,
            borderRadius: 999, padding: "5px 16px", fontSize: 12, fontWeight: 600,
          }}>{l} ({v === "todos" ? orders.length : orders.filter(o => v === "activo" ? o.type === "credito" && o.status === "activo" : o.status === v).length})</button>
        ))}
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: C.bg }}>
              {["Pedido", "Cliente", "Total", "Tipo", "Saldo", "Estado", ""].map(h => (
                <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 10,
                  color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", fontWeight: 700 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((o, i) => (
              <tr key={o.id} style={{ borderTop: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 16px" }}>
                  <div style={{ fontFamily: "JetBrains Mono", fontSize: 12, color: C.muted, marginBottom: 6 }}>{o.id}</div>
                  <OrderThumbs items={o.items} products={products} size={40} />
                </td>
                <td style={{ padding: "12px 16px", fontSize: 14, fontWeight: 600 }}>{o.customerName}</td>
                <td style={{ padding: "12px 16px", fontFamily: "JetBrains Mono", color: C.accent, fontWeight: 700 }}>{fmt(o.total)}</td>
                <td style={{ padding: "12px 16px" }}>
                  <Chip color={o.type === "credito" ? C.accent : C.green} small>
                    {o.type === "credito" ? "Crédito" : "Contado"}
                  </Chip>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "JetBrains Mono", color: o.saldoPendiente > 0 ? C.red : C.green, fontSize: 13 }}>
                  {fmt(o.saldoPendiente)}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Chip color={statusColor[o.status] || C.muted} small>{o.status}</Chip>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Btn size="sm" onClick={() => setSel(o)}>Ver</Btn>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Pedido ${sel?.id}`} wide>
        {sel && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", gap: 10 }}>
              <Chip color={statusColor[sel.status]}>{sel.status}</Chip>
              <Chip color={sel.type === "credito" ? C.accent : C.green}>{sel.type === "credito" ? "Crédito" : "Contado"}</Chip>
            </div>
            <div style={{ fontSize: 14 }}>
              <strong>{sel.customerName}</strong> · {sel.date}
            </div>

            {sel.items.map((item, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14 }}>{item.name} × {item.qty}</span>
                <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(item.price * item.qty)}</span>
              </div>
            ))}

            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
              <span>Total</span>
              <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(sel.total)}</span>
            </div>

            {/* ── PAGO CONTADO ── */}
            {sel.type === "contado" && sel.status === "pendiente_pago" && (() => {
              const clientUser = users.find(u => u.id === sel.userId);
              const clientPhone = sel.customerPhone || clientUser?.phone || "";
              const msgLiquidado = `Hola ${sel.customerName} 🎉\n\n¡Tu pedido *${sel.id}* ha sido *LIQUIDADO* en *Pelusa Store*! ✅\n\n${productsImagesText(sel, products)}\n\n💵 Monto pagado: *${fmt(sel.total)} MXN*\n📅 Fecha de pago: ${today()}\n\n¡Muchas gracias por tu pago puntual! 🙏 Seguimos a tus órdenes.`;
              return (
                <div style={{ background: C.greenDim, border: `1px solid ${C.green}44`, borderRadius: 12, padding: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.green, marginBottom: 6 }}>
                    💵 Registrar pago de contado
                  </div>
                  {(sel.saldoPendiente ?? sel.total) < sel.total && (
                    <div style={{ fontSize: 13, marginBottom: 10 }}>
                      Adelantos: <strong style={{ color: C.green }}>{fmt(sel.total - sel.saldoPendiente)}</strong>
                      {" · "}Resta: <strong style={{ color: C.red }}>{fmt(sel.saldoPendiente)}</strong>
                    </div>
                  )}
                  {sel.payDueDate && (
                    <div style={{ fontSize: 12, color: C.muted, marginBottom: 12 }}>
                      📅 Fecha límite acordada: <strong style={{ color: sel.payDueDate < today() ? C.red : C.yellow }}>{sel.payDueDate}</strong>
                      {sel.payDueDate >= today() && <span style={{ color: C.green, marginLeft: 6 }}>✓ Pago anticipado</span>}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Btn variant="success" onClick={async () => {
                      const resto = sel.saldoPendiente ?? sel.total;
                      if (!confirm(`¿Registrar pago completo de ${fmt(resto)} para ${sel.customerName}?`)) return;
                      const updated = {
                        ...sel,
                        status: "pagado",
                        saldoPendiente: 0,
                        abonos: [...(sel.abonos || []), { date: today(), amount: resto, note: resto < sel.total ? "Pago final contado" : "Pago contado completo" }],
                      };
                      try {
                        await setDoc(doc(db, "orders", String(sel.id)), updated);
                      } catch (e) {}
                      setOrders(os => os.map(o => o.id === sel.id ? updated : o));
                      setSel(updated);
                    }}>
                      ✅ Registrar pago completo — {fmt(sel.saldoPendiente ?? sel.total)}
                    </Btn>
                    <a href={buildWALink(msgLiquidado, clientPhone)} target="_blank" rel="noreferrer" style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                      borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, textDecoration: "none",
                    }}>
                      <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      📲 Avisar pago liquidado
                    </a>
                  </div>
                  {/* Adelantos parciales */}
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.green}33` }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.text, marginBottom: 8 }}>⏩ Adelantar pago (pago parcial)</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <input type="number" min={1} value={adelantoAmt} onChange={e => setAdelantoAmt(e.target.value)}
                        placeholder="Monto del adelanto" style={{ flex: 1, minWidth: 140 }} />
                      <Btn onClick={async () => {
                        const amt = +adelantoAmt;
                        const resto = sel.saldoPendiente ?? sel.total;
                        if (!amt || amt <= 0) { alert("Escribe el monto del adelanto."); return; }
                        if (amt > resto) { alert(`El adelanto no puede ser mayor al saldo pendiente (${fmt(resto)}).`); return; }
                        const nuevoSaldo = resto - amt;
                        const updated = {
                          ...sel,
                          saldoPendiente: nuevoSaldo,
                          status: nuevoSaldo === 0 ? "pagado" : "pendiente_pago",
                          abonos: [...(sel.abonos || []), { date: today(), amount: amt, note: nuevoSaldo === 0 ? "Pago final contado" : "Adelanto de pago" }],
                        };
                        try { await setDoc(doc(db, "orders", String(sel.id)), updated); } catch (e) {}
                        setOrders(os => os.map(o => o.id === sel.id ? updated : o));
                        setSel(updated);
                        setAdelantoAmt("");
                      }}>💾 Registrar adelanto</Btn>
                      {+adelantoAmt > 0 && +adelantoAmt <= (sel.saldoPendiente ?? sel.total) && (
                        <a href={buildWALink(`Hola ${sel.customerName} ✅\n\nRecibimos tu adelanto de *${fmt(+adelantoAmt)} MXN* para el pedido *${sel.id}* en *Pelusa Store* 🛍️\n\n📊 Saldo restante: *${fmt((sel.saldoPendiente ?? sel.total) - +adelantoAmt)} MXN*${sel.payDueDate ? `\n📅 Fecha límite: ${sel.payDueDate}` : ""}\n\n¡Gracias por adelantar tu pago! 🙌`, clientPhone)}
                          target="_blank" rel="noreferrer" style={{
                          display: "inline-flex", alignItems: "center", gap: 6,
                          background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                          borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, textDecoration: "none",
                        }}>📲 Avisar adelanto</a>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
                      Si el adelanto cubre todo el saldo, el pedido se marca como pagado.
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                    💡 Primero registra el pago y luego manda el aviso al cliente por WhatsApp
                  </div>
                </div>
              );
            })()}

            {sel.type === "credito" && sel.status === "pagado" && (() => {
              const cu = users.find(u => u.id === sel.userId);
              const ph = sel.customerPhone || cu?.phone || "";
              const msg = `Hola ${sel.customerName} 🎉\n\n¡Tu pedido *${sel.id}* ha sido *LIQUIDADO* en *Pelusa Store*! ✅\n\n${productsImagesText(sel, products)}\n\n💵 Total pagado: *${fmt(sel.total)} MXN*\n📅 Fecha: ${sel.abonos?.slice(-1)[0]?.date || today()}\n\n¡Gracias por cumplir con tus pagos! Tu crédito vale mucho 🌟`;
              return (
                <a href={buildWALink(msg, ph)} target="_blank" rel="noreferrer" style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
                  background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                  borderRadius: 8, padding: "10px 16px", fontSize: 13, fontWeight: 700, textDecoration: "none",
                }}>📲 Avisar pedido liquidado</a>
              );
            })()}

            {sel.type === "contado" && sel.status === "pagado" && (
              <div style={{ background: C.greenDim, border: `1px solid ${C.green}44`, borderRadius: 10, padding: 14, fontSize: 13, color: C.green, fontWeight: 600 }}>
                ✅ Pedido liquidado el {sel.abonos?.slice(-1)[0]?.date || sel.date}
              </div>
            )}

            {sel.type === "credito" && (
              <>
                <CreditBar paid={sel.total - sel.saldoPendiente} total={sel.total} />
                <div style={{ fontSize: 13, color: C.muted }}>
                  Saldo: <strong style={{ color: C.red }}>{fmt(sel.saldoPendiente)}</strong>
                  {" · "}Abono/sem: <strong style={{ color: C.accent }}>{fmt(weekAbono(sel.total, sel.semanasTotal))}</strong>
                  {" · "}Semana {sel.semanaActual}/{sel.semanasTotal}
                </div>

                {sel.status === "activo" && (
                  <div style={{ background: C.accentDim, borderRadius: 12, padding: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: GOLD }}>💰 Registrar abono</div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <input type="number" value={abonoAmt} onChange={e => setAbonoAmt(e.target.value)}
                        placeholder={`Sugerido: ${weekAbono(sel.total, sel.semanasTotal)}`} style={{ flex: 1, minWidth: 120 }} />
                      <input value={abonoNote} onChange={e => setAbonoNote(e.target.value)}
                        placeholder="Nota (opcional)" style={{ flex: 1, minWidth: 120 }} />
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <Btn onClick={() => addAbono(sel.id)}>✅ Registrar abono</Btn>
                      {/* WhatsApp: recordatorio de pago */}
                      {(() => {
                        const sugerido = weekAbono(sel.total, sel.semanasTotal);
                        const clientUser = users.find(u => u.id === sel.userId);
                        const clientPhone = sel.customerPhone || clientUser?.phone || "";
                        const hasPhone = clientPhone.replace(/\D/g, "").length >= 10;

                        // ── Calcular si hay interés por atraso ──
                        const lastAbono = sel.abonos?.slice(-1)[0];
                        const nextAbonoDate = (() => {
                          if (sel.firstPayDate && sel.semanaActual === 0) return validFirstPayDate(sel.firstPayDate);
                          const lastDate = lastAbono?.date || sel.date;
                          return nextSaturday(lastDate);
                        })();
                        const diasVencido = (() => {
                          if (!nextAbonoDate) return 0;
                          const diff = new Date(today()) - new Date(nextAbonoDate);
                          return Math.floor(diff / 86400000);
                        })();
                        const tolerance = sel.lateFeeDays || 0;
                        const hayAtraso = sel.lateFeEnabled && diasVencido > tolerance;
                        const abonoConInteres = hayAtraso ? Math.ceil(sugerido * 1.05) : sugerido;
                        const interes = abonoConInteres - sugerido;

                        const msgRecordatorio = `Hola ${sel.customerName} 👋\n\nTe recordamos que tienes un abono pendiente de tu pedido *${sel.id}* en *Pelusa Store* 🛍️\n\n💰 Abono semanal: $${sugerido.toLocaleString()} MXN\n📊 Saldo pendiente: $${sel.saldoPendiente.toLocaleString()} MXN\n📅 Fecha esperada: ${nextAbonoDate || "-"}\n\n¡Gracias por tu confianza! 🙏`;
                        const msgPenalizacion = hayAtraso ? `Hola ${sel.customerName} 👋\n\nTe informamos que tu abono del pedido *${sel.id}* en *Pelusa Store* tiene *${diasVencido} día${diasVencido !== 1 ? "s" : ""} de retraso* ⚠️\n\nPor política de crédito, se ha aplicado un interés del *5%*:\n\n💰 Abono original: $${sugerido.toLocaleString()} MXN\n➕ Interés (5%): $${interes.toLocaleString()} MXN\n💵 Total a pagar: *$${abonoConInteres.toLocaleString()} MXN*\n\nTe pedimos regularizar tu situación a la brevedad. Recuerda que tu crédito vale mucho. 🙏` : null;
                        const liquidaConEste = !!abonoAmt && +abonoAmt >= sel.saldoPendiente;
                        const msgConfirmacion = liquidaConEste
                          ? `Hola ${sel.customerName} 🎉\n\n¡Tu pedido *${sel.id}* ha sido *LIQUIDADO* en *Pelusa Store*! ✅\n\n${productsImagesText(sel, products)}\n\n💵 Total pagado: *$${sel.total.toLocaleString()} MXN*\n📅 Fecha: ${today()}\n\n¡Gracias por cumplir con tus pagos! Tu crédito vale mucho 🌟`
                          : abonoAmt
                          ? `Hola ${sel.customerName} ✅\n\nHemos registrado tu abono de *$${Number(abonoAmt).toLocaleString()} MXN* para el pedido *${sel.id}* en *Pelusa Store* 🛍️\n\n📊 Nuevo saldo pendiente: *$${Math.max(0, sel.saldoPendiente - +abonoAmt).toLocaleString()} MXN*\n\n¡Muchas gracias por tu pago! 🙌`
                          : null;
                        return (
                          <>
                            {!hasPhone && (
                              <div style={{ fontSize: 12, color: C.red, padding: "6px 10px",
                                background: C.redDim, borderRadius: 6, width: "100%" }}>
                                ⚠️ Este cliente no tiene teléfono registrado
                              </div>
                            )}

                            {/* Info fecha próximo abono */}
                            <div style={{ background: C.bg, borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                                <span style={{ color: C.muted }}>📅 Próximo abono: <strong style={{ color: C.text }}>{nextAbonoDate || "-"}</strong></span>
                                <span style={{ color: C.muted }}>💰 Abono: <strong style={{ color: C.accent }}>{fmt(sugerido)}</strong></span>
                              </div>
                              {hayAtraso && (
                                <div style={{ marginTop: 8, background: C.redDim, border: `1px solid ${C.red}44`,
                                  borderRadius: 8, padding: "8px 12px" }}>
                                  <div style={{ color: C.red, fontWeight: 700, fontSize: 13 }}>
                                    ⚠️ Atraso de {diasVencido} día{diasVencido !== 1 ? "s" : ""} — Interés del 5% aplicado
                                  </div>
                                  <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
                                    Abono normal: {fmt(sugerido)} + Interés: {fmt(interes)} = <strong style={{ color: C.yellow }}>{fmt(abonoConInteres)}</strong>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Botón aviso penalización */}
                            {hayAtraso && msgPenalizacion && (
                              <a href={buildWALink(msgPenalizacion, clientPhone)} target="_blank" rel="noreferrer" style={{
                                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                                background: C.redDim, border: `1px solid ${C.red}44`, color: C.red,
                                borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700,
                                textDecoration: "none",
                              }}>
                                ⚠️ Avisar penalización por atraso
                              </a>
                            )}

                            <a href={buildWALink(msgRecordatorio, clientPhone)} target="_blank" rel="noreferrer" style={{
                              display: "inline-flex", alignItems: "center", gap: 6,
                              background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                              borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, textDecoration: "none",
                            }}>
                              <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                              Recordatorio de pago
                            </a>
                            {msgConfirmacion && (
                              <a href={buildWALink(msgConfirmacion, clientPhone)} target="_blank" rel="noreferrer" style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                background: "#25D36622", border: "1px solid #25D36644", color: "#25D366",
                                borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, textDecoration: "none",
                              }}>
                                <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                Confirmar abono ({fmt(abonoAmt)})
                              </a>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                      💡 Los botones de WhatsApp abren una conversación con el mensaje listo para enviar
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ── EDITAR PEDIDO ── */}
            {!editingOrder ? (
              <Btn size="sm" variant="ghost" onClick={() => {
                const initialPrices = {};
                sel.items.forEach((i, idx) => { initialPrices[idx] = i.price; });
                setEditForm({
                  type: sel.type,
                  payDueDate: sel.payDueDate || "",
                  semanasTotal: sel.semanasTotal || 5,
                  itemPrices: initialPrices,
                });
                setEditingOrder(true);
              }}>✏️ Modificar pedido</Btn>
            ) : (
              <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: GOLD, marginBottom: 12 }}>✏️ Modificar pedido</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <Field label="Tipo de pago">
                    <div style={{ display: "flex", gap: 8 }}>
                      {[["contado","💵 Contado"],["credito","📅 Crédito"]].map(([v,l]) => (
                        <button key={v} onClick={() => setEditForm(f => ({ ...f, type: v }))} style={{
                          flex: 1, background: editForm.type === v ? GOLD : C.surface,
                          border: `1px solid ${editForm.type === v ? GOLD : C.border}`,
                          color: editForm.type === v ? "#000" : C.muted,
                          borderRadius: 8, padding: "8px", fontSize: 13, fontWeight: 600, cursor: "pointer",
                        }}>{l}</button>
                      ))}
                    </div>
                  </Field>
                  {editForm.type === "contado" && (
                    <Field label="📅 Fecha límite de pago">
                      <input type="date" value={editForm.payDueDate || ""} onChange={e => setEditForm(f => ({ ...f, payDueDate: e.target.value }))} />
                    </Field>
                  )}
                  {editForm.type === "credito" && (
                    <Field label="Semanas para pagar">
                      <select value={editForm.semanasTotal || 5} onChange={e => setEditForm(f => ({ ...f, semanasTotal: +e.target.value }))}>
                        {[2,3,4,5,6,7,8,9,10,12].map(w => <option key={w} value={w}>{w} semanas</option>)}
                      </select>
                    </Field>
                  )}
                  <div style={{ display: "flex", gap: 8 }}>
                    <Btn variant="ghost" size="sm" onClick={() => setEditingOrder(false)}>Cancelar</Btn>
                    <Btn size="sm" onClick={saveOrderEdit}>💾 Guardar cambios</Btn>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 8, textTransform: "uppercase" }}>Historial de pagos</div>
              {sel.abonos.map((a, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0",
                  borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                  <span style={{ color: C.muted }}>{a.date} — {a.note}</span>
                  <span style={{ fontFamily: "JetBrains Mono", color: C.green }}>+{fmt(a.amount)}</span>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              {sel.status !== "cancelado" && (
                <Btn variant="danger" size="sm" onClick={() => {
                  setOrders(os => os.map(o => o.id === sel.id ? { ...o, status: "cancelado" } : o));
                  setSel(null);
                }}>❌ Cancelar pedido</Btn>
              )}
              {(sel.status === "cancelado" || sel.status === "pagado" || sel.status === "pendiente_pago") && (
                <Btn variant="danger" size="sm" onClick={async () => {
                  if (!confirm("¿Eliminar este pedido permanentemente?")) return;
                  const orderId = sel.id;
                  setSel(null);
                  try {
                    await deleteDoc(doc(db, "orders", String(orderId)));
                  } catch (e) {
                    // If not in Firestore (demo data), just remove from local state
                  }
                  setOrders(os => os.filter(o => o.id !== orderId));
                }}>🗑️ Eliminar pedido</Btn>
              )}
            </div>
          </div>
        )}
      </Modal>
      {/* Modal pedido creado — aviso WA */}
      <Modal open={!!createdOrder} onClose={() => setCreatedOrder(null)} title="✅ Pedido creado">
        {createdOrder && (() => {
          const itemsText = createdOrder.items.map(i =>
            `• ${i.name}${i.selectedSize ? ` (Talla ${i.selectedSize})` : ""} × ${i.qty} — ${fmt(i.price * i.qty)}`
          ).join("\n");
          const esCredito = createdOrder.type === "credito";
          const abono = esCredito ? weekAbono(createdOrder.total, createdOrder.semanasTotal) : 0;
          const msg = `Hola ${createdOrder.customerName} 👋\n\n*Pelusa Store* te informa que se ha registrado un nuevo pedido a tu nombre 🛍️\n\n*Pedido:* ${createdOrder.id}\n*Fecha:* ${createdOrder.date}\n\n${itemsText}\n\n💰 *Total: ${fmt(createdOrder.total)}*\n${esCredito
            ? `📅 Modalidad: Crédito semanal\n💵 Abono semanal: ${fmt(abono)} × ${createdOrder.semanasTotal} semanas${createdOrder.firstPayDate ? `\n📅 Primer abono: ${createdOrder.firstPayDate}` : ""}`
            : `💵 Modalidad: Contado${createdOrder.payDueDate ? `\n📅 Fecha límite de pago: ${createdOrder.payDueDate}` : ""}`
          }${createdOrder.note ? `\n\n📝 Nota: ${createdOrder.note}` : ""}\n\n¡Gracias por tu preferencia! 🙌`;

          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ background: C.greenDim, border: `1px solid ${C.green}44`,
                borderRadius: 10, padding: 14, fontSize: 13, color: C.green, fontWeight: 600 }}>
                ✅ Pedido <strong>{createdOrder.id}</strong> creado para <strong>{createdOrder.customerName}</strong>
              </div>

              {/* Resumen */}
              <div style={{ background: C.bg, borderRadius: 10, padding: 14, fontSize: 13 }}>
                {createdOrder.items.map((i, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between",
                    padding: "6px 0", borderBottom: `1px solid ${C.border}` }}>
                    <span>{i.name}{i.selectedSize ? ` — Talla ${i.selectedSize}` : ""} × {i.qty}</span>
                    <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(i.price * i.qty)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700,
                  paddingTop: 10, fontSize: 15 }}>
                  <span>Total</span>
                  <span style={{ fontFamily: "JetBrains Mono", color: GOLD }}>{fmt(createdOrder.total)}</span>
                </div>
                {esCredito && (
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>
                    📅 {abono && `${fmt(abono)}/sem × ${createdOrder.semanasTotal} semanas`}
                    {createdOrder.firstPayDate && ` · Primer abono: ${createdOrder.firstPayDate}`}
                  </div>
                )}
                {!esCredito && createdOrder.payDueDate && (
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>
                    📅 Fecha límite de pago: {createdOrder.payDueDate}
                  </div>
                )}
              </div>

              {/* Botón WA */}
              <a href={buildWALink(msg, createdOrder.clientPhone)} target="_blank" rel="noreferrer"
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                  background: "#25D366", color: "#fff", borderRadius: 12,
                  padding: "14px 20px", fontSize: 15, fontWeight: 700, textDecoration: "none",
                  boxShadow: "0 4px 20px rgba(37,211,102,0.3)",
                }}>
                <svg width={20} height={20} viewBox="0 0 24 24" fill="white">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                📲 Avisar al cliente por WhatsApp
              </a>

              <div style={{ fontSize: 11, color: C.muted, textAlign: "center" }}>
                El mensaje ya incluye el detalle completo del pedido
              </div>

              <Btn variant="ghost" onClick={() => setCreatedOrder(null)}>Cerrar</Btn>
            </div>
          );
        })()}
      </Modal>
      <Modal open={newOrderModal} onClose={() => setNewOrderModal(false)} title="➕ Generar pedido para cliente" wide>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Cliente">
            <select value={newOrder.userId} onChange={e => setNewOrder(o => ({ ...o, userId: e.target.value }))}>
              <option value="">— Selecciona un cliente —</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} — {u.email}</option>)}
            </select>
          </Field>

          <Field label="Tipo de pago">
            <div style={{ display: "flex", gap: 8 }}>
              {[["contado","💵 Contado"],["credito","📅 Crédito"]].map(([v,l]) => (
                <button key={v} onClick={() => setNewOrder(o => ({ ...o, type: v }))} style={{
                  flex: 1, background: newOrder.type === v ? GOLD : C.surface,
                  border: `1px solid ${newOrder.type === v ? GOLD : C.border}`,
                  color: newOrder.type === v ? "#000" : C.muted,
                  borderRadius: 8, padding: "8px", fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>{l}</button>
              ))}
            </div>
          </Field>

          {newOrder.type === "contado" && (
            <Field label="Fecha límite de pago">
              <input type="date" value={newOrder.payDueDate} onChange={e => setNewOrder(o => ({ ...o, payDueDate: e.target.value }))} />
            </Field>
          )}
          {newOrder.type === "credito" && (
            <Field label="Semanas para pagar">
              <select value={newOrder.semanasTotal} onChange={e => setNewOrder(o => ({ ...o, semanasTotal: +e.target.value }))}>
                {[2,3,4,5,6,7,8,9,10,12].map(w => <option key={w} value={w}>{w} semanas</option>)}
              </select>
            </Field>
          )}

          {/* Agregar productos */}
          <div style={{ background: C.bg, borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, color: GOLD, fontWeight: 700, marginBottom: 10 }}>📦 Agregar productos</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
              <Field label="Producto">
                <select value={newItem.productId} onChange={e => {
                  const p = products.find(x => String(x.id) === e.target.value);
                  setNewItem(i => ({
                    ...i, productId: e.target.value,
                    name: p?.name || "",
                    image: p?.images?.filter(Boolean)[0] || p?.image || "",
                    price: newOrder.type === "credito" ? (p?.priceCredito || "") : (p?.priceContado || ""),
                  }));
                }}>
                  <option value="">— Producto —</option>
                  {products.filter(p => p.active).map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Precio"><input type="number" value={newItem.price} onChange={e => setNewItem(i => ({ ...i, price: e.target.value }))} placeholder="MXN" /></Field>
              <Field label="Cantidad"><input type="number" value={newItem.qty} min={1} onChange={e => setNewItem(i => ({ ...i, qty: +e.target.value }))} /></Field>
              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <Btn size="sm" onClick={addItemToNewOrder} style={{ width: "100%", justifyContent: "center" }}>➕ Agregar</Btn>
              </div>
            </div>
            {newOrder.items.map((item, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0",
                borderTop: `1px solid ${C.border}`, fontSize: 13 }}>
                <span>{item.name} × {item.qty}</span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontFamily: "JetBrains Mono", color: GOLD }}>{fmt(item.price * item.qty)}</span>
                  <button onClick={() => setNewOrder(o => ({ ...o, items: o.items.filter((_,idx) => idx !== i) }))}
                    style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }}>✕</button>
                </div>
              </div>
            ))}
            {newOrder.items.length > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0",
                fontWeight: 700, borderTop: `1px solid ${C.border}` }}>
                <span>Total</span>
                <span style={{ fontFamily: "JetBrains Mono", color: GOLD }}>
                  {fmt(newOrder.items.reduce((s,i) => s + i.price * i.qty, 0))}
                </span>
              </div>
            )}
          </div>

          <Field label="Nota (opcional)">
            <input value={newOrder.note} onChange={e => setNewOrder(o => ({ ...o, note: e.target.value }))} placeholder="Indicaciones..." />
          </Field>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => setNewOrderModal(false)}>Cancelar</Btn>
            <Btn onClick={createOrder}>✅ Crear pedido</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
};
// ═══════════════════════════════════════════════════════════════
const AdminUsers = ({ users, orders, setUsers }) => {
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const setE = (k, v) => setEditForm(f => ({ ...f, [k]: v }));

  const saveUserEdit = async () => {
    await setDoc(doc(db, "users", sel.user.id), {
      ...sel.user, ...editForm,
      phone: editForm.phone?.startsWith("+52") ? editForm.phone : "+52" + (editForm.phone || "").replace(/\D/g, ""),
    }, { merge: true });
    setUsers(us => us.map(u => u.id === sel.user.id ? { ...u, ...editForm } : u));
    setEditing(false);
    alert("✅ Datos actualizados");
  };

  const toggleBlock = async (u) => {
    const blocked = !u.blocked;
    await setDoc(doc(db, "users", u.id), { blocked }, { merge: true });
    setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked } : x));
    if (sel?.user?.id === u.id) setSel(s => ({ ...s, user: { ...s.user, blocked } }));
  };

  const deleteUser = async (u) => {
    if (!confirm(`¿Eliminar a ${u.name}? Esta acción no se puede deshacer.`)) return;
    await deleteDoc(doc(db, "users", u.id));
    setUsers(us => us.filter(x => x.id !== u.id));
    setSel(null);
  };

  const userStats = (uid) => {
    const uOrders = orders.filter(o => o.userId === uid);
    const total = uOrders.reduce((s, o) => s + o.total, 0);
    const pendiente = uOrders.filter(o => o.type === "credito" && o.status === "activo").reduce((s, o) => s + o.saldoPendiente, 0);
    return { orders: uOrders.length, total, pendiente, uOrders };
  };

  return (
    <div>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: C.bg }}>
              {["Cliente", "Teléfono", "Pedidos", "Total comprado", "Deuda activa", "Estado", ""].map(h => (
                <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 10,
                  color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => {
              const s = userStats(u.id);
              return (
                <tr key={u.id} style={{ borderTop: `1px solid ${C.border}`, opacity: u.blocked ? 0.6 : 1 }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>{u.email}</div>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 13, color: C.muted }}>{u.phone}</td>
                  <td style={{ padding: "12px 16px", fontFamily: "JetBrains Mono", textAlign: "center" }}>{s.orders}</td>
                  <td style={{ padding: "12px 16px", fontFamily: "JetBrains Mono", color: C.accent, fontWeight: 700 }}>{fmt(s.total)}</td>
                  <td style={{ padding: "12px 16px", fontFamily: "JetBrains Mono", color: s.pendiente > 0 ? C.red : C.green, fontWeight: 700 }}>
                    {fmt(s.pendiente)}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    {u.blocked
                      ? <Chip color={C.red} small>🔒 Bloqueado</Chip>
                      : <Chip color={C.green} small>✅ Activo</Chip>}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn size="sm" onClick={() => setSel({ user: u, ...s })}>Ver</Btn>
                      <Btn size="sm" variant={u.blocked ? "success" : "danger"} onClick={() => toggleBlock(u)}>
                        {u.blocked ? "🔓" : "🔒"}
                      </Btn>
                      <Btn size="sm" variant="danger" onClick={() => deleteUser(u)}>🗑️</Btn>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={!!sel} onClose={() => { setSel(null); setEditing(false); }} title={sel?.user?.name} wide>
        {sel && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {!editing ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  {[
                    { label: "Correo", v: sel.user.email },
                    { label: "Teléfono", v: sel.user.phone },
                    { label: "Dirección", v: sel.user.address },
                    { label: "Miembro desde", v: sel.user.joinDate },
                  ].map(x => (
                    <div key={x.label}>
                      <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", marginBottom: 3 }}>{x.label}</div>
                      <div style={{ fontSize: 14 }}>{x.v}</div>
                    </div>
                  ))}
                </div>
                <Btn size="sm" onClick={() => { setEditForm({ name: sel.user.name, phone: sel.user.phone, address: sel.user.address }); setEditing(true); }}>
                  ✏️ Editar datos del cliente
                </Btn>
                <Btn size="sm" variant="blue" onClick={async () => {
                  if (!confirm(`¿Enviar correo de recuperación de contraseña a ${sel.user.email}?`)) return;
                  try {
                    await sendPasswordResetEmail(auth, sel.user.email);
                    alert(`✅ Correo de recuperación enviado a ${sel.user.email}\n\nEl cliente recibirá un link para crear nueva contraseña.`);
                  } catch (e) {
                    alert("Error al enviar el correo. Verifica que el correo esté registrado.");
                  }
                }}>
                  🔑 Enviar recuperación de contraseña
                </Btn>
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontWeight: 700, color: GOLD, marginBottom: 4 }}>✏️ Editar datos</div>
                <Field label="Nombre"><input value={editForm.name || ""} onChange={e => setE("name", e.target.value)} /></Field>
                <Field label="Teléfono">
                  <div style={{ display: "flex", gap: 6 }}>
                    <div style={{ background: "#0a0a0a", border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", fontSize: 14, color: GOLD, fontWeight: 700, whiteSpace: "nowrap" }}>🇲🇽 +52</div>
                    <input value={(editForm.phone || "").replace("+52", "")} onChange={e => setE("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10 dígitos" style={{ flex: 1 }} />
                  </div>
                </Field>
                <Field label="Dirección"><input value={editForm.address || ""} onChange={e => setE("address", e.target.value)} /></Field>
                <div style={{ display: "flex", gap: 10 }}>
                  <Btn variant="ghost" onClick={() => setEditing(false)}>Cancelar</Btn>
                  <Btn onClick={saveUserEdit}>💾 Guardar cambios</Btn>
                </div>
              </div>
            )}
            <div style={{ display: "flex", gap: 12 }}>
              <StatCard label="Pedidos" value={sel.orders} icon="📋" />
              <StatCard label="Total comprado" value={fmt(sel.total)} color={C.accent} icon="💰" />
              <StatCard label="Deuda activa" value={fmt(sel.pendiente)} color={sel.pendiente > 0 ? C.red : C.green} icon="⏳" />
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 10, textTransform: "uppercase" }}>Pedidos</div>
              {sel.uOrders.map(o => (
                <div key={o.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0",
                  borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                  <span style={{ color: C.muted }}>{o.id} · {o.date}</span>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <Chip color={o.type === "credito" ? C.accent : C.green} small>{o.type}</Chip>
                    <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(o.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  ADMIN: CUENTAS BANCARIAS
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
//  ADMIN: SALDOS POR CLIENTE (crédito / contado / atrasos)
// ═══════════════════════════════════════════════════════════════
const daysBetween = (a, b) =>
  Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);

// Calcula cuánto debe un pedido y cuánto debería llevar pagado a la fecha de corte
const orderDebtInfo = (o, cutoff) => {
  const saldo = o.saldoPendiente ?? o.total;
  if (o.type === "credito") {
    const weeks = o.semanasTotal || 1;
    const abono = weekAbono(o.total, weeks);
    const first = o.firstPayDate || nextSaturday(o.date);
    const due = cutoff < first ? 0 : Math.min(weeks, Math.floor(daysBetween(first, cutoff) / 7) + 1);
    const expected = Math.min(o.total, due * abono);
    const paid = o.total - saldo;
    const atraso = Math.max(0, Math.min(saldo, expected - paid));
    return { saldo, abono, first, due, weeks, expected, paid, atraso, vencido: atraso > 0 };
  }
  const vencido = !!o.payDueDate && o.payDueDate < cutoff;
  return { saldo, atraso: vencido ? saldo : 0, vencido, dueDate: o.payDueDate };
};

const AdminBalances = ({ orders, users }) => {
  const [cutoff, setCutoff] = useState(today());
  const [search, setSearch] = useState("");
  const [onlyLate, setOnlyLate] = useState(false);
  const [open, setOpen] = useState({});

  // Agrupar pedidos con saldo por cliente
  const rows = users.map(u => {
    const list = orders
      .filter(o => o.userId === u.id && (o.status === "activo" || o.status === "pendiente_pago") && (o.saldoPendiente ?? o.total) > 0)
      .map(o => ({ o, info: orderDebtInfo(o, cutoff) }));
    const credit = list.filter(x => x.o.type === "credito");
    const cash = list.filter(x => x.o.type !== "credito");
    const sum = arr => arr.reduce((s, x) => s + x.info.saldo, 0);
    const late = list.filter(x => x.info.vencido);
    return {
      user: u, list, credit, cash, late,
      creditTotal: sum(credit), cashTotal: sum(cash),
      total: sum(list),
      lateTotal: late.reduce((s, x) => s + x.info.atraso, 0),
    };
  }).filter(r => r.list.length > 0)
    .filter(r => r.user.name?.toLowerCase().includes(search.toLowerCase()))
    .filter(r => !onlyLate || r.late.length > 0)
    .sort((a, b) => b.lateTotal - a.lateTotal || b.total - a.total);

  const all = {
    credit: rows.reduce((s, r) => s + r.creditTotal, 0),
    cash: rows.reduce((s, r) => s + r.cashTotal, 0),
    late: rows.reduce((s, r) => s + r.lateTotal, 0),
    lateClients: rows.filter(r => r.late.length > 0).length,
  };

  const phoneOf = (r) => r.list[0]?.o.customerPhone || r.user.phone || "";
  const hasPhone = (r) => phoneOf(r).replace(/\D/g, "").length >= 10;
  const firstName = (r) => (r.user.name || "").split(" ")[0] || "amig@";

  const msgSaldo = (r) => {
    let m = `Hola ${firstName(r)} 👋 Te compartimos tu estado de cuenta en *Pelusa Store* 🛍️\n📅 Corte al ${cutoff}\n`;
    if (r.credit.length) {
      m += `\n📅 *A CRÉDITO*\n` + r.credit.map(({ o, info }) =>
        `• ${o.id}: saldo ${fmt(info.saldo)} (abono semanal ${fmt(info.abono)})`).join("\n")
        + `\nSubtotal crédito: *${fmt(r.creditTotal)}*\n`;
    }
    if (r.cash.length) {
      m += `\n💵 *DE CONTADO*\n` + r.cash.map(({ o, info }) =>
        `• ${o.id}: saldo ${fmt(info.saldo)}${o.payDueDate ? ` — fecha límite ${o.payDueDate}` : ""}`).join("\n")
        + `\nSubtotal contado: *${fmt(r.cashTotal)}*\n`;
    }
    m += `\n💰 *Total pendiente: ${fmt(r.total)} MXN*\n\n¡Gracias por tu confianza! 🙏`;
    return m;
  };

  const msgCorriente = (r) => {
    let m = `Hola ${firstName(r)} 👋 Te escribimos de *Pelusa Store* 🛍️\n\nAl corte del ${cutoff} tienes pagos atrasados:\n\n`;
    m += r.late.map(({ o, info }) => o.type === "credito"
      ? `⚠️ ${o.id} (crédito): debías llevar ${fmt(info.expected)}, llevas ${fmt(info.paid)} → faltan *${fmt(info.atraso)}*`
      : `⚠️ ${o.id} (contado): venció el ${o.payDueDate} → *${fmt(info.atraso)}*`).join("\n");
    m += `\n\n✅ Para ponerte al corriente: *${fmt(r.lateTotal)} MXN*\n\nSi ya realizaste tu pago, envíanos tu comprobante. Cualquier duda con confianza nos dices. Recuerda que tu crédito vale mucho 🌟`;
    return m;
  };

  const waBtn = (href, label, color, disabled) => disabled ? (
    <span style={{ fontSize: 11, color: C.muted, padding: "7px 12px", border: `1px dashed ${C.border}`, borderRadius: 8 }}>
      {label} (sin teléfono)
    </span>
  ) : (
    <a href={href} target="_blank" rel="noreferrer" style={{
      display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none",
      background: color + "22", border: `1px solid ${color}55`, color,
      borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700,
    }}>{label}</a>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 14 }}>
        <StatCard label="Por cobrar crédito" value={fmt(all.credit)} color={C.accent} icon="📅" />
        <StatCard label="Por cobrar contado" value={fmt(all.cash)} color={C.green} icon="💵" />
        <StatCard label="Atrasado" value={fmt(all.late)} color={C.red} icon="⚠️" sub={`${all.lateClients} cliente${all.lateClients !== 1 ? "s" : ""}`} />
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Buscar cliente..." style={{ maxWidth: 220 }} />
        <Field label="Corte al">
          <input type="date" value={cutoff} onChange={e => setCutoff(e.target.value || today())} />
        </Field>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: C.text, paddingBottom: 10 }}>
          <input type="checkbox" checked={onlyLate} onChange={e => setOnlyLate(e.target.checked)} style={{ width: "auto" }} />
          Solo atrasados
        </label>
      </div>

      {rows.length === 0 && (
        <div style={{ textAlign: "center", padding: 40, color: C.muted }}>
          {onlyLate ? "No hay clientes atrasados a esa fecha 🎉" : "No hay saldos pendientes."}
        </div>
      )}

      {rows.map(r => {
        const isLate = r.late.length > 0;
        const ph = hasPhone(r);
        return (
          <Card key={r.user.id} style={{ border: `1px solid ${isLate ? C.red + "88" : C.border}`, background: isLate ? C.redDim : undefined }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{r.user.name}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{phoneOf(r) || "Sin teléfono"}</div>
              </div>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", textAlign: "right" }}>
                <div><div style={{ fontSize: 10, color: C.muted }}>CRÉDITO</div>
                  <div style={{ fontFamily: "JetBrains Mono", fontWeight: 700, color: C.accent }}>{fmt(r.creditTotal)}</div></div>
                <div><div style={{ fontSize: 10, color: C.muted }}>CONTADO</div>
                  <div style={{ fontFamily: "JetBrains Mono", fontWeight: 700, color: C.green }}>{fmt(r.cashTotal)}</div></div>
                <div><div style={{ fontSize: 10, color: C.muted }}>TOTAL</div>
                  <div style={{ fontFamily: "JetBrains Mono", fontWeight: 700 }}>{fmt(r.total)}</div></div>
                {isLate && <div><div style={{ fontSize: 10, color: C.red }}>PARA ESTAR AL CORRIENTE</div>
                  <div style={{ fontFamily: "JetBrains Mono", fontWeight: 800, color: C.red }}>{fmt(r.lateTotal)}</div></div>}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
              {waBtn(buildWALink(msgSaldo(r), phoneOf(r)), "📲 Enviar saldo pendiente", "#25D366", !ph)}
              {isLate && waBtn(buildWALink(msgCorriente(r), phoneOf(r)), "⚠️ Enviar monto para estar al corriente", "#f87171", !ph)}
              <Btn size="sm" variant="ghost" onClick={() => setOpen(s => ({ ...s, [r.user.id]: !s[r.user.id] }))}>
                {open[r.user.id] ? "Ocultar pedidos" : `Ver pedidos (${r.list.length})`}
              </Btn>
            </div>

            {open[r.user.id] && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                {r.list.map(({ o, info }) => (
                  <div key={o.id} style={{
                    padding: "10px 12px", borderRadius: 10, fontSize: 13,
                    background: info.vencido ? C.redDim : C.bg,
                    border: `1px solid ${info.vencido ? C.red + "66" : C.border}`,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                      <strong style={{ color: info.vencido ? C.red : C.text }}>{o.id} · {o.type === "credito" ? "Crédito" : "Contado"}</strong>
                      <span style={{ fontFamily: "JetBrains Mono", fontWeight: 700 }}>Saldo {fmt(info.saldo)}</span>
                    </div>
                    {o.type === "credito" ? (
                      <div style={{ color: C.muted, marginTop: 4 }}>
                        Primer abono {info.first} · {info.weeks} sem × {fmt(info.abono)} · Debería llevar {fmt(info.expected)} ({info.due} de {info.weeks}) · Lleva {fmt(info.paid)}
                      </div>
                    ) : (
                      <div style={{ color: C.muted, marginTop: 4 }}>
                        {o.payDueDate ? `Fecha límite ${o.payDueDate}` : "Sin fecha límite"}
                      </div>
                    )}
                    {info.vencido && (
                      <div style={{ color: C.red, fontWeight: 700, marginTop: 4 }}>
                        ⚠️ Atrasado: {fmt(info.atraso)} para estar al corriente
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}

      <div style={{ fontSize: 11, color: C.muted }}>
        💡 Los abonos se esperan cada 7 días desde la fecha del primer abono. El monto para estar al corriente no incluye el 5% de interés por atraso.
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  OBSEQUIOS / SORTEOS
// ═══════════════════════════════════════════════════════════════
const GiveawayAdmin = () => {
  const [giveaways, setGiveaways] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", image: "", endDate: "", endHours: 0, active: true });
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    getDoc(doc(db, "config", "giveaways")).then(snap => {
      if (snap.exists() && snap.data().list) setGiveaways(snap.data().list);
    });
  }, []);

  const save = async () => {
    if (!form.title) { alert("Escribe un título para el obsequio."); return; }
    const item = {
      ...form,
      id: editing || String(Date.now()),
      endTimestamp: form.endDate
        ? new Date(form.endDate + "T23:59:59").getTime() + (+form.endHours || 0) * 3600000
        : null,
    };
    const updated = editing
      ? giveaways.map(g => g.id === editing ? item : g)
      : [...giveaways, item];
    await setDoc(doc(db, "config", "giveaways"), { list: updated });
    setGiveaways(updated);
    setForm({ title: "", description: "", image: "", endDate: "", endHours: 0, active: true });
    setModal(false); setEditing(null);
  };

  const remove = async (id) => {
    if (!confirm("¿Eliminar este obsequio?")) return;
    const updated = giveaways.filter(g => g.id !== id);
    await setDoc(doc(db, "config", "giveaways"), { list: updated });
    setGiveaways(updated);
  };

  const toggleActive = async (id) => {
    const updated = giveaways.map(g => g.id === id ? { ...g, active: !g.active } : g);
    await setDoc(doc(db, "config", "giveaways"), { list: updated });
    setGiveaways(updated);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 12, padding: "14px 18px", fontSize: 14, color: C.muted }}>
        🎁 Los obsequios activos se muestran a todos los clientes en su catálogo con cuenta regresiva.
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Btn onClick={() => { setForm({ title: "", description: "", image: "", endDate: "", endHours: 0, active: true }); setEditing(null); setModal(true); }}>
          🎁 Agregar obsequio
        </Btn>
      </div>

      {giveaways.length === 0 && (
        <div style={{ textAlign: "center", padding: 40, color: C.muted }}>No hay obsequios registrados aún.</div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
        {giveaways.map(g => {
          const expired = g.endTimestamp && Date.now() > g.endTimestamp;
          return (
            <Card key={g.id} style={{ opacity: g.active && !expired ? 1 : 0.6, padding: 0, overflow: "hidden" }}>
              {g.image && (
                <div style={{ background: "#0a0a0a", height: 140 }}>
                  <img src={g.image} alt={g.title} style={{ width: "100%", height: 140, objectFit: "contain" }} />
                </div>
              )}
              <div style={{ padding: 16 }}>
                <div style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{g.title}</div>
                {g.description && <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>{g.description}</div>}
                {g.endTimestamp && (
                  <div style={{ fontSize: 12, color: expired ? C.red : C.yellow, marginBottom: 10 }}>
                    {expired ? "⏰ Tiempo expirado" : `⏱️ Termina: ${new Date(g.endTimestamp).toLocaleDateString("es-MX")}`}
                  </div>
                )}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Btn size="sm" onClick={() => { setForm({ ...g, endDate: g.endDate || "", endHours: g.endHours || 0 }); setEditing(g.id); setModal(true); }}>✏️ Editar</Btn>
                  <Btn size="sm" variant={g.active ? "ghost" : "success"} onClick={() => toggleActive(g.id)}>
                    {g.active ? "👁️ Ocultar" : "✅ Mostrar"}
                  </Btn>
                  <Btn size="sm" variant="danger" onClick={() => remove(g.id)}>🗑️</Btn>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={modal} onClose={() => { setModal(false); setEditing(null); }} title={editing ? "✏️ Editar obsequio" : "🎁 Nuevo obsequio"}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Título del obsequio *"><input value={form.title} onChange={e => set("title", e.target.value)} placeholder="Ej: Perfume de temporada" /></Field>
          <Field label="Descripción"><textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Describe el obsequio, condiciones, etc." style={{ resize: "vertical" }} /></Field>
          <Field label="URL de imagen"><input value={form.image} onChange={e => set("image", e.target.value)} placeholder="https://..." /></Field>
          {form.image && <img src={form.image} alt="" style={{ width: "100%", height: 140, objectFit: "contain", borderRadius: 10, background: "#0a0a0a" }} />}
          <Field label="📅 Fecha límite del obsequio">
            <input type="date" value={form.endDate} onChange={e => set("endDate", e.target.value)} min={today()} />
          </Field>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: C.text }}>
            <input type="checkbox" checked={!!form.active} onChange={e => set("active", e.target.checked)} style={{ width: "auto" }} />
            Visible para clientes
          </label>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => { setModal(false); setEditing(null); }}>Cancelar</Btn>
            <Btn onClick={save}>💾 Guardar</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Vista de obsequios para clientes
const GiveawayDisplay = () => {
  const [giveaways, setGiveaways] = useState([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    getDoc(doc(db, "config", "giveaways")).then(snap => {
      if (snap.exists() && snap.data().list) setGiveaways(snap.data().list);
    });
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const active = giveaways.filter(g => g.active && (!g.endTimestamp || now < g.endTimestamp));
  if (active.length === 0) return null;

  const timeLeft = (ts) => {
    if (!ts) return null;
    const diff = ts - now;
    if (diff <= 0) return "⏰ Terminó";
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (d > 0) return `⏱️ ${d} día${d !== 1 ? "s" : ""} y ${h}h restantes`;
    if (h > 0) return `⏱️ ${h}h ${m}m restantes`;
    return `⏱️ ${m} minutos restantes`;
  };

  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 22 }}>🎁</span>
        <div style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 16, color: GOLD }}>Obsequios especiales</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
        {active.map(g => (
          <div key={g.id} style={{
            background: C.surface, border: `1px solid ${GOLD}44`,
            borderRadius: 16, overflow: "hidden",
            boxShadow: `0 4px 20px ${GOLD}15`,
          }}>
            {g.image && (
              <div style={{ background: "#0a0a0a", height: 160, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <img src={g.image} alt={g.title} style={{ width: "100%", height: 160, objectFit: "contain" }} />
              </div>
            )}
            <div style={{ padding: "14px 16px" }}>
              <div style={{ display: "inline-block", background: GOLD_DIM, border: `1px solid ${GOLD}44`,
                borderRadius: 999, padding: "2px 10px", fontSize: 10, color: GOLD, fontWeight: 700,
                marginBottom: 8, letterSpacing: "0.08em" }}>🎁 OBSEQUIO</div>
              <div style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{g.title}</div>
              {g.description && <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6, marginBottom: 8 }}>{g.description}</div>}
              {g.endTimestamp && (
                <div style={{ fontSize: 11, color: C.yellow, fontWeight: 600 }}>{timeLeft(g.endTimestamp)}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const BankInfo = () => {
  const [banks, setBanks] = useState([
    { id: 1, bank: "BBVA", clabe: "", account: "", holder: "", alias: "" },
  ]);
  const [saved, setSaved] = useState(false);

  const addBank = () => setBanks(b => [...b, { id: Date.now(), bank: "", clabe: "", account: "", holder: "", alias: "" }]);
  const updateBank = (id, k, v) => setBanks(bs => bs.map(b => b.id === id ? { ...b, [k]: v } : b));
  const removeBank = (id) => setBanks(bs => bs.filter(b => b.id !== id));

  const save = async () => {
    await setDoc(doc(db, "config", "bankInfo"), { banks });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  useEffect(() => {
    getDoc(doc(db, "config", "bankInfo")).then(snap => {
      if (snap.exists() && snap.data().banks) setBanks(snap.data().banks);
    });
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ background: GOLD_DIM, border: `1px solid ${GOLD}33`, borderRadius: 12,
        padding: "14px 18px", fontSize: 14, color: C.muted }}>
        💡 Esta información aparecerá al cliente cuando elija pagar por transferencia o hacer un abono.
      </div>

      {banks.map((b, i) => (
        <Card key={b.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontFamily: "Cinzel", fontWeight: 700, color: GOLD }}>Cuenta #{i + 1}</div>
            {banks.length > 1 && <Btn size="sm" variant="danger" onClick={() => removeBank(b.id)}>🗑️ Quitar</Btn>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Banco"><input value={b.bank} onChange={e => updateBank(b.id, "bank", e.target.value)} placeholder="BBVA, Banorte, HSBC..." /></Field>
            <Field label="Alias / Nombre cuenta"><input value={b.alias} onChange={e => updateBank(b.id, "alias", e.target.value)} placeholder="Cuenta principal" /></Field>
            <Field label="CLABE interbancaria (18 dígitos)"><input value={b.clabe} onChange={e => updateBank(b.id, "clabe", e.target.value.replace(/\D/g, "").slice(0, 18))} placeholder="000000000000000000" /></Field>
            <Field label="Número de tarjeta (opcional)"><input value={b.account} onChange={e => updateBank(b.id, "account", e.target.value.replace(/\D/g, "").slice(0, 16))} placeholder="0000 0000 0000 0000" /></Field>
            <Field label="Titular de la cuenta" ><input value={b.holder} onChange={e => updateBank(b.id, "holder", e.target.value)} placeholder="Nombre completo" /></Field>
          </div>
        </Card>
      ))}

      <div style={{ display: "flex", gap: 10 }}>
        <Btn variant="ghost" onClick={addBank}>＋ Agregar otra cuenta</Btn>
        <Btn onClick={save}>{saved ? "✅ Guardado" : "💾 Guardar cuentas"}</Btn>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  ADMIN: ESTADÍSTICAS
// ═══════════════════════════════════════════════════════════════
const AdminStats = ({ orders, products, users }) => {
  const totalIngresos = orders.filter(o => o.status === "pagado").reduce((s, o) => s + o.total, 0);
  const totalCredito = orders.filter(o => o.type === "credito" && o.status === "activo").reduce((s, o) => s + o.saldoPendiente, 0);
  const totalPedidos = orders.length;
  const pedidosCredito = orders.filter(o => o.type === "credito").length;
  const pedidosContado = orders.filter(o => o.type === "contado").length;

  // Recordatorios próximos (hoy + mañana + 3 días)
  const todayS = today();
  const in3 = new Date(); in3.setDate(in3.getDate() + 3);
  const in3S = in3.toISOString().slice(0, 10);
  const proximosPagos = orders.filter(o => {
    if (o.status === "pagado" || o.status === "cancelado") return false;
    if (o.type === "contado" && o.payDueDate) return o.payDueDate >= todayS && o.payDueDate <= in3S;
    if (o.type === "credito" && o.status === "activo") {
      const last = o.abonos?.slice(-1)[0];
      const d = last ? new Date(last.date) : new Date(o.date);
      d.setDate(d.getDate() + 7);
      const next = d.toISOString().slice(0, 10);
      return next >= todayS && next <= in3S;
    }
    return false;
  }).length;

  // Top clientes
  const topClientes = users.map(u => ({
    ...u,
    total: orders.filter(o => o.userId === u.id).reduce((s, o) => s + o.total, 0),
    count: orders.filter(o => o.userId === u.id).length,
  })).sort((a, b) => b.total - a.total).slice(0, 20);

  // Top productos
  const prodSales = {};
  orders.forEach(o => o.items.forEach(i => {
    prodSales[i.name] = (prodSales[i.name] || 0) + i.qty;
  }));
  const topProductos = Object.entries(prodSales).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Por categoría
  const catSales = {};
  orders.forEach(o => o.items.forEach(item => {
    const prod = products.find(p => p.id === item.productId);
    if (prod) catSales[prod.category] = (catSales[prod.category] || 0) + item.price * item.qty;
  }));

  const maxCat = Math.max(...Object.values(catSales));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 14 }}>
        <StatCard label="Ingresos cobrados" value={fmt(totalIngresos)} color={C.green} icon="✅" sub="pagados completos" />
        <StatCard label="Cartera crédito" value={fmt(totalCredito)} color={C.accent} icon="⏳" sub="por cobrar" />
        <StatCard label="Total pedidos" value={totalPedidos} color={C.blue} icon="📦" />
        <StatCard label="Clientes" value={users.length} color={C.yellow} icon="👥" />
        <StatCard label="Contado" value={pedidosContado} color={C.green} icon="💵" sub="pedidos" />
        <StatCard label="Crédito" value={pedidosCredito} color={C.accent} icon="📅" sub="pedidos" />
        {proximosPagos > 0 && (
          <StatCard label="Recordatorios" value={proximosPagos} color={C.yellow} icon="⏰" sub="pagos próximos 3 días" />
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Top clientes */}
        <Card>
          <h3 style={{ fontFamily: "Cinzel", fontWeight: 700, marginBottom: 16 }}>🏆 Top clientes</h3>
          {topClientes.map((u, i) => (
            <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ fontFamily: "JetBrains Mono", fontSize: 12, color: C.muted, width: 18 }}>#{i + 1}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{u.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{u.count} pedido{u.count !== 1 ? "s" : ""}</div>
                </div>
              </div>
              <span style={{ fontFamily: "JetBrains Mono", color: C.accent, fontWeight: 700 }}>{fmt(u.total)}</span>
            </div>
          ))}
        </Card>

        {/* Top productos */}
        <Card>
          <h3 style={{ fontFamily: "Cinzel", fontWeight: 700, marginBottom: 16 }}>🔥 Productos más vendidos</h3>
          {topProductos.map(([name, qty], i) => (
            <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ fontFamily: "JetBrains Mono", fontSize: 12, color: C.muted, width: 18 }}>#{i + 1}</div>
                <div style={{ fontSize: 14 }}>{name}</div>
              </div>
              <Chip color={C.accent} small>{qty} uds</Chip>
            </div>
          ))}
        </Card>
      </div>

      {/* Ventas por categoría */}
      <Card>
        <h3 style={{ fontFamily: "Cinzel", fontWeight: 700, marginBottom: 20 }}>📊 Ventas por categoría</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {Object.entries(catSales).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
            <div key={cat}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 13 }}>
                <span>{cat}</span>
                <span style={{ fontFamily: "JetBrains Mono", color: C.accent }}>{fmt(amt)}</span>
              </div>
              <div style={{ background: C.border, borderRadius: 999, height: 8 }}>
                <div style={{ background: C.accent, width: (amt / maxCat * 100) + "%", height: "100%", borderRadius: 999, transition: "width .5s" }} />
              </div>
            </div>
          ))}
          {Object.keys(catSales).length === 0 && <div style={{ color: C.muted, textAlign: "center" }}>Sin datos aún</div>}
        </div>
      </Card>
    </div>
  );
};


// ═══════════════════════════════════════════════════════════════
//  ADMIN: TOP CLIENTES CUMPLIDOS (monto de compras + al corriente)
// ═══════════════════════════════════════════════════════════════
const AdminTopCumplidos = ({ orders, users }) => {
  const [cutoff, setCutoff] = useState(today());
  const [topN, setTopN] = useState(10);
  const [showExcluded, setShowExcluded] = useState(false);

  const rows = users.map(u => {
    const mine = orders.filter(o => o.userId === u.id && o.status !== "cancelado");
    const debts = mine
      .filter(o => (o.status === "activo" || o.status === "pendiente_pago") && (o.saldoPendiente ?? o.total) > 0)
      .map(o => ({ o, info: orderDebtInfo(o, cutoff) }));
    const late = debts.filter(x => x.info.vencido);
    return {
      user: u,
      total: mine.reduce((s, o) => s + o.total, 0),
      count: mine.length,
      saldo: debts.reduce((s, x) => s + x.info.saldo, 0),
      lateTotal: late.reduce((s, x) => s + x.info.atraso, 0),
      lateCount: late.length,
      liquidados: mine.filter(o => o.status === "pagado").length,
    };
  }).filter(r => r.count > 0);

  const cumplidos = rows.filter(r => r.lateCount === 0).sort((a, b) => b.total - a.total).slice(0, topN);
  const excluidos = rows.filter(r => r.lateCount > 0).sort((a, b) => b.total - a.total);
  const medal = i => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 14 }}>
        <StatCard label="Clientes al corriente" value={rows.length - excluidos.length} color={C.green} icon="✅" />
        <StatCard label="Clientes atrasados" value={excluidos.length} color={C.red} icon="⚠️" />
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        <Field label="Corte al">
          <input type="date" value={cutoff} onChange={e => setCutoff(e.target.value || today())} />
        </Field>
        <Field label="Mostrar top">
          <select value={topN} onChange={e => setTopN(Number(e.target.value))}>
            {[10, 20, 30].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </Field>
      </div>

      <Card>
        <h3 style={{ fontFamily: "Cinzel", fontWeight: 700, marginBottom: 6 }}>🏅 Top {topN} clientes cumplidos</h3>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 14 }}>
          Ordenados por monto total comprado (sin pedidos cancelados). Solo entran clientes sin pagos atrasados al corte.
        </div>
        {cumplidos.length === 0 && <div style={{ color: C.muted, fontSize: 13 }}>Aún no hay clientes cumplidos con compras.</div>}
        {cumplidos.map((r, i) => (
          <div key={r.user.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10,
            padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <div style={{ fontFamily: "JetBrains Mono", fontSize: 13, color: C.muted, width: 30 }}>{medal(i)}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{r.user.name}</div>
                <div style={{ fontSize: 11, color: C.muted }}>
                  {r.count} pedido{r.count !== 1 ? "s" : ""} · {r.liquidados} liquidado{r.liquidados !== 1 ? "s" : ""}
                  {r.saldo > 0 ? ` · saldo ${fmt(r.saldo)}` : ""}
                </div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "JetBrains Mono", color: C.accent, fontWeight: 700 }}>{fmt(r.total)}</div>
              <div style={{ fontSize: 10, color: C.green, fontWeight: 700 }}>✅ Al corriente</div>
            </div>
          </div>
        ))}
      </Card>

      {excluidos.length > 0 && (
        <Card>
          <button onClick={() => setShowExcluded(v => !v)} style={{ background: "none", border: "none", color: C.red, fontWeight: 700, fontSize: 13, cursor: "pointer", padding: 0 }}>
            {showExcluded ? "▲" : "▼"} Compran mucho pero van atrasados ({excluidos.length})
          </button>
          {showExcluded && excluidos.slice(0, 20).map(r => (
            <div key={r.user.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{r.user.name}</div>
                <div style={{ fontSize: 11, color: C.red }}>Atrasado {fmt(r.lateTotal)}</div>
              </div>
              <span style={{ fontFamily: "JetBrains Mono", color: C.muted }}>{fmt(r.total)}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ═══════════════════════════════════════════════════════════════
const ADMIN_TABS = [
  { id: "stats", label: "📊 Estadísticas" },
  { id: "products", label: "📦 Productos" },
  { id: "orders", label: "📋 Pedidos" },
  { id: "users", label: "👥 Clientes" },
  { id: "balances", label: "💰 Saldos" },
  { id: "topcumplidos", label: "🏅 Top cumplidos" },
  { id: "bank", label: "🏦 Cuentas" },
  { id: "giveaways", label: "🎁 Obsequios" },
];

const USER_TABS = [
  { id: "catalog", label: "🛍️ Catálogo" },
  { id: "orders", label: "📋 Mis pedidos" },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [blockedError, setBlockedError] = useState(false);
  const [products, setProducts] = useState(initProducts);
  const [users, setUsers] = useState(initUsers);
  const [orders, setOrders] = useState(initOrders);
  const [categories, setCategories] = useState(BASE_CATEGORIES);
  const [tab, setTab] = useState("catalog");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const isAdmin = currentUser?.role === "admin";
  const tabs = isAdmin ? ADMIN_TABS : USER_TABS;

  // ── Firebase Auth listener ──────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fireUser) => {
      if (fireUser) {
        if (fireUser.email === ADMIN_CREDENTIALS.email) {
          setCurrentUser({ id: "admin", name: "Administrador", email: fireUser.email, role: "admin" });
        } else {
          const snap = await getDoc(doc(db, "users", fireUser.uid));
          if (snap.exists()) {
            const userData = snap.data();
            if (userData.blocked) {
              await signOut(auth);
              setBlockedError(true);
              setAuthLoading(false);
              return;
            }
            setCurrentUser({ id: fireUser.uid, ...userData });
          }
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // ── Firestore: categorías ───────────────────────────────────
  useEffect(() => {
    getDoc(doc(db, "config", "categories")).then(snap => {
      if (snap.exists() && snap.data().list?.length) {
        setCategories(snap.data().list);
      }
    });
  }, []);

  // ── Firestore: productos en tiempo real ─────────────────────
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "products"), (snap) => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  // ── Firestore: pedidos en tiempo real ───────────────────────
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "orders"), orderBy("date", "desc")),
      (snap) => {
        setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    );
    return unsub;
  }, []);

  // ── Firestore: usuarios en tiempo real ──────────────────────
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isAdmin) setTab("stats");
    else setTab("catalog");
  }, [currentUser]);

  // ── Handlers Firebase ───────────────────────────────────────
  const handleLogin = async (email, password) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const handleRegister = async (userData) => {
    const cred = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
    const { password, ...safeData } = userData;
    await setDoc(doc(db, "users", cred.user.uid), {
      ...safeData,
      phone: "+52" + userData.phone,
      role: "user", joinDate: today(),
    });
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCart([]);
  };

  const setProductsFirebase = async (updater) => {
    const updated = typeof updater === "function" ? updater(products) : updater;
    // Sync each product to Firestore
    for (const p of updated) {
      const { id, ...data } = p;
      await setDoc(doc(db, "products", String(id)), data);
    }
  };

  const setOrdersFirebase = async (updater) => {
    const updated = typeof updater === "function" ? updater(orders) : updater;
    for (const o of updated) {
      const { id, ...data } = o;
      await setDoc(doc(db, "orders", String(id)), data);
    }
  };

  const addToCart = (product, priceMode) => {
    const price = priceMode === "credito" ? product.priceCredito : product.priceContado;
    setCart(c => {
      const exists = c.find(i => i.productId === product.id && i.type === priceMode);
      if (exists) return c.map(i => i.productId === product.id && i.type === priceMode ? { ...i, qty: i.qty + 1 } : i);
      return [...c, { productId: product.id, name: product.name, image: product.image, price, type: priceMode, qty: 1, maxWeeks: product.maxWeeks || 8, selectedSize: product.selectedSize || null, payMode: product.payMode || "ambos" }];
    });
  };

  if (authLoading) return (
    <>
      <style>{G}</style>
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#070707" }}>
        <div style={{ textAlign: "center" }}>
          <img src={LOGO_URL} alt="Pelusa Store" style={{ width: 80, marginBottom: 20, opacity: 0.8 }} />
          <div style={{ color: GOLD, fontFamily: "Cinzel", fontSize: 14, letterSpacing: "0.2em" }}>CARGANDO...</div>
        </div>
      </div>
    </>
  );

  if (!currentUser) return (
    <>
      <style>{G}</style>
      <AuthScreen
        onLogin={async (email, password) => { setBlockedError(false); await handleLogin(email, password); }}
        onRegister={handleRegister}
        users={users}
        setUsers={setUsers}
        blockedError={blockedError}
      />
    </>
  );

  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <>
      <style>{G}</style>
      <div style={{ minHeight: "100vh", background: C.bg }}>
        {/* NAV */}
        <nav style={{
          background: C.surface, borderBottom: `1px solid ${C.border}`,
          padding: "0 20px", position: "sticky", top: 0, zIndex: 500,
        }}>
          <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", gap: 4, overflowX: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10,
              padding: "10px 0", marginRight: 16, whiteSpace: "nowrap" }}>
              <div style={{ width: 36, height: 36, background: "#000",
                border: `1px solid ${GOLD}44`, borderRadius: 8, overflow: "hidden",
                display: "flex", alignItems: "center", justifyContent: "center" }}>
                <img src={LOGO_URL} alt="Pelusa Store" style={{ width: "90%", height: "90%", objectFit: "contain" }} />
              </div>
              <span style={{ fontFamily: "Cinzel", fontSize: 15, fontWeight: 700,
                background: `linear-gradient(135deg, ${GOLD}, ${GOLD_LIGHT})`,
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {isAdmin ? "PELUSA · ADMIN" : "PELUSA STORE"}
              </span>
            </div>
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                background: "none",
                borderBottom: `2px solid ${tab === t.id ? GOLD : "transparent"}`,
                border: "none", borderBottom: `2px solid ${tab === t.id ? GOLD : "transparent"}`,
                color: tab === t.id ? GOLD : C.muted,
                padding: "18px 14px", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap",
              }}>{t.label}</button>
            ))}
            <div style={{ flex: 1 }} />
            {!isAdmin && (
              <button onClick={() => setCartOpen(true)} style={{
                background: cart.length > 0 ? GOLD : C.surface,
                border: `1px solid ${cart.length > 0 ? GOLD : C.border}`,
                color: cart.length > 0 ? "#000" : C.muted,
                borderRadius: 999, padding: "6px 16px", fontSize: 13, fontWeight: 700,
                display: "flex", alignItems: "center", gap: 6, marginRight: 8,
              }}>
                🛒 {cart.length > 0 ? `${cart.length} · ${fmt(cartTotal)}` : "Carrito"}
              </button>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                width: 32, height: 32, background: GOLD_DIM, border: `1px solid ${GOLD}44`,
                borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: 800, color: GOLD,
              }}>{currentUser.name[0]}</div>
              <button onClick={handleLogout} style={{
                background: "none", border: `1px solid ${C.border}`,
                color: C.muted, borderRadius: 6, padding: "5px 10px", fontSize: 12,
              }}>Salir</button>
            </div>
          </div>
        </nav>

        {/* CONTENIDO */}
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px" }}>
          {!isAdmin && tab === "catalog" && (
            <div style={{ marginBottom: 28 }}>
              <div style={{
                background: `linear-gradient(135deg, #000 60%, #1a1400)`,
                border: `1px solid ${GOLD}33`,
                borderRadius: 20, padding: "28px 32px",
                display: "flex", alignItems: "center", gap: 24, marginBottom: 8,
                position: "relative", overflow: "hidden",
              }}>
                <div style={{
                  position: "absolute", top: -40, right: -40, width: 200, height: 200,
                  background: `radial-gradient(circle, ${GOLD}22 0%, transparent 70%)`,
                  pointerEvents: "none",
                }} />
                <img src={LOGO_URL} alt="Pelusa Store" style={{ width: 80, height: 80, objectFit: "contain", flexShrink: 0 }} />
                <div>
                  <h1 style={{
                    fontFamily: "Cinzel", fontSize: 22, fontWeight: 800,
                    background: `linear-gradient(135deg, ${GOLD}, ${GOLD_LIGHT}, ${GOLD})`,
                    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", marginBottom: 6,
                  }}>
                    Bienvenid@, {currentUser.name.split(" ")[0]} ✨
                  </h1>
                  <p style={{ color: C.muted, fontSize: 14, lineHeight: 1.6 }}>
                    Catálogo exclusivo Pelusa Store · Precios contado y crédito semanal
                  </p>
                </div>
              </div>
            </div>
          )}
          {isAdmin && (
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "Cinzel", fontSize: 26, fontWeight: 800, marginBottom: 4 }}>
                {tabs.find(t => t.id === tab)?.label}
              </h1>
            </div>
          )}

          {tab === "catalog" && <Catalog products={products} onAddToCart={addToCart} cart={cart} categories={categories} />}
          {tab === "orders" && !isAdmin && <MyOrders orders={orders} userId={currentUser.id} products={products} />}
          {tab === "stats" && isAdmin && <AdminStats orders={orders} products={products} users={users} />}
          {tab === "products" && isAdmin && <AdminProducts products={products} setProducts={setProductsFirebase} categories={categories} setCategories={setCategories} />}
          {tab === "orders" && isAdmin && <AdminOrders orders={orders} setOrders={setOrdersFirebase} users={users} products={products} />}
          {tab === "users" && isAdmin && <AdminUsers users={users} orders={orders} setUsers={setUsers} />}
          {tab === "balances" && isAdmin && <AdminBalances orders={orders} users={users} />}
          {tab === "topcumplidos" && isAdmin && <AdminTopCumplidos orders={orders} users={users} />}
          {tab === "bank" && isAdmin && <BankInfo />}
          {tab === "giveaways" && isAdmin && <GiveawayAdmin />}
        </div>

        <Modal open={cartOpen} onClose={() => setCartOpen(false)} title="Tu carrito" wide>
          <Cart
            cart={cart} setCart={setCart}
            user={currentUser} orders={orders} setOrders={setOrdersFirebase}
            setProducts={setProducts} products={products}
            onClose={() => { setCartOpen(false); setTab("orders"); }}
          />
        </Modal>

        {!isAdmin && (
          <a href={buildWALink(`Hola Pelusa Store 👋 Soy ${currentUser.name}, me gustaría hacer una consulta sobre su catálogo.`)}
            target="_blank" rel="noreferrer"
            style={{
              position: "fixed", bottom: 24, right: 24, zIndex: 900,
              width: 56, height: 56, borderRadius: 999, background: "#25D366",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 4px 20px rgba(37,211,102,0.45)", transition: "transform .2s",
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
            onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
          >
            <svg width={26} height={26} viewBox="0 0 24 24" fill="white">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </a>
        )}
      </div>
    </>
  );
}
