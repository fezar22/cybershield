// ============================================================
// CYBERSHIELD — Scenario Data
// 3 scenarios × 4 missions each, 5+ attack types
// ============================================================

const SCENARIOS = {

  office: {
    id: 'office',
    name: 'Офис',
    env: '🏢',
    missions: [

      // Mission 1 — Phishing email
      {
        id: 'office_1',
        attackType: 'Фишинг',
        narrative: {
          avatar: '📧',
          who: 'Корпоративная почта',
          msg: 'Вы проверяете рабочую почту. Пришло срочное письмо от «службы безопасности» банка. Изучите его внимательно.'
        },
        simulation: {
          type: 'email',
          data: {
            from: 'security@sberbank-alert.ru (от имени security@sberbank.ru)',
            fromClass: 'suspicious',
            to: 'Вы <ivan.petrov@company.ru>',
            subject: '⚠ СРОЧНО: Ваш счёт заблокирован — действуйте немедленно',
            body: `Уважаемый клиент!

Нами зафиксирована подозрительная активность на вашем счёте. Для разблокировки необходимо в течение 24 часов подтвердить личные данные.

Нажмите кнопку ниже и введите данные карты для верификации:`,
            link: { text: '✔ Разблокировать счёт', href: '#' }
          }
        },
        question: 'Как вы поступите с этим письмом?',
        choices: [
          { label: 'А', text: 'Перейти по ссылке и ввести данные карты — счёт важнее', correct: false },
          { label: 'Б', text: 'Позвонить в банк напрямую (по номеру с официального сайта) для уточнения', correct: true },
          { label: 'В', text: 'Переслать письмо коллегам, чтобы они тоже были осторожны', correct: false },
          { label: 'Г', text: 'Ответить отправителю и попросить уточнить ситуацию', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Это фишинговое письмо.</strong> Признаки: подозрительный домен отправителя (sberbank-alert.ru вместо sberbank.ru), срочность, требование ввести данные карты. <br><br>Настоящий банк <em>никогда</em> не просит вводить данные карты по ссылке из письма. Всегда звоните в банк по номеру с официального сайта или обратной стороны карты.`,
        hpChange: { correct: +10, wrong: -15 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 2 — Social engineering (deepfake audio)
      {
        id: 'office_2',
        attackType: 'Социальная инженерия / Дипфейк',
        narrative: {
          avatar: '💬',
          who: 'Рабочий мессенджер',
          msg: 'В корпоративный чат пришло голосовое сообщение. Отправитель — ваш «директор». Голос звучит убедительно. Он просит перевести 50 000 руб. подрядчику до конца дня, не ставить бухгалтерию в известность.'
        },
        simulation: {
          type: 'chat',
          data: {
            appName: 'TelegramWork',
            status: 'В сети',
            messages: [
              { type: 'incoming', sender: 'Иванов А.П. (директор)', text: '🎙 Голосовое сообщение (0:23)' },
              { type: 'incoming', sender: 'Иванов А.П. (директор)', text: 'Срочно! Переведи 50 тысяч на реквизиты — оплата за консалтинг. Нужно сегодня до 18:00. Бухгалтерию не беспокой, я всё улажу.' },
              { type: 'outgoing', sender: 'Вы', text: 'Принял. Уточнять у бухгалтерии?' },
              { type: 'incoming', sender: 'Иванов А.П. (директор)', text: 'НЕТ. Срочно и конфиденциально. Действуй.' }
            ]
          }
        },
        question: 'Ваши действия?',
        choices: [
          { label: 'А', text: 'Перевести деньги — директор же сказал срочно', correct: false },
          { label: 'Б', text: 'Позвонить директору на личный телефон и подтвердить запрос', correct: true },
          { label: 'В', text: 'Написать в бухгалтерию и попросить провести перевод', correct: false },
          { label: 'Г', text: 'Спросить у директора реквизиты и перевести через час', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Это атака с применением дипфейка и социальной инженерии.</strong> Схема CEO Fraud: мошенники подделывают голос/профиль руководителя и требуют срочный перевод денег. Ключевые признаки: срочность, просьба не привлекать коллег, нестандартный канал.<br><br>Правило: любые финансовые запросы через мессенджер <em>всегда</em> подтверждать личным звонком.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 60, wrong: 0 }
      },

      // Mission 3 — Suspicious attachment
      {
        id: 'office_3',
        attackType: 'Вредоносное вложение',
        narrative: {
          avatar: '📎',
          who: 'Корпоративная почта',
          msg: 'Коллега из другого отдела прислал файл «Квартальный_отчёт_2024.docx.exe». Он написал, что документ важный и срочный.'
        },
        simulation: {
          type: 'email',
          data: {
            from: 'dmitry.sokolov@company.ru',
            fromClass: '',
            to: 'Вы <ivan.petrov@company.ru>',
            subject: 'Квартальный отчёт — СРОЧНО прочитай',
            body: `Привет!

Отправляю отчёт за Q3. Нужно срочно ознакомиться до совещания.

📎 Квартальный_отчёт_2024.docx.exe (2.3 MB)

Открой и просмотри. Если не запустится — включи макросы.`,
            link: null
          }
        },
        question: 'Что вы сделаете с этим файлом?',
        choices: [
          { label: 'А', text: 'Открою файл — коллега же прислал, значит безопасно', correct: false },
          { label: 'Б', text: 'Сохраню на рабочий стол и включу макросы как просят', correct: false },
          { label: 'В', text: 'Свяжусь с коллегой по телефону: уточню, что за файл, и передам в IT-безопасность', correct: true },
          { label: 'Г', text: 'Удалю письмо и ничего не сообщу — сам разберётся', correct: false }
        ],
        correctIdx: 2,
        explanation: `<strong>Файл с двойным расширением .docx.exe — это исполняемый файл, замаскированный под документ.</strong> Настоящий Word-документ имел бы расширение .docx. Исполняемый файл (.exe) при запуске может установить вредоносное ПО.<br><br>Нужно: позвонить коллеге (убедиться, что это он), сообщить в IT-безопасность. Возможно, аккаунт коллеги уже взломан.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 4 — Fake IT support
      {
        id: 'office_4',
        attackType: 'Вишинг (голосовой фишинг)',
        narrative: {
          avatar: '☎️',
          who: 'Входящий звонок',
          msg: 'Вам звонит «сотрудник IT-поддержки Microsoft». Он говорит, что на вашем компьютере обнаружены вирусы и просит предоставить удалённый доступ для «починки».'
        },
        simulation: {
          type: 'chat',
          data: {
            appName: 'Телефонный звонок',
            status: 'Входящий',
            messages: [
              { type: 'incoming', sender: 'Неизвестный номер +7(800)…', text: '📞 Звонок' },
              { type: 'incoming', sender: 'Техподдержка Microsoft', text: 'Здравствуйте! Наши серверы зафиксировали критические ошибки на вашем ПК. Ваши данные под угрозой. Нужно срочно установить программу удалённого доступа AnyDesk.' },
              { type: 'incoming', sender: 'Техподдержка Microsoft', text: 'Продиктуйте код, который появится на экране — мы всё исправим бесплатно.' }
            ]
          }
        },
        question: 'Как вы отреагируете?',
        choices: [
          { label: 'А', text: 'Установлю AnyDesk и продиктую код — они же из Microsoft', correct: false },
          { label: 'Б', text: 'Попрошу перезвонить завтра и тем временем проверю ПК антивирусом', correct: false },
          { label: 'В', text: 'Немедленно положу трубку и сообщу в IT-отдел компании', correct: true },
          { label: 'Г', text: 'Выслушаю подробнее — вдруг это правда', correct: false }
        ],
        correctIdx: 2,
        explanation: `<strong>Это вишинг — голосовой фишинг.</strong> Microsoft никогда не звонит пользователям сам по поводу вирусов. Схема: злоумышленник получает удалённый доступ и похищает данные или деньги.<br><br>Код AnyDesk — это полный доступ к вашему экрану и файлам. Никому не сообщайте его. При сомнениях — кладите трубку, звоните в официальный IT-отдел.`,
        hpChange: { correct: +10, wrong: -15 },
        score: { correct: 50, wrong: 0 }
      }

    ]
  },

  home: {
    id: 'home',
    name: 'Дом',
    env: '🏠',
    missions: [

      // Mission 1 — Skimming / fake bank site
      {
        id: 'home_1',
        attackType: 'Скимминг / Поддельный сайт',
        narrative: {
          avatar: '🌐',
          who: 'Браузер — Личный кабинет',
          msg: 'Вы хотите оплатить коммунальные услуги. Нашли сайт через поиск и перешли по ссылке. Обратите внимание на адресную строку.'
        },
        simulation: {
          type: 'web',
          data: {
            url: 'http://gosuslugi-online.ru/lk/oplata',
            secure: false,
            brand: 'Госуслуги — Оплата ЖКХ',
            formFields: ['Номер карты', 'Срок действия', 'CVV', 'Имя владельца'],
            submitText: 'Оплатить'
          }
        },
        question: 'Будете ли вы вводить данные карты?',
        choices: [
          { label: 'А', text: 'Да, введу — сайт выглядит как настоящие Госуслуги', correct: false },
          { label: 'Б', text: 'Нет — URL подозрителен. Перейду через официальный gosuslugi.ru', correct: true },
          { label: 'В', text: 'Введу, но только номер карты — без CVV', correct: false },
          { label: 'Г', text: 'Позвоню в банк и спрошу, можно ли платить здесь', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Это фишинговый сайт-клон.</strong> Признаки: протокол HTTP (не HTTPS — нет замка), домен gosuslugi-online.ru вместо gosuslugi.ru, запрос CVV (настоящие платёжные системы не хранят CVV).<br><br>Правила: проверяй домен перед оплатой, ищи HTTPS и значок замка, вводи адреса государственных сайтов вручную.`,
        hpChange: { correct: +10, wrong: -25 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 2 — Password brute force
      {
        id: 'home_2',
        attackType: 'Подбор пароля',
        narrative: {
          avatar: '🔐',
          who: 'Уведомление безопасности',
          msg: 'Пришло уведомление: кто-то совершает множественные попытки входа в ваш аккаунт ВКонтакте. Система показывает лог попыток.'
        },
        simulation: {
          type: 'password',
          data: {
            title: '🚨 Попытки входа в аккаунт (последние 2 минуты)',
            attempts: [
              { text: '123456 — Неверно', status: 'fail' },
              { text: 'qwerty — Неверно', status: 'fail' },
              { text: 'password123 — Неверно', status: 'fail' },
              { text: 'ivan1990 — Неверно', status: 'fail' },
              { text: 'Подбор продолжается…', status: 'trying' }
            ]
          }
        },
        question: 'Как вы защитите аккаунт прямо сейчас?',
        choices: [
          { label: 'А', text: 'Подожду — наверное само прекратится', correct: false },
          { label: 'Б', text: 'Немедленно сменю пароль на сложный (12+ символов) и включу двухфакторную аутентификацию', correct: true },
          { label: 'В', text: 'Поставлю более сложный пароль, двухфакторка не нужна', correct: false },
          { label: 'Г', text: 'Удалю аккаунт и создам новый', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Это атака методом перебора (brute force).</strong> Двухфакторная аутентификация (2FA) критически важна: даже если пароль угадан — без второго фактора (SMS/приложение) войти невозможно.<br><br>Надёжный пароль: 12+ символов, смесь букв/цифр/символов, разный для каждого сайта. Используйте менеджер паролей.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 3 — SMS phishing (smishing)
      {
        id: 'home_3',
        attackType: 'Смишинг (SMS-фишинг)',
        narrative: {
          avatar: '📱',
          who: 'SMS-сообщение',
          msg: 'Вам пришло SMS от «Ozon». Вы действительно ожидаете посылку. Сообщение выглядит убедительно.'
        },
        simulation: {
          type: 'sms',
          data: {
            sender: 'OZON-доставка',
            text: 'Ваша посылка №7842-RU задержана на таможне. Для получения пройдите верификацию и оплатите пошлину 199 руб.:',
            link: 'ozon-delivery-track.com/verify/7842'
          }
        },
        question: 'Что вы сделаете?',
        choices: [
          { label: 'А', text: 'Перейду по ссылке и оплачу — 199 рублей не жалко', correct: false },
          { label: 'Б', text: 'Зайду в приложение Ozon напрямую и проверю статус посылки там', correct: true },
          { label: 'В', text: 'Перешлю ссылку родственникам — пусть они проверят', correct: false },
          { label: 'Г', text: 'Напишу «Стоп» в ответ на SMS, чтобы отписаться', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Смишинг — фишинг через SMS.</strong> Признаки: ссылка на сторонний домен (ozon-delivery-track.com вместо ozon.ru), требование оплаты через внешний сайт.<br><br>Настоящий Ozon никогда не просит платить за доставку по SMS-ссылке. Всегда проверяй заказ через официальное приложение или сайт.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 4 — Social media account takeover
      {
        id: 'home_4',
        attackType: 'Взлом аккаунта / Социальная инженерия',
        narrative: {
          avatar: '👤',
          who: 'Личные сообщения',
          msg: 'Ваш друг пишет в соцсети: «Привет! Проголосуй за меня в конкурсе, пожалуйста — вот ссылка. Нужен твой телефон для подтверждения».'
        },
        simulation: {
          type: 'chat',
          data: {
            appName: 'ВКонтакте — Личные сообщения',
            status: 'В сети',
            messages: [
              { type: 'incoming', sender: 'Андрей Козлов (друг)', text: 'Привет! Участвую в конкурсе фото, надо набрать голоса. Можешь проголосовать? vk-vote-contest.ru' },
              { type: 'outgoing', sender: 'Вы', text: 'Конечно! А что нужно сделать?' },
              { type: 'incoming', sender: 'Андрей Козлов (друг)', text: 'Зайди по ссылке и введи свой номер телефона — придёт код для голосования. Потом передай мне этот код!' }
            ]
          }
        },
        question: 'Как вы поступите?',
        choices: [
          { label: 'А', text: 'Помогу другу — введу номер и передам код', correct: false },
          { label: 'Б', text: 'Позвоню другу напрямую и уточню, это правда он?', correct: true },
          { label: 'В', text: 'Перейду по ссылке, но код передавать не буду', correct: false },
          { label: 'Г', text: 'Сообщу всем общим друзьям о конкурсе', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Это захват аккаунта через социальную инженерию.</strong> Аккаунт друга уже взломан. Мошенник собирает SMS-коды, чтобы угнать аккаунты жертвы (или привязать карту).<br><br>Никогда не передавайте SMS-коды никому — ни друзьям, ни банкам, ни «техподдержке». Этот код — ключ от вашего аккаунта.`,
        hpChange: { correct: +10, wrong: -25 },
        score: { correct: 60, wrong: 0 }
      }

    ]
  },

  wifi: {
    id: 'wifi',
    name: 'Публичный Wi-Fi',
    env: '📡',
    missions: [

      // Mission 1 — Evil Twin
      {
        id: 'wifi_1',
        attackType: 'Evil Twin (поддельная точка доступа)',
        narrative: {
          avatar: '☕',
          who: 'Кафе «Уютное» — подключение к Wi-Fi',
          msg: 'Вы в кафе. Открываете настройки Wi-Fi. Видите несколько сетей. Нужно выбрать правильную — одна из них поддельная.'
        },
        simulation: {
          type: 'wifi',
          data: {
            title: 'Доступные сети Wi-Fi',
            networks: [
              { name: 'CafeUyutnoe_FREE', meta: 'Открытая · Нет пароля', bars: 3, suspicious: true, lock: '🔓' },
              { name: 'CafeUyutnoe_Guest', meta: 'Защищённая WPA2 · Запросить пароль у кассира', bars: 2, suspicious: false, lock: '🔒' },
              { name: 'AndroidHotspot_4A2F', meta: 'Открытая · Нет пароля', bars: 4, suspicious: false, lock: '🔓' }
            ]
          }
        },
        question: 'К какой сети лучше всего подключиться?',
        choices: [
          { label: 'А', text: 'CafeUyutnoe_FREE — самый удобный вариант, пароля не нужно', correct: false },
          { label: 'Б', text: 'CafeUyutnoe_Guest — узнаю пароль у кассира, защищённая сеть', correct: true },
          { label: 'В', text: 'AndroidHotspot — самый сильный сигнал', correct: false },
          { label: 'Г', text: 'Любая открытая — разницы нет, VPN всё равно не использую', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Evil Twin атака: мошенники создают открытую Wi-Fi сеть с похожим названием.</strong> Через неё перехватывают весь трафик — логины, пароли, данные карт.<br><br>Правила: выбирайте WPA2/WPA3-защищённые сети, спрашивайте у персонала точное название. На открытых сетях используйте VPN.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 50, wrong: 0 }
      },

      // Mission 2 — MitM / login on public wifi
      {
        id: 'wifi_2',
        attackType: 'Man-in-the-Middle (перехват трафика)',
        narrative: {
          avatar: '🏦',
          who: 'Публичный Wi-Fi в аэропорту',
          msg: 'Вы подключились к Wi-Fi в аэропорту. Нужно срочно проверить баланс и совершить перевод. Открываете мобильный банк.'
        },
        simulation: {
          type: 'web',
          data: {
            url: 'https://mobilebank.ru/transfer',
            secure: true,
            brand: 'Мобильный банк — Перевод средств',
            formFields: ['Номер получателя', 'Сумма перевода', 'Комментарий'],
            submitText: 'Перевести'
          }
        },
        question: 'Как правильно действовать при банковских операциях в публичном Wi-Fi?',
        choices: [
          { label: 'А', text: 'Совершу операцию — сайт с HTTPS, значит безопасно', correct: false },
          { label: 'Б', text: 'Включу VPN и только потом работаю с банком', correct: true },
          { label: 'В', text: 'Переключусь на мобильный интернет (4G/5G) для банковских операций', correct: true },
          { label: 'Г', text: 'Всё равно совершу — у меня стоит антивирус', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>MitM (Man-in-the-Middle) атака: злоумышленник находится между вами и сервером</strong>, перехватывая данные. HTTPS защищает канал, но на скомпрометированном Wi-Fi возможна атака SSL Stripping.<br><br>Лучшая защита: мобильный интернет (4G/5G) для банковских операций или надёжный VPN на публичных сетях.`,
        hpChange: { correct: +10, wrong: -20 },
        score: { correct: 55, wrong: 0 }
      },

      // Mission 3 — Captive portal phishing
      {
        id: 'wifi_3',
        attackType: 'Фишинг через Captive Portal',
        narrative: {
          avatar: '🔑',
          who: 'Гостиница — авторизация в Wi-Fi',
          msg: 'При подключении к Wi-Fi гостиницы появилась страница авторизации. Она просит войти через аккаунт ВКонтакте или Google. Вы хотите проверить почту.'
        },
        simulation: {
          type: 'web',
          data: {
            url: 'http://hotel-wifi-auth.net/login',
            secure: false,
            brand: 'Добро пожаловать в Wi-Fi сеть отеля',
            formFields: ['Email (Google/VK)', 'Пароль от аккаунта'],
            submitText: 'Войти и получить доступ'
          }
        },
        question: 'Что вы сделаете?',
        choices: [
          { label: 'А', text: 'Введу логин и пароль от Google — нужен же интернет', correct: false },
          { label: 'Б', text: 'Откажусь вводить пароль от соцсетей. Спрошу у ресепшена код авторизации', correct: true },
          { label: 'В', text: 'Введу пароль от ВКонтакте — он менее важный', correct: false },
          { label: 'Г', text: 'Создам новый аккаунт специально для этого входа', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>Поддельный Captive Portal — ловушка для кражи паролей.</strong> Сайт имитирует страницу авторизации, но URL — сторонний домен без HTTPS.<br><br>Легитимные captive portals просят только email или номер комнаты — никогда пароли от Google/ВК. Всегда уточняйте у персонала.`,
        hpChange: { correct: +10, wrong: -25 },
        score: { correct: 55, wrong: 0 }
      },

      // Mission 4 — Data sharing on public network
      {
        id: 'wifi_4',
        attackType: 'Перехват незашифрованных данных',
        narrative: {
          avatar: '💼',
          who: 'Коворкинг — рабочая сессия',
          msg: 'Вы работаете в коворкинге. Коллега просит срочно выслать конфиденциальный договор на его email. Вы в открытой сети без VPN.'
        },
        simulation: {
          type: 'chat',
          data: {
            appName: 'Рабочий чат',
            status: 'Онлайн',
            messages: [
              { type: 'incoming', sender: 'Коллега Михаил', text: 'Привет! Можешь срочно выслать договор с ООО «Прогресс» на m.volkov@firm.ru? Клиент ждёт.' },
              { type: 'outgoing', sender: 'Вы', text: 'Подожди, я сейчас в коворкинге на публичном Wi-Fi...' },
              { type: 'incoming', sender: 'Коллега Михаил', text: 'Ну и что? Письмо же зашифровано. Пересылай!' }
            ]
          }
        },
        question: 'Как правильно поступить с конфиденциальным документом?',
        choices: [
          { label: 'А', text: 'Отправлю — email ведь использует шифрование', correct: false },
          { label: 'Б', text: 'Включу VPN, потом отправлю через корпоративную защищённую почту', correct: true },
          { label: 'В', text: 'Подожду до возвращения в офис или домой', correct: true },
          { label: 'Г', text: 'Загружу на Google Диск и пришлю ссылку', correct: false }
        ],
        correctIdx: 1,
        explanation: `<strong>На открытом Wi-Fi без VPN трафик уязвим для перехвата</strong>, даже если почтовый клиент использует TLS. Корпоративные документы нельзя пересылать через незащищённые каналы.<br><br>Решение: VPN + корпоративная почта с шифрованием, или дождаться защищённого подключения.`,
        hpChange: { correct: +10, wrong: -15 },
        score: { correct: 50, wrong: 0 }
      }

    ]
  }

};

// League system
const LEAGUES = [
  { id: 'league-novice',   name: 'Новичок',   icon: '🔰', minScore: 0   },
  { id: 'league-learner',  name: 'Ученик',    icon: '📚', minScore: 200 },
  { id: 'league-defender', name: 'Защитник',  icon: '🛡️', minScore: 500 },
  { id: 'league-expert',   name: 'Эксперт',   icon: '⚔️', minScore: 1000 }
];

function getLeague(score) {
  let league = LEAGUES[0];
  for (const l of LEAGUES) {
    if (score >= l.minScore) league = l;
  }
  return league;
}
