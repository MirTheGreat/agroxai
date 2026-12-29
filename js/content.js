/* Static bilingual content: crop dictionary, feature metadata, Iranian city samples. */
window.AgroContent = (function () {
  'use strict';

  var CROPS = {
    apple: { fa: 'سیب', en: 'Apple', icon: '🍎', noteFa: 'درختان میوه سردسیری؛ نیازمند پتاسیم و فسفر بالا و هوای خنک', noteEn: 'Temperate fruit tree; needs high potassium and phosphorus and cool weather' },
    banana: { fa: 'موز', en: 'Banana', icon: '🍌', noteFa: 'گرمادوست و پرنیاز؛ رطوبت و نیتروژن بالا', noteEn: 'Heat-loving and demanding; high humidity and nitrogen' },
    blackgram: { fa: 'ماش سیاه', en: 'Black gram', icon: '🫘', noteFa: 'حبوبات کم‌آب‌بر؛ مناسب خاک‌های خشک', noteEn: 'Drought-tolerant pulse; suits dry soils' },
    chickpea: { fa: 'نخود', en: 'Chickpea', icon: '🌱', noteFa: 'مقاوم به خشکی؛ مناسب خاک قلیایی با بارش کم', noteEn: 'Drought-tolerant; suits alkaline soil with low rainfall' },
    coconut: { fa: 'نارگیل', en: 'Coconut', icon: '🥥', noteFa: 'نواحی گرمسیری مرطوب با بارش فراوان', noteEn: 'Humid tropical areas with heavy rainfall' },
    coffee: { fa: 'قهوه', en: 'Coffee', icon: '☕', noteFa: 'اقلیم گرم و مرطوب ارتفاعات با بارش بالا', noteEn: 'Warm, humid highland climate with high rainfall' },
    cotton: { fa: 'پنبه', en: 'Cotton', icon: '🌿', noteFa: 'تابستان گرم و خشک؛ نیازمند نیتروژن بالا', noteEn: 'Warm, dry summer; needs high nitrogen' },
    grapes: { fa: 'انگور', en: 'Grapes', icon: '🍇', noteFa: 'پتاسیم و فسفر بالا؛ اقلیم معتدل و تابستان گرم', noteEn: 'High potassium and phosphorus; temperate climate with warm summer' },
    jute: { fa: 'کنف', en: 'Jute', icon: '🌾', noteFa: 'اقلیم گرم و مرطوب با بارش سنگین', noteEn: 'Warm, humid climate with heavy rainfall' },
    kidneybeans: { fa: 'لوبیا قرمز', en: 'Kidney beans', icon: '🫘', noteFa: 'معتدل و نسبتاً خشک با فسفر بالا', noteEn: 'Temperate and fairly dry with high phosphorus' },
    lentil: { fa: 'عدس', en: 'Lentil', icon: '🌱', noteFa: 'مقاوم به خشکی؛ بارش کم و خاک خنثی', noteEn: 'Drought-tolerant; low rainfall and neutral soil' },
    maize: { fa: 'ذرت', en: 'Maize', icon: '🌽', noteFa: 'تابستانه؛ نیازمند نیتروژن و رطوبت متعادل', noteEn: 'Summer crop; needs nitrogen and balanced humidity' },
    mango: { fa: 'انبه', en: 'Mango', icon: '🥭', noteFa: 'گرمسیری؛ دمای بالا و رطوبت متوسط', noteEn: 'Tropical; high temperature and moderate humidity' },
    mothbeans: { fa: 'لوبیای مَت', en: 'Moth beans', icon: '🫘', noteFa: 'تحمل بالای خشکی؛ گرمای زیاد و خاک قلیایی', noteEn: 'Very drought-tolerant; high heat and alkaline soil' },
    mungbean: { fa: 'ماش سبز', en: 'Mung bean', icon: '🫘', noteFa: 'دوره رشد کوتاه؛ گرمادوست و کم‌آب‌بر', noteEn: 'Short growing season; heat-loving and low water' },
    muskmelon: { fa: 'طالبی', en: 'Muskmelon', icon: '🍈', noteFa: 'گرمادوست با بارش کم و نیتروژن بالا', noteEn: 'Heat-loving with low rainfall and high nitrogen' },
    orange: { fa: 'پرتقال', en: 'Orange', icon: '🍊', noteFa: 'مرکبات؛ خاک با فسفر بالا و pH کمی اسیدی', noteEn: 'Citrus; high-phosphorus soil, slightly acidic pH' },
    papaya: { fa: 'پاپایا', en: 'Papaya', icon: '🥭', noteFa: 'گرمسیری مرطوب با بارش فراوان', noteEn: 'Humid tropical with abundant rainfall' },
    pigeonpeas: { fa: 'نخود کبوتری', en: 'Pigeon peas', icon: '🌿', noteFa: 'حبوبات تابستانه مقاوم به گرما و خشکی', noteEn: 'Summer pulse tolerant of heat and drought' },
    pomegranate: { fa: 'انار', en: 'Pomegranate', icon: '🍎', noteFa: 'اقلیم گرم و خشک با تابش بالا', noteEn: 'Hot, dry climate with strong sunshine' },
    rice: { fa: 'برنج', en: 'Rice', icon: '🌾', noteFa: 'بارش فراوان، رطوبت بالا و خاک اشباع', noteEn: 'Abundant rainfall, high humidity and saturated soil' },
    watermelon: { fa: 'هندوانه', en: 'Watermelon', icon: '🍉', noteFa: 'گرمادوست با بارش کم و نیتروژن بالا', noteEn: 'Heat-loving with low rainfall and high nitrogen' }
  };

  var FEATURES = [
    { key: 'N', fa: 'نیتروژن', en: 'Nitrogen', symbol: 'N', unitFa: 'ratio', unitEn: 'ratio', step: 1,
      hintFa: 'نسبت نیتروژن خاک (همانند جدول II مقاله) — عنصر حیاتی رشد رویشی',
      hintEn: 'Soil nitrogen ratio (as in the paper’s Table II) — key for vegetative growth',
      aliases: ['n', 'nitrogen', 'نیتروژن', 'ازت'] },
    { key: 'P', fa: 'فسفر', en: 'Phosphorus', symbol: 'P', unitFa: 'ratio', unitEn: 'ratio', step: 1,
      hintFa: 'نسبت فسفر خاک — ریشه‌زایی و گل‌دهی',
      hintEn: 'Soil phosphorus ratio — root growth and flowering',
      aliases: ['p', 'phosphorus', 'فسفر'] },
    { key: 'K', fa: 'پتاسیم', en: 'Potassium', symbol: 'K', unitFa: 'ratio', unitEn: 'ratio', step: 1,
      hintFa: 'نسبت پتاسیم خاک — کیفیت میوه، مقاومت به تنش و تنظیم اسمزی',
      hintEn: 'Soil potassium ratio — fruit quality, stress tolerance and osmoregulation',
      aliases: ['k', 'potassium', 'پتاسیم'] },
    { key: 'temperature', fa: 'دما', en: 'Temperature', symbol: 'T', unitFa: '°C', unitEn: '°C', step: 0.1,
      hintFa: 'میانگین دمای محیط کشت', hintEn: 'Average growing-season temperature',
      aliases: ['temperature', 'temp', 'دما'] },
    { key: 'humidity', fa: 'رطوبت', en: 'Humidity', symbol: 'H', unitFa: '%', unitEn: '%', step: 0.1,
      hintFa: 'رطوبت نسبی هوا', hintEn: 'Relative air humidity',
      aliases: ['humidity', 'رطوبت'] },
    { key: 'ph', fa: 'اسیدیته خاک', en: 'Soil pH', symbol: 'pH', unitFa: 'pH', unitEn: 'pH', step: 0.01,
      hintFa: '۷ خنثی؛ کمتر اسیدی و بیشتر قلیایی', hintEn: '7 is neutral; lower is acidic, higher is alkaline',
      aliases: ['ph', 'ph_value', 'اسیدیته', 'پی‌اچ'] },
    { key: 'rainfall', fa: 'بارش', en: 'Rainfall', symbol: 'R', unitFa: 'mm', unitEn: 'mm', step: 1,
      hintFa: 'مجموع بارش دوره کشت', hintEn: 'Total rainfall during the growing season',
      aliases: ['rainfall', 'rain', 'بارش', 'بارندگی'] }
  ];

  var CITIES = [
    { id: 'rasht', fa: 'رشت', en: 'Rasht', provinceFa: 'استان گیلان', provinceEn: 'Gilan province', climateFa: 'مرطوب و اسیدی', climateEn: 'Humid & acidic', icon: '🌧️', accent: '#10b981',
      descFa: 'اقلیم پرباران و خاک اسیدی جنوب دریای خزر؛ خاستگاه شالیزارهای برنج', descEn: 'Rainy climate and acidic soil on the Caspian shore; home of paddy fields',
      values: { N: 90, P: 45, K: 40, temperature: 21, humidity: 85, ph: 5.8, rainfall: 230 } },
    { id: 'shiraz', fa: 'شیراز', en: 'Shiraz', provinceFa: 'استان فارس', provinceEn: 'Fars province', climateFa: 'معتدل نیمه‌خشک', climateEn: 'Temperate & semi-arid', icon: '🍇', accent: '#a78bfa',
      descFa: 'اقلیم نیمه‌خشک معتدل با خاک آهکی؛ زادگاه انگور شیرازی', descEn: 'Temperate semi-arid climate with calcareous soil; home of Shiraz grapes',
      values: { N: 23, P: 132, K: 200, temperature: 24, humidity: 82, ph: 6.0, rainfall: 70 } },
    { id: 'isfahan', fa: 'اصفهان', en: 'Isfahan', provinceFa: 'استان اصفهان', provinceEn: 'Isfahan province', climateFa: 'خشک و قلیایی', climateEn: 'Arid & alkaline', icon: '🏜️', accent: '#f59e0b',
      descFa: 'اقلیم خشک فلات مرکزی با خاک قلیایی و بارش کم', descEn: 'Dry central-plateau climate with alkaline soil and low rainfall',
      values: { N: 25, P: 40, K: 20, temperature: 28, humidity: 30, ph: 8.0, rainfall: 55 } },
    { id: 'yazd', fa: 'یزد', en: 'Yazd', provinceFa: 'استان یزد', provinceEn: 'Yazd province', climateFa: 'خشک و قلیایی', climateEn: 'Arid & alkaline', icon: '🏜️', accent: '#f59e0b',
      descFa: 'اقلیم کویری با خاک قلیایی، تبخیر بالا و بارش اندک', descEn: 'Desert climate with alkaline soil, high evaporation and scarce rain',
      values: { N: 20, P: 25, K: 35, temperature: 30, humidity: 28, ph: 8.1, rainfall: 45 } },
    { id: 'ahvaz', fa: 'اهواز', en: 'Ahvaz', provinceFa: 'استان خوزستان', provinceEn: 'Khuzestan province', climateFa: 'گرم و خشک', climateEn: 'Hot & dry', icon: '☀️', accent: '#fb923c',
      descFa: 'گرمای شدید تابستانی خوزستان با بارش کم', descEn: 'Intense summer heat in Khuzestan with little rainfall',
      values: { N: 100, P: 18, K: 50, temperature: 28.5, humidity: 80, ph: 7.2, rainfall: 25 } },
    { id: 'gorgan', fa: 'گرگان', en: 'Gorgan', provinceFa: 'استان گلستان', provinceEn: 'Golestan province', climateFa: 'معتدل مرطوب', climateEn: 'Temperate & humid', icon: '🌾', accent: '#34d399',
      descFa: 'دشت گرگان با رطوبت بالا و بارش مناسب شمال کشور', descEn: 'Gorgan plain with high humidity and good northern rainfall',
      values: { N: 70, P: 45, K: 35, temperature: 21, humidity: 78, ph: 6.8, rainfall: 160 } },
    { id: 'tabriz', fa: 'تبریز', en: 'Tabriz', provinceFa: 'استان آذربایجان شرقی', provinceEn: 'East Azerbaijan province', climateFa: 'سرد و نیمه‌خشک', climateEn: 'Cold & semi-arid', icon: '🏔️', accent: '#60a5fa',
      descFa: 'اقلیم سرد و نیمه‌خشک شمال‌غرب با تابستان‌های خنک', descEn: 'Cold semi-arid north-west climate with cool summers',
      values: { N: 30, P: 55, K: 25, temperature: 17, humidity: 40, ph: 7.5, rainfall: 80 } },
    { id: 'kerman', fa: 'کرمان', en: 'Kerman', provinceFa: 'استان کرمان', provinceEn: 'Kerman province', climateFa: 'گرم و خشک', climateEn: 'Hot & arid', icon: '🏜️', accent: '#f97316',
      descFa: 'ارتفاعات خشک جنوب‌شرق با تابش شدید و بارش اندک', descEn: 'Dry south-eastern highlands with strong sun and scarce rain',
      values: { N: 20, P: 30, K: 30, temperature: 31, humidity: 25, ph: 8.0, rainfall: 45 } }
  ];

  function lang() { return (window.AgroI18n && window.AgroI18n.getLang && window.AgroI18n.getLang()) || 'fa'; }

  function cropName(key) {
    var c = CROPS[key] || {};
    return lang() === 'en' ? (c.en || key) : (c.fa || key);
  }
  function cropNote(key) {
    var c = CROPS[key] || {};
    return lang() === 'en' ? (c.noteEn || '') : (c.noteFa || '');
  }
  function cropIcon(key) { return (CROPS[key] || {}).icon || '🌱'; }
  function featureByKey(key) { return FEATURES.find(function (f) { return f.key === key; }); }
  function featureLabel(key) {
    var f = featureByKey(key);
    if (!f) return key;
    return lang() === 'en' ? f.en : f.fa;
  }
  function featureHint(key) {
    var f = featureByKey(key);
    if (!f) return '';
    return lang() === 'en' ? f.hintEn : f.hintFa;
  }
  function featureUnit(key) {
    var f = featureByKey(key);
    if (!f) return '';
    return lang() === 'en' ? f.unitEn : f.unitFa;
  }
  function cityField(city, base) {
    if (!city) return '';
    if (base === 'name') return lang() === 'en' ? city.en : city.fa;
    return lang() === 'en' ? city[base + 'En'] : city[base + 'Fa'];
  }

  return {
    CROPS: CROPS, FEATURES: FEATURES, CITIES: CITIES,
    cropName: cropName, cropNote: cropNote, cropIcon: cropIcon,
    featureByKey: featureByKey, featureLabel: featureLabel, featureHint: featureHint,
    featureUnit: featureUnit, cityField: cityField
  };
})();
