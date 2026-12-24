// Xayoliy Shimoliy Atlantika dengiz ob-havo ma'lumotlari (8 orol x 4 fasl)
// Navigatsiya uchun emas — barcha ko'rsatkichlar badiiy va to'qimadir.

export const WEATHER_SEASONS = [
  { id: 'spring', label: 'Bahor' },
  { id: 'summer', label: 'Yoz' },
  { id: 'autumn', label: 'Kuz' },
  { id: 'winter', label: 'Qish' },
];

export const WEATHER_BY_ISLAND = {
  lornwick: {
    spring: { condition: 'Tiniq va shabadali', airTemp: 9, seaTemp: 7, windSpeed: 7, windDir: 'G‘ShG‘', windDeg: 295, waveHeight: 1.3, visibility: 16, tide: 'Ko‘tarilmoqda', sailingNote: 'Mayin g‘arbiy shabada — mayoq tepasidan Corren tomlari tiniq ko‘rinadi.' },
    summer: { condition: 'Ochiq va quyoshli', airTemp: 15, seaTemp: 12, windSpeed: 4, windDir: 'G‘', windDeg: 270, waveHeight: 0.6, visibility: 22, tide: 'Eng baland', sailingNote: 'Tinch suv — tonggi palubadan dengiz qushlarini kuzatish uchun qulay.' },
    autumn: { condition: 'O‘zgaruvchan bulutli', airTemp: 10, seaTemp: 10, windSpeed: 10, windDir: 'ShG‘', windDeg: 320, waveHeight: 1.9, visibility: 11, tide: 'Qaytmoqda', sailingNote: 'Kuchayayotgan shabada — shamol o‘tkazmaydigan kurtkani unutmang.' },
    winter: { condition: 'Tumanli va shamolli', airTemp: 4, seaTemp: 6, windSpeed: 13, windDir: 'Sh', windDeg: 10, waveHeight: 2.6, visibility: 5, tide: 'Eng past', sailingNote: 'Burun atrofida kuchli to‘lqin — qalin issiq kiyim tavsiya etiladi.' },
  },
  irren: {
    spring: { condition: 'Och quyoshli', airTemp: 10, seaTemp: 8, windSpeed: 5, windDir: 'ShSh', windDeg: 35, waveHeight: 0.8, visibility: 19, tide: 'Eng past', sailingNote: 'Past suv qaytishida yarim oy sohili keng va tekis ochiladi.' },
    summer: { condition: 'Iliq va sokin', airTemp: 17, seaTemp: 14, windSpeed: 3, windDir: 'Sh', windDeg: 0, waveHeight: 0.4, visibility: 24, tide: 'Ko‘tarilmoqda', sailingNote: 'Sokin ko‘rfaz — chig‘anoq qidirish uchun eng yaxshi tong.' },
    autumn: { condition: 'Yengil tumanli', airTemp: 11, seaTemp: 11, windSpeed: 8, windDir: 'ShG‘', windDeg: 305, waveHeight: 1.2, visibility: 12, tide: 'Qaytmoqda', sailingNote: 'Qumtepa ortidagi nonvoyxona hidi qirg‘oqqacha yetib keladi.' },
    winter: { condition: 'Sovuq va tiniq', airTemp: 5, seaTemp: 7, windSpeed: 11, windDir: 'ShSh', windDeg: 40, waveHeight: 2.0, visibility: 8, tide: 'Eng baland', sailingNote: 'Qirg‘oq sovuqroq, lekin novvoyxona tepasidagi xona issiq bo‘ladi.' },
  },
  corren: {
    spring: { condition: 'Shabadali osmon', airTemp: 10, seaTemp: 8, windSpeed: 6, windDir: 'Shq', windDeg: 95, waveHeight: 0.9, visibility: 15, tide: 'Ko‘tarilmoqda', sailingNote: 'Bandargoh panada — baliqchi qayiqlar sokin chiqib ketadi.' },
    summer: { condition: 'Yorug‘ va tinch', airTemp: 16, seaTemp: 13, windSpeed: 4, windDir: 'JShq', windDeg: 130, waveHeight: 0.5, visibility: 20, tide: 'Eng baland', sailingNote: 'Kechki oqshom uzoq davom etadi; bandargoh devorida sayr qiling.' },
    autumn: { condition: 'Mayda yomg‘irli', airTemp: 10, seaTemp: 10, windSpeed: 9, windDir: 'Shq', windDeg: 85, waveHeight: 1.4, visibility: 9, tide: 'Qaytmoqda', sailingNote: 'Yomg‘ir yog‘sa soat xonasidagi ovozli arxivga kirib isining.' },
    winter: { condition: 'Bulutli va salqin', airTemp: 4, seaTemp: 6, windSpeed: 12, windDir: 'ShShq', windDeg: 55, waveHeight: 2.2, visibility: 6, tide: 'Eng past', sailingNote: 'Tarozi xonasidagi issiq baliq sho‘rvasi ayni muddao.' },
  },
  'vey-fell': {
    spring: { condition: 'Tepalikda tuman', airTemp: 7, seaTemp: 7, windSpeed: 8, windDir: 'J', windDeg: 180, waveHeight: 1.2, visibility: 9, tide: 'Qaytmoqda', sailingNote: 'Pastki qirg‘oq sokin, dovon ustida esa bulut tez siljiydi.' },
    summer: { condition: 'O‘zgaruvchan quyosh', airTemp: 14, seaTemp: 12, windSpeed: 6, windDir: 'JG‘', windDeg: 225, waveHeight: 0.7, visibility: 18, tide: 'Ko‘tarilmoqda', sailingNote: 'Tushdan keyin tizma ochilib, uzoqdagi bandargoh ko‘rinadi.' },
    autumn: { condition: 'Shamolli va bulutli', airTemp: 8, seaTemp: 9, windSpeed: 11, windDir: 'G‘', windDeg: 265, waveHeight: 1.8, visibility: 7, tide: 'Eng baland', sailingNote: 'Archanzor nam bo‘ladi — mustahkam etik kiyib chiqing.' },
    winter: { condition: 'Qor uchqunli', airTemp: 2, seaTemp: 5, windSpeed: 14, windDir: 'ShG‘', windDeg: 330, waveHeight: 2.5, visibility: 4, tide: 'Eng past', sailingNote: 'Pochta mashinasi jadvalini bandargoh idorasidan aniqlashtiring.' },
  },
  dulse: {
    spring: { condition: 'Tuzli shabada', airTemp: 9, seaTemp: 8, windSpeed: 7, windDir: 'G‘', windDeg: 280, waveHeight: 1.1, visibility: 15, tide: 'Eng past', sailingNote: 'Quritish omborlari eshiklari ochiq — dengiz hidi kuchli.' },
    summer: { condition: 'Iliq shamolli', airTemp: 16, seaTemp: 13, windSpeed: 5, windDir: 'JG‘', windDeg: 235, waveHeight: 0.6, visibility: 21, tide: 'Ko‘tarilmoqda', sailingNote: 'Yog‘och to‘sinlardagi qizg‘ish yaproqlar quyoshda yaltiraydi.' },
    autumn: { condition: 'Nam va salqin', airTemp: 10, seaTemp: 10, windSpeed: 9, windDir: 'G‘', windDeg: 260, waveHeight: 1.6, visibility: 10, tide: 'Qaytmoqda', sailingNote: 'Tushki kartoshka sho‘rvasi uchun tarozi idorasiga erta kiring.' },
    winter: { condition: 'Kuchli shamolli', airTemp: 4, seaTemp: 6, windSpeed: 13, windDir: 'G‘ShG‘', windDeg: 290, waveHeight: 2.4, visibility: 6, tide: 'Eng baland', sailingNote: 'Sohil to‘lqinli — gerbariy daftarini tomosha qilish uchun qulay kun.' },
  },
  tarra: {
    spring: { condition: 'Mayin va quyoshli', airTemp: 11, seaTemp: 9, windSpeed: 4, windDir: 'JG‘', windDeg: 215, waveHeight: 0.6, visibility: 20, tide: 'Ko‘tarilmoqda', sailingNote: 'Olma gullari endigina ochila boshlaydi — juda sokin safar.' },
    summer: { condition: 'Sokin va iliq', airTemp: 18, seaTemp: 14, windSpeed: 3, windDir: 'J', windDeg: 170, waveHeight: 0.3, visibility: 24, tide: 'Eng baland', sailingNote: 'Ichki bo‘g‘oz oynadek silliq — bog‘da tushlik qilishga zo‘r.' },
    autumn: { condition: 'Salqin va tiniq', airTemp: 12, seaTemp: 11, windSpeed: 6, windDir: 'JShq', windDeg: 145, waveHeight: 0.9, visibility: 16, tide: 'Qaytmoqda', sailingNote: 'Olma sharbati siqish mavsumi — bog‘ devori hali iliq.' },
    winter: { condition: 'Sokin bulutli', airTemp: 6, seaTemp: 7, windSpeed: 8, windDir: 'JG‘', windDeg: 210, waveHeight: 1.3, visibility: 10, tide: 'Eng past', sailingNote: 'Tashqi bo‘g‘ozlarga nisbatan ancha pana va yumshoq iqlim.' },
  },
  holm: {
    spring: { condition: 'Yengil shudringli', airTemp: 9, seaTemp: 8, windSpeed: 4, windDir: 'Sh', windDeg: 15, waveHeight: 0.5, visibility: 14, tide: 'Eng baland', sailingNote: 'Tongda qamishzor sokin — qush ovozlari uzoqdan eshitiladi.' },
    summer: { condition: 'Juda tinch', airTemp: 16, seaTemp: 13, windSpeed: 3, windDir: 'ShShq', windDeg: 50, waveHeight: 0.3, visibility: 22, tide: 'Ko‘tarilmoqda', sailingNote: 'Kuzatuv xonasida birinchi soatni olib, qarqara qushlarni kuting.' },
    autumn: { condition: 'Qamishli tuman', airTemp: 10, seaTemp: 10, windSpeed: 7, windDir: 'Shq', windDeg: 80, waveHeight: 0.8, visibility: 8, tide: 'Qaytmoqda', sailingNote: 'Tuman orasida eshitish arxividagi tonggi yozuvlarni tinglang.' },
    winter: { condition: 'Sovuq va jimjit', airTemp: 3, seaTemp: 6, windSpeed: 9, windDir: 'Sh', windDeg: 350, waveHeight: 1.2, visibility: 7, tide: 'Eng past', sailingNote: 'Issiq termos va jun qo‘lqopni bandargohga chiqishdan oldin tayyorlang.' },
  },
  brack: {
    spring: { condition: 'Tiniq va ko‘pikli', airTemp: 9, seaTemp: 8, windSpeed: 8, windDir: 'Shq', windDeg: 100, waveHeight: 1.4, visibility: 17, tide: 'Qaytmoqda', sailingNote: 'Ravoq ostidagi oq ko‘pik suratkashlar va rassomlar uchun ayni muddao.' },
    summer: { condition: 'Yorug‘ shabadali', airTemp: 15, seaTemp: 13, windSpeed: 5, windDir: 'JShq', windDeg: 135, waveHeight: 0.8, visibility: 23, tide: 'Ko‘tarilmoqda', sailingNote: 'Qoya yo‘lagidan narigi orollar ko‘rinib turadi.' },
    autumn: { condition: 'Keskin to‘lqinli', airTemp: 9, seaTemp: 10, windSpeed: 11, windDir: 'Shq', windDeg: 90, waveHeight: 2.1, visibility: 11, tide: 'Eng baland', sailingNote: 'Bosmaxona xonasi issiq va quruq — ravoq suratini bosib ko‘ring.' },
    winter: { condition: 'Shiddatli va bulutli', airTemp: 4, seaTemp: 6, windSpeed: 14, windDir: 'ShShq', windDeg: 65, waveHeight: 2.9, visibility: 5, tide: 'Eng past', sailingNote: 'Kuchli to‘lqin — qoya panjarasida ehtiyotkorlik bilan harakatlaning.' },
  },
};

export function getWeather(islandId, seasonId = 'spring') {
  const byIsland = WEATHER_BY_ISLAND[islandId] || WEATHER_BY_ISLAND.lornwick;
  return byIsland[seasonId] || byIsland.spring;
}
