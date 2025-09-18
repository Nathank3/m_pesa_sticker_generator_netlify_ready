import React, { useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { motion } from "framer-motion";
import { Download, Image as ImageIcon, FileDown, Smartphone, CreditCard, Store, Wallet } from "lucide-react";

/**
 * M-Pesa Sticker Generator — Single-file React component
 * - Ready for Netlify (no server needed)
 * - Live preview of a "sticker" and one-click export to PNG or PDF
 * - Modes: Send Money, Lipa na M-PESA (Till, Paybill, Pochi la Biashara)
 * - Uses Tailwind for styling
 */

const MPESA_GREEN = "#1db954"; // pleasant green; adjust if you want closer brand tone

const clampDigits = (v, maxLen) => v.replace(/\D+/g, "").slice(0, maxLen);

function NumberBoxes({ value, fixedCount, size = "md" }) {
  const digits = value.replace(/\D+/g, "");
  const count = fixedCount ?? Math.max(1, digits.length || 1);
  const display = Array.from({ length: count }, (_, i) => digits[i] ?? "");

  const boxBase =
    "flex items-center justify-center border-2 border-black font-bold tracking-widest";
  const sizeClass =
    size === "lg"
      ? "w-14 h-16 text-2xl"
      : size === "md"
      ? "w-12 h-14 text-xl"
      : "w-10 h-12 text-lg";

  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {display.map((ch, idx) => (
        <div key={idx} className={`${boxBase} ${sizeClass} bg-white`}> 
          {ch}
        </div>
      ))}
    </div>
  );
}

