import { describe, it, expect, beforeEach } from "vitest";
import { TreeStore } from "@/store/TreeStore";
import type { TreeItem } from "@/types/tree.types";

// ─────────────────────────────────────────────────
//  Тестовые данные из задания
// ─────────────────────────────────────────────────

interface TestItem extends TreeItem {
  label: string;
}

const ITEMS: TestItem[] = [
  { id: 1, parent: null, label: "Item 1" },
  { id: "91064cee", parent: 1, label: "Item 2" },
  { id: 3, parent: 1, label: "Item 3" },
  { id: 4, parent: "91064cee", label: "Item 4" },
  { id: 5, parent: "91064cee", label: "Item 5" },
  { id: 6, parent: "91064cee", label: "Item 6" },
  { id: 7, parent: 4, label: "Item 7" },
  { id: 8, parent: 4, label: "Item 8" },
];

// Фабрика: каждый тест получает свежий экземпляр с копией данных
function createStore(): TreeStore<TestItem> {
  return new TreeStore<TestItem>(ITEMS.map((i) => ({ ...i })));
}

// ─────────────────────────────────────────────────
//  getAll()
// ─────────────────────────────────────────────────

describe("getAll()", () => {
  it("возвращает массив всех элементов", () => {
    const store = createStore();
    expect(store.getAll()).toHaveLength(8);
  });

  it("возвращает тот же массив (без копирования)", () => {
    const store = createStore();
    expect(store.getAll()).toBe(store.getAll());
  });

  it("порядок элементов соответствует порядку вставки", () => {
    const store = createStore();
    const ids = store.getAll().map((i) => i.id);
    expect(ids).toEqual([1, "91064cee", 3, 4, 5, 6, 7, 8]);
  });
});

// ─────────────────────────────────────────────────
//  getItem()
// ─────────────────────────────────────────────────

describe("getItem()", () => {
  it("возвращает элемент по числовому id", () => {
    const store = createStore();
    const item = store.getItem(1);
    expect(item).toBeDefined();
    expect(item?.label).toBe("Item 1");
  });

  it("возвращает элемент по строковому id", () => {
    const store = createStore();
    const item = store.getItem("91064cee");
    expect(item).toBeDefined();
    expect(item?.label).toBe("Item 2");
  });

  it("возвращает undefined для несуществующего id", () => {
    const store = createStore();
    expect(store.getItem(999)).toBeUndefined();
    expect(store.getItem("nonexistent")).toBeUndefined();
  });

  it("возвращает глубоко вложенный элемент", () => {
    const store = createStore();
    expect(store.getItem(7)?.label).toBe("Item 7");
  });
});

// ─────────────────────────────────────────────────
//  getChildren()
// ─────────────────────────────────────────────────

describe("getChildren()", () => {
  it("возвращает прямых детей корневого элемента", () => {
    const store = createStore();
    const children = store.getChildren(1);
    expect(children).toHaveLength(2);
    const ids = children.map((c) => c.id);
    expect(ids).toContain("91064cee");
    expect(ids).toContain(3);
  });

  it("возвращает прямых детей промежуточного элемента", () => {
    const store = createStore();
    const children = store.getChildren("91064cee");
    expect(children).toHaveLength(3);
    const ids = children.map((c) => c.id);
    expect(ids).toContain(4);
    expect(ids).toContain(5);
    expect(ids).toContain(6);
  });

  it("возвращает пустой массив для листового элемента", () => {
    const store = createStore();
    expect(store.getChildren(3)).toEqual([]);
    expect(store.getChildren(7)).toEqual([]);
  });

  it("возвращает пустой массив для несуществующего id", () => {
    const store = createStore();
    expect(store.getChildren(999)).toEqual([]);
  });

  it("НЕ возвращает внуков — только прямых детей", () => {
    const store = createStore();
    // У элемента 1 дети — '91064cee' и 3, но НЕ 4/5/6/7/8
    const children = store.getChildren(1);
    const ids = children.map((c) => c.id);
    expect(ids).not.toContain(4);
    expect(ids).not.toContain(7);
  });
});

// ─────────────────────────────────────────────────
//  getAllChildren()
// ─────────────────────────────────────────────────

