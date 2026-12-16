import React from "react";
import type { CookingService, MenuItem, PosterSettings } from "@/lib/types";

export const POSTER_WIDTH = 880;

type PosterSectionKey = "fish" | "shrimp" | "frozen" | "cooking";

function getSidesColumns(count: number): number {
  if (count <= 1) return 1;
  if (count <= 5) return count;
  if (count === 6) return 3;
  return 4;
}

function balanceTwoCols(
  activeKeys: PosterSectionKey[],
  weights: Record<PosterSectionKey, number>
): {
  rightCol: PosterSectionKey[];
  leftCol: PosterSectionKey[];
  maxWeight: number;
} {
  const rightCol: PosterSectionKey[] = [];
  const leftCol: PosterSectionKey[] = [];
  let rightWeight = 0;
  let leftWeight = 0;

  if (activeKeys.includes("fish")) {
    rightCol.push("fish");
    rightWeight += weights.fish;
  }
  if (activeKeys.includes("shrimp")) {
    leftCol.push("shrimp");
    leftWeight += weights.shrimp;
  } else if (activeKeys.includes("frozen")) {
    leftCol.push("frozen");
    leftWeight += weights.frozen;
  }

  for (const key of activeKeys) {
    if (rightCol.includes(key) || leftCol.includes(key)) continue;
    if (rightWeight <= leftWeight) {
      rightCol.push(key);
      rightWeight += weights[key];
    } else {
      leftCol.push(key);
      leftWeight += weights[key];
    }
  }

  return {
    rightCol,
    leftCol,
    maxWeight: Math.max(rightWeight, leftWeight),
  };
}

function PosterItemRow({
  item,
  index,
  compact = false,
}: {
  item: MenuItem;
  index: number;
  compact?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        padding: compact ? "3px 7px" : "4px 8px",
        minHeight: compact ? "30px" : "34px",
        borderRadius: "7px",
        background:
          index % 2 === 1 ? "rgba(255, 255, 255, 0.05)" : "transparent",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          minWidth: 0,
          flex: "1 1 auto",
        }}
      >
        <span
          style={{
            fontWeight: 800,
            color: "#ffffff",
            fontSize: compact ? "16.5px" : "18px",
            lineHeight: 1.3,
          }}
        >
          {item.title}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          flexShrink: 0,
          whiteSpace: "nowrap",
        }}
      >
        {item.oldPrice && (
          <span
            style={{
              fontSize: "13.5px",
              color: "#fca5a5",
              textDecoration: "line-through",
              fontWeight: 800,
            }}
          >
            {item.oldPrice}
          </span>
        )}
        <div
          style={{
            background: "rgba(250, 204, 21, 0.16)",
            border: "1.5px solid rgba(250, 204, 21, 0.65)",
            padding: "1.5px 9px",
            borderRadius: "7px",
            textAlign: "center",
            minWidth: "68px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.25)",
          }}
        >
          <span
            style={{
              color: "#fde047",
              fontWeight: 900,
              fontSize: compact ? "17.5px" : "19px",
              fontFamily: "'Cairo', monospace, sans-serif",
            }}
          >
            {item.price}
          </span>
          <span
            style={{
              color: "#fef08a",
              fontSize: "12.5px",
              fontWeight: 800,
              marginRight: "2px",
            }}
          >
            ج
          </span>
        </div>
      </div>
    </div>
  );
}

export interface MenuPosterViewProps {
  items: MenuItem[];
  cookingServices: CookingService[];
  posterSettings: PosterSettings;
  theme?: "ocean" | "solid";
  posterRef?: React.RefObject<HTMLDivElement | null>;
}

