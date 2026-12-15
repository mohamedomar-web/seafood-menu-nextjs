import React from "react";
import type { CookingService, MenuItem, PosterSettings } from "@/lib/types";

export const POSTER_WIDTH = 920;

type PosterSectionKey = "fish" | "shrimp" | "frozen" | "cooking";
type ItemSectionKey = "fish" | "shrimp" | "frozen";

function getSidesColumns(count: number): number {
  if (count <= 1) return 1;
  if (count <= 5) return count;
  if (count === 6) return 3;
  if (count <= 8) return 4;
  return 5;
}

function balanceTwoCols(
  activeKeys: PosterSectionKey[],
  weights: Record<PosterSectionKey, number>
) {
  const right: PosterSectionKey[] = [];
  const left: PosterSectionKey[] = [];
  let rightWeight = 0;
  let leftWeight = 0;

  if (activeKeys.includes("fish")) {
    right.push("fish");
    rightWeight += weights.fish;
  }
  if (activeKeys.includes("shrimp")) {
    left.push("shrimp");
    leftWeight += weights.shrimp;
  }

  for (const key of activeKeys) {
    if (key === "fish" || key === "shrimp") continue;
    if (rightWeight <= leftWeight) {
      right.push(key);
      rightWeight += weights[key];
    } else {
      left.push(key);
      leftWeight += weights[key];
    }
  }

  return { right, left, rightWeight, leftWeight };
}

function distributeSections(
  weights: Record<PosterSectionKey, number>,
  counts: Record<ItemSectionKey, number>
): {
  fullWidthSections: ItemSectionKey[];
  rightColSections: PosterSectionKey[];
  leftColSections: PosterSectionKey[];
} {
  const activeKeys = (
    ["fish", "shrimp", "frozen", "cooking"] as PosterSectionKey[]
  ).filter((k) => weights[k] > 0);

  if (activeKeys.length === 0) {
    return { fullWidthSections: [], rightColSections: [], leftColSections: [] };
  }

  if (activeKeys.length === 1) {
    const only = activeKeys[0];
    if (only !== "cooking" && counts[only] >= 8) {
      return {
        fullWidthSections: [only],
        rightColSections: [],
        leftColSections: [],
      };
    }
    return {
      fullWidthSections: [],
      rightColSections: [only],
      leftColSections: [],
    };
  }

  const initial = balanceTwoCols(activeKeys, weights);

  if (Math.abs(initial.rightWeight - initial.leftWeight) >= 5.5) {
    const tallerCol =
      initial.rightWeight > initial.leftWeight ? initial.right : initial.left;
    const candidate = tallerCol
      .filter((k): k is ItemSectionKey => k !== "cooking" && counts[k] >= 8)
      .sort((a, b) => weights[b] - weights[a])[0];

    if (candidate) {
      const remaining = activeKeys.filter((k) => k !== candidate);
      const rebalanced = balanceTwoCols(remaining, weights);
      return {
        fullWidthSections: [candidate],
        rightColSections: rebalanced.right,
        leftColSections: rebalanced.left,
      };
    }
  }

  return {
    fullWidthSections: [],
    rightColSections: initial.right,
    leftColSections: initial.left,
  };
}