function Sticker({
  mode, // 'send' | 'lipa'
  lipaType, // 'till' | 'paybill' | 'pochi'
  phone,
  name,
  till,
  paybill,
  account,
}) {
  const isSend = mode === "send";
  const isPochi = lipaType === "pochi";

  // Header label
  const header = isSend || isPochi ? "Send Money" : "Lipa na M-PESA";

  // Top line below header
  let subLabel = "";
  if (!isSend) {
    if (lipaType === "till") subLabel = "Till Number";
    if (lipaType === "paybill") subLabel = "Paybill";
    if (lipaType === "pochi") subLabel = "Pochi la Biashara";
  }

  // What to show in boxes
  const primaryDigits = isSend || isPochi ? phone : lipaType === "till" ? till : paybill;

  return (
    <div
      id="sticker"
      className="bg-white w-[420px] min-h-[600px] rounded-2xl shadow-2xl border border-gray-200 p-6 flex flex-col gap-4"
    >
      {/* Header */}
      <div className="rounded-xl" style={{ backgroundColor: MPESA_GREEN }}>
        <div className="px-6 py-4 text-white text-3xl font-extrabold text-center uppercase">
          {header}
        </div>
      </div>

      {/* Sub label (for Lipa) */}
      {!isSend && (
        <div className="text-center text-gray-700 font-semibold -mt-1">
          {subLabel}
        </div>
      )}

      {/* Primary number boxes */}
      <div className="pt-2">
        <NumberBoxes value={primaryDigits} fixedCount={isSend || isPochi ? 10 : undefined} size="lg" />
      </div>

      {/* Secondary boxes for Paybill Account */}
      {!isSend && lipaType === "paybill" && (
        <div className="space-y-2">
          <div className="text-center text-gray-700 font-semibold">Account Number</div>
          <NumberBoxes value={account} size="md" />
        </div>
      )}

      {/* Name */}
      <div className="pt-4 text-center">
        <div className="text-black font-extrabold text-2xl leading-tight break-words">
          {name || ""}
        </div>
      </div>

      {/* Footer watermark (optional) */}
      <div className="mt-auto pt-6 text-center text-gray-400 text-xs">
        Generated with Sticker Utility
      </div>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState("send"); // 'send' | 'lipa'
  const [lipaType, setLipaType] = useState("till"); // 'till' | 'paybill' | 'pochi'

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [till, setTill] = useState("");
  const [paybill, setPaybill] = useState("");
  const [account, setAccount] = useState("");

  const previewRef = useRef(null);

  const handlePng = async () => {
    if (!previewRef.current) return;
    const node = previewRef.current;
    const dataUrl = await toPng(node, { cacheBust: true, pixelRatio: 2 });
    const link = document.createElement("a");
    link.download = makeFilename() + ".png";
    link.href = dataUrl;
    link.click();
  };

  const handlePdf = async () => {
    if (!previewRef.current) return;
    const node = previewRef.current;
    const dataUrl = await toPng(node, { cacheBust: true, pixelRatio: 2 });

    // A6 portrait (105 × 148 mm)
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
    const imgProps = pdf.getImageProperties(dataUrl);
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Fit within page while keeping aspect ratio
    const ratio = Math.min(pageWidth / imgProps.width, pageHeight / imgProps.height);
    const imgWidth = imgProps.width * ratio;
    const imgHeight = imgProps.height * ratio;
    const x = (pageWidth - imgWidth) / 2;
    const y = (pageHeight - imgHeight) / 2;

    pdf.addImage(dataUrl, "PNG", x, y, imgWidth, imgHeight);
    pdf.save(makeFilename() + ".pdf");
  };

  const makeFilename = () => {
    const parts = [
      mode === "send" ? "send-money" : `lipa-${lipaType}`,
      (mode === "send" || lipaType === "pochi") && phone ? phone : "",
      lipaType === "till" && till ? till : "",
      lipaType === "paybill" && paybill ? paybill : "",
      lipaType === "paybill" && account ? account : "",
      name ? name.replace(/\s+/g, "-").toLowerCase() : "",
    ].filter(Boolean);
    return `mpesa-sticker-${parts.join("-")}`;
  };

  // Input helpers
  const onPhone = (v) => setPhone(clampDigits(v, 10));
  const onTill = (v) => setTill(clampDigits(v, 12));
  const onPaybill = (v) => setPaybill(clampDigits(v, 12));
  const onAccount = (v) => setAccount(v.slice(0, 20)); // account can be alphanumeric; keep as typed

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-6xl mx-auto p-6">
        <header className="mb-6">
          <h1 className="text-3xl font-black tracking-tight">M-Pesa Sticker Utility</h1>
          <p className="text-gray-600">Type your details, see a live sticker, then download as PNG or PDF.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow border border-gray-200 p-4 space-y-4">
              {/* Mode toggle */}
              <div className="flex gap-2">
                <button
                  onClick={() => setMode("send")}
                  className={`flex-1 px-3 py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 ${
                    mode === "send" ? "bg-black text-white" : "bg-gray-100"
                  }`}
                >
                  <Smartphone className="w-4 h-4" /> Send Money
                </button>
                <button
                  onClick={() => setMode("lipa")}
                  className={`flex-1 px-3 py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 ${
                    mode === "lipa" ? "bg-black text-white" : "bg-gray-100"
                  }`}
                >
                  <CreditCard className="w-4 h-4" /> Lipa na M-PESA
                </button>
              </div>

              {mode === "lipa" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setLipaType("till")}
                    className={`flex-1 px-3 py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 ${
                      lipaType === "till" ? "bg-emerald-600 text-white" : "bg-gray-100"
                    }`}
                  >
                    <Store className="w-4 h-4" /> Till
                  </button>
                  <button
                    onClick={() => setLipaType("paybill")}
                    className={`flex-1 px-3 py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 ${
                      lipaType === "paybill" ? "bg-emerald-600 text-white" : "bg-gray-100"
                    }`}
                  >
                    <Wallet className="w-4 h-4" /> Paybill
                  </button>
                  <button
                    onClick={() => setLipaType("pochi")}
                    className={`flex-1 px-3 py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 ${
                      lipaType === "pochi" ? "bg-emerald-600 text-white" : "bg-gray-100"
                    }`}
                  >
                    <Smartphone className="w-4 h-4" /> Pochi
                  </button>
                </div>
              )}

              {/* Inputs */}
              {mode === "send" && (
                <div className="space-y-3">
                  <label className="block text-sm font-semibold">Phone Number</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="07XXXXXXXX"
                    value={phone}
                    onChange={(e) => onPhone(e.target.value)}
                    inputMode="numeric"
                  />
                  <label className="block text-sm font-semibold">Name</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="e.g., Marie Muchiri"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              {mode === "lipa" && lipaType === "till" && (
                <div className="space-y-3">
                  <label className="block text-sm font-semibold">Till Number</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="e.g., 123456"
                    value={till}
                    onChange={(e) => onTill(e.target.value)}
                    inputMode="numeric"
                  />
                  <label className="block text-sm font-semibold">Name</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="Business name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              {mode === "lipa" && lipaType === "paybill" && (
                <div className="space-y-3">
                  <label className="block text-sm font-semibold">Paybill Number</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="e.g., 247247"
                    value={paybill}
                    onChange={(e) => onPaybill(e.target.value)}
                    inputMode="numeric"
                  />
                  <label className="block text-sm font-semibold">Account Number</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="Meter / Student ID / Ref"
                    value={account}
                    onChange={(e) => onAccount(e.target.value)}
                  />
                  <label className="block text-sm font-semibold">Name</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="Business name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              {mode === "lipa" && lipaType === "pochi" && (
                <div className="space-y-3">
                  <label className="block text-sm font-semibold">Phone Number (Pochi)</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="07XXXXXXXX"
                    value={phone}
                    onChange={(e) => onPhone(e.target.value)}
                    inputMode="numeric"
                  />
                  <label className="block text-sm font-semibold">Name</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border"
                    placeholder="e.g., Mama Mboga"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              {/* Export buttons */}
              <div className="pt-2 flex gap-2">
                <button
                  onClick={handlePng}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold shadow"
                >
                  <ImageIcon className="w-4 h-4" /> PNG
                </button>
                <button
                  onClick={handlePdf}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-black text-white font-semibold shadow"
                >
                  <FileDown className="w-4 h-4" /> PDF (A6)
                </button>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow border border-gray-200 p-6">
              <div className="mb-3 text-sm text-gray-500">Live preview (what you’ll export):</div>
              <div className="flex justify-center">
                <div ref={previewRef}>
                  <Sticker
                    mode={mode}
                    lipaType={lipaType}
                    phone={phone}
                    name={name}
                    till={till}
                    paybill={paybill}
                    account={account}
                  />
                </div>
              </div>
              <div className="mt-4 text-xs text-gray-500">
                Tip: Phone numbers auto-limit to 10 digits. Paybill/Till accept up to 12 digits. Account number can be letters/numbers.
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-8 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} Sticker Utility — No affiliation with Safaricom. For personal/merchant use only.
        </footer>
      </div>
    </div>
  );
}
