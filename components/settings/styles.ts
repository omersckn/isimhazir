import type React from "react";
import { COLORS } from "@/lib/theme";

export const fieldStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: "Poppins",
  fontSize: 13,
  color: COLORS.secondary,
  background: COLORS.bg,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 12,
  padding: "11px 14px",
  outline: "none",
};
export const fieldLabelStyle: React.CSSProperties = { fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary, marginBottom: 6 };
