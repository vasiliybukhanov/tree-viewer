<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { ICellRendererParams } from 'ag-grid-community'
import type { ItemId } from '@/types/tree.types'

type BaseRendererParams = Pick<ICellRendererParams, 'value' | 'data'>

interface ExtendedParams extends BaseRendererParams {
  getMode: () => 'view' | 'edit'
  onUpdate: (id: ItemId, newLabel: string) => void
}

interface Props {
  params: ExtendedParams
}

const props = defineProps<Props>()

const localValue = ref<string>(String(props.params.value ?? ''))

watch(
  () => props.params.value,
  (newVal) => {
    localValue.value = String(newVal ?? '')
  },
)

const isEditMode = computed(() => props.params.getMode() === 'edit')

const textStyle = computed(() => ({
  fontWeight: props.params.data?.isGroup ? '700' : '400',
  color: props.params.data?.isGroup ? '#1a2744' : '#374151',
}))

function commit(): void {
  const id = props.params.data?.id as ItemId
  props.params.onUpdate(id, localValue.value)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') {
    (event.target as HTMLInputElement).blur()
  }
}
</script>

<template>
  <input
    v-if="isEditMode"
    v-model="localValue"
    class="label-input"
    maxlength="255"
    type="text"
    @blur="commit"
    @keydown="handleKeydown"
  />
  <span
    v-else
    class="label-text"
    :style="textStyle"
  >{{ localValue }}</span>
</template>

<style scoped>
.label-text {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.label-input {
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  font-family: inherit;
  color: #1f2937;
  background: #ffffff;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.label-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.15);
}
</style>
