import { UZBEKISTAN_MFY_BY_REGION } from './uzbekistanMfyData';

export interface UzbekistanDistrict {
  name: string;
  lat: number;
  lng: number;
  mfys: string[];
}

export interface UzbekistanRegion {
  id: string;
  name: string;
  centerLat: number;
  centerLng: number;
  /** SVG polygon path in normalized 1000x650 Uzbekistan map canvas */
  svgPath: string;
  labelX: number;
  labelY: number;
  districts: UzbekistanDistrict[];
}

export const UZBEKISTAN_BOUNDS = {
  minLng: 55.9,
  maxLng: 73.2,
  minLat: 37.1,
  maxLat: 45.6,
  width: 1000,
  height: 650,
} as const;

export const APPEAL_PURPOSES: { id: string; label: Record<'uz' | 'ru' | 'kaa', string> }[] = [
  {
    id: 'offense_report',
    label: {
      uz: "Huquqbuzarlik haqida xabar berish",
      ru: "Сообщить о правонарушении",
      kaa: "Huqıqbuzarlıq haqqında xabar beriw",
    },
  },
  {
    id: 'public_order',
    label: {
      uz: "Jamoat tartibi buzilishi",
      ru: "Нарушение общественного порядка",
      kaa: "Jámiyetlik tártipti buzıw",
    },
  },
  {
    id: 'traffic_accident',
    label: {
      uz: "Yo'l-transport hodisasi yoki qoidabuzarlik",
      ru: "ДТП или нарушение ПДД",
      kaa: "Jol-transport hádiysesi yamasa qaǵıydabuzarlıq",
    },
  },
  {
    id: 'property_fraud',
    label: {
      uz: "Firibgarlik yoki mulkiy zarar",
      ru: "Мошенничество или имущественный ущерб",
      kaa: "Aldawshılıq yamasa múliklik zıyan",
    },
  },
  {
    id: 'domestic_threat',
    label: {
      uz: "Oilaviy zo'ravonlik yoki tahdid",
      ru: "Бытовое насилие или угроза",
      kaa: "Shańaraqlıq zorlıq yamasa qorqıtıw",
    },
  },
  {
    id: 'official_complaint',
    label: {
      uz: "Shoshilinch yordam / Boshqa murojaat",
      ru: "Срочная помощь / Другое обращение",
      kaa: "Tez járdem / Basqa múrájat",
    },
  },
];

