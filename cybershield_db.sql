-- ============================================================
-- CyberShield — PostgreSQL Schema
-- Образовательный симулятор защиты личных данных
-- Банк Центр-Инвест · Хакатон 2024
-- ============================================================
-- Требования к запуску:
--   psql -U postgres -f cybershield_db.sql
-- Или через Docker:
--   docker exec -i <container> psql -U postgres < cybershield_db.sql
-- ============================================================

-- Включаем расширение для UUID и хэширования
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- СОЗДАНИЕ БАЗЫ ДАННЫХ
-- ============================================================
-- (Запустите отдельно от psql, если БД ещё не создана)
-- CREATE DATABASE cybershield
--     ENCODING 'UTF8'
--     LC_COLLATE 'ru_RU.UTF-8'
--     LC_CTYPE 'ru_RU.UTF-8'
--     TEMPLATE template0;

-- ============================================================
-- 1. ТИПЫ / ENUMS
-- ============================================================

-- Лиги пользователей
CREATE TYPE league_type AS ENUM (
    'novice',    -- Новичок   (0–199 очков)
    'learner',   -- Ученик    (200–499 очков)
    'defender',  -- Защитник  (500–999 очков)
    'expert'     -- Эксперт   (1000+ очков)
);

-- Сценарии (среды)
CREATE TYPE scenario_type AS ENUM (
    'office',   -- Офис
    'home',     -- Дом
    'wifi'      -- Публичный Wi-Fi
);

-- Типы атак
CREATE TYPE attack_type AS ENUM (
    'phishing',            -- Фишинг
    'social_engineering',  -- Социальная инженерия
    'deepfake',            -- Дипфейк
    'malware_attachment',  -- Вредоносное вложение
    'vishing',             -- Вишинг (голосовой фишинг)
    'skimming',            -- Скимминг
    'brute_force',         -- Подбор пароля
    'smishing',            -- Смишинг (SMS-фишинг)
    'account_takeover',    -- Захват аккаунта
    'evil_twin',           -- Evil Twin (поддельная точка Wi-Fi)
    'mitm',                -- Man-in-the-Middle
    'captive_portal',      -- Поддельный Captive Portal
    'data_interception'    -- Перехват незашифрованных данных
);

-- ============================================================
-- 2. ТАБЛИЦА ПОЛЬЗОВАТЕЛЕЙ
-- Пароли хэшируются через bcrypt (pgcrypto: crypt + gen_salt)
-- ============================================================

CREATE TABLE users (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(100)    NOT NULL,
    email           VARCHAR(255)    NOT NULL UNIQUE,

    -- Пароль хэшируется функцией crypt() с алгоритмом bcrypt (cost=12)
    -- Пример вставки: crypt('user_password', gen_salt('bf', 12))
    password_hash   VARCHAR(60)     NOT NULL,

    -- Игровые показатели
    hp              SMALLINT        NOT NULL DEFAULT 100
                        CHECK (hp BETWEEN 0 AND 100),
    total_score     INTEGER         NOT NULL DEFAULT 0
                        CHECK (total_score >= 0),
    total_correct   INTEGER         NOT NULL DEFAULT 0
                        CHECK (total_correct >= 0),
    total_errors    INTEGER         NOT NULL DEFAULT 0
                        CHECK (total_errors >= 0),

    -- Текущая лига (вычисляется триггером при изменении total_score)
    current_league  league_type     NOT NULL DEFAULT 'novice',

    -- Сертификат
    certificate_issued_at   TIMESTAMPTZ     NULL,

    -- Мета
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    last_login_at   TIMESTAMPTZ     NULL
);

-- Индексы
CREATE INDEX idx_users_email     ON users (email);
CREATE INDEX idx_users_league    ON users (current_league);
CREATE INDEX idx_users_score     ON users (total_score DESC);

