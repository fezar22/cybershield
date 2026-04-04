# CyberShield Java

Версия решения на Java Spring Boot + PostgreSQL.

## Что реализовано

- Java 21 + Spring Boot 3
- PostgreSQL
- JWT-аутентификация
- BCrypt-хэширование паролей
- Сохранение прогресса, HP, очков и завершённых миссий
- Swagger/OpenAPI через springdoc
- Docker Compose
- Фронтенд симулятора встроен в static-ресурсы Spring Boot
- Подсказки и модальное окно с последствиями ошибки

## Запуск

```bash
docker compose up --build
```

После запуска:

- Приложение: http://localhost:8080
- Swagger UI: http://localhost:8080/swagger-ui.html

## Демо-вход

- Email: demo@cybershield.ru
- Пароль: demo123

## Основные API

- POST /api/auth/register
- POST /api/auth/login
- GET /api/users/me
- POST /api/progress/attempt
- GET /api/scenarios
