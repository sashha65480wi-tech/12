# Тест-кейсы пары 3

## A. Все четыре UTM-метки
`/guide.html?utm_source=instagram&utm_medium=social&utm_campaign=backend_guide&utm_content=reel01`

Ожидание: после нажатия на «Перейти к заявке» все четыре параметра присутствуют в URL `contacts.html`.

## B. Кампания отсутствует
`/guide.html?utm_source=instagram&utm_medium=social&utm_content=reel01`

Ожидание: `utm_campaign` не добавляется при переходе; в форме второй пары для отсутствующей кампании ожидается значение `not_set`.

## C. Без UTM-меток
`/guide.html`

Ожидание: кнопка остаётся рабочей, но UTM-параметры не добавляются.

## D. Аналитика
При клике ожидается событие `cta_click` с `button_name=guide_to_form` и `page_section=backend_guide`. Фактическое поступление проверяется в GA4 DebugView/Realtime.