function PosterItemRow({
  item,
  compact = false,
}: {
  item: MenuItem;
  compact?: boolean;
}) {
  const isExtraLong = item.title.length + (item.badge?.length ?? 0) > 38;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "6px",
        padding: "2px 0",
        minHeight: compact ? "26px" : "29px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          flexWrap: "nowrap",
          ...(isExtraLong
            ? { flex: "0 1 auto", minWidth: 0 }
            : { flexShrink: 0, whiteSpace: "nowrap" }),
        }}
      >
        <span
          style={{
            fontWeight: 800,
            color: "#ffffff",
            fontSize: compact ? "13px" : "14px",
            lineHeight: 1.3,
            whiteSpace: isExtraLong ? "normal" : "nowrap",
          }}
        >
          {item.title}
        </span>
        {item.badge && (
          <span
            style={{
              flexShrink: 0,
              fontSize: "9.5px",
              fontWeight: 800,
              background: "#ea580c",
              color: "#ffffff",
              padding: "1.5px 6px",
              lineHeight: 1.2,
              borderRadius: "4px",
              whiteSpace: "nowrap",
            }}
          >
            {item.badge}
          </span>
        )}
      </div>

      <div
        style={{
          flex: "1 1 8px",
          borderBottom: "1.5px dotted rgba(255,255,255,0.22)",
          margin: "0 4px",
          minWidth: "8px",
        }}
      />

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
              fontSize: "11.5px",
              color: "#f87171",
              textDecoration: "line-through",
              fontWeight: 800,
            }}
          >
            {item.oldPrice}
          </span>
        )}
        <div
          style={{
            background: "rgba(254, 240, 138, 0.12)",
            border: "1.5px solid rgba(250, 204, 21, 0.55)",
            padding: "1.5px 8px",
            borderRadius: "7px",
            textAlign: "center",
            minWidth: "58px",
            boxShadow: "0 2px 5px rgba(0,0,0,0.28)",
          }}
        >
          <span
            style={{
              color: "#fde047",
              fontWeight: 900,
              fontSize: compact ? "14px" : "15px",
              fontFamily: "'Cairo', monospace, sans-serif",
            }}
          >
            {item.price}
          </span>
          <span
            style={{
              color: "#fef08a",
              fontSize: "11px",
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

  const totalVisibleItems =
    freshFish.length +
    shrimpItems.length +
    frozenItems.length +
    sidesItems.length;
  const isDenseMenu = totalVisibleItems >= 32;

  const sectionWeights: Record<PosterSectionKey, number> = {
    fish: freshFish.length > 0 ? 2.4 + freshFish.length : 0,
    shrimp: shrimpItems.length > 0 ? 2.4 + shrimpItems.length : 0,
    frozen: frozenItems.length > 0 ? 2.4 + frozenItems.length : 0,
    cooking:
      cookingServices.length > 0
        ? 2.4 +
          Math.ceil(cookingServices.length / 2) * 1.45 +
          (posterSettings.cooking_note ? 0.8 : 0)
        : 0,
  };

  const { fullWidthSections, rightColSections, leftColSections } =
    distributeSections(sectionWeights, {
      fish: freshFish.length,
      shrimp: shrimpItems.length,
      frozen: frozenItems.length,
    });

  const hasTwoColumns =
    rightColSections.length > 0 && leftColSections.length > 0;

  function renderSection(
    key: PosterSectionKey,
    fullWidth = false,
    stretchBottom = false
  ) {
    const cardPadding = isDenseMenu ? "9px 12px" : "11px 14px";
    const rowGap = isDenseMenu ? "5px" : "6.5px";
    const headerFontSize = isDenseMenu ? "15px" : "16px";
    const sectionCardBg =
      theme === "ocean"
        ? "rgba(6, 22, 44, 0.84)"
        : "rgba(10, 30, 56, 0.78)";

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
            border: "1.5px solid rgba(212, 175, 55, 0.45)",
            borderRadius: "12px",
            padding: cardPadding,
            boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
            flex: stretchBottom ? 1 : undefined,
          }}
        >
          <div
            style={{
              textAlign: "center",
              borderBottom: "1.5px solid rgba(212, 175, 55, 0.45)",
              paddingBottom: "5px",
              marginBottom: "8px",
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
            style={
              fullWidth
                ? {
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    columnGap: "20px",
                    rowGap,
                  }
                : {
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start",
                    gap: rowGap,
                  }
            }
          >
            {sectionMeta.list.map((rowItem) => (
              <PosterItemRow
                key={rowItem.id}
                item={rowItem}
                compact={isDenseMenu}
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
          border: "1.5px solid rgba(212, 175, 55, 0.45)",
          borderRadius: "12px",
          padding: cardPadding,
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          flex: stretchBottom ? 1 : undefined,
        }}
      >
        <div
          style={{
            textAlign: "center",
            borderBottom: "1.5px solid rgba(212, 175, 55, 0.45)",
            paddingBottom: "5px",
            marginBottom: "8px",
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
            display: "grid",
            gridTemplateColumns:
              cookingServices.length === 1
                ? "1fr"
                : "minmax(0, 1fr) minmax(0, 1fr)",
            gap: "6px",
          }}
        >
          {cookingServices.map((srv, idx) => {
            const isOddLast =
              cookingServices.length > 1 &&
              cookingServices.length % 2 === 1 &&
              idx === cookingServices.length - 1;
            return (
              <div
                key={idx}
                style={{
                  gridColumn: isOddLast ? "1 / -1" : undefined,
                  background: "rgba(15, 23, 42, 0.75)",
                  border: "1px solid rgba(251, 146, 60, 0.4)",
                  borderRadius: "8px",
                  padding: "5px 8px",
                  minHeight: "34px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "6px",
                  boxSizing: "border-box",
                }}
              >
                <span
                  style={{
                    color: "#ffffff",
                    fontSize: "12.5px",
                    fontWeight: 800,
                    lineHeight: 1.25,
                  }}
                >
                  {srv.title}
                </span>
                <span
                  style={{
                    color: "#fde047",
                    fontSize: "13.5px",
                    fontWeight: 900,
                    background: "rgba(254, 240, 138, 0.12)",
                    padding: "1.5px 7px",
                    borderRadius: "6px",
                    border: "1px solid rgba(250, 204, 21, 0.4)",
                    fontFamily: "'Cairo', monospace",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    minWidth: "60px",
                    textAlign: "center",
                  }}
                >
                  {srv.price}
                </span>
              </div>
            );
          })}
        </div>
        {posterSettings.cooking_note && (
          <div
            style={{
              fontSize: "11px",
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
        padding: "20px 22px 18px 22px",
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
              opacity: 0.42,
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
                "linear-gradient(180deg, rgba(5, 25, 52, 0.48) 0%, rgba(4, 18, 38, 0.68) 45%, rgba(2, 11, 23, 0.82) 100%)",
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
            textAlign: "center",
            marginBottom: "12px",
            position: "relative",
          }}
        >
          <img
            src="/images/abu-ammar-logo.png"
            alt="أسماك أبو عمار"
            style={{
              height: "64px",
              width: "64px",
              objectFit: "contain",
              margin: "0 auto 6px auto",
              display: "block",
              filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.65))",
            }}
          />
          <div
            style={{
              fontSize: "21px",
              fontWeight: 900,
              lineHeight: 1.25,
              margin: "0 0 2px 0",
              color: "#ffd700",
              textShadow: "0 2px 10px rgba(255, 215, 0, 0.45)",
              direction: "rtl",
            }}
          >
            بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ
          </div>
          <h1
            style={{
              fontSize: "27px",
              fontWeight: 900,
              lineHeight: 1.2,
              margin: 0,
              color: "#ffffff",
              textShadow: "0 2px 8px rgba(0,0,0,0.85)",
            }}
          >
            أسماك أبو عمار{" "}
            <span style={{ color: "#fb923c" }}>— أفضل اختيار</span>
          </h1>
          <div
            style={{
              width: "180px",
              height: "3px",
              background:
                "linear-gradient(90deg, transparent, #ffd700, #fb923c, transparent)",
              margin: "6px auto 0",
              borderRadius: "2px",
            }}
          />
        </div>

        {fullWidthSections.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              marginBottom: "12px",
            }}
          >
            {fullWidthSections.map((k) => renderSection(k, true))}
          </div>
        )}

        {(rightColSections.length > 0 || leftColSections.length > 0) && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: hasTwoColumns
                ? "minmax(0, 1fr) minmax(0, 1fr)"
                : "minmax(0, 1fr)",
              gap: "12px",
              marginBottom: "12px",
              alignItems: "stretch",
            }}
          >
            {rightColSections.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {rightColSections.map((k, idx) =>
                  renderSection(k, false, idx === rightColSections.length - 1)
                )}
              </div>
            )}
            {leftColSections.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {leftColSections.map((k, idx) =>
                  renderSection(k, false, idx === leftColSections.length - 1)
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
                  ? "rgba(6, 22, 44, 0.86)"
                  : "rgba(10, 30, 56, 0.82)",
              border: "1.5px solid rgba(212, 175, 55, 0.5)",
              borderRadius: "12px",
              padding: "10px 13px",
              marginBottom: "12px",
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
                  fontSize: "15.5px",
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
                    background: "rgba(15, 23, 42, 0.72)",
                    border: "1px solid rgba(250, 204, 21, 0.35)",
                    borderRadius: "9px",
                    padding: "6px 6px",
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
                      fontSize: "13.5px",
                      marginBottom: "3px",
                      lineHeight: 1.25,
                    }}
                  >
                    {side.title}
                  </div>
                  <div
                    style={{
                      color: "#fde047",
                      fontWeight: 900,
                      fontSize: "15px",
                      background: "rgba(254, 240, 138, 0.12)",
                      padding: "1.5px 6px",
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
              "linear-gradient(135deg, rgba(212, 175, 55, 0.22) 0%, rgba(234, 88, 12, 0.25) 100%)",
            border: "2px solid #ffd700",
            borderRadius: "12px",
            padding: "10px 16px",
            textAlign: "center",
            boxShadow: "0 4px 18px rgba(0,0,0,0.45)",
          }}
        >
          {posterSettings.order_banner && (
            <div
              style={{
                fontSize: "15px",
                fontWeight: 900,
                color: "#ffd700",
                marginBottom: "7px",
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
                gap: "14px",
                fontSize: "17px",
                fontWeight: 900,
                marginBottom: "7px",
                flexWrap: "wrap",
              }}
            >
              {posterSettings.phone1 && (
                <div
                  style={{
                    color: "#ffffff",
                    background: "#dc2626",
                    padding: "5px 16px",
                    borderRadius: "10px",
                    border: "1.5px solid rgba(255,255,255,0.4)",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    boxShadow: "0 3px 10px rgba(220,38,38,0.4)",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>
                    {posterSettings.phone1_label}
                  </span>
                  <bdi
                    dir="ltr"
                    style={{
                      fontFamily: "'Cairo', monospace",
                      letterSpacing: "1px",
                      color: "#fde047",
                      fontSize: "18.5px",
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
                    padding: "5px 16px",
                    borderRadius: "10px",
                    border: "1.5px solid rgba(255,255,255,0.4)",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    boxShadow: "0 3px 10px rgba(234,88,12,0.4)",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>
                    {posterSettings.phone2_label}
                  </span>
                  <bdi
                    dir="ltr"
                    style={{
                      fontFamily: "'Cairo', monospace",
                      letterSpacing: "1px",
                      color: "#fde047",
                      fontSize: "18.5px",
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
              fontSize: "12.5px",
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