-- Комментарии
COMMENT ON TABLE  users                     IS 'Зарегистрированные пользователи симулятора';
COMMENT ON COLUMN users.password_hash       IS 'bcrypt-хэш пароля. Проверка: (password_hash = crypt(входящий_пароль, password_hash))';
COMMENT ON COLUMN users.hp                  IS 'Уровень безопасности (HP): 0-100. Снижается при ошибках, растёт при верных ответах';
COMMENT ON COLUMN users.current_league      IS 'Лига определяется по total_score через триггер update_user_league';

-- ============================================================
-- 3. СЦЕНАРИИ (справочник)
-- ============================================================

CREATE TABLE scenarios (
    id              scenario_type   PRIMARY KEY,
    name_ru         VARCHAR(100)    NOT NULL,
    description     TEXT            NOT NULL,
    difficulty      SMALLINT        NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
    total_missions  SMALLINT        NOT NULL DEFAULT 4,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE scenarios IS 'Справочник сценариев (Офис, Дом, Публичный Wi-Fi)';

-- Наполнение справочника
INSERT INTO scenarios (id, name_ru, description, difficulty, total_missions) VALUES
    ('office', 'Офис',          'Рабочий мессенджер, корпоративная почта, общие диски. Фишинг и социальная инженерия.', 1, 4),
    ('home',   'Дом',           'Личная почта, соцсети, настройки смартфона. Скимминг, подбор пароля.', 2, 4),
    ('wifi',   'Публичный Wi-Fi','Кафе, аэропорт, коворкинг. Man-in-the-Middle атаки, Evil Twin.', 3, 4);

-- ============================================================
-- 4. МИССИИ (справочник)
-- ============================================================

CREATE TABLE missions (
    id              VARCHAR(50)     PRIMARY KEY,   -- Например: 'office_1', 'home_3'
    scenario_id     scenario_type   NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
    sequence_num    SMALLINT        NOT NULL,       -- Порядковый номер внутри сценария
    title           VARCHAR(200)    NOT NULL,
    attack_type     attack_type     NOT NULL,
    hp_on_correct   SMALLINT        NOT NULL DEFAULT 10,
    hp_on_wrong     SMALLINT        NOT NULL DEFAULT -15,
    score_on_correct SMALLINT       NOT NULL DEFAULT 50,

    UNIQUE (scenario_id, sequence_num)
);

COMMENT ON TABLE missions IS 'Отдельные миссии внутри сценариев';

-- Наполнение миссий
INSERT INTO missions (id, scenario_id, sequence_num, title, attack_type, hp_on_correct, hp_on_wrong, score_on_correct) VALUES
    -- Офис
    ('office_1', 'office', 1, 'Фишинговое письмо от "банка"',                  'phishing',            10, -15, 50),
    ('office_2', 'office', 2, 'CEO Fraud: дипфейк-голос директора',            'social_engineering',  10, -20, 60),
    ('office_3', 'office', 3, 'Вредоносное вложение (.docx.exe)',              'malware_attachment',  10, -20, 50),
    ('office_4', 'office', 4, 'Вишинг: звонок "от Microsoft"',                'vishing',             10, -15, 50),
    -- Дом
    ('home_1',   'home',   1, 'Поддельный сайт Госуслуг — скимминг',          'skimming',            10, -25, 50),
    ('home_2',   'home',   2, 'Подбор пароля к аккаунту ВКонтакте',           'brute_force',         10, -20, 50),
    ('home_3',   'home',   3, 'SMS-фишинг (смишинг) от "Ozon"',               'smishing',            10, -20, 50),
    ('home_4',   'home',   4, 'Взлом аккаунта через "голосование в конкурсе"','account_takeover',    10, -25, 60),
    -- Публичный Wi-Fi
    ('wifi_1',   'wifi',   1, 'Evil Twin: поддельная Wi-Fi точка в кафе',      'evil_twin',           10, -20, 50),
    ('wifi_2',   'wifi',   2, 'MitM: банковские операции в аэропорту',         'mitm',                10, -20, 55),
    ('wifi_3',   'wifi',   3, 'Captive Portal: фишинг под видом авторизации', 'captive_portal',      10, -25, 55),
    ('wifi_4',   'wifi',   4, 'Перехват конфиденциального документа',          'data_interception',   10, -15, 50);

-- ============================================================
-- 5. ПРОГРЕСС ПОЛЬЗОВАТЕЛЕЙ ПО СЦЕНАРИЯМ
-- ============================================================

CREATE TABLE user_scenario_progress (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scenario_id     scenario_type   NOT NULL REFERENCES scenarios(id),

    missions_completed  SMALLINT    NOT NULL DEFAULT 0,
    missions_total      SMALLINT    NOT NULL DEFAULT 4,
    correct_count       SMALLINT    NOT NULL DEFAULT 0,
    error_count         SMALLINT    NOT NULL DEFAULT 0,
    scenario_score      INTEGER     NOT NULL DEFAULT 0,

    -- Процент правильных ответов (0.00 – 100.00)
    accuracy_pct    NUMERIC(5,2)    GENERATED ALWAYS AS (
        CASE WHEN (correct_count + error_count) > 0
             THEN ROUND(correct_count::NUMERIC / (correct_count + error_count) * 100, 2)
             ELSE NULL
        END
    ) STORED,

    started_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ     NULL,

    UNIQUE (user_id, scenario_id)
);

CREATE INDEX idx_usp_user ON user_scenario_progress (user_id);

COMMENT ON TABLE  user_scenario_progress IS 'Агрегированный прогресс пользователя по каждому сценарию';
COMMENT ON COLUMN user_scenario_progress.accuracy_pct IS 'Вычисляемый столбец: % верных ответов в сценарии';

-- ============================================================
-- 6. ИСТОРИЯ ПОПЫТОК (ДЕТАЛЬНЫЙ ЛОГ)
-- ============================================================

CREATE TABLE mission_attempts (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mission_id      VARCHAR(50)     NOT NULL REFERENCES missions(id),
    scenario_id     scenario_type   NOT NULL,

    -- Что выбрал пользователь (0-based index варианта ответа)
    chosen_option   SMALLINT        NOT NULL,
    is_correct      BOOLEAN         NOT NULL,

    -- Изменение HP и очков за эту попытку
    hp_delta        SMALLINT        NOT NULL,
    score_delta     SMALLINT        NOT NULL DEFAULT 0,

    -- HP после попытки
    hp_after        SMALLINT        NOT NULL,

    attempted_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ma_user        ON mission_attempts (user_id, attempted_at DESC);
CREATE INDEX idx_ma_mission     ON mission_attempts (mission_id);
CREATE INDEX idx_ma_scenario    ON mission_attempts (user_id, scenario_id);

COMMENT ON TABLE mission_attempts IS 'Полный лог всех попыток ответа (для детальной аналитики)';

-- ============================================================
-- 7. СЕРТИФИКАТЫ
-- ============================================================

CREATE TABLE certificates (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID            NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    -- Данные на момент выдачи
    score_at_issue      INTEGER         NOT NULL,
    accuracy_at_issue   NUMERIC(5,2)    NOT NULL,
    league_at_issue     league_type     NOT NULL,

    -- Уникальный верификационный код (для QR)
    verification_code   VARCHAR(32)     NOT NULL UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 16)),

    issued_at           TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  certificates IS 'Сертификаты, выданные пользователям при прохождении всех сценариев с точностью ≥70%';
COMMENT ON COLUMN certificates.verification_code IS 'Код для верификации через QR-код. Генерируется автоматически';

-- ============================================================
-- 8. ЛИДЕРБОРД (materialized view — пересчитывается по расписанию)
-- ============================================================

CREATE MATERIALIZED VIEW leaderboard AS
SELECT
    u.id,
    u.name,
    u.current_league,
    u.total_score,
    u.total_correct,
    u.total_errors,
    CASE WHEN (u.total_correct + u.total_errors) > 0
         THEN ROUND(u.total_correct::NUMERIC / (u.total_correct + u.total_errors) * 100, 1)
         ELSE NULL
    END                                                 AS accuracy_pct,
    RANK() OVER (ORDER BY u.total_score DESC)           AS rank,
    RANK() OVER (
        PARTITION BY u.current_league
        ORDER BY u.total_score DESC
    )                                                   AS rank_in_league,
    EXISTS (SELECT 1 FROM certificates c WHERE c.user_id = u.id) AS has_certificate,
    u.created_at
FROM users u
WHERE u.is_active = TRUE
WITH DATA;

CREATE UNIQUE INDEX idx_leaderboard_user ON leaderboard (id);
CREATE INDEX idx_leaderboard_rank        ON leaderboard (rank);
CREATE INDEX idx_leaderboard_league      ON leaderboard (current_league, rank_in_league);

COMMENT ON MATERIALIZED VIEW leaderboard IS 'Рейтинговая таблица. Обновлять: REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard';

-- ============================================================
-- 9. ТРИГГЕРЫ
-- ============================================================

-- 9.1 Автообновление updated_at у пользователя
CREATE OR REPLACE FUNCTION fn_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();

-- 9.2 Автоматическое обновление лиги при изменении очков
CREATE OR REPLACE FUNCTION fn_update_user_league()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.current_league := CASE
        WHEN NEW.total_score >= 1000 THEN 'expert'::league_type
        WHEN NEW.total_score >= 500  THEN 'defender'::league_type
        WHEN NEW.total_score >= 200  THEN 'learner'::league_type
        ELSE                              'novice'::league_type
    END;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_update_league
    BEFORE UPDATE OF total_score ON users
    FOR EACH ROW EXECUTE FUNCTION fn_update_user_league();

-- 9.3 Автоматическое обновление агрегатов сценария после каждой попытки
CREATE OR REPLACE FUNCTION fn_update_scenario_progress()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_total_missions SMALLINT;
BEGIN
    SELECT total_missions INTO v_total_missions
    FROM scenarios WHERE id = NEW.scenario_id;

    INSERT INTO user_scenario_progress
        (user_id, scenario_id, missions_completed, missions_total,
         correct_count, error_count, scenario_score)
    VALUES
        (NEW.user_id, NEW.scenario_id,
         CASE WHEN NEW.is_correct THEN 1 ELSE 0 END,
         v_total_missions,
         CASE WHEN NEW.is_correct THEN 1 ELSE 0 END,
         CASE WHEN NOT NEW.is_correct THEN 1 ELSE 0 END,
         NEW.score_delta)
    ON CONFLICT (user_id, scenario_id) DO UPDATE SET
        missions_completed  = user_scenario_progress.missions_completed + 1,
        correct_count       = user_scenario_progress.correct_count
                                + CASE WHEN NEW.is_correct THEN 1 ELSE 0 END,
        error_count         = user_scenario_progress.error_count
                                + CASE WHEN NOT NEW.is_correct THEN 1 ELSE 0 END,
        scenario_score      = user_scenario_progress.scenario_score + NEW.score_delta,
        completed_at        = CASE
            WHEN user_scenario_progress.missions_completed + 1 >= v_total_missions
            THEN NOW() ELSE user_scenario_progress.completed_at
        END;

    -- Обновляем глобальные счётчики пользователя
    UPDATE users SET
        total_score   = total_score + NEW.score_delta,
        total_correct = total_correct + CASE WHEN NEW.is_correct THEN 1 ELSE 0 END,
        total_errors  = total_errors  + CASE WHEN NOT NEW.is_correct THEN 1 ELSE 0 END,
        hp            = GREATEST(0, LEAST(100, hp + NEW.hp_delta))
    WHERE id = NEW.user_id;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_after_mission_attempt
    AFTER INSERT ON mission_attempts
    FOR EACH ROW EXECUTE FUNCTION fn_update_scenario_progress();

-- 9.4 Автоматическая выдача сертификата при выполнении условий
CREATE OR REPLACE FUNCTION fn_check_certificate()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_all_done      BOOLEAN;
    v_avg_accuracy  NUMERIC(5,2);
BEGIN
    -- Все 3 сценария пройдены и точность ≥ 70%?
    SELECT
        COUNT(*) = 3 AND MIN(COALESCE(accuracy_pct, 0)) >= 70,
        AVG(COALESCE(accuracy_pct, 0))
    INTO v_all_done, v_avg_accuracy
    FROM user_scenario_progress
    WHERE user_id = NEW.id
      AND completed_at IS NOT NULL;

    IF v_all_done AND NOT EXISTS (
        SELECT 1 FROM certificates WHERE user_id = NEW.id
    ) THEN
        INSERT INTO certificates (user_id, score_at_issue, accuracy_at_issue, league_at_issue)
        VALUES (NEW.id, NEW.total_score, v_avg_accuracy, NEW.current_league);

        UPDATE users SET certificate_issued_at = NOW() WHERE id = NEW.id;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_certificate
    AFTER UPDATE OF total_score ON users
    FOR EACH ROW EXECUTE FUNCTION fn_check_certificate();

-- ============================================================
-- 10. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
-- ============================================================

-- Регистрация пользователя (возвращает id нового пользователя)
CREATE OR REPLACE FUNCTION register_user(
    p_name  VARCHAR,
    p_email VARCHAR,
    p_password VARCHAR
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_id UUID;
BEGIN
    IF LENGTH(p_password) < 6 THEN
        RAISE EXCEPTION 'Пароль должен содержать минимум 6 символов';
    END IF;

    IF EXISTS (SELECT 1 FROM users WHERE email = LOWER(TRIM(p_email))) THEN
        RAISE EXCEPTION 'Пользователь с email % уже существует', p_email;
    END IF;

    INSERT INTO users (name, email, password_hash)
    VALUES (
        TRIM(p_name),
        LOWER(TRIM(p_email)),
        -- bcrypt с cost=12 (устойчив к brute-force)
        crypt(p_password, gen_salt('bf', 12))
    )
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$;

COMMENT ON FUNCTION register_user IS 'Создаёт пользователя с bcrypt-хэшем пароля. Cost=12.';

-- Аутентификация пользователя (возвращает строку или NULL)
CREATE OR REPLACE FUNCTION authenticate_user(
    p_email    VARCHAR,
    p_password VARCHAR
) RETURNS TABLE (
    user_id UUID,
    user_name VARCHAR,
    league league_type,
    total_score INTEGER
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        u.id,
        u.name,
        u.current_league,
        u.total_score
    FROM users u
    WHERE u.email = LOWER(TRIM(p_email))
      AND u.is_active = TRUE
      -- Сравнение пароля с хэшем через crypt()
      AND u.password_hash = crypt(p_password, u.password_hash);

    -- Обновляем время последнего входа (если аутентификация успешна)
    IF FOUND THEN
        UPDATE users
        SET last_login_at = NOW()
        WHERE email = LOWER(TRIM(p_email));
    END IF;
END;
$$;

COMMENT ON FUNCTION authenticate_user IS 'Проверяет email+пароль через bcrypt. Возвращает пустую таблицу при неверных данных.';

-- Записать попытку прохождения миссии
CREATE OR REPLACE FUNCTION record_attempt(
    p_user_id       UUID,
    p_mission_id    VARCHAR,
    p_chosen_option SMALLINT,
    p_is_correct    BOOLEAN
) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_mission   missions%ROWTYPE;
    v_hp_now    SMALLINT;
    v_hp_delta  SMALLINT;
    v_score_d   SMALLINT;
BEGIN
    SELECT * INTO v_mission FROM missions WHERE id = p_mission_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Миссия % не найдена', p_mission_id;
    END IF;

    SELECT hp INTO v_hp_now FROM users WHERE id = p_user_id;

    v_hp_delta := CASE WHEN p_is_correct THEN v_mission.hp_on_correct
                       ELSE v_mission.hp_on_wrong END;
    v_score_d  := CASE WHEN p_is_correct THEN v_mission.score_on_correct
                       ELSE 0 END;

    INSERT INTO mission_attempts
        (user_id, mission_id, scenario_id, chosen_option,
         is_correct, hp_delta, score_delta, hp_after)
    VALUES
        (p_user_id, p_mission_id, v_mission.scenario_id,
         p_chosen_option, p_is_correct, v_hp_delta, v_score_d,
         GREATEST(0, LEAST(100, v_hp_now + v_hp_delta)));
END;
$$;

COMMENT ON FUNCTION record_attempt IS 'Записывает попытку ответа; триггер автоматически обновит progress и stats пользователя';

-- ============================================================
-- 11. ER-ДИАГРАММА (описание связей)
-- ============================================================
/*
┌─────────────────────────────────────────────────────────────┐
│                  ER-ДИАГРАММА CyberShield                   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [users] ─────────────── 1:N ─── [mission_attempts]        │
│     │  id (PK, UUID)                  │                     │
│     │  name                           │ user_id (FK)        │
│     │  email (UNIQUE)                 │ mission_id (FK)     │
│     │  password_hash (bcrypt)         │ scenario_id (FK)    │
│     │  hp                             │ chosen_option       │
│     │  total_score                    │ is_correct          │
│     │  current_league (trigger)       │ hp_delta            │
│     │  certificate_issued_at          │ score_delta         │
│     │                                 │ hp_after            │
│     ├──── 1:N ────────────────────────┘                     │
│     │                                                       │
│     ├──── 1:N ─── [user_scenario_progress]                  │
│     │                │ user_id (FK)                         │
│     │                │ scenario_id (FK)                     │
│     │                │ missions_completed                   │
│     │                │ correct_count / error_count          │
│     │                │ accuracy_pct (computed)              │
│     │                │ completed_at                         │
│     │                                                       │
│     └──── 1:1 ─── [certificates]                           │
│                       │ user_id (FK, UNIQUE)                │
│                       │ score_at_issue                      │
│                       │ accuracy_at_issue                   │
│                       │ verification_code (QR)              │
│                                                             │
│  [scenarios] ─── 1:N ─── [missions]                        │
│     │ id (scenario_type PK)     │ id (VARCHAR PK)           │
│     │ name_ru                   │ scenario_id (FK)          │
│     │ difficulty                │ attack_type               │
│     │ total_missions            │ hp_on_correct/wrong       │
│                                 │ score_on_correct          │
│                                                             │
│  [leaderboard] — MATERIALIZED VIEW на основе users         │
│     rank, rank_in_league, accuracy_pct, has_certificate    │
└─────────────────────────────────────────────────────────────┘
*/

-- ============================================================
-- 12. ПРИМЕРЫ ИСПОЛЬЗОВАНИЯ
-- ============================================================

-- Регистрация нового пользователя:
-- SELECT register_user('Алексей Петров', 'alex@example.com', 'mySecurePass42');

-- Аутентификация:
-- SELECT * FROM authenticate_user('alex@example.com', 'mySecurePass42');

-- Записать попытку (верный ответ на миссию office_1, выбран вариант 1):
-- SELECT record_attempt(
--     '00000000-0000-0000-0000-000000000000'::UUID,
--     'office_1', 1::SMALLINT, TRUE
-- );

-- Топ-10 лидерборда:
-- SELECT rank, name, current_league, total_score, accuracy_pct
-- FROM leaderboard ORDER BY rank LIMIT 10;

-- Прогресс конкретного пользователя по сценариям:
-- SELECT s.name_ru, p.missions_completed, p.missions_total,
--        p.accuracy_pct, p.completed_at
-- FROM user_scenario_progress p
-- JOIN scenarios s ON s.id = p.scenario_id
-- WHERE p.user_id = '<USER_UUID>';

-- Обновить лидерборд (запускать по расписанию, например каждые 5 минут):
-- REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard;
