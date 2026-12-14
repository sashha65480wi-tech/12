# Зимняя академия · 3 курс · День 01 · Пара 04

**Результат проверки**  
Подтверждено в Realtime

**Репозиторий сайта на GitHub**  
https://github.com/w4htz/winter-practice-2026-template/tree/main/work/day-01/pair-04

**Production URL**  
https://winter-practice-2026-template-ga4-l.vercel.app/

**Ссылка Telegram с метками**  
https://winter-practice-2026-template-ga4-l.vercel.app/?utm_source=telegram&utm_medium=social&utm_campaign=winter_post

**Ссылка VK с метками**  
https://winter-practice-2026-template-ga4-l.vercel.app/?utm_source=vk&utm_medium=social&utm_campaign=winter_post

**Проверка трёх файлов и ID**  
Во всех трёх файлах index.html, about.html, contacts.html в блоке <head> установлен код счётчика Google Tag  с правильным ID G-VYXQ9YXECX. Во вкладке Network на каждой странице уходит запрос collect со статусом 204.

**Что увидели в Realtime? Какие подтверждения отсутствуют?**  
В отчёте Realtime виден 1 активный пользователь, просмотры трёх страниц Home, About, Contacts и источники перехода telegram и vk (канал social). Отсутствуют данные в общих отчётах за прошлые дни  и нет данных об отправке формы, так как форма на сайте учебная.

**Что показала проверка? Если нашли ошибку, как изменился результат после исправления?**  
При первой установке тега была допущена ошибка в адресе скрипта gtag.js не был указан полный путь /gtag/js?id=G-VYXQ9YXECX, из-за чего запросы аналитики не отправлялись. После исправления ссылки в трёх HTML-файлах и обновления проекта на Vercel запросы collect стали успешно уходить со статусом 204, а переходы и UTM-метки начали отображаться в отчёте Realtime.
