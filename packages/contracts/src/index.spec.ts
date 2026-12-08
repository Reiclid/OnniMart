import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  isRunEvent,
  parseScraperMessage,
  parseScraperProgress,
  parseStageState,
} from "./index";

const fixture = (name: string) =>
  readFileSync(join(__dirname, "..", "fixtures", name), "utf8");

/** Зразки, які генерує Rust-парсер (перевіряються тестами apps/scraper/src/model.rs) */
const rustFixture = (name: string) =>
  readFileSync(
    join(__dirname, "../../../apps/scraper/tests/fixtures/contract", name),
    "utf8",
  );

describe("контракт з Rust-парсером", () => {
  it.each(["product.json", "run-failed.json"])(
    "повідомлення парсера %s проходить перевірку",
    (name) => {
      const parsed = parseScraperMessage(rustFixture(name));
      expect(parsed).toMatchObject({ ok: true });
    },
  );
});

describe("parseScraperProgress", () => {
  it("розбирає зразок прогресу, який пише Rust-парсер", () => {
    expect(parseScraperProgress(rustFixture("progress.json"))).toMatchObject({
      store: expect.any(String),
      category_index: expect.any(Number),
    });
  });

  it("last_page може бути null, зіпсоване — null", () => {
    const base = JSON.parse(rustFixture("progress.json"));
    expect(
      parseScraperProgress(JSON.stringify({ ...base, last_page: null }))
        ?.last_page,
    ).toBeNull();
    expect(parseScraperProgress(JSON.stringify({ ...base, pages: -1 }))).toBeNull();
    expect(parseScraperProgress("не JSON")).toBeNull();
    expect(parseScraperProgress(null)).toBeNull();
  });
});

describe("parseScraperMessage", () => {
  it.each(["product.json", "product-minimal.json", "run-finished.json"])(
    "приймає зразок парсера %s",
    (name) => {
      expect(parseScraperMessage(fixture(name)).ok).toBe(true);
    },
  );

  it("розрізняє подію запуску і товар", () => {
    const event = parseScraperMessage(fixture("run-finished.json"));
    const product = parseScraperMessage(fixture("product.json"));
    expect(event.ok && isRunEvent(event.message)).toBe(true);
    expect(product.ok && isRunEvent(product.message)).toBe(false);
  });

  it.each([
    ["не JSON", "{"],
    ["масив", "[]"],
    [
      "ціна 0",
      '{"store":"a","external":"1","name":"x","price":0,"scraper_at":"t"}',
    ],
    [
      "ціна рядком",
      '{"store":"a","external":"1","name":"x","price":"5","scraper_at":"t"}',
    ],
    [
      "порожній external",
      '{"store":"a","external":" ","name":"x","price":5,"scraper_at":"t"}',
    ],
    [
      "штрихкоди не рядки",
      '{"store":"a","external":"1","name":"x","price":5,"scraper_at":"t","barcodes":[1]}',
    ],
    [
      "невідомий kind",
      '{"kind":"run_paused","store":"a","pages_fetched":0,"items_seen":0,"at":"t"}',
    ],
    [
      "відʼємний лічильник",
      '{"kind":"run_finished","store":"a","pages_fetched":-1,"items_seen":0,"at":"t"}',
    ],
  ])("відкидає: %s", (_case, raw) => {
    expect(parseScraperMessage(raw).ok).toBe(false);
  });
});

describe("parseStageState", () => {
  const state = {
    status: "running",
    phase: "Рішення",
    done: 10,
    total: 100,
    rate: 5,
    startedAt: "2026-12-08T10:00:00Z",
    finishedAt: null,
    updatedAt: "2026-12-08T10:00:02Z",
    summary: null,
    errors: [{ at: "2026-12-08T10:00:01Z", message: "збій", repeat: 2 }],
  };

  it("розбирає коректний стан", () => {
    expect(parseStageState(JSON.stringify(state))).toEqual(state);
  });

  it("відкидає порожнє, не JSON і невідомий статус", () => {
    expect(parseStageState(null)).toBeNull();
    expect(parseStageState("{")).toBeNull();
    expect(parseStageState(JSON.stringify({ ...state, status: "busy" }))).toBeNull();
  });

  it("викидає зіпсовані помилки й підставляє null замість чужих типів", () => {
    const parsed = parseStageState(
      JSON.stringify({ ...state, done: "10", errors: [{ at: 1 }, ...state.errors] }),
    );
    expect(parsed?.done).toBeNull();
    expect(parsed?.errors).toEqual(state.errors);
  });
});
