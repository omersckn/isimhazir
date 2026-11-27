import type React from "react";
import { useState } from "react";
import { ArrowUpDown, Banknote, Briefcase, Check, ChevronDown, LayoutGrid, Loader2, MapPin, RotateCcw } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { CATEGORIES } from "@/data/categories";
import { WORK_TYPES } from "@/data/jobs";

// İşçi ana ekranındaki kalıcı Sıralama & Filtre çubuğu; arama yapıldığında aktif sorguyla birlikte çalışır.

export type SearchSort = "recommended" | "nearest" | "rating" | "payDesc" | "payAsc";

export const SORT_OPTIONS: { key: SearchSort; label: string; short: string }[] = [
  { key: "recommended", label: "Önerilen / En Yeni", short: "Önerilen" },
  { key: "nearest", label: "Yakından Uzağa", short: "En Yakın" },
  { key: "rating", label: "Değerlendirme Puanı: Yüksekten Düşüğe", short: "En Yüksek Puan" },
  { key: "payDesc", label: "Ücret: Yüksekten Düşüğe", short: "Ücret ↓" },
  { key: "payAsc", label: "Ücret: Düşükten Yükseğe", short: "Ücret ↑" },
];

const MIN_PAY_OPTIONS = [0, 500, 750, 1000, 1200, 1500];

type Panel = "sort" | "city" | "category" | "pay" | "workType";

const f = (weight: number, size: number, color: string = COLORS.secondary): React.CSSProperties => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

function BarChip({
  icon: Icon,
  label,
  active,
  open,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className="px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer border flex-shrink-0"
      style={{
        background: active ? "rgba(37,99,235,0.1)" : COLORS.white,
        borderColor: active || open ? COLORS.primary : COLORS.border,
        ...f(600, 11, active ? COLORS.primary : COLORS.secondary),
      }}
    >
      <Icon size={12} />
      <span className="max-w-[140px] truncate">{label}</span>
      <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform .15s" }} />
    </button>
  );
}

function OptionPill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="px-3 py-1.5 rounded-full cursor-pointer flex items-center gap-1"
      style={{ background: selected ? COLORS.primary : "rgba(37,99,235,0.08)", ...f(600, 11, selected ? "#FFFFFF" : COLORS.primary) }}
    >
      {children}
    </button>
  );
}

