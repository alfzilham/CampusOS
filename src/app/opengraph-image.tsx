import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "CampusOS — ruang akademik mahasiswa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const logoData = await readFile(join(process.cwd(), "assets/branding/logo-lockup.png"), "base64");
const logoSrc = `data:image/png;base64,${logoData}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F2F7F3", padding: 64 }}>
      <div style={{ display: "flex", width: "100%", height: 330, alignItems: "center", justifyContent: "center", borderRadius: 32, background: "#FFFFFF", padding: 48 }}>
        <div style={{ width: 1000, height: 250, backgroundImage: `url(${logoSrc})`, backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundSize: "contain" }} />
      </div>
      <div style={{ display: "flex", marginTop: 34, color: "#155C3C", fontSize: 32, fontWeight: 600 }}>
        Ruang akademik mahasiswa dalam satu tempat
      </div>
    </div>,
    size,
  );
}
