<script setup lang="ts">
import { ref, computed, shallowRef, watch } from "vue";
import { AgGridVue } from "ag-grid-vue3";
import {
  ModuleRegistry,
  type ColDef,
  type GridReadyEvent,
  type GridApi,
  type GetDataPath,
  type IRowNode,
  type RowGroupOpenedEvent,
} from "ag-grid-community";
import {
  RowGroupingModule,
  ServerSideRowModelModule,
} from "ag-grid-enterprise";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

import type { TreeItem, ItemId } from "@/types/tree.types";
import type { TreeStore } from "@/store/TreeStore";
import LabelCellRenderer from "./LabelCellRenderer.vue";

ModuleRegistry.registerModules([RowGroupingModule, ServerSideRowModelModule]);

interface Props {
  store: Pick<
    TreeStore<TreeItem & { label: string }>,
    "getAll" | "getItem" | "getAllParents" | "hasChildren" | "updateItem"
  >;
}

const props = defineProps<Props>();

const gridApi = shallowRef<GridApi | null>(null);

function onGridReady(params: GridReadyEvent): void {
  gridApi.value = params.api;
  params.api.sizeColumnsToFit();
  params.api.expandAll();
}

function onRowGroupOpened(_event: RowGroupOpenedEvent): void {
  gridApi.value?.refreshCells({ force: true, columns: ["rowNum"] });
}

const mode = ref<"view" | "edit">("view");

const modeLabel = computed(() =>
  mode.value === "view" ? "просмотр" : "редактирование",
);

function toggleMode(): void {
  mode.value = mode.value === "view" ? "edit" : "view";
}

watch(mode, () => {
  gridApi.value?.refreshCells({ force: true, columns: ["label"] });
});

function handleLabelUpdate(id: ItemId, newLabel: string): void {
  const item = props.store.getItem(id);
  if (!item) return;
  props.store.updateItem({ ...item, label: newLabel });
}

interface RowData {
  id: ItemId;
  label: string;
  path: string[];
  isGroup: boolean;
}

const rowData = computed<RowData[]>(() => {
  return props.store.getAll().map((item) => {
    const parents = props.store.getAllParents(item.id);
    const path = parents.reverse().map((p) => String(p.id));
    return {
      id: item.id,
      label: item.label as string,
      path,
      isGroup: props.store.hasChildren(item.id),
    };
  });
});

const columnDefs = ref<ColDef<RowData>[]>([
  {
    colId: "rowNum",
    headerName: "№ п\\п",
    width: 90,
    valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
    cellStyle: {
      textAlign: "center",
      fontWeight: "600",
      color: "#374151",
    },
    sortable: false,
    filter: false,
    resizable: false,
  },
  {
    headerName: "Категория",
    field: "isGroup",
    width: 220,
    cellRenderer: "agGroupCellRenderer",
    cellRendererParams: {
      suppressCount: true,
      innerRenderer: (params: { data: RowData }) => {
        const isGroup = params.data?.isGroup;
        const label = isGroup ? "Группа" : "Элемент";
        const cls = isGroup ? "category-group" : "category-element";
        return `<span class="category-badge ${cls}">${label}</span>`;
      },
    },
    sortable: false,
    filter: false,
  },
  {
    headerName: "Наименование",
    field: "label",
    flex: 1,
    cellRenderer: LabelCellRenderer,
    cellRendererParams: {
      getMode: () => mode.value,
      onUpdate: handleLabelUpdate,
    },
    cellStyle: undefined,
    sortable: true,
    filter: true,
    editable: false,
  },
]);

const getDataPath: GetDataPath<RowData> = (data) => data.path;

function isGroupOpenByDefault(_params: {
  rowNode: IRowNode<RowData>;
}): boolean {
  return true;
}
</script>

<template>
  <div class="tree-table-wrapper">
    <div class="panel-header">
      <span class="mode-toggle">
        Режим:&nbsp;<button class="mode-link" @click="toggleMode">
          {{ modeLabel }}
        </button>
      </span>
    </div>

    <div class="ag-theme-alpine ag-grid-container">
      <AgGridVue
        class="ag-grid"
        :rowData="rowData"
        :columnDefs="columnDefs"
        :treeData="true"
        :getDataPath="getDataPath"
        :isGroupOpenByDefault="isGroupOpenByDefault"
        groupDisplayType="groupRows"
        :groupDefaultExpanded="-1"
        :animateRows="true"
        :domLayout="'autoHeight'"
        :suppressMovableColumns="true"
        :headerHeight="48"
        :rowHeight="52"
        @grid-ready="onGridReady"
        @row-group-opened="onRowGroupOpened"
      />
    </div>
  </div>
</template>

<style>
.ag-theme-alpine {
  --ag-font-family: "Segoe UI", system-ui, sans-serif;
  --ag-font-size: 14px;
  --ag-header-background-color: #f8fafc;
  --ag-header-foreground-color: #6b7280;
  --ag-header-column-separator-color: #e5e7eb;
  --ag-border-color: #e5e7eb;
  --ag-row-border-color: #f1f3f5;
  --ag-odd-row-background-color: #ffffff;
  --ag-row-hover-color: #f0f7ff;
  --ag-selected-row-background-color: #e8f0fe;
  --ag-range-selection-border-color: #1a73e8;
  --ag-cell-horizontal-padding: 20px;
}

.ag-theme-alpine .ag-header-cell-label {
  font-weight: 600;
  text-transform: uppercase;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: #9ca3af;
}

.ag-theme-alpine .ag-row {
  border-bottom: 1px solid var(--ag-row-border-color) !important;
  transition: background 0.15s;
}

.ag-theme-alpine .ag-group-expanded .ag-icon,
.ag-theme-alpine .ag-group-contracted .ag-icon {
  color: #1a73e8;
}

.category-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 20px;
}

.category-group {
  color: #1a2744;
  font-weight: 700;
}

.category-element {
  color: #6b7280;
  font-weight: 400;
}
</style>

<style scoped>
.tree-table-wrapper {
  background: var(--color-surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.panel-header {
  padding: 10px 20px;
  background: #f8fafc;
  border-bottom: 1px solid var(--color-border);
}

.mode-toggle {
  font-size: 13px;
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
}

.mode-link {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-size: 13px;
  color: #1a73e8;
  text-decoration: none;
  transition: color 0.15s;
  font-family: inherit;
}

.mode-link:hover {
  color: #1558b0;
  text-decoration: underline;
}

.ag-grid-container {
  width: 100%;
}

.ag-grid {
  width: 100%;
}
</style>