const RAW_UZBEKISTAN_REGIONS: UzbekistanRegion[] = [
  {
    id: 'qoraqalpogiston',
    name: "Qoraqalpog'iston Respublikasi",
    centerLat: 42.8,
    centerLng: 59.1,
    svgPath: "M 54,178 L 104,132 L 154,104 L 222,102 L 266,158 L 288,205 L 332,238 L 352,276 L 315,314 L 272,332 L 224,330 L 185,296 L 138,292 L 96,262 L 62,226 Z",
    labelX: 190,
    labelY: 222,
    districts: [
      { name: "Nukus shahri", lat: 42.4619, lng: 59.6166, mfys: ["Do'stlik MFY", "Jipek joli MFY", "Qumbiz ovul MFY", "Turan MFY", "Shayx Abbaz MFY"] },
      { name: "Amudaryo tumani", lat: 42.1167, lng: 60.05, mfys: ["Mang'it MFY", "Qipchoq MFY", "Beshariq MFY", "Oq oltin MFY"] },
      { name: "Beruniy tumani", lat: 41.6911, lng: 60.7525, mfys: ["Beruniy MFY", "Shabboz MFY", "Do'stlik MFY", "Navoiy MFY"] },
      { name: "Bo'zatov tumani", lat: 43.01, lng: 59.35, mfys: ["Bo'zatov MFY", "Aspantay MFY", "Erkindaryo MFY"] },
      { name: "Chimboy tumani", lat: 42.9333, lng: 59.7833, mfys: ["Chimboy MFY", "Baxitli MFY", "Qizil o'zak MFY"] },
      { name: "Ellikqal'a tumani", lat: 41.8833, lng: 61.0333, mfys: ["Bo'ston MFY", "Guldursin MFY", "Qilchinoq MFY"] },
      { name: "Kegeyli tumani", lat: 42.7767, lng: 59.6078, mfys: ["Kegeyli MFY", "Xalqabad MFY", "Jalpaq jap MFY"] },
      { name: "Mo'ynoq tumani", lat: 43.7683, lng: 59.0214, mfys: ["Mo'ynoq MFY", "Tik o'zak MFY", "Uchsoy MFY"] },
      { name: "Nukus tumani", lat: 42.58, lng: 59.56, mfys: ["Oqmang'it MFY", "Kerder MFY", "Samanbay MFY"] },
      { name: "Qanliko'l tumani", lat: 42.8333, lng: 59.0, mfys: ["Qanliko'l MFY", "Navro'z MFY", "Altinko'l MFY"] },
      { name: "Qorao'zak tumani", lat: 43.025, lng: 60.0167, mfys: ["Qorao'zak MFY", "Madaniyat MFY", "Berdaq MFY"] },
      { name: "Qo'ng'irot tumani", lat: 43.0425, lng: 58.85, mfys: ["Qo'ng'irot MFY", "Oltinko'l MFY", "Jasliq MFY"] },
      { name: "Shumanay tumani", lat: 42.6333, lng: 58.9333, mfys: ["Shumanay MFY", "Begjap MFY", "Diyxanabad MFY"] },
      { name: "Taxiatosh tumani", lat: 42.33, lng: 59.58, mfys: ["Taxiatosh MFY", "Keneges MFY", "Naymanko'l MFY"] },
      { name: "Taxtako'pir tumani", lat: 43.02, lng: 60.29, mfys: ["Taxtako'pir MFY", "Qo'ng'irotko'l MFY", "Beltau MFY"] },
      { name: "To'rtko'l tumani", lat: 41.55, lng: 61.0, mfys: ["To'rtko'l MFY", "Kaltaminor MFY", "Shooraxan MFY"] },
      { name: "Xo'jayli tumani", lat: 42.4, lng: 59.45, mfys: ["Xo'jayli MFY", "Vodnik MFY", "Sarishungil MFY"] },
    ],
  },
  {
    id: 'xorazm',
    name: "Xorazm viloyati",
    centerLat: 41.52,
    centerLng: 60.62,
    svgPath: "M 224,330 L 272,332 L 315,314 L 348,342 L 332,374 L 284,386 L 236,368 Z",
    labelX: 288,
    labelY: 356,
    districts: [
      { name: "Urganch shahri", lat: 41.55, lng: 60.6333, mfys: ["Al-Xorazmiy MFY", "Jaloliddin Manguberdi MFY", "Navbahor MFY", "Temiryo'lchi MFY"] },
      { name: "Xiva shahri", lat: 41.3783, lng: 60.3639, mfys: ["Ichan qal'a MFY", "Dishan qal'a MFY", "Mevaston MFY"] },
      { name: "Bog'ot tumani", lat: 41.3667, lng: 60.8167, mfys: ["Bog'ot MFY", "Dehqonbozor MFY", "Qulonqorabog' MFY"] },
      { name: "Gurlan tumani", lat: 41.845, lng: 60.3919, mfys: ["Gurlan MFY", "Vazir MFY", "Do'simbiy MFY"] },
      { name: "Qo'shko'pir tumani", lat: 41.5333, lng: 60.35, mfys: ["Qo'shko'pir MFY", "Xadra MFY", "O'zbekyop MFY"] },
      { name: "Shovot tumani", lat: 41.655, lng: 60.3025, mfys: ["Shovot MFY", "Katqal'a MFY", "Chig'atoy MFY"] },
      { name: "Tuproqqal'a tumani", lat: 41.22, lng: 61.32, mfys: ["Pitnak MFY", "Saidlar MFY", "Muhabbat MFY"] },
      { name: "Urganch tumani", lat: 41.57, lng: 60.56, mfys: ["Qorovul MFY", "Chakkasholikor MFY", "G'oybu MFY"] },
      { name: "Xazorasp tumani", lat: 41.3167, lng: 61.0667, mfys: ["Xazorasp MFY", "Karvak MFY", "Beshta MFY"] },
      { name: "Xiva tumani", lat: 41.39, lng: 60.34, mfys: ["Gandimiyon MFY", "Soyot MFY", "Chinobod MFY"] },
      { name: "Xonqa tumani", lat: 41.4833, lng: 60.7833, mfys: ["Xonqa MFY", "Tomadurgadik MFY", "Madir MFY"] },
      { name: "Yangiariq tumani", lat: 41.3667, lng: 60.6, mfys: ["Yangiariq MFY", "Ostona MFY", "Kattabog' MFY"] },
      { name: "Yangibozor tumani", lat: 41.7167, lng: 60.5167, mfys: ["Yangibozor MFY", "Bo'zqal'a MFY", "Shirinkungirot MFY"] },
    ],
  },
  {
    id: 'navoiy',
    name: "Navoiy viloyati",
    centerLat: 41.8,
    centerLng: 64.6,
    svgPath: "M 332,238 L 418,215 L 520,224 L 566,278 L 578,358 L 535,408 L 474,405 L 416,374 L 348,342 L 315,314 L 352,276 Z",
    labelX: 462,
    labelY: 312,
    districts: [
      { name: "Navoiy shahri", lat: 40.0844, lng: 65.3792, mfys: ["Tinchlik MFY", "Kimyogar MFY", "Yoshlik MFY", "Me'mor MFY"] },
      { name: "Zarafshon shahri", lat: 41.5722, lng: 64.205, mfys: ["Oltin vodiy MFY", "Yulduz MFY", "Muruntau MFY"] },
      { name: "G'ozg'on shahri", lat: 40.51, lng: 65.41, mfys: ["G'ozg'on MFY", "Marmarobod MFY"] },
      { name: "Karmana tumani", lat: 40.1333, lng: 65.3667, mfys: ["Karmana MFY", "Malikrabot MFY", "Talqoq MFY"] },
      { name: "Konimex tumani", lat: 40.2833, lng: 65.15, mfys: ["Konimex MFY", "Sho'rtepa MFY", "Zafarobod MFY"] },
      { name: "Navbahor tumani", lat: 40.25, lng: 65.33, mfys: ["Beshrabot MFY", "Kalkonota MFY", "Yangiqo'rg'on MFY"] },
      { name: "Nurota tumani", lat: 40.5614, lng: 65.6886, mfys: ["Nurota MFY", "Chuya MFY", "Sentob MFY"] },
      { name: "Qiziltepa tumani", lat: 40.0333, lng: 64.85, mfys: ["Qiziltepa MFY", "Vang'ozi MFY", "Toshrabot MFY"] },
      { name: "Tomdi tumani", lat: 41.75, lng: 64.6167, mfys: ["Tomdibuloq MFY", "Shiyeli MFY", "Keregetau MFY"] },
      { name: "Uchquduq tumani", lat: 42.1567, lng: 63.5556, mfys: ["Uchquduq MFY", "Kokpatas MFY", "Mingbuloq MFY"] },
      { name: "Xatirchi tumani", lat: 40.0333, lng: 65.9667, mfys: ["Yangirabot MFY", "Langar MFY", "Zarafshon MFY"] },
    ],
  },
  {
    id: 'buxoro',
    name: "Buxoro viloyati",
    centerLat: 40.1,
    centerLng: 63.8,
    svgPath: "M 348,342 L 416,374 L 474,405 L 492,456 L 444,492 L 376,472 L 332,424 L 332,374 Z",
    labelX: 408,
    labelY: 426,
    districts: [
      { name: "Buxoro shahri", lat: 39.7747, lng: 64.4286, mfys: ["Ark MFY", "Sitorai Mohi Xosa MFY", "Fayzulla Xo'jayev MFY", "Otbozor MFY"] },
      { name: "Kogon shahri", lat: 39.7222, lng: 64.5517, mfys: ["Temiryo'lchi MFY", "Buxoroshoh MFY", "Amirobod MFY"] },
      { name: "Buxoro tumani", lat: 39.81, lng: 64.46, mfys: ["Galaosiyo MFY", "Rabotiqalmoq MFY", "Sheyxoncha MFY"] },
      { name: "G'ijduvon tumani", lat: 40.1, lng: 64.6833, mfys: ["G'ijduvon MFY", "Zarangari MFY", "Soktari MFY"] },
      { name: "Jondor tumani", lat: 39.74, lng: 64.18, mfys: ["Jondor MFY", "Dalmun MFY", "Aleli MFY"] },
      { name: "Kogon tumani", lat: 39.7, lng: 64.58, mfys: ["Bahouddin Naqshband MFY", "Tutikunda MFY", "Niyozhoji MFY"] },
      { name: "Olot tumani", lat: 39.4167, lng: 63.8, mfys: ["Olot MFY", "Chandir MFY", "Qirlishon MFY"] },
      { name: "Peshku tumani", lat: 40.03, lng: 64.39, mfys: ["Yangibozor MFY", "Afshona MFY", "Varaxsho MFY"] },
      { name: "Qorako'l tumani", lat: 39.5, lng: 63.85, mfys: ["Qorako'l MFY", "Sayyot MFY", "Bandboshi MFY"] },
      { name: "Qorovulbozor tumani", lat: 39.5, lng: 64.79, mfys: ["Qorovulbozor MFY", "Bo'ston MFY", "Jarqoq MFY"] },
      { name: "Romitan tumani", lat: 39.9333, lng: 64.3833, mfys: ["Romitan MFY", "Gazli MFY", "Sho'rcha MFY"] },
      { name: "Shofirkon tumani", lat: 40.1167, lng: 64.5, mfys: ["Shofirkon MFY", "Denov MFY", "Tezguzar MFY"] },
      { name: "Vobkent tumani", lat: 40.02, lng: 64.51, mfys: ["Vobkent MFY", "Kumushkent MFY", "Xayrabod MFY"] },
    ],
  },
  {
    id: 'samarqand',
    name: "Samarqand viloyati",
    centerLat: 39.75,
    centerLng: 66.5,
    svgPath: "M 535,408 L 578,358 L 644,368 L 656,422 L 620,456 L 560,452 Z",
    labelX: 598,
    labelY: 412,
    districts: [
      { name: "Samarqand shahri", lat: 39.6542, lng: 66.9597, mfys: ["Registon MFY", "Bog'i Baland MFY", "So'g'diyona MFY", "Sartepa MFY", "Kimyogarlar MFY"] },
      { name: "Kattaqo'rg'on shahri", lat: 39.8989, lng: 66.2561, mfys: ["Do'stlik MFY", "Alisher Navoiy MFY", "Ingichka MFY"] },
      { name: "Bulung'ur tumani", lat: 39.7667, lng: 67.2667, mfys: ["Bulung'ur MFY", "Kildon MFY", "Fozil Yo'ldosh MFY"] },
      { name: "Ishtixon tumani", lat: 39.9667, lng: 66.4833, mfys: ["Ishtixon MFY", "Mitan MFY", "Odil MFY"] },
      { name: "Jomboy tumani", lat: 39.7, lng: 67.1, mfys: ["Jomboy MFY", "Qang'li MFY", "Dehqonobod MFY"] },
      { name: "Kattaqo'rg'on tumani", lat: 39.91, lng: 66.28, mfys: ["Payshanba MFY", "Mundiyon MFY", "Kadan MFY"] },
      { name: "Narpay tumani", lat: 39.9333, lng: 65.9167, mfys: ["Oqtosh MFY", "Mirbozor MFY", "Chaqar MFY"] },
      { name: "Nurobod tumani", lat: 39.61, lng: 66.29, mfys: ["Nurobod MFY", "Jom MFY", "Sazag'on MFY"] },
      { name: "Oqdaryo tumani", lat: 39.85, lng: 66.75, mfys: ["Loyish MFY", "Dahbed MFY", "Kumushkent MFY"] },
      { name: "Pastdarg'om tumani", lat: 39.6333, lng: 66.65, mfys: ["Juma MFY", "Charxin MFY", "Go'zalkent MFY"] },
      { name: "Paxtachi tumani", lat: 39.9833, lng: 65.65, mfys: ["Ziyovuddin MFY", "Sultonobod MFY", "Toma MFY"] },
      { name: "Payariq tumani", lat: 39.9833, lng: 66.85, mfys: ["Payariq MFY", "Chelak MFY", "Imom al-Buxoriy MFY"] },
      { name: "Qo'shrabot tumani", lat: 40.2667, lng: 66.6833, mfys: ["Qo'shrabot MFY", "Zarmitan MFY", "Jo'sh MFY"] },
      { name: "Samarqand tumani", lat: 39.62, lng: 67.0, mfys: ["Gulobod MFY", "Konigil MFY", "Ohaliq MFY"] },
      { name: "Toyloq tumani", lat: 39.6, lng: 67.1167, mfys: ["Toyloq MFY", "Bog'izag'on MFY", "Sochak MFY"] },
      { name: "Urgut tumani", lat: 39.4022, lng: 67.2431, mfys: ["Urgut MFY", "Chorchinor MFY", "Qoratepa MFY"] },
    ],
  },
  {
    id: 'qashqadaryo',
    name: "Qashqadaryo viloyati",
    centerLat: 38.86,
    centerLng: 66.0,
    svgPath: "M 492,456 L 560,452 L 620,456 L 628,505 L 570,536 L 496,522 L 444,492 Z",
    labelX: 546,
    labelY: 492,
    districts: [
      { name: "Qarshi shahri", lat: 38.8606, lng: 65.7891, mfys: ["Qarshi MFY", "Shayxali MFY", "G'afur G'ulom MFY", "Navo MFY"] },
      { name: "Shahrisabz shahri", lat: 39.0578, lng: 66.8342, mfys: ["Oqsaroy MFY", "Dorut Tilovat MFY", "Zargarlik MFY"] },
      { name: "Chiroqchi tumani", lat: 39.0333, lng: 66.5667, mfys: ["Chiroqchi MFY", "Langar MFY", "Chiyal MFY"] },
      { name: "Dehqonobod tumani", lat: 38.35, lng: 66.4833, mfys: ["Karashina MFY", "Beshbuloq MFY", "Oqrabot MFY"] },
      { name: "G'uzor tumani", lat: 38.6208, lng: 66.2481, mfys: ["G'uzor MFY", "Sho'rtan MFY", "Qovchin MFY"] },
      { name: "Kasbi tumani", lat: 38.95, lng: 65.4167, mfys: ["Mug'lon MFY", "Maymanoq MFY", "Fazli MFY"] },
      { name: "Kitob tumani", lat: 39.1167, lng: 66.8833, mfys: ["Kitob MFY", "Varganza MFY", "Qaynar MFY"] },
      { name: "Koson tumani", lat: 39.0333, lng: 65.5833, mfys: ["Koson MFY", "Pudina MFY", "Guvalak MFY"] },
      { name: "Ko'kdala tumani", lat: 39.12, lng: 66.28, mfys: ["Yettitom MFY", "Ko'kdala MFY", "Chiyal MFY"] },
      { name: "Mirishkor tumani", lat: 38.85, lng: 65.25, mfys: ["Yangi Mirishkor MFY", "Pomuq MFY", "Jeynov MFY"] },
      { name: "Muborak tumani", lat: 39.2553, lng: 65.1528, mfys: ["Muborak MFY", "Qarliq MFY", "Sariqamish MFY"] },
      { name: "Nishon tumani", lat: 38.69, lng: 65.67, mfys: ["Yangi Nishon MFY", "Talimarjon MFY", "Nuriston MFY"] },
      { name: "Qamashi tumani", lat: 38.8167, lng: 66.4667, mfys: ["Qamashi MFY", "Qiziltepa MFY", "Chim MFY"] },
      { name: "Qarshi tumani", lat: 38.83, lng: 65.72, mfys: ["Beshkent MFY", "Xonobod MFY", "Batosh MFY"] },
      { name: "Shahrisabz tumani", lat: 39.04, lng: 66.86, mfys: ["Chorshanbe MFY", "Miraki MFY", "Hisorak MFY"] },
      { name: "Yakkabog' tumani", lat: 38.9769, lng: 66.6825, mfys: ["Yakkabog' MFY", "Esat MFY", "Tatar MFY"] },
    ],
  },
  {
    id: 'surxondaryo',
    name: "Surxondaryo viloyati",
    centerLat: 37.9,
    centerLng: 67.5,
    svgPath: "M 570,536 L 628,505 L 672,498 L 688,546 L 656,605 L 598,608 L 568,572 Z",
    labelX: 628,
    labelY: 558,
    districts: [
      { name: "Termiz shahri", lat: 37.2242, lng: 67.2783, mfys: ["Alpomish MFY", "At-Termiziy MFY", "Bog'ishamol MFY", "Yulduz MFY"] },
      { name: "Angor tumani", lat: 37.45, lng: 67.15, mfys: ["Angor MFY", "Tallimaron MFY", "Zang MFY"] },
      { name: "Bandixon tumani", lat: 37.85, lng: 67.38, mfys: ["Bandixon MFY", "Chinor MFY", "Qiziriq MFY"] },
      { name: "Boysun tumani", lat: 38.2061, lng: 67.2069, mfys: ["Boysun MFY", "Darband MFY", "Machay MFY"] },
      { name: "Denov tumani", lat: 38.2667, lng: 67.9, mfys: ["Denov MFY", "Sina MFY", "Hazorbog' MFY"] },
      { name: "Jarqo'rg'on tumani", lat: 37.5, lng: 67.4167, mfys: ["Jarqo'rg'on MFY", "Minor MFY", "Kakaydi MFY"] },
      { name: "Muzrabot tumani", lat: 37.36, lng: 66.85, mfys: ["Xalqobod MFY", "Beshqo'ton MFY", "Sopollitepa MFY"] },
      { name: "Oltinsoy tumani", lat: 38.18, lng: 67.72, mfys: ["Qarluq MFY", "Vaxshivor MFY", "Xo'jasoat MFY"] },
      { name: "Qiziriq tumani", lat: 37.62, lng: 67.18, mfys: ["Sariq MFY", "Zarbdor MFY", "Mehnatobod MFY"] },
      { name: "Qumqo'rg'on tumani", lat: 37.8167, lng: 67.6, mfys: ["Qumqo'rg'on MFY", "Elbayon MFY", "Oqqapchig'ay MFY"] },
      { name: "Sariosiyo tumani", lat: 38.41, lng: 67.95, mfys: ["Sariosiyo MFY", "Sharg'un MFY", "Sangardak MFY"] },
      { name: "Sherobod tumani", lat: 37.6667, lng: 67.0167, mfys: ["Sherobod MFY", "Pashxurt MFY", "Zarabog' MFY"] },
      { name: "Sho'rchi tumani", lat: 38.0167, lng: 67.7833, mfys: ["Sho'rchi MFY", "Baxtlitepa MFY", "Kushon MFY"] },
      { name: "Termiz tumani", lat: 37.27, lng: 67.35, mfys: ["Uchqizil MFY", "Pattakesar MFY", "Namuna MFY"] },
      { name: "Uzun tumani", lat: 38.34, lng: 68.02, mfys: ["Uzun MFY", "Bobotog' MFY", "Telpakchinor MFY"] },
    ],
  },
  {
    id: 'jizzax',
    name: "Jizzax viloyati",
    centerLat: 40.3,
    centerLng: 67.6,
    svgPath: "M 578,358 L 634,322 L 686,336 L 692,386 L 656,422 L 644,368 Z",
    labelX: 642,
    labelY: 362,
    districts: [
      { name: "Jizzax shahri", lat: 40.1158, lng: 67.8422, mfys: ["Sangzor MFY", "Zilol MFY", "Hamid Olimjon MFY", "Madaniyat MFY"] },
      { name: "Arnasoy tumani", lat: 40.48, lng: 68.02, mfys: ["G'oliblar MFY", "Aydarko'l MFY", "Bo'ston MFY"] },
      { name: "Baxmal tumani", lat: 39.73, lng: 67.98, mfys: ["O'smat MFY", "Baxmal MFY", "Muzbuloq MFY"] },
      { name: "Do'stlik tumani", lat: 40.525, lng: 68.0333, mfys: ["Do'stlik MFY", "Manas MFY", "Qahramon MFY"] },
      { name: "Forish tumani", lat: 40.46, lng: 66.85, mfys: ["Yangiqishloq MFY", "Bog'don MFY", "Uxum MFY"] },
      { name: "G'allaorol tumani", lat: 40.02, lng: 67.59, mfys: ["G'allaorol MFY", "Marjonbuloq MFY", "Qo'ytosh MFY"] },
      { name: "Mirzacho'l tumani", lat: 40.64, lng: 68.05, mfys: ["Gagarin MFY", "Toshkent MFY", "Yerjar MFY"] },
      { name: "Paxtakor tumani", lat: 40.315, lng: 67.954, mfys: ["Paxtakor MFY", "Chamanzor MFY", "Mingchinor MFY"] },
      { name: "Sharof Rashidov tumani", lat: 40.15, lng: 67.86, mfys: ["Uchtepa MFY", "Kuyovboshi MFY", "Ravalliq MFY"] },
      { name: "Yangiobod tumani", lat: 40.05, lng: 68.82, mfys: ["Balandchaqir MFY", "Sovot MFY", "Sarmich MFY"] },
      { name: "Zafarobod tumani", lat: 40.38, lng: 67.83, mfys: ["Zafarobod MFY", "Chimqo'rg'on MFY", "Yorqin MFY"] },
      { name: "Zarbdor tumani", lat: 40.08, lng: 68.18, mfys: ["Zarbdor MFY", "Bo'ston MFY", "Lalmikor MFY"] },
      { name: "Zomin tumani", lat: 39.96, lng: 68.395, mfys: ["Zomin MFY", "Dashtobod MFY", "Duoba MFY"] },
    ],
  },
  {
    id: 'sirdaryo',
    name: "Sirdaryo viloyati",
    centerLat: 40.55,
    centerLng: 68.7,
    svgPath: "M 686,336 L 724,332 L 732,382 L 692,386 Z",
    labelX: 708,
    labelY: 360,
    districts: [
      { name: "Guliston shahri", lat: 40.4897, lng: 68.7842, mfys: ["Taraqqiyot MFY", "Sayqal MFY", "Bahor MFY", "Do'stlik MFY"] },
      { name: "Shirin shahri", lat: 40.22, lng: 69.1, mfys: ["Farhod MFY", "Amir Temur MFY", "Vatanparvar MFY"] },
      { name: "Yangiyer shahri", lat: 40.275, lng: 68.8225, mfys: ["Shukrona MFY", "Navro'zobod MFY", "Binokor MFY"] },
      { name: "Boyovut tumani", lat: 40.33, lng: 69.05, mfys: ["Boyovut MFY", "Usmonobod MFY", "Iftixor MFY"] },
      { name: "Guliston tumani", lat: 40.56, lng: 68.79, mfys: ["Dehqonobod MFY", "Beshbuloq MFY", "Zarbuloq MFY"] },
      { name: "Mirzaobod tumani", lat: 40.45, lng: 68.58, mfys: ["Navro'z MFY", "Toshkent MFY", "Bog'iston MFY"] },
      { name: "Oqoltin tumani", lat: 40.48, lng: 68.38, mfys: ["Sardoba MFY", "Farg'ona MFY", "Andijon MFY"] },
      { name: "Sardoba tumani", lat: 40.36, lng: 68.42, mfys: ["Paxtaobod MFY", "Qo'rg'ontepa MFY", "Do'stlik MFY"] },
      { name: "Sayxunobod tumani", lat: 40.68, lng: 68.85, mfys: ["Sayxun MFY", "Paxtaqo'rg'on MFY", "Baxt MFY"] },
      { name: "Sirdaryo tumani", lat: 40.84, lng: 68.66, mfys: ["Sirdaryo MFY", "Baxt MFY", "Malik MFY"] },
      { name: "Xovos tumani", lat: 40.21, lng: 68.85, mfys: ["Xovos MFY", "Qahramon MFY", "Zaminobod MFY"] },
    ],
  },
  {
    id: 'toshkent_vil',
    name: "Toshkent viloyati",
    centerLat: 41.15,
    centerLng: 69.55,
    svgPath: "M 724,332 L 746,272 L 798,256 L 826,302 L 796,356 L 732,382 Z",
    labelX: 774,
    labelY: 316,
    districts: [
      { name: "Nurafshon shahri", lat: 41.0333, lng: 69.3417, mfys: ["Nurafshon MFY", "To'ytepa MFY", "Bobur MFY"] },
      { name: "Angren shahri", lat: 41.0167, lng: 70.1436, mfys: ["Dukent MFY", "Yangiobod MFY", "Konchi MFY"] },
      { name: "Bekobod shahri", lat: 40.2167, lng: 69.2167, mfys: ["Metallurg MFY", "Turkiston MFY", "Sementchi MFY"] },
      { name: "Chirchiq shahri", lat: 41.4689, lng: 69.5822, mfys: ["Iftixor MFY", "Troitsk MFY", "Kimyogar MFY"] },
      { name: "Olmaliq shahri", lat: 40.8447, lng: 69.5983, mfys: ["Oydin MFY", "Metallurg MFY", "Konchilar MFY"] },
      { name: "Ohangaron shahri", lat: 40.9064, lng: 69.6383, mfys: ["Ohangaron MFY", "Nurobod MFY", "Qurama MFY"] },
      { name: "Yangiyo'l shahri", lat: 41.1125, lng: 69.0467, mfys: ["Ramadon MFY", "Fayzobod MFY", "Baxt MFY"] },
      { name: "Bekobod tumani", lat: 40.25, lng: 69.18, mfys: ["Zafar MFY", "Dalvarzin MFY", "Qiyot MFY"] },
      { name: "Bo'ka tumani", lat: 40.81, lng: 69.19, mfys: ["Bo'ka MFY", "Rovot MFY", "Chig'atoy MFY"] },
      { name: "Bo'stonliq tumani", lat: 41.61, lng: 70.02, mfys: ["G'azalkent MFY", "Chorvoq MFY", "Chimyon MFY", "Brichmulla MFY"] },
      { name: "Chinoz tumani", lat: 40.94, lng: 68.76, mfys: ["Chinoz MFY", "Yallama MFY", "Eshonobod MFY"] },
      { name: "Oqqo'rg'on tumani", lat: 40.88, lng: 69.04, mfys: ["Oqqo'rg'on MFY", "Alimkent MFY", "Sultonobod MFY"] },
      { name: "Ohangaron tumani", lat: 40.95, lng: 69.72, mfys: ["Telov MFY", "Eyvalek MFY", "Ubam MFY"] },
      { name: "Parkent tumani", lat: 41.2944, lng: 69.6764, mfys: ["Parkent MFY", "So'qoq MFY", "Kumushkon MFY"] },
      { name: "Piskent tumani", lat: 40.8972, lng: 69.3506, mfys: ["Piskent MFY", "Saidobod MFY", "Mo'minobod MFY"] },
      { name: "Qibray tumani", lat: 41.3897, lng: 69.465, mfys: ["Qibray MFY", "Salar MFY", "Baytqo'rg'on MFY"] },
      { name: "Quyichirchiq tumani", lat: 40.96, lng: 68.92, mfys: ["Do'stobod MFY", "Sergeli MFY", "Oydinobod MFY"] },
      { name: "O'rtachirchiq tumani", lat: 41.05, lng: 69.31, mfys: ["Qorasuv MFY", "Tuyabo'g'iz MFY", "Kim Pen Xva MFY"] },
      { name: "Toshkent tumani", lat: 41.4, lng: 69.24, mfys: ["Keles MFY", "Hasanboy MFY", "Ko'ksaroy MFY"] },
      { name: "Yangiyo'l tumani", lat: 41.12, lng: 69.02, mfys: ["Gulbahor MFY", "Niyozbosh MFY", "Qovunchi MFY"] },
      { name: "Yuqorichirchiq tumani", lat: 41.18, lng: 69.52, mfys: ["Yangibozor MFY", "Bardanko'l MFY", "Jumbozor MFY"] },
      { name: "Zangiota tumani", lat: 41.2, lng: 69.14, mfys: ["Eshonguzar MFY", "Nazarbek MFY", "Zangiota MFY"] },
    ],
  },
  {
    id: 'toshkent_sh',
    name: "Toshkent shahri",
    centerLat: 41.2995,
    centerLng: 69.2401,
    svgPath: "M 756,304 L 774,296 L 784,312 L 772,326 L 754,320 Z",
    labelX: 736,
    labelY: 274,
    districts: [
      { name: "Chilonzor tumani", lat: 41.275, lng: 69.2036, mfys: ["Chilonzor MFY", "Qatortol MFY", "Novza MFY", "Beshchinor MFY", "Do'mbirobod MFY"] },
      { name: "Yunusobod tumani", lat: 41.3642, lng: 69.2869, mfys: ["Bodomzor MFY", "Minor MFY", "Hasanboy MFY", "Ahmad Donish MFY", "Sobirobod MFY"] },
      { name: "Mirzo Ulug'bek tumani", lat: 41.3372, lng: 69.3364, mfys: ["Buyuk Ipak Yo'li MFY", "Qorasuv MFY", "Feruza MFY", "Darxon MFY"] },
      { name: "Mirobod tumani", lat: 41.2875, lng: 69.2775, mfys: ["Mirobod MFY", "Qo'yliq ota MFY", "Sariko'l MFY", "Ming O'rik MFY"] },
      { name: "Shayxontohur tumani", lat: 41.3214, lng: 69.2314, mfys: ["Chorsu MFY", "O'rda MFY", "Labzak MFY", "Ibn Sino MFY", "Kukcha MFY"] },
      { name: "Yakkasaroy tumani", lat: 41.2842, lng: 69.2542, mfys: ["Rakat MFY", "Shota Rustaveli MFY", "Qushbegi MFY", "Bobur MFY"] },
      { name: "Yashnobod tumani", lat: 41.2925, lng: 69.3369, mfys: ["Tuzel MFY", "Aviasozlar MFY", "Ohangaron MFY", "Qorasuv MFY"] },
      { name: "Olmazor tumani", lat: 41.3519, lng: 69.2186, mfys: ["Qoraqamish MFY", "Sebzor MFY", "Beruniy MFY", "Chig'atoy MFY"] },
      { name: "Uchtepa tumani", lat: 41.2939, lng: 69.1708, mfys: ["Farhod MFY", "Beshqayrag'och MFY", "Birlik MFY", "Izza MFY"] },
      { name: "Sergeli tumani", lat: 41.2244, lng: 69.2225, mfys: ["Sergeli MFY", "Quruvchilar MFY", "Jo'nariq MFY", "Nilufar MFY"] },
      { name: "Bektemir tumani", lat: 41.2133, lng: 69.3342, mfys: ["Rohat MFY", "Husayn Boyqaro MFY", "Suvsoz MFY"] },
      { name: "Yangihayot tumani", lat: 41.2044, lng: 69.1931, mfys: ["Chortoq MFY", "Yangi Darxon MFY", "Sputnik MFY"] },
    ],
  },
  {
    id: 'namangan',
    name: "Namangan viloyati",
    centerLat: 41.0,
    centerLng: 71.4,
    svgPath: "M 796,356 L 826,302 L 882,298 L 908,334 L 872,366 L 814,368 Z",
    labelX: 856,
    labelY: 332,
    districts: [
      { name: "Namangan shahri", lat: 40.9983, lng: 71.6726, mfys: ["Bobur MFY", "Mashrab MFY", "Uychi ko'chasi MFY", "Lolazor MFY"] },
      { name: "Chortoq tumani", lat: 41.0717, lng: 71.8256, mfys: ["Chortoq MFY", "Beshkapa MFY", "Alixon MFY"] },
      { name: "Chust tumani", lat: 41.0033, lng: 71.2378, mfys: ["Chust MFY", "Varzik MFY", "Olmos MFY"] },
      { name: "Davlatobod tumani", lat: 41.01, lng: 71.59, mfys: ["Porloq MFY", "Yuksalish MFY", "Mustaqillik MFY"] },
      { name: "Kosonsoy tumani", lat: 41.2533, lng: 71.55, mfys: ["Kosonsoy MFY", "Chindovul MFY", "O'rikzor MFY"] },
      { name: "Mingbuloq tumani", lat: 40.86, lng: 71.46, mfys: ["Jomasho'y MFY", "Gulbog' MFY", "Mehnatobod MFY"] },
      { name: "Namangan tumani", lat: 40.95, lng: 71.7, mfys: ["Toshbuloq MFY", "Qumqo'rg'on MFY", "Tepaqo'rg'on MFY"] },
      { name: "Norin tumani", lat: 40.9167, lng: 72.0, mfys: ["Haqqulobod MFY", "Sho'ra MFY", "Marg'uzor MFY"] },
      { name: "Pop tumani", lat: 40.8736, lng: 71.1089, mfys: ["Pop MFY", "Chodak MFY", "Sang MFY"] },
      { name: "To'raqo'rg'on tumani", lat: 41.0, lng: 71.51, mfys: ["To'raqo'rg'on MFY", "Axsikent MFY", "Shahand MFY"] },
      { name: "Uchqo'rg'on tumani", lat: 41.1136, lng: 72.0792, mfys: ["Uchqo'rg'on MFY", "Qayqi MFY", "Norinkapa MFY"] },
      { name: "Uychi tumani", lat: 41.0333, lng: 71.9167, mfys: ["Uychi MFY", "Jiyakapa MFY", "Yorqatay MFY"] },
      { name: "Yangiqo'rg'on tumani", lat: 41.19, lng: 71.72, mfys: ["Yangiqo'rg'on MFY", "Nanay MFY", "Zarkent MFY"] },
      { name: "Yangi Namangan tumani", lat: 41.03, lng: 71.66, mfys: ["Bunyodkor MFY", "G'irvon MFY", "Sohibkor MFY"] },
    ],
  },
  {
    id: 'fargona',
    name: "Farg'ona viloyati",
    centerLat: 40.42,
    centerLng: 71.25,
    svgPath: "M 796,356 L 872,366 L 892,402 L 856,428 L 792,414 L 774,382 Z",
    labelX: 834,
    labelY: 396,
    districts: [
      { name: "Farg'ona shahri", lat: 40.3842, lng: 71.7843, mfys: ["Al-Farg'oniy MFY", "Mustaqillik MFY", "Qirguli MFY", "Navbahor MFY"] },
      { name: "Marg'ilon shahri", lat: 40.4711, lng: 71.7247, mfys: ["Atlaschi MFY", "Chilonzor MFY", "Yangi Marg'ilon MFY"] },
      { name: "Qo'qon shahri", lat: 40.5286, lng: 70.9425, mfys: ["O'rda MFY", "Charxiy MFY", "Muqimiy MFY", "Shayxon MFY"] },
      { name: "Quvasoy shahri", lat: 40.2989, lng: 71.9814, mfys: ["Quvasoy MFY", "Muyan MFY", "Arsif MFY"] },
      { name: "Bag'dod tumani", lat: 40.46, lng: 71.21, mfys: ["Bag'dod MFY", "Ultarma MFY", "Samandarak MFY"] },
      { name: "Beshariq tumani", lat: 40.435, lng: 70.61, mfys: ["Beshariq MFY", "Rapqon MFY", "Yakkatut MFY"] },
      { name: "Buvayda tumani", lat: 40.58, lng: 71.13, mfys: ["Ibrat MFY", "Yangiqo'rg'on MFY", "Alqor MFY"] },
      { name: "Dang'ara tumani", lat: 40.58, lng: 70.91, mfys: ["Dang'ara MFY", "Telming MFY", "Katta Turk MFY"] },
      { name: "Farg'ona tumani", lat: 40.28, lng: 71.78, mfys: ["Vodil MFY", "Mindon MFY", "Chimyon MFY"] },
      { name: "Furqat tumani", lat: 40.48, lng: 70.75, mfys: ["Navbahor MFY", "Shoyimbek MFY", "Qulibek MFY"] },
      { name: "O'zbekiston tumani", lat: 40.35, lng: 70.92, mfys: ["Yaypan MFY", "Nursux MFY", "Sho'rsuv MFY"] },
      { name: "Oltiariq tumani", lat: 40.39, lng: 71.47, mfys: ["Oltiariq MFY", "Poloson MFY", "Fayzobod MFY"] },
      { name: "Qo'shtepa tumani", lat: 40.5, lng: 71.6, mfys: ["Langar MFY", "Qorakaltak MFY", "Sarmozor MFY"] },
      { name: "Quva tumani", lat: 40.5222, lng: 72.0722, mfys: ["Quva MFY", "Qayirma MFY", "Tolmozor MFY"] },
      { name: "Rishton tumani", lat: 40.3567, lng: 71.2847, mfys: ["Rishton MFY", "Zoxidon MFY", "To'da MFY"] },
      { name: "So'x tumani", lat: 39.96, lng: 71.13, mfys: ["Ravon MFY", "Chashma MFY", "Hushyor MFY"] },
      { name: "Toshloq tumani", lat: 40.48, lng: 71.76, mfys: ["Toshloq MFY", "Zarkent MFY", "Sadda MFY"] },
      { name: "Uchko'prik tumani", lat: 40.54, lng: 71.06, mfys: ["Uchko'prik MFY", "Katta Kenagas MFY", "Mehnatobod MFY"] },
      { name: "Yozyovon tumani", lat: 40.66, lng: 71.74, mfys: ["Yozyovon MFY", "Qoratepa MFY", "Xonobod MFY"] },
    ],
  },
  {
    id: 'andijon',
    name: "Andijon viloyati",
    centerLat: 40.76,
    centerLng: 72.34,
    svgPath: "M 872,366 L 908,334 L 948,348 L 942,388 L 892,402 Z",
    labelX: 912,
    labelY: 372,
    districts: [
      { name: "Andijon shahri", lat: 40.7821, lng: 72.3442, mfys: ["Bobur MFY", "Eski shahar MFY", "Yangi hayot MFY", "Kuyganyor MFY"] },
      { name: "Xonobod shahri", lat: 40.8167, lng: 72.95, mfys: ["Xonobod MFY", "Fozilmon MFY", "Teyit MFY"] },
      { name: "Andijon tumani", lat: 40.82, lng: 72.38, mfys: ["Kuyganyor MFY", "Xrabek MFY", "Zavroq MFY"] },
      { name: "Asaka tumani", lat: 40.6419, lng: 72.2386, mfys: ["Asaka MFY", "Niyozbotir MFY", "Kujgan MFY"] },
      { name: "Baliqchi tumani", lat: 40.9, lng: 71.85, mfys: ["Baliqchi MFY", "Chinobod MFY", "Eskihaqqulobod MFY"] },
      { name: "Bo'ston tumani", lat: 40.71, lng: 71.93, mfys: ["Bo'z MFY", "Sariksuv MFY", "Xovos MFY"] },
      { name: "Buloqboshi tumani", lat: 40.62, lng: 72.5, mfys: ["Buloqboshi MFY", "Shirmonbuloq MFY", "Uchtepa MFY"] },
      { name: "Izboskan tumani", lat: 40.9167, lng: 72.25, mfys: ["Poytug' MFY", "Lug'umbek MFY", "Maygir MFY"] },
      { name: "Jalaquduq tumani", lat: 40.7167, lng: 72.6333, mfys: ["Jalaquduq MFY", "Oyim MFY", "Beshtol MFY"] },
      { name: "Marhamat tumani", lat: 40.5, lng: 72.3167, mfys: ["Marhamat MFY", "Qorabog'ish MFY", "Mingtepa MFY"] },
      { name: "Oltinko'l tumani", lat: 40.8, lng: 72.18, mfys: ["Oltinko'l MFY", "Maslahat MFY", "Ko'makay MFY"] },
      { name: "Paxtaobod tumani", lat: 40.93, lng: 72.49, mfys: ["Paxtaobod MFY", "Madaniyat MFY", "Uyghur MFY"] },
      { name: "Qo'rg'ontepa tumani", lat: 40.7333, lng: 72.7667, mfys: ["Qo'rg'ontepa MFY", "Qorasuv MFY", "Dardoq MFY"] },
      { name: "Shahrixon tumani", lat: 40.7133, lng: 72.0572, mfys: ["Shahrixon MFY", "Vaxim MFY", "Nazarmaxram MFY"] },
      { name: "Ulug'nor tumani", lat: 40.75, lng: 71.7, mfys: ["Oqoltin MFY", "Mingbuloq MFY", "Navoiy MFY"] },
      { name: "Xo'jaobod tumani", lat: 40.6667, lng: 72.5667, mfys: ["Xo'jaobod MFY", "Imomota MFY", "Manak MFY"] },
    ],
  },
];

