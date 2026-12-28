import type { PathKey } from '../en/path'

/**
 * Polski — „Twoja ścieżka”: Światło, poziomy, codzienny rytuał, kosmiczny
 * prezent, zadania i sześć nowych nastrojów. Nastroje bez rodzaju (przysłówki
 * i rzeczowniki), tak jak sześć pierwszych.
 */
export const path: Record<PathKey, string> = {
  /* ---- sześć nowych nastrojów ---- */
  'mood.inspired': 'Natchnienie',
  'mood.loving': 'Czułość',
  'mood.grateful': 'Wdzięczność',
  'mood.lonely': 'Samotność',
  'mood.frustrated': 'Frustracja',
  'mood.overwhelmed': 'Przytłoczenie',
  'mood.phrase.inspired': 'Natchnienie i twórczość',
  'mood.phrase.loving': 'Czułość i otwarte serce',
  'mood.phrase.grateful': 'Wdzięczność i pełnia',
  'mood.phrase.lonely': 'Samotność lub oddalenie',
  'mood.phrase.frustrated': 'Frustracja lub złość',
  'mood.phrase.overwhelmed': 'Przytłoczenie',
  'mood.preview.inspired': 'damy iskrze kierunek — twórcza, płynna praktyka',
  'mood.preview.loving': 'otworzymy serce jeszcze bardziej — tony Serca i życzliwość',
  'mood.preview.grateful': 'pójdziemy za niebem z wdzięcznością — medytacja wdzięczności',
  'mood.preview.lonely': 'najpierw ciepło — oddech Serca i medytacja miłującej dobroci',
  'mood.preview.frustrated': 'wypuść to z wydechem — oddech uwalniający, potem coś stabilnego',
  'mood.preview.overwhelmed': 'jedna rzecz naraz — oddech 4-7-8 i powolne skanowanie ciała',
  'rx.arriving.inspired': 'z natchnieniem',
  'rx.arriving.loving': 'z miłością',
  'rx.arriving.grateful': 'z wdzięcznością',
  'rx.arriving.lonely': 'z poczuciem samotności',
  'rx.arriving.frustrated': 'z frustracją',
  'rx.arriving.overwhelmed': 'z przytłoczeniem',

  /* ---- meldunek ---- */
  'mood.aboutQ': 'Czego to dotyczy?',
  'mood.about.love': 'Miłość',
  'mood.about.work': 'Praca',
  'mood.about.family': 'Rodzina',
  'mood.about.health': 'Zdrowie',
  'mood.about.money': 'Pieniądze',
  'mood.about.sleep': 'Sen',
  'mood.about.none': 'Nic konkretnego',
  'mood.moonLine': 'Księżyc: {sign} · {element}',
  'mood.el.fire': 'ogień',
  'mood.el.earth': 'ziemia',
  'mood.el.air': 'powietrze',
  'mood.el.water': 'woda',
  'mood.yourPractice': 'Twoja praktyka: {preview}',
  'mood.earn': '+{n} ✦ Światła',

  /* ---- Światło i poziomy ---- */
  'path.light': 'Światło',
  'path.lightN': '{n} Światła',
  'path.levelN': 'Poziom {n}',
  'path.levelOf': 'Poziom {n} · {chakra}',
  'path.toNext': '{n} Światła do: {next}',
  'path.luminary': 'Świetlistość {n}',
  'path.title.0': 'Poszukiwanie',
  'path.title.1': 'Marzenie',
  'path.title.2': 'Płomień',
  'path.title.3': 'Uzdrowienie',
  'path.title.4': 'Głos',
  'path.title.5': 'Wizja',
  'path.title.6': 'Wyrocznia',
  'path.title.luminary': 'Świetlistość',
  'path.streakN': 'Seria: {n} dni',
  'path.yourPath': 'Twoja ścieżka',
  'path.today': '+{n} dziś',

  /* ---- dzisiejszy rytuał ---- */
  'ritual.title': 'Dzisiejszy rytuał',
  'ritual.sub': 'Trzy małe kroki. Ukończ je, by otworzyć kosmiczny prezent.',
  'ritual.step.mood': 'Zamelduj nastrój',
  'ritual.step.card': 'Wylosuj kartę',
  'ritual.step.practice': 'Praktyka na 1 minutę',
  'ritual.open': 'Otwórz kosmiczny prezent',
  'ritual.done': 'Rytuał ukończony',
  'ritual.gotLight': 'Prezent dał +{n} Światła',
  'ritual.next': 'Kolejny prezent otworzy się o północy',
  'ritual.tomorrow': 'Jutro',

  /* ---- kosmiczny prezent ---- */
  'gift.eyebrow': 'Kosmiczny prezent',
  'gift.tap': 'Dotknij, by otworzyć',
  'gift.light': '+{n} Światła',
  'gift.rare': 'Rzadki prezent — podwójne Światło',
  'gift.body': 'Za dzisiejszą obecność. Twoja ścieżka jaśnieje.',
  'gift.cta': 'Dalej',

  /* ---- nowy poziom ---- */
  'lvl.eyebrow': 'Nowy poziom',
  'lvl.newTitle': 'Nowy tytuł: {title}',
  'lvl.unlocked': 'Odblokowano: {item}',
  'lvl.next': 'Dalej: {chakra} przy {n} Światła',
  'lvl.cta': 'Dalej',
  'lvl.wear': 'Załóż nowy blask',

  /* ---- blaski aury ---- */
  'glow.title': 'Blask aury',
  'glow.hint': 'Każdy poziom odblokowuje jeden',
  'glow.natural': 'Naturalny',
  'glow.locked': 'Poziom {n}',
  'glow.ember': 'Żar',
  'glow.sun': 'Słońce',
  'glow.rose': 'Róża',
  'glow.lapis': 'Lazuryt',
  'glow.indigo': 'Indygo',
  'glow.crown': 'Korona',
  'unlock.ember': 'Blask aury Żar',
  'unlock.sun': 'Blask aury Słońce',
  'unlock.rose': 'Blask aury Róża',
  'unlock.lapis': 'Blask aury Lazuryt',
  'unlock.indigo': 'Blask aury Indygo',
  'unlock.crown': 'Złota aura Korony',

  /* ---- ścieżka początkującego ---- */
  'quest.title': 'Pierwsze kroki',
  'quest.sub': '{done} z {total} · bonusowe Światło za każde',
  'quest.birth-time': 'Dodaj godzinę urodzenia',
  'quest.first-practice': 'Ukończ pierwszą praktykę',
  'quest.notifications': 'Włącz powiadomienia',
  'quest.first-card': 'Wylosuj pierwszą kartę',
  'quest.first-note': 'Dodaj notatkę do meldunku',
  'quest.all-practices': 'Wypróbuj wszystkie 4 rodzaje praktyk',
  'quest.three-rituals': 'Ukończ 3 codzienne rytuały',
  'quest.done': 'Zadanie wykonane',

  /* ---- karta Ty ---- */
  'you.yourChart': 'Twój horoskop',
}
