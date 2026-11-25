import { COLORS } from "@/lib/theme";

export function SplashScreen() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center" style={{ background: "#0F172A" }}>
      <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5" style={{ background: COLORS.primary }}>
        <span style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: 34, color: "#FFFFFF" }}>i</span>
      </div>
      <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 26, color: "#FFFFFF" }}>
        İŞİM<span style={{ color: COLORS.accent }}>Hazır</span>
      </div>
      <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: "rgba(255,255,255,0.7)", marginTop: 8 }}>
        İşini Kolay Bul, Doğru Çalışanla Büyü
      </div>
      <div className="mt-10 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: COLORS.primary, animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