describe("getAllChildren()", () => {
  it("возвращает всех потомков корня рекурсивно", () => {
    const store = createStore();
    const all = store.getAllChildren(1);
    // 1 → '91064cee', 3 → 4, 5, 6 → 7, 8  (итого 7 элементов)
    expect(all).toHaveLength(7);
    const ids = all.map((c) => c.id);
    expect(ids).toContain("91064cee");
    expect(ids).toContain(3);
    expect(ids).toContain(4);
    expect(ids).toContain(5);
    expect(ids).toContain(6);
    expect(ids).toContain(7);
    expect(ids).toContain(8);
  });

  it("возвращает потомков промежуточного элемента", () => {
    const store = createStore();
    const all = store.getAllChildren("91064cee");
    expect(all).toHaveLength(5); // 4, 5, 6, 7, 8
    const ids = all.map((c) => c.id);
    expect(ids).toContain(4);
    expect(ids).toContain(5);
    expect(ids).toContain(6);
    expect(ids).toContain(7);
    expect(ids).toContain(8);
  });

  it("возвращает пустой массив для листового элемента", () => {
    const store = createStore();
    expect(store.getAllChildren(3)).toEqual([]);
    expect(store.getAllChildren(7)).toEqual([]);
  });

  it("возвращает пустой массив для несуществующего id", () => {
    const store = createStore();
    expect(store.getAllChildren(999)).toEqual([]);
  });
});

// ─────────────────────────────────────────────────
//  getAllParents()
// ─────────────────────────────────────────────────

describe("getAllParents()", () => {
  it("возвращает цепочку от элемента до корня", () => {
    const store = createStore();
    // 7 → 4 → '91064cee' → 1
    const parents = store.getAllParents(7);
    expect(parents).toHaveLength(4);
    expect(parents[0].id).toBe(7);
    expect(parents[1].id).toBe(4);
    expect(parents[2].id).toBe("91064cee");
    expect(parents[3].id).toBe(1);
  });

  it("ПОРЯДОК ВАЖЕН: первый — сам элемент, последний — корень", () => {
    const store = createStore();
    const parents = store.getAllParents(4);
    expect(parents[0].id).toBe(4);
    expect(parents[parents.length - 1].parent).toBeNull();
  });

  it("для корневого элемента возвращает массив из одного элемента", () => {
    const store = createStore();
    const parents = store.getAllParents(1);
    expect(parents).toHaveLength(1);
    expect(parents[0].id).toBe(1);
  });

  it("для несуществующего id возвращает пустой массив", () => {
    const store = createStore();
    expect(store.getAllParents(999)).toEqual([]);
  });

  it("цепочка для элемента второго уровня", () => {
    const store = createStore();
    const parents = store.getAllParents("91064cee");
    expect(parents).toHaveLength(2);
    expect(parents[0].id).toBe("91064cee");
    expect(parents[1].id).toBe(1);
  });
});

// ─────────────────────────────────────────────────
//  addItem()
// ─────────────────────────────────────────────────

describe("addItem()", () => {
  it("добавляет новый элемент в хранилище", () => {
    const store = createStore();
    store.addItem({ id: 9, parent: 3, label: "Item 9" });
    expect(store.getItem(9)).toBeDefined();
    expect(store.getAll()).toHaveLength(9);
  });

  it("добавленный элемент появляется в getChildren родителя", () => {
    const store = createStore();
    store.addItem({ id: 9, parent: 3, label: "Item 9" });
    expect(store.getChildren(3).map((c) => c.id)).toContain(9);
  });

  it("добавленный элемент появляется в getAllChildren предка", () => {
    const store = createStore();
    store.addItem({ id: 9, parent: 3, label: "Item 9" });
    expect(store.getAllChildren(1).map((c) => c.id)).toContain(9);
  });

  it("выбрасывает ошибку при дублировании id", () => {
    const store = createStore();
    expect(() =>
      store.addItem({ id: 1, parent: null, label: "Дубль" }),
    ).toThrow();
  });

  it("добавляет корневой элемент (parent: null)", () => {
    const store = createStore();
    store.addItem({ id: 99, parent: null, label: "Новый корень" });
    expect(store.getRoots().map((r) => r.id)).toContain(99);
  });
});

// ─────────────────────────────────────────────────
//  removeItem()
// ─────────────────────────────────────────────────

