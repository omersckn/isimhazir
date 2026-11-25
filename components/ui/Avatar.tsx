import React from "react";
import { Camera } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { getInitials } from "@/lib/utils";

export function Avatar({
  name,
  photo,
  size = 96,
  fontSize = 32,
  onPick,
}: {
  name: string;
  photo?: string | null;
  size?: number;
  fontSize?: number;
  onPick?: (file: File) => void;
}) {
  const inputId = React.useId();
  const circle = (
    <div
      className="rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{ width: size, height: size, background: photo ? "transparent" : "linear-gradient(135deg,#2563EB,#0F172A)" }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo || "/placeholder.svg"} alt={`${name} profil fotoğrafı`} className="w-full h-full object-cover" />
      ) : (
        <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize, color: "#FFFFFF" }}>{getInitials(name || "K")}</span>
      )}
    </div>
  );

  if (!onPick) return circle;

  return (
    <label htmlFor={inputId} className="relative inline-block cursor-pointer" title="Fotoğrafı Değiştir">
      {circle}
      <span
        className="absolute rounded-full flex items-center justify-center"
        style={{ width: 28, height: 28, right: -2, bottom: -2, background: COLORS.primary, border: `2px solid ${COLORS.white}` }}
      >
        <Camera size={13} color="#FFFFFF" />
      </span>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
