import type { TreeItem, ItemId, ItemMap, ChildrenMap } from '@/types/tree.types'

/**
 * TreeStore — высокопроизводительное хранилище дерева элементов.
 *
 * Вся стратегия производительности строится на трёх Map-индексах,
 * которые строятся за ОДИН проход в конструкторе (O(n)).
 * После этого все методы чтения работают за O(1) или O(k),
 * где k — количество возвращаемых элементов.
 *
 * @template T — тип элемента, расширяющий базовый TreeItem
 */
export class TreeStore<T extends TreeItem> {
  /** Исходный массив — возвращается getAll() без копирования */
  private readonly items: T[]

  /** itemMap[id] → элемент. Обеспечивает O(1) для getItem() */
  private readonly itemMap: ItemMap<T>

  /**
   * childrenMap[parentId] → массив прямых детей.
   * null-ключ используется для корневых элементов (parent === null).
   * Обеспечивает O(1) для getChildren().
   */
  private readonly childrenMap: ChildrenMap<T>

  constructor(items: T[]) {
    // Копируем массив чтобы мутации хранилища не затрагивали
    // оригинальный массив снаружи, но getAll() отдаёт именно эту копию
    this.items = [...items]
    this.itemMap = new Map()
    this.childrenMap = new Map()

    // Единственный проход по массиву — строим оба индекса одновременно
    for (const item of this.items) {
      this.itemMap.set(item.id, item)

      const parentKey = item.parent ?? null
      if (!this.childrenMap.has(parentKey)) {
        this.childrenMap.set(parentKey, [])
      }
      // Утверждение типа безопасно: мы только что создали массив выше
      ;(this.childrenMap.get(parentKey) as T[]).push(item)
    }
  }

  // ─────────────────────────────────────────
  //  Методы чтения
  // ─────────────────────────────────────────

  /**
   * Возвращает исходный массив элементов без копирования.
   * O(1)
   */
  getAll(): T[] {
    return this.items
  }

  /**
   * Возвращает элемент по id или undefined, если не найден.
   * O(1)
   */
  getItem(id: ItemId): T | undefined {
    return this.itemMap.get(id)
  }

  /**
   * Возвращает массив ПРЯМЫХ дочерних элементов.
   * Если детей нет — пустой массив.
   * O(1)
   */
  getChildren(id: ItemId): T[] {
    return this.childrenMap.get(id) ?? []
  }

  /**
   * Возвращает ВСЕ дочерние элементы рекурсивно (BFS),
   * включая детей детей до самого глубокого уровня.
   * O(k), где k — общее число потомков
   */
  getAllChildren(id: ItemId): T[] {
    const result: T[] = []
    // BFS через указатель — O(k) без пересборки массива (в отличие от shift())
    const queue: ItemId[] = [id]
    let head = 0

    while (head < queue.length) {
      const currentId = queue[head++]
      const children = this.childrenMap.get(currentId)
      if (children) {
        for (const child of children) {
          result.push(child)
          queue.push(child.id)
        }
      }
    }

    return result
  }

  /**
   * Возвращает цепочку предков от самого элемента до корня включительно.
   * Порядок: [сам элемент, родитель, дед, ..., корень]
   * O(depth)
   */
  getAllParents(id: ItemId): T[] {
    const result: T[] = []
    let current = this.itemMap.get(id)

    while (current !== undefined) {
      result.push(current)
      const parentId = current.parent
      current = parentId !== null ? this.itemMap.get(parentId) : undefined
    }

    return result
  }

  // ─────────────────────────────────────────
  //  Методы мутации
  // ─────────────────────────────────────────

  /**
   * Добавляет новый элемент в хранилище.
   * Обновляет оба индекса и исходный массив.
   * O(1)
   */
  addItem(item: T): void {
    if (this.itemMap.has(item.id)) {
      throw new Error(`TreeStore: элемент с id="${item.id}" уже существует`)
    }

    this.items.push(item)
    this.itemMap.set(item.id, item)

    const parentKey = item.parent ?? null
    if (!this.childrenMap.has(parentKey)) {
      this.childrenMap.set(parentKey, [])
    }
    ;(this.childrenMap.get(parentKey) as T[]).push(item)
  }