const DISTRICT_ALIASES: Record<string, string> = {
  'kegayli tumani': 'kegeyli tumani',
  'qonlikol tumani': 'qanlikol tumani',
  'taxiatosh shahri': 'taxiatosh tumani',
  'shavot tumani': 'shovot tumani',
  'xazarasp tumani': 'xazorasp tumani',
  'nurabod tumani': 'nurobod tumani',
  'pastargom tumani': 'pastdargom tumani',
  'qomqorgon tumani': 'qumqorgon tumani',
  'sariosiy tumani': 'sariosiyo tumani',
  'shrashidov tumani': 'sharof rashidov tumani',
  'sh rashidov tumani': 'sharof rashidov tumani',
  'xavos tumani': 'xovos tumani',
  'yangier shahri': 'yangiyer shahri',
  'angiren shahri': 'angren shahri',
  'bekabod shahri': 'bekobod shahri',
  'bekabod tumani': 'bekobod tumani',
  'mulugbek tumani': 'mirzo ulugbek tumani',
  'm ulugbek tumani': 'mirzo ulugbek tumani',
  'bektimer tumani': 'bektemir tumani',
  'bogdod tumani': 'bagdod tumani',
  'boz tumani': 'boston tumani',
  'izbosgan tumani': 'izboskan tumani',
  'xonabod tumani': 'xonobod shahri',
};

