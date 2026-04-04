from models import Scenario, Mission, User
from auth import get_password_hash

LEAGUE_PLACEHOLDER = None

def seed_data(db):
    if not db.query(Scenario).count():
        scenarios = [
            Scenario(code='office', title='Офис'),
            Scenario(code='home', title='Дом'),
            Scenario(code='wifi', title='Публичный Wi-Fi')
        ]
        db.add_all(scenarios)
        db.commit()
        scenarios_map = {s.code: s for s in db.query(Scenario).all()}
        missions = [
            ('office', 'office_1', 'Письмо от службы безопасности', 'Фишинг', 1, 10, -15, 50, 0),
            ('office', 'office_2', 'Голосовое от директора', 'Социальная инженерия / Дипфейк', 2, 10, -20, 60, 0),
            ('office', 'office_3', 'Подозрительное вложение', 'Вредоносное вложение', 3, 10, -20, 50, 0),
            ('office', 'office_4', 'Звонок от IT', 'Вишинг', 4, 10, -15, 50, 0),
            ('home', 'home_1', 'Поддельный сайт оплаты', 'Скимминг / Поддельный сайт', 1, 10, -25, 50, 0),
            ('home', 'home_2', 'Подбор пароля', 'Подбор пароля', 2, 10, -20, 50, 0),
            ('home', 'home_3', 'SMS от доставки', 'Смишинг', 3, 10, -20, 50, 0),
            ('home', 'home_4', 'Сообщение от друга', 'Взлом аккаунта', 4, 10, -25, 60, 0),
            ('wifi', 'wifi_1', 'Выбор сети', 'Evil Twin', 1, 10, -20, 50, 0),
            ('wifi', 'wifi_2', 'Банк в аэропорту', 'MitM', 2, 10, -20, 55, 0),
            ('wifi', 'wifi_3', 'Captive portal', 'Фишинг через captive portal', 3, 10, -25, 55, 0),
            ('wifi', 'wifi_4', 'Отправка договора', 'Перехват данных', 4, 10, -15, 50, 0),
        ]
        db.add_all([
            Mission(
                scenario_id=scenarios_map[scenario_code].id,
                code=code,
                title=title,
                attack_type=attack_type,
                step_order=step_order,
                hp_correct=hp_correct,
                hp_wrong=hp_wrong,
                score_correct=score_correct,
                score_wrong=score_wrong,
            ) for scenario_code, code, title, attack_type, step_order, hp_correct, hp_wrong, score_correct, score_wrong in missions
        ])
        db.commit()
    if not db.query(User).filter(User.email == 'demo@cybershield.ru').first():
        db.add(User(name='Демо Пользователь', email='demo@cybershield.ru', password_hash=get_password_hash('demo123')))
        db.commit()