  /**
   * Удаляет элемент и всех его потомков из хранилища.
   * O(k), где k — число удаляемых элементов
   */
  removeItem(id: ItemId): void {
    const item = this.itemMap.get(id)
    if (!item) return

    // Собираем все id для удаления (BFS через указатель) — включая сам элемент
    const toDeleteIds = new Set<ItemId>()
    const queue: ItemId[] = [id]
    let head = 0

    while (head < queue.length) {
      const currentId = queue[head++]
      toDeleteIds.add(currentId)
      const children = this.childrenMap.get(currentId)
      if (children) {
        for (const child of children) {
          queue.push(child.id)
        }
      }
    }

    // Удаляем из itemMap и childrenMap (сам элемент как родитель)
    for (const deleteId of toDeleteIds) {
      this.itemMap.delete(deleteId)
      this.childrenMap.delete(deleteId)
    }

    // Убираем из списка детей родителя
    const parentKey = item.parent ?? null
    const siblings = this.childrenMap.get(parentKey)
    if (siblings) {
      const filtered = siblings.filter((s) => !toDeleteIds.has(s.id))
      if (filtered.length > 0) {
        this.childrenMap.set(parentKey, filtered)
      } else {
        this.childrenMap.delete(parentKey)
      }
    }

    // Фильтруем исходный массив (неизбежный O(n), но только при мутации)
    const newItems = this.items.filter((i) => !toDeleteIds.has(i.id))
    this.items.length = 0
    this.items.push(...newItems)
  }

  /**
   * Обновляет существующий элемент в хранилище.
   * Если сменился parent — перестраивает связи в childrenMap.
   * O(1) при том же parent, O(siblings) при смене родителя
   */
  updateItem(updatedItem: T): void {
    const existing = this.itemMap.get(updatedItem.id)
    if (!existing) {
      throw new Error(`TreeStore: элемент с id="${updatedItem.id}" не найден`)
    }

    const oldParentKey = existing.parent ?? null
    const newParentKey = updatedItem.parent ?? null
    const parentChanged = oldParentKey !== newParentKey

    if (parentChanged) {
      // Убираем из старого родителя
      const oldSiblings = this.childrenMap.get(oldParentKey)
      if (oldSiblings) {
        const filtered = oldSiblings.filter((s) => s.id !== updatedItem.id)
        if (filtered.length > 0) {
          this.childrenMap.set(oldParentKey, filtered)
        } else {
          this.childrenMap.delete(oldParentKey)
        }
      }

      // Добавляем к новому родителю
      if (!this.childrenMap.has(newParentKey)) {
        this.childrenMap.set(newParentKey, [])
      }
      ;(this.childrenMap.get(newParentKey) as T[]).push(updatedItem)
    }

    // Обновляем ссылку в itemMap
    this.itemMap.set(updatedItem.id, updatedItem)

    // Обновляем элемент в исходном массиве на месте
    const idx = this.items.findIndex((i) => i.id === updatedItem.id)
    if (idx !== -1) {
      this.items[idx] = updatedItem
    }

    // Если родитель изменился — обновляем ссылку в childrenMap нового родителя
    if (parentChanged) {
      const newSiblings = this.childrenMap.get(newParentKey)
      if (newSiblings) {
        const sibIdx = newSiblings.findIndex((s) => s.id === updatedItem.id)
        if (sibIdx !== -1) {
          newSiblings[sibIdx] = updatedItem
        }
      }
    } else {
      // Обновляем ссылку в массиве детей того же родителя
      const siblings = this.childrenMap.get(oldParentKey)
      if (siblings) {
        const sibIdx = siblings.findIndex((s) => s.id === updatedItem.id)
        if (sibIdx !== -1) {
          siblings[sibIdx] = updatedItem
        }
      }
    }
  }

  // ─────────────────────────────────────────
  //  Вспомогательные методы (для Vue-компонента)
  // ─────────────────────────────────────────

  /**
   * Проверяет, есть ли у элемента дочерние элементы.
   * O(1)
   */
  hasChildren(id: ItemId): boolean {
    const children = this.childrenMap.get(id)
    return children !== undefined && children.length > 0
  }

  /**
   * Возвращает корневые элементы (у которых parent === null).
   * O(1)
   */
  getRoots(): T[] {
    return this.childrenMap.get(null) ?? []
  }
}
