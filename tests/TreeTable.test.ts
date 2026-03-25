import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import type { TreeItem } from "@/types/tree.types";
import { TreeStore } from "@/store/TreeStore";

vi.mock("ag-grid-vue3", () => ({
  AgGridVue: defineComponent({
    name: "AgGridVue",
    props: ["rowData", "columnDefs", "treeData", "getDataPath"],
    emits: ["grid-ready", "row-group-opened"],
    setup(props, { emit }) {
      const mockApi = {
        sizeColumnsToFit: vi.fn(),
        expandAll: vi.fn(),
        collapseAll: vi.fn(),
        refreshCells: vi.fn(),
      };
      emit("grid-ready", { api: mockApi });
      return () =>
        h("div", { class: "ag-grid-mock", "data-testid": "ag-grid" }, [
          h(
            "div",
            { "data-testid": "row-count" },
            String(props.rowData?.length ?? 0),
          ),
        ]);
    },
  }),
}));

vi.mock("ag-grid-community", () => ({
  ModuleRegistry: { registerModules: vi.fn() },
}));

vi.mock("ag-grid-enterprise", () => ({
  RowGroupingModule: {},
  ServerSideRowModelModule: {},
}));

let TreeTable: typeof import("@/components/TreeTable.vue").default;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import("@/components/TreeTable.vue");
  TreeTable = mod.default;
});

interface TestItem extends TreeItem {
  label: string;
}

const ITEMS: TestItem[] = [
  { id: 1, parent: null, label: "Айтем 1" },
  { id: "91064cee", parent: 1, label: "Айтем 2" },
  { id: 3, parent: 1, label: "Айтем 3" },
  { id: 4, parent: "91064cee", label: "Айтем 4" },
  { id: 5, parent: "91064cee", label: "Айтем 5" },
  { id: 6, parent: "91064cee", label: "Айтем 6" },
  { id: 7, parent: 4, label: "Айтем 7" },
  { id: 8, parent: 4, label: "Айтем 8" },
];

function createWrapper(): VueWrapper {
  const store = new TreeStore<TestItem>(ITEMS.map((i) => ({ ...i })));
  return mount(TreeTable, { props: { store } });
}

describe("TreeTable.vue", () => {
  describe("Рендер", () => {
    it("монтируется без ошибок", () => {
      expect(() => createWrapper()).not.toThrow();
    });

    it("отображает панель заголовка", () => {
      expect(createWrapper().find(".panel-header").exists()).toBe(true);
    });

    it("ag-grid рендерится", () => {
      expect(createWrapper().find('[data-testid="ag-grid"]').exists()).toBe(
        true,
      );
    });

    it("передаёт все 8 строк в ag-grid", () => {
      expect(createWrapper().find('[data-testid="row-count"]').text()).toBe(
        "8",
      );
    });
  });

  describe("Тоггл режим", () => {
    it('по умолчанию отображает режим "просмотр"', () => {
      expect(createWrapper().find(".mode-link").text()).toBe("просмотр");
    });

    it('при клике переключается в "редактирование"', async () => {
      const wrapper = createWrapper();
      await wrapper.find(".mode-link").trigger("click");
      expect(wrapper.find(".mode-link").text()).toBe("редактирование");
    });

    it('повторный клик возвращает в "просмотр"', async () => {
      const wrapper = createWrapper();
      await wrapper.find(".mode-link").trigger("click");
      await wrapper.find(".mode-link").trigger("click");
      expect(wrapper.find(".mode-link").text()).toBe("просмотр");
    });

    it("нет лишних кнопок — только .mode-link", () => {
      const wrapper = createWrapper();
      expect(wrapper.findAll(".mode-link")).toHaveLength(1);
      expect(wrapper.findAll(".mode-btn")).toHaveLength(0);
    });
  });
});

describe("LabelCellRenderer.vue", () => {
  let LabelCellRenderer: typeof import("@/components/LabelCellRenderer.vue").default;

  beforeEach(async () => {
    const mod = await import("@/components/LabelCellRenderer.vue");
    LabelCellRenderer = mod.default;
  });

  function makeParams(
    overrides: Partial<{
      getMode: () => "view" | "edit";
      value: string;
      id: number;
    }> = {},
  ) {
    return {
      value: overrides.value ?? "Тест",
      data: {
        id: overrides.id ?? 1,
        label: overrides.value ?? "Тест",
        isGroup: false,
        path: ["1"],
      },
      getMode: overrides.getMode ?? (() => "view" as const),
      onUpdate: vi.fn(),
    };
  }

  it("view mode — рендерит span, не input", () => {
    const w = mount(LabelCellRenderer, { props: { params: makeParams() } });
    expect(w.find(".label-text").exists()).toBe(true);
    expect(w.find(".label-input").exists()).toBe(false);
  });

  it("edit mode — рендерит input, не span", () => {
    const w = mount(LabelCellRenderer, {
      props: { params: makeParams({ getMode: () => "edit" }) },
    });
    expect(w.find(".label-input").exists()).toBe(true);
    expect(w.find(".label-text").exists()).toBe(false);
  });

  it('input имеет maxlength="255"', () => {
    const w = mount(LabelCellRenderer, {
      props: { params: makeParams({ getMode: () => "edit" }) },
    });
    expect(w.find(".label-input").attributes("maxlength")).toBe("255");
  });

  it("input отображает текущее значение", () => {
    const w = mount(LabelCellRenderer, {
      props: {
        params: makeParams({ getMode: () => "edit", value: "Мой айтем" }),
      },
    });
    expect(w.find<HTMLInputElement>(".label-input").element.value).toBe(
      "Мой айтем",
    );
  });

  it("onUpdate НЕ вызывается при вводе (только при blur)", async () => {
    const params = makeParams({ getMode: () => "edit" });
    const w = mount(LabelCellRenderer, { props: { params } });
    await w.find(".label-input").setValue("Новое");
    expect(params.onUpdate).not.toHaveBeenCalled();
  });

  it("onUpdate вызывается при blur с актуальным значением", async () => {
    const params = {
      ...makeParams({ getMode: () => "edit", id: 42 }),
      onUpdate: vi.fn(),
    };
    const w = mount(LabelCellRenderer, { props: { params } });
    await w.find(".label-input").setValue("Сохранить");
    await w.find(".label-input").trigger("blur");
    expect(params.onUpdate).toHaveBeenCalledWith(42, "Сохранить");
  });

  it("view mode — стиль группы жирный", () => {
    const params = {
      value: "Группа",
      data: { id: 1, label: "Группа", isGroup: true, path: ["1"] },
      getMode: () => "view" as const,
      onUpdate: vi.fn(),
    };
    const w = mount(LabelCellRenderer, { props: { params } });
    expect(w.find(".label-text").attributes("style")).toContain(
      "font-weight: 700",
    );
  });
});