function normalizeDistrictKey(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/['`\u2018\u2019\u02bb\u02bc.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const compact = clean.replace(/\s+/g, ' ');
  return DISTRICT_ALIASES[compact] || compact;
}

export const UZBEKISTAN_REGIONS: UzbekistanRegion[] = RAW_UZBEKISTAN_REGIONS.map((region) => {
  const mfyDistricts = UZBEKISTAN_MFY_BY_REGION[region.id] || [];
  const mfyMap = new Map<string, string[]>();

  for (const md of mfyDistricts) {
    const key = normalizeDistrictKey(md.name);
    const existing = mfyMap.get(key) || [];
    mfyMap.set(key, [...new Set([...existing, ...md.mfys])]);
  }

  const matchedKeys = new Set<string>();
  const mergedDistricts: UzbekistanDistrict[] = region.districts.map((d) => {
    const key = normalizeDistrictKey(d.name);
    matchedKeys.add(key);
    const importedMfys = mfyMap.get(key) || [];
    const combinedMfys = [...new Set([...d.mfys, ...importedMfys])];
    return {
      ...d,
      mfys: combinedMfys,
    };
  });

  // Add any extra administrative units from the full official MFY dataset
  for (const md of mfyDistricts) {
    const key = normalizeDistrictKey(md.name);
    if (!matchedKeys.has(key) && md.mfys.length > 0) {
      matchedKeys.add(key);
      mergedDistricts.push({
        name: md.name,
        lat: region.centerLat,
        lng: region.centerLng,
        mfys: md.mfys,
      });
    }
  }

  return {
    ...region,
    districts: mergedDistricts,
  };
});