export function SearchRefineBar({
  query,
  resultCount,
  sort,
  onSortChange,
  city,
  onCityChange,
  cityOptions,
  category,
  onCategoryChange,
  minPay,
  onMinPayChange,
  workTypes,
  onToggleWorkType,
  activeCount,
  onReset,
  locationMissing,
  locating,
}: {
  query: string;
  resultCount: number;
  sort: SearchSort;
  onSortChange: (s: SearchSort) => void;
  city: string | null;
  onCityChange: (c: string | null) => void;
  cityOptions: { key: string; label: string; count: number }[];
  category: string;
  onCategoryChange: (c: string) => void;
  minPay: number;
  onMinPayChange: (v: number) => void;
  workTypes: string[];
  onToggleWorkType: (wt: string) => void;
  activeCount: number;
  onReset: () => void;
  locationMissing: boolean;
  locating: boolean;
}) {
  const [open, setOpen] = useState<Panel | null>(null);
  const toggle = (p: Panel) => setOpen((cur) => (cur === p ? null : p));
  const sortOption = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0];
  const cityLabel = city ? (cityOptions.find((c) => c.key === city)?.label ?? city) : "Şehir";
  const categoryLabel = category === "all" ? "Kategori" : (CATEGORIES.find((c) => c.key === category)?.label ?? category);
  const payLabel = minPay > 0 ? `${minPay.toLocaleString("tr-TR")} ₺+` : "Min. Ücret";
  const workTypeLabel = workTypes.length ? workTypes.join(", ") : "Çalışma Türü";

  return (
    <div className="mx-6 mt-2.5 rounded-2xl border" style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
      <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5">
        <span className="min-w-0 truncate" style={f(500, 12, COLORS.muted)}>
          {query ? (
            <>
              <span style={f(700, 12)}>“{query}”</span> için {resultCount} sonuç
            </>
          ) : (
            <>
              <span style={f(700, 12)}>Sırala & Filtrele</span> · {resultCount} ilan
            </>
          )}
        </span>
        {activeCount > 0 && (
          <button type="button" onClick={onReset} className="flex items-center gap-1 flex-shrink-0 cursor-pointer" style={f(600, 11, COLORS.primary)}>
            <RotateCcw size={11} /> Filtreleri Sıfırla
            <span className="min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center" style={{ background: COLORS.primary, ...f(700, 9, "#FFFFFF") }}>
              {activeCount}
            </span>
          </button>
        )}
      </div>

      <div className="mt-2 overflow-x-auto no-scrollbar">
        <div className="flex gap-1.5 px-3.5 pb-2.5" style={{ width: "max-content" }}>
          <BarChip icon={ArrowUpDown} label={sortOption.short} active={sort !== "recommended"} open={open === "sort"} onClick={() => toggle("sort")} />
          <BarChip icon={MapPin} label={cityLabel} active={!!city} open={open === "city"} onClick={() => toggle("city")} />
          <BarChip icon={LayoutGrid} label={categoryLabel} active={category !== "all"} open={open === "category"} onClick={() => toggle("category")} />
          <BarChip icon={Banknote} label={payLabel} active={minPay > 0} open={open === "pay"} onClick={() => toggle("pay")} />
          <BarChip icon={Briefcase} label={workTypeLabel} active={workTypes.length > 0} open={open === "workType"} onClick={() => toggle("workType")} />
        </div>
      </div>

      {open && (
        <div className="px-3.5 pb-3 pt-2.5" style={{ borderTop: `1px solid ${COLORS.border}` }}>
          {open === "sort" && (
            <ul role="listbox" aria-label="Sıralama">
              {SORT_OPTIONS.map((o) => {
                const selected = o.key === sort;
                return (
                  <li key={o.key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onSortChange(o.key);
                        setOpen(null);
                      }}
                      className="w-full flex items-center justify-between py-2 cursor-pointer text-left"
                      style={f(selected ? 600 : 500, 12, selected ? COLORS.primary : COLORS.secondary)}
                    >
                      {o.label}
                      {selected && <Check size={14} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {open === "city" &&
            (cityOptions.length === 0 ? (
              <div style={f(400, 11, COLORS.muted)}>İlanlarda tanınan bir il bulunamadı.</div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                <OptionPill selected={!city} onClick={() => onCityChange(null)}>
                  Tüm Şehirler
                </OptionPill>
                {cityOptions.map((c) => (
                  <OptionPill key={c.key} selected={city === c.key} onClick={() => onCityChange(city === c.key ? null : c.key)}>
                    {c.label} <span style={{ opacity: 0.7 }}>({c.count})</span>
                  </OptionPill>
                ))}
              </div>
            ))}

          {open === "category" && (
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <OptionPill key={c.key} selected={category === c.key} onClick={() => onCategoryChange(c.key)}>
                  {c.label}
                </OptionPill>
              ))}
            </div>
          )}

          {open === "pay" && (
            <div className="flex flex-wrap gap-1.5">
              {MIN_PAY_OPTIONS.map((v) => (
                <OptionPill key={v} selected={minPay === v} onClick={() => onMinPayChange(v)}>
                  {v === 0 ? "Tümü" : `${v.toLocaleString("tr-TR")} ₺+`}
                </OptionPill>
              ))}
            </div>
          )}

          {open === "workType" && (
            <div className="flex flex-wrap gap-1.5">
              {WORK_TYPES.map((wt) => (
                <OptionPill key={wt} selected={workTypes.includes(wt)} onClick={() => onToggleWorkType(wt)}>
                  {wt}
                </OptionPill>
              ))}
            </div>
          )}
        </div>
      )}

      {sort === "nearest" && locationMissing && (
        <div className="px-3.5 pb-2.5 flex items-center gap-1.5" style={{ ...f(400, 11, COLORS.muted), lineHeight: 1.5 }}>
          {locating && <Loader2 size={11} className="motion-safe:animate-spin flex-shrink-0" />}
          {locating ? "Konumun alınıyor…" : "Mesafe için konum gerekli: konum iznini ver ya da profilinde konumunu yaz. Mesafesi bilinmeyen ilanlar sonda listelenir."}
        </div>
      )}
    </div>
  );
}
