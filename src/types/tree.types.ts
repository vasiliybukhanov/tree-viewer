/**
 * Тип идентификатора — может быть числом или строкой.
 */
export type ItemId = number | string

/**
 * Базовый интерфейс элемента дерева.
 * Поля id и parent обязательны; остальные поля произвольны.
 */
export interface TreeItem {
  id: ItemId
  parent: ItemId | null
  [key: string]: unknown
}

/**
 * Внутренняя карта дочерних элементов.
 * Ключ — id родителя (или символ ROOT для корневых).
 */
export type ChildrenMap<T extends TreeItem> = Map<ItemId | null, T[]>

/**
 * Карта всех элементов по id.
 */
export type ItemMap<T extends TreeItem> = Map<ItemId, T>