export function MenuPosterView({
  items,
  cookingServices,
  posterSettings,
  theme = "ocean",
  posterRef,
}: MenuPosterViewProps) {
  const freshFish = items.filter(
    (it) => it.category.includes("fish") && it.available
  );
  const shrimpItems = items.filter(
    (it) => it.category.includes("shrimp") && it.available
  );
  const frozenItems = items.filter(
    (it) => it.category.includes("frozen") && it.available
  );
  const sidesItems = items.filter(
    (it) => it.category.includes("sides") && it.available
  );
  const sidesCols = getSidesColumns(sidesItems.length);

  const weights: Record<PosterSectionKey, number> = {
    fish: freshFish.length > 0 ? 1.8 + freshFish.length : 0,
    shrimp: shrimpItems.length > 0 ? 1.8 + shrimpItems.length : 0,
    frozen: frozenItems.length > 0 ? 1.8 + frozenItems.length : 0,
    cooking:
      cookingServices.length > 0
        ? 1.8 + cookingServices.length + (posterSettings.cooking_note ? 0.8 : 0)
        : 0,
  };

  const activeKeys = (
    ["fish", "shrimp", "frozen", "cooking"] as PosterSectionKey[]
  ).filter((k) => weights[k] > 0);

  const { rightCol, leftCol, maxWeight } = balanceTwoCols(activeKeys, weights);
  const isDense = maxWeight >= 16;
  const hasTwoCols = rightCol.length > 0 && leftCol.length > 0;

  function renderSection(key: PosterSectionKey, stretchBottom = false) {
    const headerFontSize = isDense ? "17.5px" : "19px";
    const sectionCardBg =
      theme === "ocean"
        ? "rgba(4, 18, 38, 0.64)"
        : "rgba(8, 26, 50, 0.84)";

    if (key === "fish" || key === "shrimp" || key === "frozen") {
      const sectionMeta =
        key === "fish"
          ? { title: "🐟 الأسماك الطازجة (صيد اليوم)", list: freshFish }
          : key === "shrimp"
            ? { title: "🦐 الجمبري والمأكولات البحرية", list: shrimpItems }
            : { title: "❄️ المجمدات والأسماك المدخنة", list: frozenItems };

      return (
        <div
          key={key}
          style={{
            background: sectionCardBg,
            backdropFilter: theme === "ocean" ? "blur(3px)" : undefined,
            border: "1.5px solid rgba(212, 175, 55, 0.5)",
            borderRadius: "12px",
            padding: "10px 12px",
            boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
            flex: stretchBottom ? 1 : undefined,
          }}
        >
          <div
            style={{
              textAlign: "center",
              borderBottom: "1.5px solid rgba(212, 175, 55, 0.45)",
              paddingBottom: "5px",
              marginBottom: "6px",
            }}
          >
            <span
              style={{
                color: "#ffd700",
                fontSize: headerFontSize,
                fontWeight: 900,
              }}
            >
              {sectionMeta.title}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            }}
          >
            {sectionMeta.list.map((rowItem, idx) => (
              <PosterItemRow
                key={rowItem.id}
                item={rowItem}
                index={idx}
                compact={isDense}
              />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div
        key="cooking"
        style={{
          background: sectionCardBg,
          border: "1.5px solid rgba(212, 175, 55, 0.5)",
          borderRadius: "12px",
          padding: "10px 12px",
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          flex: stretchBottom ? 1 : undefined,
        }}
      >
        <div
          style={{
            textAlign: "center",
            borderBottom: "1.5px solid rgba(212, 175, 55, 0.45)",
            paddingBottom: "5px",
            marginBottom: "6px",
          }}
        >
          <span
            style={{
              color: "#fb923c",
              fontSize: headerFontSize,
              fontWeight: 900,
            }}
          >
            🔥 خدمات التسوية والطهي بالطلب
          </span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
        >
          {cookingServices.map((srv, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                padding: "4px 8px",
                minHeight: "34px",
                borderRadius: "7px",
                background:
                  idx % 2 === 1 ? "rgba(255, 255, 255, 0.05)" : "transparent",
              }}
            >
              <span
                style={{
                  color: "#ffffff",
                  fontSize: "16.5px",
                  fontWeight: 800,
                  lineHeight: 1.3,
                }}
              >
                {srv.title}
              </span>
              <span
                style={{
                  color: "#fde047",
                  fontSize: "17.5px",
                  fontWeight: 900,
                  background: "rgba(250, 204, 21, 0.16)",
                  padding: "1.5px 9px",
                  borderRadius: "7px",
                  border: "1.5px solid rgba(250, 204, 21, 0.65)",
                  fontFamily: "'Cairo', monospace",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  minWidth: "68px",
                  textAlign: "center",
                }}
              >
                {srv.price}
              </span>
            </div>
          ))}
        </div>
        {posterSettings.cooking_note && (
          <div
            style={{
              fontSize: "13px",
              color: "#cbd5e1",
              textAlign: "center",
              marginTop: "6px",
              fontWeight: 700,
            }}
          >
            {posterSettings.cooking_note}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={posterRef}
      id="abu-ammar-menu-poster"
      dir="rtl"
      style={{
        width: `${POSTER_WIDTH}px`,
        height: "auto",
        background:
          "radial-gradient(circle at 50% 18%, #0d3866 0%, #071f3a 52%, #020b17 100%)",
        color: "#fff",
        padding: "16px 20px 16px 20px",
        borderRadius: "0px",
        border: "6px double #d4af37",
        boxShadow: "inset 0 0 36px rgba(0,0,0,0.55)",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Cairo', 'Segoe UI', Tahoma, sans-serif",
        boxSizing: "border-box",
      }}
    >
      {theme === "ocean" && (
        <>
          <img
            src="/images/poster-ocean-bg.jpg"
            alt=""
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.85,
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(4, 22, 48, 0.22) 0%, rgba(3, 18, 40, 0.34) 50%, rgba(2, 12, 28, 0.48) 100%)",
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
        </>
      )}

      <div
        style={{
          position: "absolute",
          top: "7px",
          right: "7px",
          width: "26px",
          height: "26px",
          borderTop: "3px solid #d4af37",
          borderRight: "3px solid #d4af37",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "7px",
          left: "7px",
          width: "26px",
          height: "26px",
          borderTop: "3px solid #d4af37",
          borderLeft: "3px solid #d4af37",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "7px",
          right: "7px",
          width: "26px",
          height: "26px",
          borderBottom: "3px solid #d4af37",
          borderRight: "3px solid #d4af37",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "7px",
          left: "7px",
          width: "26px",
          height: "26px",
          borderBottom: "3px solid #d4af37",
          borderLeft: "3px solid #d4af37",
          zIndex: 2,
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "74px auto 74px",
            alignItems: "center",
            justifyContent: "center",
            gap: "14px",
            marginBottom: "6px",
            padding: "6px 20px",
            borderRadius: "16px",
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(2, 12, 28, 0.72) 0%, rgba(2, 12, 28, 0.36) 65%, transparent 100%)",
          }}
        >
          <img
            src="/images/abu-ammar-logo.png"
            alt="أسماك أبو عمار"
            style={{
              height: "74px",
              width: "74px",
              objectFit: "contain",
              display: "block",
              filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.75))",
            }}
          />
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 900,
                lineHeight: 1.25,
                margin: "0 0 2px 0",
                color: "#fde047",
                textShadow:
                  "0 2px 10px rgba(0,0,0,0.98), 0 0 4px rgba(0,0,0,0.95)",
                direction: "rtl",
              }}
            >
              بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ
            </div>
            <h1
              style={{
                fontSize: "29px",
                fontWeight: 900,
                lineHeight: 1.2,
                margin: 0,
                color: "#ffffff",
                textShadow: "0 2px 10px rgba(0,0,0,0.95)",
              }}
            >
              أسماك أبو عمار{" "}
              <span style={{ color: "#fb923c" }}>— أفضل اختيار</span>
            </h1>
          </div>
          <div aria-hidden="true" />
        </div>
        <div
          style={{
            width: "240px",
            height: "2.5px",
            background:
              "linear-gradient(90deg, transparent, #ffd700, #fb923c, transparent)",
            margin: "0 auto 10px",
            borderRadius: "2px",
          }}
        />

        {(rightCol.length > 0 || leftCol.length > 0) && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: hasTwoCols
                ? "minmax(0, 1fr) minmax(0, 1fr)"
                : "minmax(0, 1fr)",
              gap: "12px",
              marginBottom: "10px",
              alignItems: "stretch",
            }}
          >
            {rightCol.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {rightCol.map((k, idx) =>
                  renderSection(k, idx === rightCol.length - 1)
                )}
              </div>
            )}
            {leftCol.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {leftCol.map((k, idx) =>
                  renderSection(k, idx === leftCol.length - 1)
                )}
              </div>
            )}
          </div>
        )}

        {sidesItems.length > 0 && (
          <div
            style={{
              background:
                theme === "ocean"
                  ? "rgba(4, 18, 38, 0.64)"
                  : "rgba(8, 26, 50, 0.84)",
              backdropFilter: theme === "ocean" ? "blur(3px)" : undefined,
              border: "1.5px solid rgba(212, 175, 55, 0.5)",
              borderRadius: "12px",
              padding: "9px 12px",
              marginBottom: "10px",
              boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
            }}
          >
            <div
              style={{
                textAlign: "center",
                borderBottom: "1.5px solid rgba(212, 175, 55, 0.35)",
                paddingBottom: "4px",
                marginBottom: "7px",
              }}
            >
              <span
                style={{
                  color: "#ffd700",
                  fontSize: "18px",
                  fontWeight: 900,
                }}
              >
                🥗 الأرز والمقبلات والسلطات الطازجة بالعلبة
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${sidesCols}, minmax(0, 1fr))`,
                gap: "8px",
                textAlign: "center",
              }}
            >
              {sidesItems.map((side) => (
                <div
                  key={side.id}
                  style={{
                    background: "rgba(15, 23, 42, 0.78)",
                    border: "1px solid rgba(250, 204, 21, 0.4)",
                    borderRadius: "9px",
                    padding: "7px 8px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <div
                    style={{
                      color: "#ffffff",
                      fontWeight: 800,
                      fontSize: "16px",
                      lineHeight: 1.25,
                    }}
                  >
                    {side.title}
                  </div>
                  <div
                    style={{
                      color: "#fde047",
                      fontWeight: 900,
                      fontSize: "17.5px",
                      background: "rgba(250, 204, 21, 0.16)",
                      border: "1px solid rgba(250, 204, 21, 0.55)",
                      padding: "1.5px 9px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    {side.price} ج
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(4, 18, 38, 0.72) 0%, rgba(120, 53, 15, 0.55) 100%)",
            backdropFilter: theme === "ocean" ? "blur(3px)" : undefined,
            border: "2px solid #ffd700",
            borderRadius: "12px",
            padding: "10px 14px",
            textAlign: "center",
            boxShadow: "0 4px 18px rgba(0,0,0,0.45)",
          }}
        >
          {posterSettings.order_banner && (
            <div
              style={{
                fontSize: "16px",
                fontWeight: 900,
                color: "#ffd700",
                marginBottom: "6px",
              }}
            >
              {posterSettings.order_banner}
            </div>
          )}

          {(posterSettings.phone1 || posterSettings.phone2) && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "12px",
                fontSize: "17px",
                fontWeight: 900,
                marginBottom: "6px",
                flexWrap: "wrap",
              }}
            >
              {posterSettings.phone1 && (
                <div
                  style={{
                    color: "#ffffff",
                    background: "#dc2626",
                    padding: "4px 16px",
                    borderRadius: "9px",
                    border: "1.5px solid rgba(255,255,255,0.4)",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    boxShadow: "0 3px 10px rgba(220,38,38,0.4)",
                  }}
                >
                  <span style={{ fontSize: "15px" }}>
                    {posterSettings.phone1_label}
                  </span>
                  <bdi
                    dir="ltr"
                    style={{
                      fontFamily: "'Cairo', monospace",
                      letterSpacing: "1px",
                      color: "#fde047",
                      fontSize: "20px",
                      fontWeight: 900,
                    }}
                  >
                    {posterSettings.phone1}
                  </bdi>
                </div>
              )}
              {posterSettings.phone2 && (
                <div
                  style={{
                    color: "#ffffff",
                    background: "#ea580c",
                    padding: "4px 16px",
                    borderRadius: "9px",
                    border: "1.5px solid rgba(255,255,255,0.4)",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    boxShadow: "0 3px 10px rgba(234,88,12,0.4)",
                  }}
                >
                  <span style={{ fontSize: "15px" }}>
                    {posterSettings.phone2_label}
                  </span>
                  <bdi
                    dir="ltr"
                    style={{
                      fontFamily: "'Cairo', monospace",
                      letterSpacing: "1px",
                      color: "#fde047",
                      fontSize: "20px",
                      fontWeight: 900,
                    }}
                  >
                    {posterSettings.phone2}
                  </bdi>
                </div>
              )}
            </div>
          )}

          <div
            style={{
              fontSize: "13.5px",
              color: "#f1f5f9",
              fontWeight: 700,
              lineHeight: 1.45,
            }}
          >
            {posterSettings.address}
            {posterSettings.address && posterSettings.footer_note && <br />}
            {posterSettings.footer_note && (
              <span style={{ color: "#fde047", fontWeight: 800 }}>
                {posterSettings.footer_note}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
