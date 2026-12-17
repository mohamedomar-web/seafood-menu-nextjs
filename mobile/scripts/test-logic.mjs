import test from "node:test";
import assert from "node:assert/strict";
import {
  getRelevantCookingServices,
  parseCookingPrice,
} from "../src/utils/cooking.ts";
import { parseNumericPrice } from "../src/utils/arabic.ts";

const SERVICES = [
  { title: "قلي / سنجاري / شوي فحم", price: "45 ج.م" },
  { title: "شوي حشو بالردة والخلطة", price: "30 ج.م" },
  { title: "صواني صلصة مسبكة", price: "50 ج.م" },
  { title: "صينية بطاطس بالسمك", price: "60 ج.م" },
  { title: "تسوية جمبري بجميع أنواعه", price: "50 ج.م" },
  { title: "تسوية كابوريا", price: "40 / 45 ج.م" },
];

const makeItem = (title, category = "fish") => ({
  id: title,
  title,
  price: "100",
  oldPrice: "",
  unit: "ج.م / كيلو",
  category,
  badge: "",
  desc: "",
  image: "tilapia.webp",
  available: true,
});

test("parseNumericPrice & parseCookingPrice handle Arabic digits and ranges", () => {
  assert.equal(parseNumericPrice("١٧٠"), 170);
  assert.equal(parseNumericPrice("190 - 400"), null);
  assert.equal(parseCookingPrice("45 ج.م"), 45);
  assert.equal(parseCookingPrice("40 / 45 ج.م"), null);
});

test("shrimp only gets shrimp cooking services", () => {
  const res = getRelevantCookingServices(
    makeItem("جمبري إماراتي جامبو", "shrimp"),
    SERVICES
  );
  assert.deepEqual(
    res.map((s) => s.title),
    ["تسوية جمبري بجميع أنواعه"]
  );
});

test("crab only gets crab cooking services", () => {
  const res = getRelevantCookingServices(
    makeItem("كابوريا نتيات كبيرة", "shrimp"),
    SERVICES
  );
  assert.deepEqual(
    res.map((s) => s.title),
    ["تسوية كابوريا"]
  );
});

test("whole fish excludes shrimp and crab services", () => {
  const res = getRelevantCookingServices(
    makeItem("بلطي كبير وسمين", "fish"),
    SERVICES
  );
  assert.equal(res.some((s) => s.title.includes("جمبري")), false);
  assert.equal(res.some((s) => s.title.includes("كابوريا")), false);
  assert.equal(res.length, 4);
});

test("ready-to-eat items (herring, sides) get zero cooking services", () => {
  assert.deepEqual(
    getRelevantCookingServices(
      makeItem("رنجة هولندي عادبة ومبطرخة", "frozen offers"),
      SERVICES
    ),
    []
  );
  assert.deepEqual(
    getRelevantCookingServices(makeItem("أرز صيادية إسكندراني", "sides"), SERVICES),
    []
  );
});
