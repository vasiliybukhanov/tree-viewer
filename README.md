# Tree Viewer

## Технологический стек

| Область   | Технология                     |
| --------- | ------------------------------ |
| Фреймворк | Vue 3 + Composition API        |
| Язык      | TypeScript (strict mode)       |
| Сборщик   | Vite                           |
| Таблица   | AG Grid Enterprise (tree data) |
| Тесты     | Vitest + @vue/test-utils       |
| Покрытие  | @vitest/coverage-v8            |

---

## Быстрый старт

```bash
# Установить зависимости
npm install

# Запустить dev-сервер
npm run dev

# Сборка для production
npm run build

# Запустить тесты
npm test

# Тесты с отчётом о покрытии
npm run test:coverage

# Проверка типов
npm run typecheck
```

---

## Архитектура TreeStore

### Стратегия производительности

Класс `TreeStore<T>` строит **три Map-индекса за один проход** в конструкторе:

```
itemMap:     Map<ItemId, T>       — O(1) для getItem()
childrenMap: Map<ItemId|null, T[]> — O(1) для getChildren()
```

Все методы чтения работают за **O(1)** или **O(k)**, где `k` — число возвращаемых элементов. Методы мутации обновляют индексы точечно, не перестраивая их полностью.

### Сложность методов

| Метод                | Сложность                           |
| -------------------- | ----------------------------------- |
| `getAll()`           | O(1)                                |
| `getItem(id)`        | O(1)                                |
| `getChildren(id)`    | O(1)                                |
| `getAllChildren(id)` | O(k) — BFS                          |
| `getAllParents(id)`  | O(depth)                            |
| `addItem(item)`      | O(1)                                |
| `removeItem(id)`     | O(k) — удаляемые потомки            |
| `updateItem(item)`   | O(1) — O(siblings) при смене parent |

### Структура проекта

```
tree-viewer/
├── src/
│   ├── types/
│   │   └── tree.types.ts          # Интерфейсы TreeItem, ItemId
│   ├── store/
│   │   └── TreeStore.ts           # Класс TreeStore<T> на TypeScript
│   ├── components/
│   │   └── TreeTable.vue          # Vue-компонент с AG Grid
│   ├── App.vue                    # Корневой компонент
│   └── main.ts                    # Точка входа
├── tests/
│   ├── TreeStore.test.ts          # Unit-тесты класса (40+ кейсов)
│   └── TreeTable.test.ts          # Тесты Vue-компонента
├── package.json
├── vite.config.ts
├── vitest.config.ts
└── tsconfig*.json
```

---

## Тестирование

Тесты покрывают:

- **Все 7 методов** TreeStore на тестовых данных из задания
- **Edge cases**: несуществующий id, корневой элемент, листовой элемент, дубликаты
- **Порядок** в `getAllParents` (явно проверяется)
- **Рекурсивное удаление** в `removeItem`
- **Производительность**: конструктор на 50 000 элементов < 200 мс
- **Vue-компонент**: рендер, переключение режима, передача данных в grid
