import type { PathKey } from '../en/path'

/**
 * Български — „Твоят път“: Светлина, нива, дневният ритуал, космическият
 * подарък, задачите и шестте нови настроения. Без мъжки/женски форми към
 * потребителя: настроенията и етапите са съществителни.
 */
export const path: Record<PathKey, string> = {
  /* ---- шестте нови настроения ---- */
  'mood.inspired': 'Вдъхновение',
  'mood.loving': 'Любов',
  'mood.grateful': 'Благодарност',
  'mood.lonely': 'Самота',
  'mood.frustrated': 'Раздразнение',
  'mood.overwhelmed': 'Претоварване',
  'mood.phrase.inspired': 'Вдъхновение и творчество',
  'mood.phrase.loving': 'Любов и отворено сърце',
  'mood.phrase.grateful': 'Благодарност и пълнота',
  'mood.phrase.lonely': 'Самота или отдалеченост',
  'mood.phrase.frustrated': 'Раздразнение или гняв',
  'mood.phrase.overwhelmed': 'Претоварване',
  'mood.preview.inspired': 'ще дадем посока на искрата — творческа, плавна практика',
  'mood.preview.loving': 'ще отворим сърцето още повече — тонове за Сърцето и доброта',
  'mood.preview.grateful': 'ще следваме небето с благодарност — медитация за благодарност',
  'mood.preview.lonely': 'първо топлина — дишане за Сърцето и медитация на любяща доброта',
  'mood.preview.frustrated': 'изпусни го с издишването — освобождаващо дишане, после нещо стабилно',
  'mood.preview.overwhelmed': 'едно по едно — дишане 4-7-8 и бавно сканиране на тялото',
  'rx.arriving.inspired': 'вдъхновението е силно',
  'rx.arriving.loving': 'сърцето ти е отворено',
  'rx.arriving.grateful': 'в теб има благодарност',
  'rx.arriving.lonely': 'усещаш самота',
  'rx.arriving.frustrated': 'раздразнението се трупа',
  'rx.arriving.overwhelmed': 'всичко ти идва в повече',

  /* ---- проверката: „за какво е?“ и писменият отговор ---- */
  'mood.aboutQ': 'За какво е?',
  'mood.about.love': 'Любов',
  'mood.about.work': 'Работа',
  'mood.about.family': 'Семейство',
  'mood.about.health': 'Здраве',
  'mood.about.money': 'Пари',
  'mood.about.sleep': 'Сън',
  'mood.about.none': 'Нищо конкретно',
  'mood.moonLine': 'Луна в {sign} · {element}',
  'mood.el.fire': 'огън',
  'mood.el.earth': 'земя',
  'mood.el.air': 'въздух',
  'mood.el.water': 'вода',
  'mood.yourPractice': 'Твоята практика: {preview}',
  'mood.earn': '+{n} ✦ Светлина',

  /* ---- Светлина и нива ---- */
  'path.light': 'Светлина',
  'path.lightN': '{n} Светлина',
  'path.levelN': 'Ниво {n}',
  'path.levelOf': 'Ниво {n} · {chakra}',
  'path.toNext': 'Още {n} Светлина до {next}',
  'path.luminary': 'Сияние {n}',
  'path.title.0': 'Търсене',
  'path.title.1': 'Мечта',
  'path.title.2': 'Разпалване',
  'path.title.3': 'Изцеление',
  'path.title.4': 'Глас',
  'path.title.5': 'Прозрение',
  'path.title.6': 'Оракул',
  'path.title.luminary': 'Сияние',
  'path.streakN': '{n} поредни дни',
  'path.yourPath': 'Твоят път',
  'path.today': '+{n} днес',

  /* ---- дневният ритуал ---- */
  'ritual.title': 'Днешният ритуал',
  'ritual.sub': 'Три малки стъпки. Завърши ги, за да отвориш космическия си подарък.',
  'ritual.step.mood': 'Отбележи настроението си',
  'ritual.step.card': 'Изтегли своята карта',
  'ritual.step.practice': 'Едноминутна практика',
  'ritual.open': 'Отвори космическия подарък',
  'ritual.done': 'Ритуалът е завършен',
  'ritual.gotLight': 'Подаръкът ти даде +{n} Светлина',
  'ritual.next': 'Следващият подарък се отваря в полунощ',
  'ritual.tomorrow': 'Утре',

  /* ---- космическият подарък ---- */
  'gift.eyebrow': 'Космически подарък',
  'gift.tap': 'Докосни, за да отвориш',
  'gift.light': '+{n} Светлина',
  'gift.rare': 'Рядък подарък — двойна Светлина',
  'gift.body': 'За това, че дойде днес. Пътят ти става все по-светъл.',
  'gift.cta': 'Продължи',

  /* ---- ново ниво ---- */
  'lvl.eyebrow': 'Ново ниво',
  'lvl.newTitle': 'Нов етап: {title}',
  'lvl.unlocked': 'Отключено: {item}',
  'lvl.next': 'Следва: {chakra} при {n} Светлина',
  'lvl.cta': 'Продължи',
  'lvl.wear': 'Носи новото сияние',

  /* ---- сияния на аурата („Твоят път“) ---- */
  'glow.title': 'Сияние на аурата',
  'glow.hint': 'Всяко ниво отключва едно',
  'glow.natural': 'Естествено',
  'glow.locked': 'Ниво {n}',
  'glow.ember': 'Жар',
  'glow.sun': 'Слънце',
  'glow.rose': 'Роза',
  'glow.lapis': 'Лазурит',
  'glow.indigo': 'Индиго',
  'glow.crown': 'Корона',
  'unlock.ember': 'Аура с отблясък на жар',
  'unlock.sun': 'Слънчево сияние на аурата',
  'unlock.rose': 'Розово сияние на аурата',
  'unlock.lapis': 'Лазурно сияние на аурата',
  'unlock.indigo': 'Индигово сияние на аурата',
  'unlock.crown': 'Позлатена корона на аурата',

  /* ---- Пътят на начинаещия ---- */
  'quest.title': 'Пътят на начинаещия',
  'quest.sub': '{done} от {total} готови · бонус Светлина за всяка',
  'quest.birth-time': 'Добави часа на раждане',
  'quest.first-practice': 'Завърши първата си практика',
  'quest.notifications': 'Включи известията',
  'quest.first-card': 'Изтегли първата си карта',
  'quest.first-note': 'Напиши бележка при отбелязване на настроението',
  'quest.all-practices': 'Опитай и четирите вида практика',
  'quest.three-rituals': 'Завърши 3 дневни ритуала',
  'quest.done': 'Задачата е изпълнена',

  /* ---- раздел „Ти“ ---- */
  'you.yourChart': 'Твоята карта',
}