describe("removeItem()", () => {
  it("удаляет элемент из хранилища", () => {
    const store = createStore();
    store.removeItem(3);
    expect(store.getItem(3)).toBeUndefined();
    expect(store.getAll()).toHaveLength(7);
  });

  it("удаляет элемент и всех его потомков", () => {
    const store = createStore();
    // Удаляем '91064cee' — должны удалиться 4, 5, 6, 7, 8 тоже
    store.removeItem("91064cee");
    expect(store.getAll()).toHaveLength(2); // остаются только 1 и 3
    expect(store.getItem(4)).toBeUndefined();
    expect(store.getItem(7)).toBeUndefined();
  });

  it("после удаления элемент исчезает из getChildren родителя", () => {
    const store = createStore();
    store.removeItem(3);
    expect(store.getChildren(1).map((c) => c.id)).not.toContain(3);
  });

  it("не выбрасывает ошибку при удалении несуществующего id", () => {
    const store = createStore();
    expect(() => store.removeItem(999)).not.toThrow();
  });

  it("удаление корневого элемента удаляет всё дерево", () => {
    const store = createStore();
    store.removeItem(1);
    expect(store.getAll()).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────
//  updateItem()
// ─────────────────────────────────────────────────

describe("updateItem()", () => {
  it("обновляет поля элемента", () => {
    const store = createStore();
    store.updateItem({ id: 3, parent: 1, label: "Обновлённый Item 3" });
    expect(store.getItem(3)?.label).toBe("Обновлённый Item 3");
  });

  it("обновляет элемент в getAll()", () => {
    const store = createStore();
    store.updateItem({ id: 3, parent: 1, label: "Новый лейбл" });
    const inAll = store.getAll().find((i) => i.id === 3);
    expect(inAll?.label).toBe("Новый лейбл");
  });

  it("перемещает элемент при смене parent", () => {
    const store = createStore();
    // Перемещаем 3 из-под 1 под '91064cee'
    store.updateItem({ id: 3, parent: "91064cee", label: "Item 3" });
    expect(store.getChildren(1).map((c) => c.id)).not.toContain(3);
    expect(store.getChildren("91064cee").map((c) => c.id)).toContain(3);
  });

  it("выбрасывает ошибку при обновлении несуществующего элемента", () => {
    const store = createStore();
    expect(() =>
      store.updateItem({ id: 999, parent: null, label: "Ghost" }),
    ).toThrow();
  });
});

// ─────────────────────────────────────────────────
//  hasChildren() / getRoots()
// ─────────────────────────────────────────────────

describe("hasChildren()", () => {
  it("возвращает true для элемента с детьми", () => {
    const store = createStore();
    expect(store.hasChildren(1)).toBe(true);
    expect(store.hasChildren("91064cee")).toBe(true);
  });

  it("возвращает false для листового элемента", () => {
    const store = createStore();
    expect(store.hasChildren(3)).toBe(false);
    expect(store.hasChildren(7)).toBe(false);
  });
});

describe("getRoots()", () => {
  it("возвращает корневые элементы", () => {
    const store = createStore();
    expect(store.getRoots().map((r) => r.id)).toContain(1);
  });

  it("корневой элемент имеет parent === null", () => {
    const store = createStore();
    store.getRoots().forEach((r) => expect(r.parent).toBeNull());
  });
});

// ─────────────────────────────────────────────────
//  Производительность
// ─────────────────────────────────────────────────

describe("Производительность на большом массиве", () => {
  const N = 50_000;

  function buildLargeDataset(): TestItem[] {
    const data: TestItem[] = [{ id: 0, parent: null, label: "root" }];
    for (let i = 1; i < N; i++) {
      data.push({
        id: i,
        parent: Math.floor(Math.random() * i), // случайный предок среди уже созданных
        label: `Item ${i}`,
      });
    }
    return data;
  }

  it(`конструктор строит индекс из ${N} элементов быстрее 200 мс`, () => {
    const data = buildLargeDataset();
    const start = performance.now();
    new TreeStore(data);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(200);
  });

  it("getItem() работает за < 1 мс", () => {
    const data = buildLargeDataset();
    const store = new TreeStore(data);
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) store.getItem(i);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(10); // 10_000 вызовов < 10 мс
  });

  it("getAllChildren() от корня выполняется < 100 мс", () => {
    const data = buildLargeDataset();
    const store = new TreeStore(data);
    const start = performance.now();
    store.getAllChildren(0);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });
});
