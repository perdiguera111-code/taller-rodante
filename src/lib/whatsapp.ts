// Normalizes an Argentine phone to wa.me format: 549 + area code + number (no 0, no 15).
export function telefonoWhatsApp(tel: string | null | undefined): string | null {
  if (!tel) return null;
  let d = tel.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("549")) d = d.slice(3);
  else if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  // Remove the mobile "15" after a 2-4 digit area code when the result has 10 digits.
  if (d.length === 12) {
    for (const len of [2, 3, 4]) {
      if (d.slice(len, len + 2) === "15") {
        d = d.slice(0, len) + d.slice(len + 2);
        break;
      }
    }
  }
  if (d.length !== 10) return null;
  return `549${d}`;
}

export function linkWhatsApp(tel: string | null | undefined, texto?: string): string | null {
  const n = telefonoWhatsApp(tel);
  if (!n) return null;
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

export function normalizarPatente(p: string): string {
  return p.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
