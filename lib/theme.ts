export const COLORS = {
  primary: "var(--c-primary)",
  secondary: "var(--c-secondary)",
  accent: "var(--c-accent)",
  success: "var(--c-success)",
  bg: "var(--c-bg)",
  white: "var(--c-white)",
  border: "var(--c-border)",
  muted: "var(--c-muted)",
  textLight: "var(--c-text-light)",
};

export const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');

:root {
  --c-primary: #2563EB;
  --c-secondary: #0F172A;
  --c-accent: #F97316;
  --c-success: #10B981;
  --c-bg: #F8FAFC;
  --c-white: #FFFFFF;
  --c-border: #E2E8F0;
  --c-muted: #64748B;
  --c-text-light: #94A3B8;
}

.dark {
  --c-primary: #3B82F6;
  --c-secondary: #F8FAFC;
  --c-accent: #FB923C;
  --c-success: #34D399;
  --c-bg: #0F172A;
  --c-white: #1E293B;
  --c-border: #334155;
  --c-muted: #94A3B8;
  --c-text-light: #64748B;
}

@keyframes radar-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.radar-sweep {
  animation: radar-spin 3s linear infinite;
}`;
