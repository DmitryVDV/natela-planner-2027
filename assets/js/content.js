// All product copy and the scoring tables, Russian and English side by side.
// Russian strings marked in the source document are kept word for word.
// Strings I had to write myself because the source has none are grouped under
// "own copy" comments; they need the same approval as the rest of the copy.
(function (NP) {
  "use strict";

  const L = (ru, en) => ({ ru, en });

  // ---------------------------------------------------------------- types

  const TYPES = ["FOCUS", "DISCIPLINE", "TIME_ENERGY", "MOMENTUM", "PROGRESS", "SUPPORT"];

  const CUSTOM = "custom";
  const CUSTOM_LABEL = L("Своя цель", "My own goal");
  const CUSTOM_EXAMPLE = L(
    "определить одно действие, которое зависит от пользователя",
    "identify one action that depends on you"
  );

  const goal = (id, ru, en, exRu, exEn) => ({ id, label: L(ru, en), example: L(exRu, exEn) });

  // ---------------------------------------------------------------- Q1, Q2

  const AREAS = [
    { id: "career", label: L("Карьера", "Career"), goals: [
      goal("job", "Найти новую работу", "Find a new job", "обновить резюме", "update your résumé"),
      goal("promotion", "Получить повышение", "Get a promotion", "выписать критерии повышения", "write down the criteria for promotion"),
      goal("change", "Сменить профессию", "Change profession", "изучить требования к одной роли", "study the requirements for one role"),
      goal("expertise", "Развить экспертность", "Build expertise", "выбрать один навык", "choose one skill")
    ] },
    { id: "business", label: L("Бизнес", "Business"), goals: [
      goal("launch", "Запустить проект", "Launch a project", "описать аудиторию и её задачу", "describe the audience and the problem it needs solved"),
      goal("scale", "Масштабировать бизнес", "Scale the business", "найти одно узкое место", "find one bottleneck"),
      goal("clients", "Найти клиентов", "Find clients", "составить список потенциальных контактов", "make a list of potential contacts"),
      goal("brand", "Развить личный бренд", "Grow a personal brand", "определить тему и аудиторию", "define your topic and audience")
    ] },
    { id: "finance", label: L("Финансы", "Finances"), goals: [
      goal("income", "Увеличить доход", "Increase income", "записать текущий доход и возможные источники роста", "write down your current income and possible sources of growth"),
      goal("cushion", "Сформировать подушку", "Build a safety cushion", "оценить обязательные расходы", "estimate your essential expenses"),
      goal("purchase", "Накопить на покупку", "Save for a purchase", "определить сумму и срок", "set the amount and the deadline"),
      goal("debt", "Сократить задолженность", "Reduce debt", "составить список обязательств", "make a list of what you owe")
    ] },
    { id: "health", label: L("Здоровье и спорт", "Health and sport"), goals: [
      goal("regular", "Регулярно заниматься спортом", "Exercise regularly", "выбрать посильный вид активности", "choose an activity you can manage"),
      goal("newsport", "Освоить новый вид спорта", "Take up a new sport", "найти вводное занятие", "find an introductory class"),
      goal("endurance", "Повысить выносливость", "Improve endurance", "определить безопасную исходную нагрузку", "determine a safe starting load"),
      goal("sleep", "Наладить режим сна", "Improve my sleep routine", "выбрать реалистичное время подъёма", "choose a realistic wake-up time")
    ] },
    { id: "education", label: L("Образование", "Education"), goals: [
      goal("language", "Выучить иностранный язык", "Learn a foreign language", "оценить текущий уровень", "assess your current level"),
      goal("skill", "Освоить новый навык", "Master a new skill", "выбрать первое упражнение", "choose the first exercise"),
      goal("course", "Пройти обучение", "Complete a course", "изучить программу и график", "review the programme and schedule"),
      goal("reading", "Регулярно читать", "Read regularly", "выбрать книгу и время", "choose a book and a time")
    ] },
    { id: "relations", label: L("Отношения", "Relationships"), goals: [
      goal("family", "Уделять время близким", "Spend time with loved ones", "договориться о встрече", "arrange to meet"),
      goal("circle", "Расширить круг общения", "Widen my social circle", "найти одно подходящее событие", "find one suitable event"),
      goal("talk", "Улучшить общение", "Improve communication", "выбрать тему для спокойного разговора", "choose a topic for a calm conversation"),
      goal("boundaries", "Выстроить границы", "Set boundaries", "сформулировать одну конкретную просьбу", "put one specific request into words")
    ] },
    { id: "growth", label: L("Саморазвитие", "Personal growth"), goals: [
      goal("organised", "Стать организованнее", "Become more organized", "выписать три приоритета", "write down three priorities"),
      goal("finish", "Доводить начатое до конца", "Finish what I start", "выбрать одну незавершённую задачу", "choose one unfinished task"),
      goal("habit", "Сформировать привычку", "Build a habit", "определить повторяемое действие", "define an action you can repeat"),
      goal("procrastination", "Перестать откладывать", "Stop putting things off", "начать с короткой задачи", "start with a short task")
    ] },
    { id: "lifestyle", label: L("Образ жизни", "Lifestyle"), goals: [
      goal("move", "Переехать", "Move to a new place", "изучить требования и бюджет", "look into the requirements and the budget"),
      goal("travel", "Больше путешествовать", "Travel more", "выбрать направление и оценить расходы", "choose a destination and estimate the costs"),
      goal("balance", "Найти баланс работы и отдыха", "Balance work and rest", "запланировать время без работы", "plan some time without work"),
      goal("creative", "Реализовать творческий проект", "Complete a creative project", "описать первый небольшой результат", "describe the first small result")
    ] },
    { id: "other", label: L("Другое", "Other"), goals: [] }
  ];

  // ---------------------------------------------------------------- Q3–Q8

  const opt = (id, ru, en, extra) => Object.assign({ id, label: L(ru, en) }, extra);

  const Q3 = [
    opt("month", "В течение ближайшего месяца", "Within the next month", { months: 1 }),
    opt("quarter", "В течение трёх месяцев", "Within three months", { months: 3 }),
    opt("half", "В течение шести месяцев", "Within six months", { months: 6 }),
    opt("year", "До конца 2027 года", "By the end of 2027", { yearEnd: true }),
    opt("date", "У меня есть конкретная дата", "I have a specific date", { date: true }),
    opt("unknown", "Пока не определился(ась) со сроком", "I haven’t decided on a deadline yet", { unknown: true })
  ];

  const Q4 = [
    opt("noplan", "Есть желание, но пока нет конкретного плана", "I have the desire but no concrete plan yet", { type: "FOCUS" }),
    opt("nostart", "Понимаю цель, но не знаю, с чего начать", "I understand the goal but don’t know where to start", { type: "FOCUS" }),
    opt("postpone", "Есть план, но откладываю действия", "I have a plan but keep putting off action", { type: "DISCIPLINE" }),
    opt("irregular", "Уже действую, но нерегулярно", "I’m already taking action, but not regularly", { type: "DISCIPLINE" }),
    opt("noprogress", "Работаю над целью, но не вижу прогресса", "I’m working on the goal but don’t see progress", { type: "PROGRESS" }),
    opt("stopped", "Пробовал(а) раньше, но остановился(ась)", "I tried before but stopped", { type: "MOMENTUM" }),
    opt("stable", "Двигаюсь стабильно и хочу улучшить результат", "I’m moving steadily and want a better result", { type: "PROGRESS" })
  ];

  const Q5 = [
    opt("time", "Не хватает времени", "Not enough time", { type: "TIME_ENERGY" }),
    opt("energy", "Не хватает энергии", "Not enough energy", { type: "TIME_ENERGY" }),
    opt("unclear", "Не понимаю, какие действия предпринять", "I don’t know what actions to take", { type: "FOCUS" }),
    opt("regularity", "Не хватает регулярности", "Not enough consistency", { type: "DISCIPLINE" }),
    opt("motivation", "Быстро теряю интерес и мотивацию", "I quickly lose interest and motivation", { type: "DISCIPLINE" }),
    opt("delay", "Откладываю важные задачи", "I put off important tasks", { type: "DISCIPLINE" }),
    opt("fear", "Боюсь ошибок и неудач", "I’m afraid of mistakes and failure", { type: "MOMENTUM" }),
    opt("toomany", "Слишком много целей одновременно", "Too many goals at once", { type: "FOCUS" }),
    opt("noresult", "Не вижу желаемого прогресса", "I don’t see the progress I want", { type: "PROGRESS" }),
    opt("nosupport", "Не хватает поддержки", "Not enough support", { type: "SUPPORT" }),
    opt("resources", "Не хватает финансов или других ресурсов", "Not enough money or other resources", { type: "FOCUS", resourceCheck: true }),
    opt("other", "Другое", "Other", { type: null, detail: true })
  ];

  // "rule" is the plan rule from section 04, phrased for the reader (own copy, except
  // where the source sentence already addresses the reader).
  const Q6 = [
    opt("lt1", "Менее одного часа", "Less than one hour", { type: "TIME_ENERGY", limited: true,
      rule: L("Планируйте короткие сессии и не выходите за свой лимит.", "Plan short sessions and stay within your limit.") }),
    opt("1to3", "1–3 часа", "1–3 hours", {
      rule: L("Запланируйте несколько сессий в пределах лимита.", "Plan several sessions within this limit.") }),
    opt("3to5", "Более 3 и до 5 часов", "More than 3 and up to 5 hours", {
      rule: L("Разделите время между задачами и резервом.", "Divide the time between tasks and a reserve.") }),
    opt("5to10", "Более 5 и до 10 часов", "More than 5 and up to 10 hours", {
      rule: L("Используйте рабочие блоки с перерывами.", "Use work blocks with breaks.") }),
    opt("gt10", "Более 10 часов", "More than 10 hours", {
      rule: L("Не обязательно использовать всё доступное время.", "You don’t have to use all the time available.") }),
    opt("unstable", "График нестабилен", "My schedule is unpredictable", { type: "TIME_ENERGY", limited: true,
      rule: L("Выберите одно гибкое окно и запасное действие на случай, если оно сорвётся.", "Choose one flexible window and a fallback action in case it falls through.") })
  ];

  const Q7 = [
    opt("schedule", "Чёткое расписание", "A clear schedule", { type: "TIME_ENERGY" }),
    opt("small", "Небольшие регулярные действия", "Small, regular actions", { type: "DISCIPLINE" }),
    opt("tasks", "Конкретные задачи и дедлайны", "Specific tasks and deadlines", { type: "FOCUS" }),
    opt("flexible", "Гибкий план", "A flexible plan", { type: "TIME_ENERGY" }),
    opt("metrics", "Измеримые показатели", "Measurable indicators", { type: "PROGRESS" }),
    opt("single", "Фокус на одной задаче", "Focus on one task", { type: "FOCUS" }),
    opt("partner", "Поддержка наставника или партнёра", "Support from a mentor or partner", { type: "SUPPORT" }),
    opt("unknown", "Пока не знаю", "I don’t know yet", { type: null })
  ];

  const Q8 = [
    opt("plan", "Составить план", "Make a plan", { step: L("Запишите три действия, которые приблизят вас к цели.", "Write down three actions that will bring you closer to your goal.") }),
    opt("time", "Выделить время в календаре", "Set aside time in my calendar", { step: L("Выберите одно свободное окно для первого действия.", "Choose one free slot for your first action.") }),
    opt("small", "Сделать небольшой шаг", "Take a small step", { step: L("Выберите одно посильное действие и выполните его.", "Choose one manageable action and do it.") }),
    opt("info", "Найти ресурсы или информацию", "Find resources or information", { step: L("Запишите недостающий ресурс и найдите один источник.", "Write down the resource you are missing and find one source.") }),
    opt("distraction", "Убрать отвлекающие факторы", "Remove distractions", { step: L("Определите одно отвлечение и сократите его.", "Identify one distraction and reduce it.") }),
    opt("support", "Найти поддержку", "Find support", { step: L("Определите, какая помощь нужна, и обратитесь к одному человеку.", "Work out what help you need and reach out to one person.") }),
    opt("metric", "Определить показатель результата", "Define a measure of the result", { step: L("Выберите один показатель и запишите исходное значение.", "Choose one indicator and write down its starting value.") }),
    opt("default", "Пока не знаю — предложите мне шаг", "I don’t know yet — suggest a step for me", { step: null })
  ];

  const QUESTIONS = [
    { key: "q1", title: L("В какой сфере вы хотите достичь результата?", "In which area do you want to achieve a result?"),
      hint: L("Выберите одну сферу.", "Choose one area.") },
    { key: "q2", title: L("Какого результата вы хотите достичь?", "What result do you want to achieve?"),
      hint: L("Выберите цель или сформулируйте свою.", "Choose a goal or put your own into words.") },
    { key: "q3", title: L("К какому сроку вы хотите достичь результата?", "By when do you want to achieve the result?"),
      hint: L("Выберите один вариант.", "Choose one option."), options: Q3 },
    { key: "q4", title: L("На каком этапе вы сейчас находитесь?", "What stage are you at now?"),
      hint: L("Выберите один вариант.", "Choose one option."), options: Q4 },
    { key: "q5", title: L("Что чаще всего мешает вам двигаться к цели?", "What most often stops you from moving toward your goal?"),
      hint: L("Выберите одно главное препятствие.", "Choose the one main obstacle."), options: Q5 },
    { key: "q6", title: L("Сколько времени в неделю вы реально можете выделить?", "How much time per week can you realistically set aside?"),
      hint: L("Выберите один вариант.", "Choose one option."), options: Q6 },
    { key: "q7", title: L("Как вам удобнее организовывать работу над целью?", "How do you prefer to organize work on your goal?"),
      hint: L("Выберите один вариант.", "Choose one option."), options: Q7 },
    { key: "q8", title: L("С чего вы готовы начать уже на этой неделе?", "What are you ready to start with this week?"),
      hint: L("Выберите один вариант.", "Choose one option."), options: Q8 }
  ];

  // ---------------------------------------------------------------- methods

  // "exercise" labels are own copy: the source asks for a short exercise or field
  // but does not supply the wording.
  const METHODS = {
    M01: { source: 1, name: L("Конкретная цель", "Specific goal"),
      text: L("Сформулируйте результат, который можно проверить. Запишите, что именно должно измениться, к какому сроку и по какому показателю вы это поймёте.",
        "Describe a result that can be checked. Write down what exactly should change, by when, and which indicator will show it."),
      exercise: L("Что изменится, к какому сроку и по какому показателю", "What will change, by when, and which indicator will show it") },
    M02: { source: 2, name: L("Если — то", "If — then"),
      text: L("Свяжите действие с конкретной ситуацией. Заполните: «Если наступит [ситуация], то я сделаю [действие]». Выберите условие, которое действительно встречается в вашей жизни.",
        "Link an action to a specific situation. Fill in: “If [situation] happens, then I will do [action].” Choose a condition that really occurs in your life."),
      exercise: L("Если наступит…, то я сделаю…", "If … happens, then I will …") },
    M03: { source: 3, name: L("WOOP", "WOOP"),
      text: L("Запишите желание, лучший результат, главное внутреннее препятствие и ответ на него. Формула: «Если возникнет [препятствие], то я [действие]». Выберите осуществимую цель.",
        "Write down your wish, the best outcome, the main inner obstacle, and your response to it. The formula: “If [obstacle] arises, then I will [action].” Choose an achievable goal."),
      exercise: L("Если возникнет…, то я…", "If … arises, then I will …") },
    M04: { source: 4, name: L("Отслеживание прогресса", "Progress tracking"),
      text: L("Выберите один показатель, запишите исходное значение и регулярно отмечайте результат. Сравнивайте план и факт; при необходимости меняйте подход.",
        "Choose one indicator, write down its starting value, and record the result regularly. Compare plan and actual; change your approach if needed."),
      exercise: L("Мой показатель и день, когда я его отмечаю", "My indicator and the day I record it") },
    M05: { source: 5, name: L("Формирование привычки", "Habit building"),
      text: L("Выберите небольшое повторяемое действие и стабильный контекст. Отмечайте выполнение. Если пропустили, вернитесь к следующему подходящему случаю.",
        "Choose a small, repeatable action and a stable context. Mark when you do it. If you miss one, return at the next suitable opportunity."),
      exercise: L("Моё действие и его стабильный контекст", "My action and its stable context") },
    M06: { source: null, name: L("Декомпозиция", "Breaking it down"),
      text: L("Разделите цель на несколько промежуточных результатов. Выберите ближайший этап и запишите до трёх посильных задач.",
        "Divide the goal into several intermediate results. Choose the nearest stage and write down up to three manageable tasks."),
      exercise: L("Промежуточные результаты на пути к цели", "Intermediate results on the way to the goal") },
    M07: { source: null, name: L("Временные блоки", "Time blocks"),
      text: L("Выберите реальные окна в календаре. Назначьте каждой задаче время и оставьте резерв на изменения.",
        "Choose real slots in your calendar. Give each task a time and leave a reserve for changes."),
      exercise: L("Мои окна на этой неделе", "My slots this week") },
    M08: { source: null, name: L("Минимальное действие", "Minimum action"),
      text: L("Определите самый маленький полезный шаг, который сможете сделать даже в загруженный день. Если нужен отдых — перенесите действие.",
        "Define the smallest useful step you can take even on a busy day. If you need rest, move the action to another time."),
      exercise: L("Мой самый маленький полезный шаг", "My smallest useful step") },
    M09: { source: null, name: L("Партнёр по цели", "Goal partner"),
      text: L("Попросите о конкретной добровольной поддержке. Договоритесь о формате обратной связи и дате следующей сверки.",
        "Ask for specific, voluntary support. Agree on the form of feedback and the date of the next check-in."),
      exercise: L("О чём я попрошу и в каком формате", "What I will ask for and in what form") },
    M10: { source: null, name: L("Еженедельный обзор", "Weekly review"),
      text: L("Раз в неделю ответьте: что получилось, что помешало, что изменить? Выберите следующий приоритет.",
        "Once a week, answer: what worked, what got in the way, what should change? Choose the next priority."),
      exercise: L("Мой день и время для обзора", "My day and time for the review") }
  };

  const SOURCES = {
    1: { cite: L("Epton, Currie & Armitage (2017). Goal setting: систематический обзор и метаанализ.", "Epton, Currie & Armitage (2017). Goal setting: systematic review and meta-analysis."), url: "https://doi.org/10.1037/ccp0000260" },
    2: { cite: L("Gollwitzer & Sheeran (2006). Implementation intentions: метаанализ.", "Gollwitzer & Sheeran (2006). Implementation intentions: meta-analysis."), url: "https://doi.org/10.1016/S0065-2601(06)38002-1" },
    3: { cite: L("Wang et al. (2021). Mental contrasting + implementation intentions: метаанализ.", "Wang et al. (2021). Mental contrasting + implementation intentions: meta-analysis."), url: "https://doi.org/10.3389/fpsyg.2021.565202" },
    4: { cite: L("Harkin et al. (2016). Monitoring goal progress: метаанализ.", "Harkin et al. (2016). Monitoring goal progress: meta-analysis."), url: "https://doi.org/10.1037/bul0000025" },
    5: { cite: L("Lally et al. (2010). Habit formation: исследование повторения и автоматизма.", "Lally et al. (2010). Habit formation: a study of repetition and automaticity."), url: "https://doi.org/10.1002/ejsp.674" }
  };

  // ---------------------------------------------------------------- templates

  const field = (id, ru, en) => ({ id, label: L(ru, en) });

  // tracker.kind:
  //   weeks — one row per week of the starter cycle, first column is the week number
  //   free  — four open rows that are not tied to weeks
  //   days  — one row per weekday, the same table is reused every week
  //   marks — a circle for each day of the starter cycle
  const TEMPLATES = {
    FOCUS: {
      name: "FOCUS", title: L("Планер фокуса", "Focus Planner"),
      result: L("По вашим ответам сейчас полезнее всего уточнить цель, выбрать приоритет и разбить работу на посильные этапы.",
        "Based on your answers, what will help most right now is clarifying the goal, choosing a priority, and breaking the work into manageable stages."),
      short: L("Уточнить цель, выбрать приоритет и разбить работу на этапы.", "Clarify the goal, choose a priority, and break the work into stages."),
      methods: ["M01", "M06", "M10"],
      firstStep: L("Запишите один критерий, по которому поймёте, что приблизились к цели.", "Write down one criterion that will tell you that you are closer to your goal."),
      weeks: [
        L("Уточните результат и одну контрольную точку", "Clarify the result and one checkpoint"),
        L("Выберите до трёх задач ближайшего этапа", "Choose up to three tasks for the nearest stage"),
        L("Выполните приоритетные задачи и проверьте их пользу", "Complete the priority tasks and check whether they helped"),
        L("Подведите итоги и выберите следующий этап", "Review the results and choose the next stage")
      ],
      fields: [
        field("criterion", "Мой критерий успеха", "My success criterion"),
        field("stage", "Ближайший этап", "The nearest stage"),
        field("actions", "Три приоритетных действия", "Three priority actions"),
        field("drop", "От чего временно откажусь", "What I will set aside for now")
      ],
      tracker: { kind: "weeks", columns: [L("Неделя", "Week"), L("Приоритет", "Priority"), L("Результат", "Result"), L("Что изменить", "What to change")] }
    },
    DISCIPLINE: {
      name: "DISCIPLINE", title: L("Планер дисциплины", "Discipline Planner"),
      result: L("По вашим ответам вам может помочь система регулярных действий, которая не зависит только от мотивации.",
        "Based on your answers, a system of regular actions that does not rely on motivation alone may help you."),
      short: L("Выстроить систему регулярных действий.", "Build a system of regular actions."),
      methods: ["M02", "M05", "M04"],
      firstStep: L("Выберите одно повторяемое действие и привяжите его к привычному событию.", "Choose one repeatable action and attach it to a familiar event."),
      weeks: [
        L("Выберите посильное действие и триггер", "Choose a manageable action and a trigger"),
        L("Повторяйте действие в выбранном контексте", "Repeat the action in the chosen context"),
        L("Проверьте регулярность и упростите то, что мешает", "Check your consistency and simplify whatever gets in the way"),
        L("Оцените выполнение и настройте следующий цикл", "Assess how it went and adjust the next cycle")
      ],
      fields: [
        field("action", "Регулярное действие", "Regular action"),
        field("ifthen", "Если… то…", "If… then…"),
        field("minimum", "Минимум на сложный день", "Minimum for a hard day"),
        field("indicator", "Показатель регулярности", "Consistency indicator")
      ],
      tracker: { kind: "marks", columns: [],
        note: L("Отмечайте только запланированные действия. Ежедневное выполнение не требуется.", "Mark only the actions you planned. You don’t have to do them every day.") }
    },
    TIME_ENERGY: {
      name: "TIME & ENERGY", title: L("Планер времени и ресурсов", "Time and Resources Planner"),
      result: L("По вашим ответам важно встроить цель в реальный график и сохранить ресурс для восстановления.",
        "Based on your answers, it is important to fit the goal into your real schedule and keep some capacity for recovery."),
      short: L("Встроить цель в реальный график и сохранить силы.", "Fit the goal into your real schedule and save your energy."),
      methods: ["M07", "M08", "M02"],
      firstStep: L("Найдите одно доступное окно в календаре и выберите посильную задачу.", "Find one available slot in your calendar and choose a manageable task."),
      weeks: [
        L("Определите недельный ресурс и одно окно", "Define your weekly capacity and one slot"),
        L("Повторите доступный формат и предусмотрите резерв", "Repeat the format that works and allow for a reserve"),
        L("Сравните запланированную и фактическую нагрузку", "Compare the planned and the actual load"),
        L("Скорректируйте график с учётом отдыха", "Adjust the schedule with rest in mind")
      ],
      fields: [
        field("time", "Доступное время", "Available time"),
        field("task", "Приоритетная задача", "Priority task"),
        field("reserve", "Резервное окно", "Reserve slot"),
        field("minimum", "Минимум на загруженный день", "Minimum for a busy day"),
        field("rest", "Время на отдых", "Time for rest")
      ],
      tracker: { kind: "days", columns: [L("День", "Day"), L("Временное окно", "Time slot"), L("Задача", "Task"), L("Резерв", "Reserve")],
        note: L("Возвращайтесь к этой таблице каждую неделю.", "Come back to this table every week.") }
    },
    MOMENTUM: {
      name: "MOMENTUM", title: L("Планер преодоления препятствий", "Overcoming Obstacles Planner"),
      result: L("По вашим ответам стоит заранее подготовиться к трудностям и сделать возвращение к плану проще.",
        "Based on your answers, it is worth preparing for difficulties in advance and making it easier to return to your plan."),
      short: L("Подготовиться к трудностям и легче возвращаться к плану.", "Prepare for difficulties and return to the plan more easily."),
      methods: ["M03", "M08", "M10"],
      firstStep: L("Запишите одно повторяющееся препятствие и посильный ответ на него.", "Write down one recurring obstacle and a manageable response to it."),
      weeks: [
        L("Заполните четыре поля WOOP", "Fill in the four WOOP fields"),
        L("Попробуйте подготовленный ответ в подходящей ситуации", "Try the prepared response in a suitable situation"),
        L("Отметьте, что помогло, и скорректируйте план", "Note what helped and adjust the plan"),
        L("Сформулируйте сценарий возвращения после перерыва", "Describe how you will return after a break")
      ],
      fields: [
        field("wish", "Желание", "Wish"),
        field("outcome", "Желаемый результат", "Desired outcome"),
        field("obstacle", "Внутреннее препятствие", "Inner obstacle"),
        field("response", "Если оно возникнет, я…", "If it arises, I will…"),
        field("return", "Что сделаю после перерыва", "What I will do after a break")
      ],
      tracker: { kind: "free", columns: [L("Препятствие", "Obstacle"), L("Мой ответ", "My response"), L("Что получилось", "What happened"), L("Корректировка", "Adjustment")] }
    },
    PROGRESS: {
      name: "PROGRESS", title: L("Планер результата", "Results Planner"),
      result: L("По вашим ответам вам может помочь более понятная система измерения прогресса и регулярная корректировка действий.",
        "Based on your answers, a clearer way of measuring progress and regular adjustment of your actions may help you."),
      short: L("Измерять прогресс и корректировать действия.", "Measure progress and adjust your actions."),
      methods: ["M04", "M01", "M10"],
      firstStep: L("Выберите один показатель и зафиксируйте его исходное значение.", "Choose one indicator and record its starting value."),
      weeks: [
        L("Зафиксируйте текущую точку и критерий результата", "Record where you are now and the criterion for the result"),
        L("Выполняйте выбранные действия и отмечайте показатель", "Carry out the chosen actions and record the indicator"),
        L("Сравните план и факт, измените один элемент", "Compare plan and actual, then change one element"),
        L("Оцените динамику и назначьте следующую контрольную точку", "Assess the trend and set the next checkpoint")
      ],
      fields: [
        field("start", "Исходное значение", "Starting value"),
        field("target", "Целевой показатель", "Target indicator"),
        field("checkpoint", "Дата контрольной точки", "Checkpoint date"),
        field("change", "Что изменю при отсутствии прогресса", "What I will change if there is no progress")
      ],
      tracker: { kind: "weeks", columns: [L("Неделя", "Week"), L("План", "Plan"), L("Факт", "Actual"), L("Следующее действие", "Next action")] }
    },
    SUPPORT: {
      name: "SUPPORT", title: L("Планер с системой поддержки", "Support System Planner"),
      result: L("По вашим ответам полезно организовать поддержку и обратную связь, сохраняя самостоятельность в работе над целью.",
        "Based on your answers, it would help to organize support and feedback while keeping ownership of the work on your goal."),
      short: L("Организовать поддержку и обратную связь.", "Organize support and feedback."),
      methods: ["M09", "M04", "M01"],
      firstStep: L("Определите, какая помощь вам нужна, и выберите человека, к которому можно обратиться.", "Work out what help you need and choose a person you can turn to."),
      weeks: [
        L("Сформулируйте конкретную просьбу о поддержке", "Put a specific request for support into words"),
        L("Договоритесь о добровольной сверке и выполните действие", "Agree on a voluntary check-in and complete the action"),
        L("Обсудите прогресс либо проведите самостоятельный обзор", "Discuss your progress or do a review on your own"),
        L("Оцените, какая поддержка работает, и обновите договорённость", "Assess which support works and update the agreement")
      ],
      fields: [
        field("help", "Какая помощь нужна", "What help I need"),
        field("who", "Кто может помочь", "Who can help"),
        field("self", "Что я делаю самостоятельно", "What I do on my own"),
        field("when", "Когда сверяем прогресс", "When we check progress"),
        field("backup", "Резервный вариант", "Backup option")
      ],
      tracker: { kind: "free", columns: [L("Дата сверки", "Check-in date"), L("Мои действия", "My actions"), L("Обратная связь", "Feedback"), L("Следующий шаг", "Next step")] }
    }
  };

  // ---------------------------------------------------------------- interface

  const UI = {
    brand: L("NATELA DZALAMIDZE / 2027", "NATELA DZALAMIDZE / 2027"),
    docTitle: L("От целей к действиям — Natela Dzalamidze / 2027", "From goals to action — Natela Dzalamidze / 2027"),
    langLabel: L("Язык", "Language"),
    toContent: L("Перейти к содержанию", "Skip to content"),

    // landing
    h1a: L("От целей", "From goals"),
    h1b: L("к действиям", "to action"),
    intro: L("Персональный планер от Нателы Дзаламидзе.", "A personal planner from Natela Dzalamidze."),
    body: L("Выберите одну важную цель на 2027 год, ответьте на восемь вопросов и получите план действий с инструментами, подходящими для вашей ситуации.",
      "Choose one important goal for 2027, answer eight questions, and get an action plan with tools that suit your situation."),
    cta: L("Создать свой план", "Create my plan"),
    underCta: L("8 вопросов · Бесплатно · Без регистрации", "8 questions · Free · No sign-up"),
    linkHow: L("Как это работает", "How it works"),
    linkMethod: L("О методологии", "About the methodology"),
    linkData: L("Хранение данных", "Data storage"),

    // stored plan prompts
    unfinished: L("Вы уже начали создавать свой план. Хотите продолжить?", "You have already started creating your plan. Would you like to continue?"),
    resume: L("Продолжить", "Continue"),
    restart: L("Начать заново", "Start over"),
    finished: L("Ваш план готов. Вернуться к нему?", "Your plan is ready. Go back to it?"),
    openPlan: L("Открыть мой план", "Open my plan"),
    createNew: L("Создать новый", "Create a new one"),

    // questionnaire
    questionOf: L("Вопрос {n} из 8", "Question {n} of 8"),
    back: L("Назад", "Back"),
    next: L("Далее", "Next"),
    getPlan: L("Получить мой план", "Get my plan"),
    detailLabel: L("Добавьте цифры или детали, если хотите", "Add numbers or details if you like"),
    // own copy
    customLabel: L("Опишите свою цель", "Describe your goal"),
    customRequired: L("Обязательное поле, до 150 символов", "Required, up to 150 characters"),
    charsLeft: L("Осталось символов: {n}", "Characters left: {n}"),
    otherLabel: L("Уточните, если хотите", "Add a detail if you like"),
    limitLabel: L("Уточните свой лимит в минутах, если хотите", "Refine your limit in minutes if you like"),
    limitError: L("Введите целое число от 5 до 59 или оставьте поле пустым.", "Enter a whole number from 5 to 59 or leave the field empty."),
    dateLabel: L("Выберите дату", "Choose a date"),
    dateRange: L("С сегодняшнего дня до 31 декабря 2027", "From today to 31 December 2027"),
    dateChosen: L("Выбрано: {d}", "Selected: {d}"),
    dateInvalid: L("Эта дата уже недоступна. Выберите другую.", "This date is no longer available. Choose another one."),
    prevMonth: L("Предыдущий месяц", "Previous month"),
    nextMonth: L("Следующий месяц", "Next month"),
    monthLabel: L("Месяц", "Month"),
    yearOver: L("2027 год завершён, поэтому срок в этом планере выбрать нельзя.", "2027 is over, so this planner can no longer set a deadline."),

    // tie (own copy)
    tieTitle: L("Какой формат вам ближе?", "Which format suits you better?"),
    tieHint: L("По вашим ответам одинаково подходят несколько планеров. Выберите один.", "Based on your answers, several planners suit you equally well. Choose one."),

    // dialogs
    resetText: L("Начать новый план? Сначала сохраните текущий PDF: ответы будут заменены.", "Start a new plan? Save your current PDF first: your answers will be replaced."),
    cancel: L("Отмена", "Cancel"),
    deleteText: L("Удалить ответы и рабочие записи из этого браузера?", "Delete your answers and working notes from this browser?"),
    deleteConfirm: L("Удалить данные", "Delete data"),
    // own copy
    changeText: L("По новым ответам вам подходит другой планер: {t}. Его рабочие поля и трекер заменят текущие записи. Сначала вы можете сохранить текущий PDF.",
      "Your new answers point to a different planner: {t}. Its working fields and tracker will replace your current entries. You can save your current PDF first."),
    changeSave: L("Сохранить текущий PDF", "Save the current PDF"),
    changeConfirm: L("Перейти к новому плану", "Go to the new plan"),

    // storage
    footerStorage: L("Ваши ответы и рабочие записи сохраняются в этом браузере. Вы можете удалить их в любой момент.", "Your answers and working notes are saved in this browser. You can delete them at any time."),
    deleteCta: L("Удалить мои данные", "Delete my data"),
    storageOff: L("В этом браузере не удалось сохранить прогресс. Вы можете продолжить и скачать результат, но после закрытия ответы могут исчезнуть.",
      "This browser could not save your progress. You can continue and download the result, but your answers may disappear after you close it."),

    // result
    resultTitle: L("Ваш персональный план готов", "Your personal plan is ready"),
    goal: L("Цель", "Goal"),
    deadline: L("Срок", "Deadline"),
    obstacle: L("Препятствие", "Obstacle"),
    time: L("Доступное время", "Available time"),
    deadlineOpen: L("Срок уточняется", "Deadline to be decided"),
    download: L("Скачать мой планер (PDF)", "Download my planner (PDF)"),
    editAnswers: L("Изменить ответы", "Edit answers"),
    another: L("Создать план для другой цели", "Create a plan for another goal"),
    generating: L("Формируем ваш PDF…", "Creating your PDF…"),
    pdfError: L("Не удалось сохранить PDF. Попробуйте ещё раз или откройте страницу в обычном браузере.", "Could not save the PDF. Try again or open this page in a regular browser."),
    retry: L("Повторить", "Try again"),
    // own copy
    pdfReady: L("PDF сформирован. Если загрузка не началась, откройте файл вручную:", "The PDF has been created. If the download did not start, open the file manually:"),
    pdfOpen: L("Открыть PDF", "Open the PDF"),
    methodsTitle: L("Ваши инструменты", "Your tools"),
    nearTitle: L("Ближайший план", "Your near-term plan"),
    firstStepTitle: L("Первый шаг", "First step"),
    example: L("Например: {x}.", "For example: {x}."),
    source: L("Исследование", "Research"),
    practical: L("Практический инструмент", "Practical tool"),
    week: L("Неделя {n}", "Week {n}"),
    weeklyLimit: L("Недельный лимит", "Weekly limit"),
    limitedLoad: L("Одна задача в неделю. Остальное можно перенести.", "One task a week. The rest can wait."),
    sessions: L("Не больше {n} мин. в неделю: {s} × {m} мин.", "No more than {n} min a week: {s} × {m} min."),
    sessionsOpen: L("До трёх сессий по 10–15 минут в неделю.", "Up to three sessions of 10–15 minutes a week."),
    cycleNote: L("Это стартовый цикл, а не обещание достичь цели за это время.", "This is a starter cycle, not a promise that you will reach the goal in this time."),
    cycleDays: L("Стартовый цикл: {n} дн., {r}", "Starter cycle: {n} days, {r}"),
    cycleOneDay: L("Стартовый цикл: 1 день, {r}", "Starter cycle: 1 day, {r}"),
    resourceTitle: L("Сначала — ресурсы и срок", "Resources and deadline first"),
    resourceText: L("Запишите, какие ресурсы нужны для цели, что уже есть и чего не хватает. Затем пересмотрите срок с учётом того, что доступно.",
      "Write down which resources the goal needs, what you already have, and what is missing. Then review the deadline in light of what is available."),
    prepTitle: L("Подготовительный этап", "Preparatory stage"),
    prepUnknown: L("Срок пока не выбран. Используйте стартовый цикл, чтобы уточнить результат и оценить ресурсы, а затем назначьте дату.",
      "There is no deadline yet. Use the starter cycle to clarify the result and assess your resources, then set a date."),
    prepShort: L("До срока меньше четырёх недель. Считайте это время подготовкой: выберите один промежуточный результат и при необходимости пересмотрите срок.",
      "The deadline is less than four weeks away. Treat this time as preparation: choose one intermediate result and review the deadline if needed."),

    // working area
    workTitle: L("Рабочая страница", "Working page"),
    workHint: L("Необязательно. Всё, что вы запишете здесь, попадёт в PDF.", "Optional. Everything you write here goes into the PDF."),
    criterion: L("Мой критерий результата", "My criterion for the result"),
    exercises: L("Упражнения", "Exercises"),
    fields: L("Рабочие поля", "Working fields"),
    tracker: L("Трекер", "Tracker"),
    adjust: L("Еженедельная корректировка", "Weekly adjustment"),
    notes: L("Заметки", "Notes"),
    rowOf: L("Строка {n}", "Row {n}"),
    dayOf: L("День {n}, {d}", "Day {n}, {d}"),

    // final message
    final: L("Большая цель начинается с маленького действия. Возвращайтесь к этому плану, отмечайте свой прогресс и меняйте подход, когда это необходимо. Важно не идеально следовать расписанию, а продолжать двигаться в выбранном направлении.",
      "A big goal begins with a small action. Come back to this plan, mark your progress, and change your approach when you need to. What matters is not following the schedule perfectly but continuing to move in the direction you have chosen."),
    signature: L("Натела Дзаламидзе", "Natela Dzalamidze"),
    instagram: L("Больше о дисциплине и достижении целей", "More about discipline and achieving goals"),
    instagramMissing: L("Внутренняя пометка: ссылка на Instagram ещё не добавлена", "Internal note: the Instagram link has not been added yet"),
    disclaimer: L("Этот планер — инструмент самостоятельного планирования. Он использует подходы, изученные в исследованиях поведения, и практические инструменты. Правила выбора формата не проходили научную валидацию. Это не психологическая или медицинская диагностика. Результат зависит от ваших обстоятельств и действий.",
      "This planner is a self-planning tool. It uses approaches studied in behavioral research as well as practical tools. The rules for choosing a format have not been scientifically validated. This is not a psychological or medical diagnosis. The result depends on your circumstances and actions."),
    limitsTitle: L("Об ограничениях", "Limitations"),
    sourcesTitle: L("Исследования", "Research"),

    // PDF page names
    pdf1: L("Ваш план", "Your plan"),
    pdf2: L("Ваши инструменты", "Your tools"),
    pdf3: L("От целей к действиям", "From goals to action"),
    pdf4: L("Рабочая страница", "Working page"),
    toHome: L("На главную", "Back to the start")
  };

  // Information views (own copy, based on sections 01, 05, 06, 09 and 10).
  const INFO = {
    how: {
      title: UI.linkHow,
      steps: [
        { name: L("Вопросы", "Questions"), text: L("Вы выбираете одну цель и отвечаете на восемь вопросов: о сроке, этапе, препятствии, времени и удобном способе работы.",
          "You choose one goal and answer eight questions about your deadline, stage, obstacle, time, and preferred way of working.") },
        { name: L("План", "Plan"), text: L("По ответам планер выбирает один из шести форматов, три метода и первый шаг. Цель не оценивается, а переводится в конкретные действия.",
          "Based on your answers, the planner selects one of six formats, three methods, and a first step. It doesn’t judge the goal; it turns it into specific actions.") },
        { name: L("PDF", "PDF"), text: L("Вы скачиваете планер в формате PDF. Для другой цели можно создать новый план.",
          "You download the planner as a PDF. You can create a new plan for another goal.") }
      ]
    },
    method: {
      title: UI.linkMethod,
      lead: L("Планер подбирает формат по заранее заданным правилам. Одинаковые ответы всегда дают одинаковый результат.",
        "The planner selects a format using fixed rules. The same answers always lead to the same result."),
      rules: [
        L("Главный сигнал — препятствие, которое вы выбрали. Затем учитываются этап, доступное время и удобный способ работы.", "The main signal is the obstacle you chose. Then the planner considers your stage, available time, and preferred way of working."),
        L("Сфера, цель, срок и первый шаг не влияют на выбор формата. Они делают план персональным.", "The area, goal, deadline, and first step don’t affect the choice of format. They make the plan personal."),
        L("Тексты, которые вы пишете сами, не анализируются.", "The text you write yourself is not analyzed.")
      ],
      researched: L("Методы, изученные в исследованиях", "Methods studied in research"),
      practical: L("Практические инструменты", "Practical tools"),
      practicalNote: L("Эти инструменты помогают организовать работу. В планере они не представлены как отдельные научно подтверждённые методики.",
        "These tools help you organize your work. The planner does not present them as separately validated scientific methods."),
      habitNote: L("Привычка формируется у всех с разной скоростью. Планер не обещает, что она появится за 30 дней.",
        "Habits form at a different pace for everyone. The planner does not promise that one will appear in 30 days.")
    },
    data: {
      title: UI.linkData,
      items: [
        L("В этом браузере хранятся ваши ответы, готовый план, рабочие записи, отметки трекера и выбранный язык.", "This browser stores your answers, your finished plan, working notes, tracker marks, and language choice."),
        L("Планер ничего не отправляет на сервер, не использует аналитику и не передаёт тексты искусственному интеллекту.", "The planner sends nothing to a server, uses no analytics, and does not pass your text to artificial intelligence."),
        L("Кнопка «Удалить мои данные» стирает всё перечисленное. Скачанные PDF остаются на вашем устройстве: удалите их отдельно.", "The “Delete my data” button erases everything listed above. Downloaded PDFs stay on your device; delete them separately."),
        L("Любой, кто пользуется этим браузером, может увидеть сохранённый план. На чужом устройстве удалите данные после работы.", "Anyone who uses this browser can see the saved plan. On a shared device, delete your data when you finish.")
      ],
      links: L("Ссылки на исследования открывают внешние сайты только по вашему нажатию.", "Research links open external sites only when you click them.")
    }
  };

  const MONTHS = {
    ru: ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
    ruGen: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  };
  // Monday first.
  const WEEKDAYS = {
    ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  };

  NP.content = { TYPES, CUSTOM, CUSTOM_LABEL, CUSTOM_EXAMPLE, AREAS, QUESTIONS, Q3, Q4, Q5, Q6, Q7, Q8,
    METHODS, SOURCES, TEMPLATES, UI, INFO, MONTHS, WEEKDAYS };
})(window.NP = window.NP || {});
