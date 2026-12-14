# Зимняя академия · 3 курс · День 01 · Пара 02

**Ссылка Telegram**  
https://example.com/?utm_source=telegram&utm_medium=social&utm_campaign=winter_post

**Ссылка VK**  
https://example.com/?utm_source=vk&utm_medium=social&utm_campaign=winter_post

**Что сохранилось при переходе и как вы устранили потерю источника?**  
В ссылке VK была опечатка в ключе: utm_sorce вместо utm_source. Из-за этого в Payload передавался utm_sorce=vk, в скрытое поле формы записалось (not set), а в реестр попала строка. После исправления на utm_source в скрытом поле и заявке сохранилось vk. Чистый URL на втором шаге programma.html не означает потерю источника: метки считываются при входе, сохраняются в sessionStorage и автоматически передаются в скрытые поля формы.
(./missing.png)
