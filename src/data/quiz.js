export const QUIZ_QUESTIONS = [
  {
    id: 'rhythm',
    prompt: 'Sizga qaysi tonggi ritm ko‘proq yoqadi?',
    options: [
      {
        label: 'Mayoq zinapoyasidan ufqni kuzatib, non hididan uyg‘onish',
        weights: { lornwick: 3, corren: 1, brack: 1 },
      },
      {
        label: 'Sohil qumida sekin yurib, to‘lqin olib kelgan izni topish',
        weights: { irren: 3, dulse: 1, holm: 1 },
      },
      {
        label: 'Shamolli bog‘da yoki baland tog‘ so‘qmog‘ida chuqur nafas olish',
        weights: { 'vey-fell': 3, tarra: 2 },
      },
      {
        label: 'Qamishzor sukunatida daftar ochib, mayda tafsilotlarni yozish',
        weights: { holm: 3, brack: 2, dulse: 1 },
      },
    ],
  },
  {
    id: 'scenery',
    prompt: 'Qaysi manzara sizni uzoqroq ushlab qoladi?',
    options: [
      {
        label: 'Qora qoya ustidagi oq minora va jez durbin',
        weights: { lornwick: 3, brack: 2 },
      },
      {
        label: 'Qizil qayiqlar, eski soat xonasi va yog‘och to‘sinlar',
        weights: { corren: 3, dulse: 2 },
      },
      {
        label: 'Bulutga kirib ketgan dovon va olma daraxtlari soyasi',
        weights: { 'vey-fell': 3, tarra: 3 },
      },
      {
        label: 'Oq chig‘anoqli ko‘rfaz va bazalt dengiz ravog‘i',
        weights: { irren: 3, brack: 2, holm: 1 },
      },
    ],
  },
  {
    id: 'weather',
    prompt: 'Qanday dengiz ob-havosi kayfiyatingizga yaqin?',
    options: [
      {
        label: 'Shaffof shabada va kumush ufq ko‘rinadigan salqin tong',
        weights: { lornwick: 2, irren: 2, brack: 2 },
      },
      {
        label: 'Yengil tuzli shamol va oftobda quritilgan suv o‘tlari hidi',
        weights: { dulse: 3, corren: 2 },
      },
      {
        label: 'Qalin tuman tushib, hamma tovushni yumshatadigan kun',
        weights: { 'vey-fell': 3, holm: 2 },
      },
      {
        label: 'Iliq kuzgi quyosh va sokin qo‘ltiq nuri',
        weights: { tarra: 3, corren: 1, holm: 1 },
      },
    ],
  },
  {
    id: 'keepsake',
    prompt: 'Safardan o‘zingiz bilan qanday xotira olib qaytmoqchisiz?',
    options: [
      {
        label: 'Eski kema daftaridan buklangan qog‘oz yoki muhrli otkritka',
        weights: { lornwick: 2, corren: 2, brack: 2 },
      },
      {
        label: 'Ko‘k chiziqli chig‘anoq va issiq novvoyxona noni hidi',
        weights: { irren: 3, tarra: 1 },
      },
      {
        label: 'Suv rangi bilan bo‘yalgan jun parcha yoki olma quruq bargi',
        weights: { dulse: 3, tarra: 3 },
      },
      {
        label: 'Qushlar ovozi yozilgan sahifa va plyonkadan olingan kadr',
        weights: { holm: 3, 'vey-fell': 2, brack: 1 },
      },
    ],
  },
];

export const QUIZ_REASONS = {
  lornwick: 'Sizga baland ufq, tartibli daftarlar va tonggi dengiz chirog‘i yaqin. Lornwick minorasi va shisha galereyasi aynan shunday sokin kuzatish uchun.',
  irren: 'Siz nozik tafsilotlarni, iliq novvoyxona hidini va ochiq sohil kengligini qadrlaysiz. Irren’ning chig‘anoqli yarim oyi sizni darhol o‘ziga tortadi.',
  corren: 'Sizni jonli bandargoh, qo‘l mehnati va vaqt sekinlashadigan kichik xonalar ilhomlantiradi. Corren’ning qizil qayiqlariga ism yozilgan devorlari sizga mos.',
  'vey-fell': 'Siz tumanli tepaliklar va keng ko‘rinishlardan kuch olasiz. Vey Fell dovonidagi archanzor so‘qmoq va suratlar javoni siz uchun yaratilgandek.',
  dulse: 'Sizga dengiz tuzi, an’anaviy hunar va sodda iliqlik yoqadi. Dulse’ning qirmizi quritish to‘sinlari va ombor suhbati sizga juda manzur bo‘ladi.',
  tarra: 'Siz yumshoq kuzgi nur, egilgan daraxtlar va xotirjam mehmondo‘stlikni tanlaysiz. Tarra’ning olma bog‘lari va iliq noni sizga uydek tuyuladi.',
  holm: 'Sizga eng avvalo sukunat, kuzatuv va ichki xotirjamlik muhim. Holm qamishzoridagi kuzatuv xonasida soatlar sezilmay o‘tib ketadi.',
  brack: 'Siz keskin qoya shakllari, dengiz ko‘pigi va bosma san’atini sevasiz. Brack’ning bazalt ravog‘i va yog‘och qolib ustaxonasi sizni hayratga soladi.',
};
