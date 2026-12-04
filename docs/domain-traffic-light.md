# Домен: светофор и пороги

## Определение цвета

По текущему `superPrize` и порогам `minThreshold` / `desiredThreshold`:

| Цвет       | Условие                                        |
| ---------- | ---------------------------------------------- |
| **red**    | `superPrize < minThreshold`                    |
| **yellow** | `minThreshold ≤ superPrize < desiredThreshold` |
| **green**  | `superPrize ≥ desiredThreshold`                |

Реализация: `resolveTrafficLight` в `@loto/shared`.  
Если суперприза нет — `trafficLight: null` в ответе API.

## Чьи пороги используются

| Контекст                            | Пороги                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| Гость, `GET /api/lotteries` без JWT | `min` / `desired` из `lottery_configs` (каталог)                                   |
| Пользователь с JWT, тот же endpoint | Из `user_lottery_settings` для этой лотереи (fallback на каталог, если строки нет) |
| Public socket green                 | Глобальные пороги каталога; состояние в `lottery_traffic_states`                   |
| User socket yellow/green            | Персональные пороги + флаги `notifyYellow` / `notifyGreen`                         |

## Пол (`absoluteMinPrize`)

Жёсткий нижний предел для **пользовательского** `minThreshold`: нельзя выставить min ниже пола лотереи.

Проверка: `validateUserLotteryThresholds` в shared (также min < desired).  
Админский каталог при `isReady` проходит ту же валидацию для полей конфига.

## Отображение на web

- Цвет строки таблицы / мобильного списка — по `trafficLight` из API.
- Гости и авторизованные могут видеть разные цвета одной и той же лотереи (разные пороги).

## Уведомления (сокет)

- **Не** шлём red по сокету (бэклог).
- Первый снимок после старта сервиса / появления лотереи — **baseline**: цвет запоминается, тост не показываем.
- Переходы отслеживаются относительно предыдущего сохранённого цвета.

Подробности payload и комнат: [socket.md](./socket.md).

## Таймер до тиража

В БД (`game_states`):

- `drawAt` — момент тиража (из Stoloto `draw.date`, если есть);
- и/или снимок `remainingSeconds` + `remainingSyncedAt` из time-to-draw.

В REST (`/api/lotteries`, `/api/games`) отдаётся **живой** остаток (`computeLiveRemainingSeconds`):

1. Если есть `drawAt` — `max(0, floor((drawAt - now) / 1000))`;
2. Иначе если есть снимок — `max(0, remainingSeconds - elapsedSinceSync)`;
3. Иначе `null`.

На web таймер тикает локально от момента ответа (`syncedAt` в store), пока не придёт новый рефетч.
