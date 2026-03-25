<script setup lang="ts">
import { reactive } from "vue";
import TreeTable from "@/components/TreeTable.vue";
import { TreeStore } from "@/store/TreeStore";
import type { TreeItem } from "@/types/tree.types";

interface AppItem extends TreeItem {
  label: string;
}

const initialItems: AppItem[] = [
  { id: 1, parent: null, label: "Item 1" },
  { id: "91064cee", parent: 1, label: "Item 2" },
  { id: 3, parent: 1, label: "Item 3" },
  { id: 4, parent: "91064cee", label: "Item 4" },
  { id: 5, parent: "91064cee", label: "Item 5" },
  { id: 6, parent: "91064cee", label: "Item 6" },
  { id: 7, parent: 4, label: "Item 7" },
  { id: 8, parent: 4, label: "Item 8" },
];

const store = reactive(new TreeStore<AppItem>(initialItems));
</script>

<template>
  <div class="app-root">
    <header class="app-header">
      <div class="app-header__logo">
        <span class="app-header__title">Tree Viewer</span>
      </div>
    </header>

    <main class="app-main">
      <TreeTable :store="store" />
    </main>
  </div>
</template>

<style>
/* ── Сброс и базовые стили ── */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  --color-bg: #f5f6f8;
  --color-surface: #ffffff;
  --color-brand: #1a73e8;
  --color-brand-light: #e8f0fe;
  --color-text: #1f2937;
  --color-text-muted: #6b7280;
  --color-border: #e5e7eb;
  --color-header-bg: #1a2744;
  --radius: 8px;
  --shadow: 0 1px 4px rgba(0, 0, 0, 0.08), 0 4px 16px rgba(0, 0, 0, 0.06);
  font-family:
    "Segoe UI",
    system-ui,
    -apple-system,
    sans-serif;
}

body {
  background: var(--color-bg);
  color: var(--color-text);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>

<style scoped>
.app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: var(--color-header-bg);
  padding: 14px 32px;
  display: flex;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.app-header__logo {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.app-header__title {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.5px;
}

.app-main {
  flex: 1;
  padding: 28px 32px;
}
</style>
