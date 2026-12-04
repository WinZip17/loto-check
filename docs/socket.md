# Socket.io

Транспорт на том же хосте/порте, что HTTP API (Nest gateway).  
Константы имён: `@loto/shared` → `SocketEvents`, `SocketRooms`, `LotterySignalPayload`.

## Комнаты

| Комната         | Кто                                  | Зачем                         |
| --------------- | ------------------------------------ | ----------------------------- |
| `public`        | Все подключенные клиенты             | `games:updated`; public green |
| `user:{userId}` | Клиенты с валидным JWT при handshake | Персональные `lottery:signal` |

Авторизованный сокет обычно состоит в **обеих** комнатах.

## События

### `games:updated`

- Направление: сервер → клиент.
- Payload: **нет** (пустое уведомление).
- Когда: после успешного цикла ingestion (данные записаны).
- Действие клиента: рефетч `GET /api/lotteries` (и при необходимости games).

### `lottery:signal`

Payload (`LotterySignalPayload`):

| Поле                               | Описание                                              |
| ---------------------------------- | ----------------------------------------------------- |
| `kind`                             | `green` \| `yellow` \| `red` (red на MVP не эмитится) |
| `code`                             | code лотереи (= stolotoName)                          |
| `name`                             | Отображаемое имя                                      |
| `stolotoName`                      | Имя Stoloto                                           |
| `superPrize`                       | Число                                                 |
| `minThreshold`, `desiredThreshold` | Пороги, по которым посчитан сигнал                    |
| `trafficLight`                     | Текущий цвет                                          |
| `source`                           | `"public"` \| `"user"`                                |

#### Public green

- Комната: `public`
- `source: "public"`
- Переход в green по **глобальным** порогам каталога
- Для гостей — основной источник тостов
- **Авторизованный web-клиент игнорирует** такие события, чтобы не дублировать персональные

#### User yellow / green

- Комната: `user:{id}`
- `source: "user"`
- Учитываются персональные пороги и `notifyYellow` / `notifyGreen`
- Если галочка выключена — сигнал этого kind пользователю не шлётся
- Параллельно (если у пользователя `pushEnabled` и есть FCM token): тот же personal yellow/green уходит в системный push (Android) — см. [mobile.md](./mobile.md)

## Правила продукта

1. Socket.io **не** для списков и CRUD.
2. Красный по сокету — вне MVP.
3. Первый снимок цвета — baseline без уведомления.
4. Клиенты web и mobile используют одни и те же имена событий из shared.
