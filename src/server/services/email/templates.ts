import type { EmailMessage } from "./email-service";

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

function layout(title: string, paragraphs: string[], action?: { label: string; url: string }): { html: string; text: string } {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${escapeHtml(p)}</p>`).join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#1d4ed8;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${escapeHtml(action.label)}</a></p><p style="margin:0 0 16px;font-size:13px;color:#555">Jika tombol tidak berfungsi, salin tautan ini: ${escapeHtml(action.url)}</p>`
    : "";
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#111"><h1 style="font-size:20px">${escapeHtml(title)}</h1>${body}${button}<p style="font-size:12px;color:#777">CampusOS. Abaikan email ini jika Anda tidak merasa memintanya.</p></div>`;
  const text = [title, ...paragraphs, ...(action ? [`${action.label}: ${action.url}`] : []), "CampusOS. Abaikan email ini jika Anda tidak merasa memintanya."].join("\n\n");
  return { html, text };
}

function assertHttpsOrLocal(url: string): void {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") throw new Error("Email links must use HTTPS.");
}

export function verifyEmailMessage(input: { to: string; name: string; url: string }): EmailMessage {
  assertHttpsOrLocal(input.url);
  const { html, text } = layout("Verifikasi email Anda", [`Halo ${input.name},`, "Konfirmasi alamat email kampus Anda untuk mengaktifkan akun CampusOS. Tautan berlaku 1 jam."], { label: "Verifikasi email", url: input.url });
  return { to: input.to, subject: "Verifikasi email CampusOS", html, text };
}

export function resetPasswordMessage(input: { to: string; name: string; url: string }): EmailMessage {
  assertHttpsOrLocal(input.url);
  const { html, text } = layout("Atur ulang kata sandi", [`Halo ${input.name},`, "Kami menerima permintaan mengatur ulang kata sandi akun CampusOS Anda. Tautan berlaku 1 jam dan hanya dapat dipakai sekali."], { label: "Atur ulang kata sandi", url: input.url });
  return { to: input.to, subject: "Atur ulang kata sandi CampusOS", html, text };
}

export function roleDecisionMessage(input: { to: string; name: string; role: string; approved: boolean }): EmailMessage {
  const title = input.approved ? "Permintaan peran disetujui" : "Permintaan peran ditolak";
  const detail = input.approved
    ? `Permintaan peran ${input.role} Anda telah disetujui. Masuk kembali untuk memakai akses baru.`
    : `Permintaan peran ${input.role} Anda tidak disetujui. Hubungi admin kampus jika ada pertanyaan.`;
  const { html, text } = layout(title, [`Halo ${input.name},`, detail]);
  return { to: input.to, subject: `CampusOS: ${title.toLowerCase()}`, html, text };
}

export function changeEmailMessage(input: { to: string; name: string; newEmail: string; url: string }): EmailMessage {
  assertHttpsOrLocal(input.url);
  const { html, text } = layout("Konfirmasi perubahan email", [`Halo ${input.name},`, `Kami menerima permintaan mengganti email akun CampusOS Anda menjadi ${input.newEmail}. Konfirmasi hanya jika Anda yang memintanya.`], { label: "Konfirmasi perubahan", url: input.url });
  return { to: input.to, subject: "Konfirmasi perubahan email CampusOS", html, text };
}

export function inviteMessage(input: { to: string; name: string; url: string }): EmailMessage {
  assertHttpsOrLocal(input.url);
  const { html, text } = layout("Akun CampusOS Anda sudah dibuat", [`Halo ${input.name},`, "Admin kampus telah membuatkan akun CampusOS untuk Anda. Buka halaman berikut, masukkan alamat email ini, lalu ikuti tautan yang kami kirim untuk memilih kata sandi Anda."], { label: "Atur kata sandi", url: input.url });
  return { to: input.to, subject: "Akun CampusOS Anda sudah dibuat", html, text };
}
