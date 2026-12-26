// World: geography, terrain generation, chunk rendering, objects.
const TS = 16, KM = 19.5, LAT0 = 33.45, LON0 = 34.0, KX = 94.5 * KM, KY = 111 * KM;
const MW = 3688, MH = 8880, DH = 24, MT = MH + DH + 44, CH = 256; // DH: rows below the map that hold the dungeons
const T = {DEEP:0,SHALLOW:1,SAND:2,WET:3,GRASS:4,DRY:5,MEADOW:6,DIRT:7,MUD:8,LIME:9,BASALT:10,SNOW:11,RED:12,SALT:13,COBBLE:14,FARM:15,CL:16,CR:17,CB:18,FLOOR:19};
// cell of each terrain in terrain.png (4x4 grid)
const TEX = [10,9,2,3,0,1,15,4,5,6,7,8,11,12,13,14,6,11,7,7];
const TNAME = ['מים עמוקים','מים רדודים','חול','חול רטוב','עשב','עשב יבש','אחו פורח','אדמה','בוץ','סלע גיר','בזלת','שלג','חול אדום','מלח','דרך','שדה חרוש'];
const SPEED = [.55,.75,.9,.95,1,1,1,1,.55,1,1,.8,.9,.95,1.18,.92,1,1,1,1];

const ll = (lat, lon) => [(lon - LON0) * KX * TS, (LAT0 - lat) * KY * TS];
const latOf = y => LAT0 - y / TS / KY, lonOf = x => LON0 + x / TS / KX;
const h2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vn(x, y, s) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = h2(X, Y, s), q = h2(X + 1, Y, s), r = h2(X, Y + 1, s), t = h2(X + 1, Y + 1, s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
}
const fbm = (x, y, s) => vn(x, y, s) * .6 + vn(x * 2.1, y * 2.1, s + 1) * .27 + vn(x * 4.3, y * 4.3, s + 2) * .13;
const interp = (pts, v) => { // pts sorted by descending lat
  if (v >= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (v >= pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; return x + (y - x) * (a - v) / (a - b); }
  return pts[pts.length - 1][1];
};
const COAST = [[33.45,35.27],[33.28,35.2],[33.09,35.1],[33,35.085],[32.93,35.07],[32.88,35.075],[32.85,35.05],[32.825,35.0],[32.8,34.965],[32.7,34.94],[32.5,34.89],[32.33,34.85],[32.08,34.765],[31.8,34.635],[31.67,34.555],[31.5,34.43],[31.32,34.22],[31.18,33.95],[31,33]];
const RIFT = [[33.45,35.62],[33.25,35.64],[33.07,35.6],[32.9,35.62],[32.72,35.575],[32.5,35.56],[32.2,35.555],[31.9,35.54],[31.77,35.53],[31.05,35.42],[30.6,35.2],[30.1,35.12],[29.55,34.98],[29.3,34.9]];

const LANDMARKS = [
  {k:'nikra',lat:33.08,lon:35.125,n:'ראש הנקרה',f:'הים חצב כאן נקרות בצוק הגיר הלבן, גל אחרי גל, במשך אלפי שנים.'},
  {k:'akko',lat:32.925,lon:35.105,n:'עכו העתיקה',f:'עיר נמל עתיקה עם אולמות צלבניים שנשמרו מתחת לרחובות.'},
  {k:'haifa',lat:32.79,lon:35.03,n:'הגנים התלויים בחיפה',f:'טרסות של גנים מטופחים יורדות מראש הכרמל אל הים.'},
  {k:'caesarea',lat:32.5,lon:34.935,n:'האקוודוקט בקיסריה',f:'אמת מים מהתקופה הרומית, שהובילה מים ממעיינות הכרמל אל העיר.'},
  {k:'telaviv',lat:32.1,lon:34.82,n:'העיר הלבנה, תל אביב',f:'אלפי בתים בסגנון הבינלאומי הפכו את העיר הלבנה לאתר מורשת עולמית.'},
  {k:'jaffa',lat:32.01,lon:34.79,n:'מגדל השעון ביפו',f:'מגדל השעון ניצב בפתח אחת מערי הנמל העתיקות בעולם.'},
  {k:'jerusalem',lat:31.775,lon:35.2,n:'חומות ירושלים',f:'החומות שמקיפות היום את העיר העתיקה נבנו במאה ה-16.'},
  {k:'eingedi',lat:31.47,lon:35.36,n:'עין גדי',f:'נווה מדבר עם מפלים, ובית ליעלים ולשפני סלע.'},
  {k:'masada',lat:31.31,lon:35.31,n:'מצדה',f:'מבצר שבנה הורדוס על הר שולחני מול ים המלח.'},
  {k:'beersheva',lat:31.25,lon:34.8,n:'המאהל בבאר שבע',f:'שער הנגב. כאן נפגשו מאז ומעולם דרכי המסחר של המדבר.'},
  {k:'ramon',lat:30.67,lon:34.8,n:'המצפה במצפה רמון',f:'על שפת מכתש רמון, תחת שמיים מהחשוכים בארץ.'},
  {k:'timna',lat:29.79,lon:34.95,n:'עמודי תמנע',f:'צוקי אבן חול אדומה, ולידם מכרות נחושת בני אלפי שנים.'},
  {k:'eilat',lat:29.575,lon:34.925,n:'המצפה התת-ימי באילת',f:'בין שוניות האלמוגים של ים סוף, בקצה הדרומי של הארץ.'},
  {k:'hermon',lat:33.36,lon:35.79,n:'הר החרמון',f:'ההר המושלג של הצפון. מי השלגים שלו מזינים את מקורות הירדן.'},
  {k:'banias',lat:33.24,lon:35.7,n:'הבניאס',f:'מעיין שופע למרגלות צוק, עם גומחות של מקדש עתיק לאל פאן.'},
  {k:'safed',lat:32.965,lon:35.48,n:'סמטאות צפת',f:'עיר בהרי הגליל, ידועה בסמטאות התכלת ובחכמי הקבלה.'},
  {k:'kinneret',lat:32.79,lon:35.505,n:'מזח הכינרת',f:'הכינרת היא אגם המים המתוקים הנמוך בעולם.'},
  {k:'gamla',lat:32.9,lon:35.745,n:'גמלא',f:'עיר עתיקה על שלוחת בזלת תלולה, ולידה מפל גבוה וקינון של נשרים.'},
  {k:'turbines',lat:33.12,lon:35.8,n:'הר בנטל',f:'הר געש כבוי ברמת הגולן, עם תצפית רחבה וטורבינות רוח.'},
  {k:'tabor',lat:32.687,lon:35.4,n:'הר תבור',f:'הר עגול ובודד שמתנשא מעל עמק יזרעאל.'},
  {k:'nazareth',lat:32.715,lon:35.285,n:'השוק בנצרת',f:'סמטאות שוק עתיקות עם תבלינים, ממתקים וקפה.'},
  {k:'megiddo',lat:32.58,lon:35.15,n:'תל מגידו',f:'תל עם עשרות שכבות יישוב זו על גבי זו, ובו מפעל מים תת-קרקעי.'},
  {k:'belvoir',lat:32.6,lon:35.505,n:'כוכב הירדן',f:'מבצר צלבני שמשקיף על עמק הירדן, ומוקף חפיר.'},
  {k:'beitshean',lat:32.495,lon:35.49,n:'בית שאן',f:'עיר רומית גדולה עם תיאטרון, רחוב עמודים ובית מרחץ.'},
  {k:'zichron',lat:32.6,lon:34.965,n:'היקב בזכרון יעקב',f:'כרמים ויקב ותיק במורדות הכרמל.'},
  {k:'ramla',lat:31.925,lon:34.875,n:'המגדל הלבן ברמלה',f:'מגדל מימי הביניים שנשקף למרחוק מעל המישור.'},
  {k:'latrun',lat:31.84,lon:35,n:'מנזר לטרון',f:'מנזר בין כרמים וזיתים, על הדרך העתיקה לירושלים.'},
  {k:'soreq',lat:31.72,lon:35.04,n:'מערת הנטיפים',f:'מערה מלאה נטיפים וזקיפים שגדלו טיפה אחרי טיפה.'},
  {k:'beitguvrin',lat:31.6,lon:34.9,n:'מערות בית גוברין',f:'מערות פעמון ענקיות שנחצבו בסלע הקירטון הרך.'},
  {k:'ashkelon',lat:31.665,lon:34.6,n:'אשקלון העתיקה',f:'עיר נמל קדומה על שפת הים, עם שרידים מתקופות רבות.'},
  {k:'arad',lat:31.28,lon:35.12,n:'תל ערד',f:'מבצר ועיר קדומה בשער המדבר.'},
  {k:'yeruham',lat:30.99,lon:34.92,n:'אגם ירוחם',f:'אגם קטן ומפתיע בלב הנגב, תחנה לציפורים נודדות.'},
  {k:'einavdat',lat:30.825,lon:34.76,n:'עין עבדת',f:'קניון לבן ועמוק עם בריכות מים קרות ועצי צפצפה.'},
  {k:'haibar',lat:29.9,lon:35.045,n:'חי-בר יטבתה',f:'שמורה שמחזירה לטבע חיות מדבר שכמעט נעלמו.'},
  {k:'redcanyon',lat:29.69,lon:34.905,n:'הקניון האדום',f:'סדק צר ומפותל באבן חול אדומה, עם סולמות וירידות.'},
  {k:'village',lat:32.63,lon:35.26,n:'הכפר בעמק יזרעאל',f:'השדות הפוריים של העמק, בין הרי הגליל להרי הגלבוע.'},
  {k:'montfort',lat:33.045,lon:35.225,n:'מבצר מונפור',f:'מבצר צלבני על שלוחה תלולה מעל נחל כזיב, מוקף חורש.'},
  {k:'nimrod',lat:33.268,lon:35.755,n:'מבצר נמרוד',f:'מבצר ענק מימי הביניים שישב על רכס ושמר על הדרך לדמשק.'},
  {k:'hula',lat:33.16,lon:35.575,n:'שמורת החולה',f:'ביצה וקני סוף, ותחנת מנוחה של עגורים רבים בכל סתיו.'},
  {k:'meron',lat:33.0,lon:35.41,n:'הר מירון',f:'אחד ההרים הגבוהים בגליל, מכוסה חורש טבעי.'},
  {k:'arbel',lat:32.825,lon:35.46,n:'מצוק ארבל',f:'מצוק גבוה מעל הכינרת, עם מערות שבהן הסתתרו מורדים.'},
  {k:'susita',lat:32.78,lon:35.68,n:'סוסיתא',f:'עיר רומית על הר מעל הכינרת, שנחרבה ברעידת אדמה.'},
  {k:'beitshearim',lat:32.7,lon:35.125,n:'בית שערים',f:'עיר קברים תת־קרקעית מתקופת המשנה, עם ארונות אבן מגולפים.'},
  {k:'muhraka',lat:32.675,lon:35.075,n:'המוחרקה בכרמל',f:'תצפית בקצה הכרמל. לפי המסורת כאן התמודד אליהו הנביא.'},
  {k:'dor',lat:32.617,lon:34.92,n:'חוף דור',f:'מפרצונים ואיים קטנים, ולידם תל של עיר נמל קדומה.'},
  {k:'mearot',lat:32.66,lon:34.985,n:'נחל מערות',f:'מערות בכרמל שבהן חיו בני אדם במשך מאות אלפי שנים.'},
  {k:'beitalfa',lat:32.52,lon:35.425,n:'בית אלפא',f:'רצפת פסיפס של בית כנסת עתיק עם גלגל מזלות.'},
  {k:'apollonia',lat:32.195,lon:34.815,n:'אפולוניה',f:'שרידי מבצר צלבני על צוק הכורכר, ממש מעל הים.'},
  {k:'afek',lat:32.105,lon:34.93,n:'מבצר אפק',f:'מבצר ליד מקורות הירקון, על דרך הים העתיקה.'},
  {k:'sataf',lat:31.77,lon:35.125,n:'הסטף',f:'טרסות חקלאיות עתיקות ומעיינות בהרי ירושלים.'},
  {k:'lachish',lat:31.565,lon:34.848,n:'תל לכיש',f:'עיר מבוצרת גדולה מימי ממלכת יהודה. המצור עליה תועד בתבליט אשורי.'},
  {k:'eshkol',lat:31.3,lon:34.48,n:'פארק אשכול',f:'מעיינות ומדשאות על גדות נחל הבשור, בצפון הנגב.'},
  {k:'mamshit',lat:31.025,lon:35.065,n:'ממשית',f:'עיר נבטית עם אורוות, מגדלים וציורי קיר.'},
  {k:'sodom',lat:31.02,lon:35.37,n:'הר סדום',f:'הר שעשוי ברובו ממלח, עם מערות מלח ארוכות.'},
  {k:'gadol',lat:30.925,lon:34.99,n:'המכתש הגדול',f:'מכתש סחיפה עם חולות צבעוניים.'},
  {k:'shivta',lat:30.88,lon:34.63,n:'שבטה',f:'עיר נבטית וביזנטית בלב הנגב, עם כנסיות וגתות.'},
  {k:'avdat',lat:30.785,lon:34.79,n:'עבדת',f:'תחנה על דרך הבשמים, עם אקרופוליס שמשקיף על המדבר.'},
  {k:'arava',lat:30.58,lon:35.16,n:'מושבי הערבה',f:'שדות ירוקים בלב המדבר, בזכות חקלאים עקשנים ומים מהעומק.'},
  {k:'karkom',lat:30.29,lon:34.74,n:'הר כרכום',f:'הר מדברי עם אלפי ציורי סלע עתיקים.'},
  {k:'uvda',lat:29.95,lon:34.93,n:'מקדש הנמרים',f:'אתר פולחן קדום בבקעת עובדה, עם דמויות נמרים מאבנים.'},
  {k:'nahariya',lat:33.005,lon:35.09,n:'טיילת נהריה',f:'עיר על חוף הים, עם נחל געתון שזורם באמצע הרחוב הראשי.',t:'shore'},
  {k:'achziv',lat:33.048,lon:35.1,n:'חוף אכזיב',f:'מפרצים קטנים וסלעים בצפון החוף, ליד שרידים של עיר נמל קדומה.',t:'shore'},
  {k:'keshet',lat:33.07,lon:35.21,n:'מערת קשת',f:'קשת סלע ענקית מעל הגליל המערבי. פעם זו הייתה מערה, והגג שלה קרס.',big:'w_arch',t:'crystal'},
  {k:'yechiam',lat:32.995,lon:35.222,n:'מבצר יחיעם',f:'מבצר מהתקופה הצלבנית, בלב יער ירוק בגליל.',t:'fort'},
  {k:'oldolive',lat:32.895,lon:35.38,n:'הזיתים של נחל צלמון',f:'עצי זית יכולים לחיות מאות שנים, ועדיין לתת פרי.',big:'w_olive',t:'garden'},
  {k:'amud',lat:32.92,lon:35.5,n:'נחל עמוד',f:'נחל עם טחנות מים ישנות, ועמוד סלע גבוה שנתן לו את השם.',t:'spring'},
  {k:'zemach',lat:32.695,lon:35.6,n:'תחנת הרכבת בצמח',f:'תחנה של רכבת העמק, ליד הקצה הדרומי של הכינרת.',big:'w_station',t:'market'},
  {k:'yehudiya',lat:32.94,lon:35.7,n:'הדולמנים ביהודיה',f:'דולמנים הם מבני אבן קדומים מאוד. ברמת הגולן יש מאות כאלה.',big:'w_dolmen',t:'ruin'},
  {k:'hexagons',lat:32.93,lon:35.66,n:'בריכת המשושים',f:'בריכה שהקירות שלה עשויים עמודי בזלת בצורת משושה.',t:'spring'},
  {k:'katzrin',lat:33.0,lon:35.71,n:'קצרין העתיקה',f:'כפר עתיק מאבני בזלת, עם בית כנסת ובית בד.',t:'ruin'},
  {k:'ram',lat:33.232,lon:35.775,n:'ברכת רם',f:'אגם עגול בצפון הגולן, שנוצר בפעילות של הר געש.',t:'spring'},
  {k:'dan',lat:33.245,lon:35.65,n:'תל דן',f:'מעיינות הדן הם המקור הגדול ביותר של מי הירדן.',t:'spring'},
  {k:'ayun',lat:33.27,lon:35.585,n:'מפל התנור',f:'המפל הגבוה בנחל עיון, ליד מטולה.',t:'spring'},
  {k:'hazor',lat:33.017,lon:35.56,n:'תל חצור',f:'אחת הערים הגדולות בארץ בימי קדם, ואתר מורשת עולמית.',t:'ruin'},
  {k:'agmon',lat:33.105,lon:35.62,n:'אגמון החולה',f:'עגורים רבים נחים כאן בכל סתיו, בדרך דרומה.',big:'w_birdhut',t:'spring'},
  {k:'menara',lat:33.19,lon:35.545,n:'מצוק מנרה',f:'מצוק גבוה מעל עמק החולה, עם תצפית עד החרמון.',t:'camp'},
  {k:'zippori',lat:32.752,lon:35.28,n:'ציפורי',f:'עיר עתיקה בגליל, ידועה בפסיפסים שלה.',t:'ruin'},
  {k:'gilboa',lat:32.46,lon:35.42,n:'הר הגלבוע',f:'בסוף החורף פורח כאן אירוס הגלבוע הסגול.',t:'garden'},
  {k:'sachne',lat:32.507,lon:35.45,n:'הסחנה',f:'בריכות מים טבעיות שהטמפרטורה בהן נעימה בכל השנה.',t:'spring'},
  {k:'harod',lat:32.55,lon:35.35,n:'מעיין חרוד',f:'לפי התנ״ך, כאן בחר גדעון את הלוחמים שלו.',t:'spring'},
  {k:'yehoshua',lat:32.68,lon:35.155,n:'תחנת כפר יהושע',f:'תחנה ששוחזרה של רכבת העמק, שנסעה מחיפה אל עמק הירדן.',big:'w_station',t:'market'},
  {k:'nadiv',lat:32.548,lon:34.955,n:'רמת הנדיב',f:'גני זיכרון ופארק טבע בדרום הכרמל.',t:'garden'},
  {k:'taninim',lat:32.535,lon:34.915,n:'נחל תנינים',f:'סכר רומי ואמת מים. עד לפני כמאה שנה חיו כאן תנינים.',big:'w_aqued',t:'spring'},
  {k:'alexander',lat:32.39,lon:34.89,n:'גשר הצבים',f:'בנחל אלכסנדר חיים צבים רכים גדולים.',t:'shore'},
  {k:'dora',lat:32.29,lon:34.86,n:'שלולית דורה',f:'שלולית חורף בנתניה. בחורף היא מלאה, ובקיץ היא מתייבשת.',big:'w_birdhut',t:'spring'},
  {k:'reading',lat:32.125,lon:34.79,n:'מגדלור רידינג',f:'מגדלור ישן ליד המקום שבו הירקון נשפך לים.',big:'hs_light',t:'shore'},
  {k:'palmachim',lat:31.93,lon:34.71,n:'חוף פלמחים',f:'חוף עם כורכר ודיונות, ליד שפך נחל שורק.',t:'shore'},
  {k:'gezer',lat:31.86,lon:34.925,n:'תל גזר',f:'עיר עתיקה על הדרך מהחוף לירושלים, עם שורה של עמודי אבן ענקיים.',big:'w_dolmen',t:'ruin'},
  {k:'montefiore',lat:31.752,lon:35.222,n:'טחנת מונטיפיורי',f:'טחנת רוח מהמאה ה־19, מול חומות ירושלים.',big:'w_mill',t:'garden'},
  {k:'einkerem',lat:31.768,lon:35.165,n:'עין כרם',f:'שכונה ירוקה בירושלים, עם מעיין, סמטאות ובתי אבן.',t:'spring'},
  {k:'castel',lat:31.8,lon:35.145,n:'הקסטל',f:'גבעה גבוהה ששומרת על הדרך לירושלים.',t:'fort'},
  {k:'elah',lat:31.685,lon:34.965,n:'עמק האלה',f:'לפי התנ״ך, כאן נלחם דוד בגוליית.',t:'garden'},
  {k:'teomim',lat:31.725,lon:35.005,n:'מערת התאומים',f:'מערה גדולה בהרי ירושלים, ובה מושבה של עטלפים.',t:'crystal'},
  {k:'tzafit',lat:31.7,lon:34.845,n:'תל צפית',f:'גבעה לבנה מעל השפלה. רבים מזהים אותה עם גת הפלשתית.',t:'ruin'},
  {k:'ashdodyam',lat:31.782,lon:34.63,n:'מצודת אשדוד ים',f:'מצודה על קו החוף, ששמרה מפני התקפות מהים.',t:'fort'},
  {k:'nitzanim',lat:31.735,lon:34.615,n:'דיונות ניצנים',f:'מהדיונות הגדולות האחרונות שנשארו לאורך החוף.',t:'dune'},
  {k:'yatir',lat:31.345,lon:35.06,n:'יער יתיר',f:'היער הנטוע הגדול בארץ, ממש על גבול המדבר.',t:'wood'},
  {k:'telsheva',lat:31.243,lon:34.848,n:'תל שבע',f:'עיר מתוכננת מימי המקרא, עם מפעל מים עמוק. אתר מורשת עולמית.',t:'ruin'},
  {k:'zohar',lat:31.15,lon:35.32,n:'מצפה זוהר',f:'תצפית על ים המלח, ועל מצודה קטנה בתוך הנחל.',t:'fort'},
  {k:'flour',lat:31.085,lon:35.36,n:'מערת הקמח',f:'קניון לבן ורך בנחל פרצים. מי שנוגע בקירות יוצא לבן.',t:'crystal'},
  {k:'nitzana',lat:30.88,lon:34.47,n:'ניצנה העתיקה',f:'עיר על דרך הבשמים. נמצאו בה מכתבים עתיקים על פפירוס.',t:'ruin'},
  {k:'akev',lat:30.83,lon:34.84,n:'עין עקב',f:'בריכה קרה ועמוקה בלב המדבר, ליד נחל צין.',t:'spring'},
  {k:'stars',lat:30.62,lon:34.755,n:'מצפה הכוכבים',f:'השמיים מעל הר הנגב חשוכים מאוד, ורואים מכאן את שביל החלב.',big:'w_scope',t:'camp'},
  {k:'saharonim',lat:30.6,lon:35.0,n:'עין סהרונים',f:'מעיין קטן במכתש רמון. חיות המדבר באות לשתות בו.',t:'spring'},
  {k:'barak',lat:30.46,lon:35.07,n:'נחל ברק',f:'קניון צר עם סולמות וגבים, בערבה.',t:'crystal'},
  {k:'kasui',lat:29.985,lon:34.99,n:'חולות כסוי',f:'דיונות של חול זהוב, רחוק מאוד מהים.',t:'dune'},
  {k:'shlomo',lat:29.6,lon:34.905,n:'הר שלמה',f:'הר גבוה מעל אילת. מהפסגה רואים את המפרץ.',t:'camp'},
  {k:'birdeilat',lat:29.6,lon:34.985,n:'מרכז הצפרות באילת',f:'מיליוני ציפורים עוברות כאן בכל אביב, בדרך מאפריקה לאירופה.',big:'w_birdhut',t:'spring'},
  {k:'coral',lat:29.535,lon:34.945,n:'שמורת האלמוגים',f:'שונית אלמוגים צבעונית, ממש ליד החוף.',t:'shore'},
  {k:'hittin',lat:32.8,lon:35.455,n:'קרני חיטין',f:'הר געש כבוי עם שתי פסגות, ממערב לכינרת.',t:'camp'},
  {k:'mills',lat:32.905,lon:35.625,n:'פארק הירדן',f:'טחנות קמח ישנות שעבדו בכוח המים של הירדן.',t:'spring'},
  {k:'adir',lat:33.035,lon:35.36,n:'הר אדיר',f:'הר גבוה בגליל העליון. בחורפים קרים יורד בו שלג.',t:'wood'},
  {k:'dalton',lat:33.02,lon:35.49,n:'אגם דלתון',f:'אגם מלאכותי בגליל, מוקף כרמים ומטעים.',t:'spring'},
  {k:'precipice',lat:32.682,lon:35.31,n:'הר הקפיצה',f:'תצפית מנצרת על כל עמק יזרעאל.',t:'camp'},
  {k:'horashim',lat:32.14,lon:34.97,n:'יער חורשים',f:'יער אלונים בשרון, שפורחים בו רקפות וכלניות.',t:'wood'},
  {k:'lahav',lat:31.385,lon:34.87,n:'יער להב',f:'יער בצפון הנגב, בין השפלה למדבר.',t:'wood'},
  {k:'sapir',lat:30.61,lon:35.2,n:'פארק ספיר',f:'אגם קטן ומדשאות באמצע הערבה.',t:'spring'},
  {k:'zin',lat:30.7,lon:35.12,n:'הר צין',f:'הר בודד ושטוח מעל מדבר צין.',t:'dune'},
];
const LM = {}; LANDMARKS.forEach((l, i) => { if (i < 36) l.o = [l.lon, l.lat]; }); { const near = (k, f) => { const l = LANDMARKS.find(l => l.k === k); l.lon = f(l); }, sea = l => { const c = interp(COAST, l.lat); l.lo4 = c + (l.lon - c) / 2.236; return c + (l.lon - c) / 5; }; for (const k of ['nikra', 'akko', 'caesarea', 'jaffa', 'telaviv', 'ashkelon', 'haifa']) near(k, sea); near('kinneret', l => (l.lo4 = 35.517, 35.5207)); near('eilat', l => (l.lo4 = 34.948, 34.9586)); for (const l of LANDMARKS) l.lo4 ??= l.lon; for (const k of ['nahariya', 'achziv', 'reading', 'palmachim', 'ashdodyam', 'nitzanim', 'alexander']) near(k, l => interp(COAST, l.lat) + ({alexander: 26, nitzanim: 40, ashdodyam: 16}[k] || 9) / KX); near('coral', l => 34.9586 + .004); for (const l of LANDMARKS) if (l.t) l.nu = 1; } // harbours stay by the water
const NPCS0 = [['nikra', 22, 52], ['akko', -80, 50, 1], ['safed', 22, 50], ['banias', 22, 50], ['jerusalem', 0, 54], ['jerusalem', -74, 46], ['beersheva', 16, 50], ['eilat', 30, 48], ['telaviv', -80, 50, 1], ['village', 20, 50], ['kinneret', 40, 48], ['megiddo', 10, 50], ['nazareth', -80, 50, 1], ['haibar', 20, 50], ['zichron', 30, 50], ['latrun', 24, 50], ['yeruham', 20, 50], ['beersheva', -80, 50, 1]], CAMEL0 = [['beersheva', 130, 74], ['masada', 134, 74], ['timna', 134, 74], ['ramon', 130, 74], ['jerusalem', 134, 74], ['village', 130, 74]], DUNG0 = ['banias', 'megiddo', 'beitshean', 'soreq', 'beitguvrin', 'masada', 'einavdat', 'timna', 'nikra'];
for (const l of LANDMARKS) {
  const [x, y] = ll(l.lat, l.lon), a = [0, 0, 144, 132];
  Object.assign(l, {x: Math.round(x), y: Math.round(y), w: a[2], h: a[3], cx: Math.round(x), cy: Math.round(y - a[3] * .22), rx: a[2] * .42, ry: a[3] * .19});
  l.mir = !NPCS0.some(n => n[0] === l.k) && !CAMEL0.some(c => c[0] === l.k) && !DUNG0.includes(l.k) && h2(l.x, l.y, 12) < .5; l.sx = l.x + (l.mir ? -40 : 72); l.sy = l.y + 26; l.gx = l.mir ? 40 : -22; l.shop = NPCS0.some(n => n[0] === l.k && n[3]) || l.k === 'jerusalem'; // the stone of light, the sign and the fire
  l.fx = l.x + (l.mir ? 82 : l.shop ? -40 : -66); l.fy = l.y + (l.shop ? 96 : 46);
  LM[l.k] = l;
}
const BOSSPOS = {treant: ll(32.9, 35.27), magma: ll(29.72, 34.985), griffon: ll(32.86, 35.79), crabking: ll(32.56, 34.925), guardian: ll(31.47, 34.78), worm: ll(30.99, 34.52), leopard: ll(30.13, 34.86), bear: ll(33.33, 35.72), swamp: ll(33.075, 35.6), basalt: ll(33.24, 35.83), king: ll(31.13, 35.375), sharav: ll(30.56, 34.9)};
const ROADS = 'nikra-akko akko-haifa haifa-zichron zichron-caesarea caesarea-telaviv telaviv-jaffa akko-safed safed-kinneret safed-banias banias-hermon hermon-turbines turbines-gamla haifa-village village-nazareth nazareth-tabor tabor-kinneret village-megiddo megiddo-zichron tabor-belvoir belvoir-beitshean beitshean-village megiddo-jerusalem jaffa-ramla ramla-latrun latrun-jerusalem latrun-soreq soreq-beitguvrin jaffa-ashkelon ashkelon-beitguvrin beitguvrin-beersheva jerusalem-eingedi eingedi-masada masada-arad arad-beersheva beersheva-yeruham yeruham-einavdat einavdat-ramon ramon-haibar haibar-timna timna-redcanyon redcanyon-eilat timna-eilat nikra-montfort montfort-meron meron-safed banias-nimrod nimrod-hermon safed-hula hula-banias kinneret-arbel arbel-safed gamla-susita susita-beitshean haifa-beitshearim beitshearim-village megiddo-muhraka muhraka-mearot mearot-zichron mearot-dor dor-caesarea beitshean-beitalfa beitalfa-village caesarea-apollonia apollonia-telaviv apollonia-afek afek-ramla latrun-sataf sataf-jerusalem beitguvrin-lachish lachish-beersheva beersheva-eshkol masada-sodom sodom-mamshit mamshit-yeruham yeruham-gadol eshkol-shivta shivta-avdat avdat-einavdat ramon-arava arava-haibar ramon-karkom karkom-uvda uvda-haibar'.split(' ').map(p => p.split('-')); { const D = LANDMARKS.filter(l => !l.nu); for (const l of LANDMARKS) if (l.nu) { const q = D.reduce((b, c) => Math.hypot(c.x - l.x, c.y - l.y) < Math.hypot(b.x - l.x, b.y - l.y) ? c : b); ROADS.push([q.k, l.k]); D.push(l); } }
// The edge of the playable world (a simplified game outline, not a political map).
const EDGE = [[33.125,34.9],[33.125,35.3],[33.1,35.45],[33.13,35.53],[33.32,35.565],[33.32,35.63],[33.41,35.72],[33.435,35.78],[33.435,35.92],[33.2,35.91],[32.95,35.9],[32.72,35.8],[32.66,35.66],[32.5,35.6],[32.2,35.595],[31.9,35.58],[31.77,35.575],[31.6,35.575],[31.1,35.565],[30.95,35.47],[30.6,35.25],[30.1,35.17],[29.75,35.09],[29.56,35.03],[29.48,35.015],[29.4,34.985],[29.4,34.93],[29.48,34.875],[29.7,34.83],[30.3,34.56],[30.75,34.43],[31.2,34.24],[31.3,34.16],[31.38,34.08],[31.7,34.35],[32.1,34.6],[32.5,34.75],[32.85,34.82],[33,34.9]];
const inside = new Uint8Array(MW * MH), bord = new Uint8Array(MW * MH), POSTS = []; // inside: 0 = beyond the border, else distance to it (capped)
function* buildEdge() {
  const P = EDGE.map(([a, o]) => [(o - LON0) * KX, (LAT0 - a) * KY]);
  for (let y = 0; y < MH; y++) { const X = [], Y = y + .5 + (vn(y * .1, 5, 3) - .5) * .01; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > Y) !== (P[j][1] > Y)) X.push(P[i][0] + (P[j][0] - P[i][0]) * (Y - P[i][1]) / (P[j][1] - P[i][1])); X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.ceil(X[k])); x < Math.min(MW, X[k + 1]); x++) inside[y * MW + x] = 99; }
  for (let y = 0; y < MH; y++) for (let x = y & 63 ? 0 : (yield, 0); x < MW; x++) { const i = y * MW + x; if (inside[i]) inside[i] = Math.min(inside[i], x && y ? Math.min(inside[i - 1], inside[i - MW]) + 1 : 1); }
  for (let y = MH - 1; y >= 0; y--) for (let x = y & 63 ? MW - 1 : (yield, MW - 1); x >= 0; x--) { const i = y * MW + x; if (inside[i]) inside[i] = Math.min(inside[i], x < MW - 1 && y < MH - 1 ? Math.min(inside[i + 1], inside[i + MW]) + 1 : 1); }
}
function dressEdge() { // fence type for every border tile, a cleared patrol track, and guard posts
  const seen = {};
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const i = y * MW + x, d = inside[i]; if (!d || d > 7) continue; const t = tmap[i];
    if (d > 1) { if (t > 1 && t !== T.SNOW) tmap[i] = d === 4 || d === 5 ? T.DIRT : isCliff(t) ? T.LIME : t; continue; }
    bord[i] = t < 2 ? 3 : (!inside[i - 1] || !inside[i + 1]) ? 2 : 1; if (bord[i] === 3 || t < 2) continue; if (isCliff(t)) tmap[i] = T.LIME;
    const c = (y / 52 | 0) * 100 + (x / 52 | 0); if (seen[c]) continue; let ix = 0, iy = 0, w = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const q = inside[(y + b) * MW + x + a]; if (q) { ix += a; iy += b; } if (q && tmap[(y + b) * MW + x + a] < 2) w++; } if (w > 6 || POSTS.some(p => Math.hypot(p.x / TS - x, p.y / TS - y) < 26)) continue; const L = Math.hypot(ix, iy) || 1;
    seen[c] = 1; POSTS.push({x: (x + ix / L * 4.5) * TS, y: (y + iy / L * 4.5) * TS + 8, nx: -ix / L, ny: -iy / L, tx: (x + ix / L * 7) * TS, ty: (y + iy / L * 6) * TS, a: Math.random() * 9});
  }
}
// ---- dungeons: four rooms in a row, drawn with the same tiles as the world ----
const DW = 92, ROOMS = [[2, 11, 9], [17, 15, 11], [36, 17, 13], [57, 21, 15]], DCY = MH + 12;
const DUNG = [['banias', 'מקדש המעיין', 'lamps', 'dbat'], ['megiddo', 'מנהרת המים', 'blocks', 'djar'], ['beitshean', 'מרתפי התיאטרון', 'lamps', 'dlion'], ['soreq', 'מעמקי הנטיפים', 'blocks', 'dspider'], ['beitguvrin', 'היכל הפעמון', 'lamps', 'djar'], ['masada', 'מחסני המבצר', 'blocks', 'dlion'], ['einavdat', 'הבקיע הלבן', 'lamps', 'dbat'], ['timna', 'מכרות הנחושת', 'blocks', 'dspider']].map(([k, n, puzzle, boss], i) => { const l = LM[k]; return {i, k, n, puzzle, boss, ox: i * DW, ex: Math.round(l.x - l.w * .5 - 36), ey: l.y + 8}; });
const MINE = {mine: 1, i: 9, f: 1, k: 'nikra', n: 'המכרה העמוק', ox: 0, ex: 0, ey: 0}, GATES = [...DUNG, MINE]; { const l = LM.nikra; MINE.ex = Math.round(l.x + l.w * .5 + 96); MINE.ey = l.y + 18; }
const dunAt = (x, y) => y >= (MH + DH) * TS ? MINE : y >= MH * TS ? DUNG[clampI(Math.floor(x / TS / DW), 0, 7)] : null, clampI = (v, a, b) => v < a ? a : v > b ? b : v;
function buildDungeons() {
  tmap.fill(T.CB, MH * MW); for (const d of DUNG) { const set = (x, y, t) => tmap[y * MW + d.ox + x] = t; ROOMS.forEach(([x, w, h], r) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue; set(x + i, DCY - (h >> 1) + j, r === 3 && Math.hypot(i - w / 2, (j - h / 2) * 1.3) < 6 ? T.COBBLE : T.FLOOR); } if (r < 3) for (let i = x + w; i < ROOMS[r + 1][0]; i++) for (let j = -1; j <= 1; j++) set(i, DCY + j, T.COBBLE); }); }
}

const tmap = new Uint8Array(MW * MT), shade = new Uint8Array(MW * MT).fill(1);
const tid = (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MT ? T.CL : tmap[ty * MW + tx];
const tileAt = (x, y) => tid(Math.floor(x / TS), Math.floor(y / TS));
const isCliff = t => t >= 16 && t < 19, isWater = t => t < 2;

function baseTerrain(tx, ty) {
  const lat = LAT0 - ty / KY, lon = LON0 + tx / KX;
  const a = fbm(tx * .013, ty * .013, 11), b0 = fbm(tx * .09, ty * .09, 23), b = fbm(tx * .018, ty * .018, 23), c = fbm(tx * .016, ty * .016, 37); // wide, calm stretches of one ground
  const lw = lon + (a - .5) * .09, rift = interp(RIFT, lat), wob = (b0 - .5);
  // seas and lakes
  if (lat > 31) {
    const d = (lon - interp(COAST, lat)) * KX + wob * 6;
    if (d < -7) return T.DEEP; if (d < 0) return T.SHALLOW; if (d < 2) return T.WET;
    if (d < 6 + a * 7) return T.SAND;
  }
  let e = Math.hypot((lon - 35.59) / .066, (lat - 32.82) / .095) + wob * .22;
  if (e < .8) return T.DEEP; if (e < 1) return T.SHALLOW; if (e < 1.09) return T.WET;
  e = Math.pow(Math.pow(Math.abs(lon - 35.485) / .07, 2.6) + Math.pow(Math.abs(lat - 31.43) / .35, 2.6), 1 / 2.6) + wob * .3;
  if (e < .82) return T.DEEP; if (e < 1) return T.SHALLOW; if (e < 1.3 + a * .15) return T.SALT;
  if (lat < 29.6) {
    const d = Math.abs(lon - (34.975 - (29.55 - lat) * .3)) - (.02 + (29.56 - lat) * .32) - wob * .015;
    if (d < -.022) return T.DEEP; if (d < 0) return T.SHALLOW; if (d < .012) return T.SAND;
  }
  // Hula swamp and Jordan river
  e = Math.hypot((lon - 35.6) / .05, (lat - 33.08) / .075) + wob * .35;
  if (e < 1) return b > .58 && e > .35 ? T.SHALLOW : e < .86 ? T.MUD : T.GRASS;
  if (lat > 31.7 && lat < 33.25) {
    const d = Math.abs((lon - rift) * KX + (vn(ty * .09, 3, 5) - .5) * 9);
    if (d < 1.3) return T.SHALLOW; if (d < 2.6) return lat < 32 ? T.WET : T.MUD; if (d < 6) return T.GRASS;
  }
  const la = lat + (c - .5) * .2 + (b - .5) * .05;
  const ridge = Math.abs(fbm(tx * .04, ty * .055, 71) - .5), cl = ridge < .016 && b > .49;
  const H = Math.hypot((lon - 35.84) * .85, lat - 33.4) + (a - .5) * .1;
  if (H < .13) return cl ? T.CB : H < .1 ? T.SNOW : b > .5 ? T.SNOW : T.BASALT;
  const east = lon - rift;
  if (east > .03 && la > 32.62) return cl ? T.CB : b > .62 ? T.BASALT : a > .6 ? T.DRY : c > .55 ? T.MEADOW : T.GRASS;       // Golan
  if (east > .09) return cl ? T.CL : la > 32 ? (b > .64 ? T.LIME : a > .56 ? T.DRY : T.GRASS) : la > 30.9 ? (b > .58 ? T.LIME : T.SAND) : (b > .6 ? T.RED : T.SAND);
  if (la > 32.72) return lw > 35.18 && cl ? T.CL : b > .66 ? T.LIME : c > .6 ? T.MEADOW : a > .66 ? T.DRY : T.GRASS;           // Galilee
  if (la > 32.48 && lw > 35.05) return c > .52 ? T.FARM : b > .6 ? T.MEADOW : T.GRASS;                                      // Jezreel
  const seaD = (lon - interp(COAST, lat)) * KX;
  const n = lat + (a - .5) * .22 + (la - lat) * .6;
  if (n > 31.42) {
    if (lw > 35.24 && n < 32.15) return cl ? T.CL : b > .62 ? T.LIME : a > .38 ? T.SAND : T.DIRT;                                // Judean desert
    if (seaD < 118) return c > .61 ? T.FARM : b > .67 ? T.SAND : a > .6 ? T.MEADOW : n < 31.7 ? T.DRY : T.GRASS;                // Coastal plain
    return cl ? T.CL : b > .64 ? T.LIME : a > .59 ? T.DRY : T.GRASS;                                                         // Hills
  }
  if (n > 31.08) return b > .7 ? T.DIRT : a > .58 ? T.DRY : T.SAND;                                                          // North Negev
  const rx = (lon - 34.86) * Math.cos(.35) + (lat - 30.57) * Math.sin(.35), ry = -(lon - 34.86) * Math.sin(.35) + (lat - 30.57) * Math.cos(.35);
  e = Math.hypot(rx / .2, ry / .062) + wob * .15;
  if (e < 1) return b > .68 ? T.BASALT : c > .62 ? T.SAND : T.RED;                                                            // Ramon crater
  if (e < 1.09) return vn(tx * .07, ty * .07, 91) > .36 ? T.CR : T.RED;
  if (la < 29.98 && Math.abs(lon - rift) > .03) return cl ? T.CR : b > .68 ? T.BASALT : a > .42 ? T.RED : T.SAND;              // Eilat mountains
  if (Math.abs(lon - rift) < .05) return b > .6 ? T.DIRT : T.SAND;                                                          // Arava
  return cl ? T.CL : b > .67 ? T.LIME : a > .7 ? T.DIRT : c > .67 ? T.RED : T.SAND;                                           // Negev
}
// Mountain masses with tunnels, so there is real rock to dig into.
function rockAt(x, y, t) { const lat = LAT0 - y / KY, lon = LON0 + x / KX; if (t < 4 || t === 8 || t === 15 || t === 13) { if (t > 15 && t < 19 && fbm(x * .08, y * .08, 151) > .47 && fbm(x * .08, y * .08, 151) < .53) return 19; return t; }
  const hilly = lat > 32.72 ? lon > 35.17 : lat > 31.42 ? lon > 35.02 : true; if (!hilly) return t; const m = fbm(x * .034, y * .034, 131); if (m < .635) return t; const tun = Math.abs(fbm(x * .07, y * .07, 151) - .5); return tun < .05 || m > .7 && fbm(x * .11, y * .11, 171) > .62 ? 19 : t === 12 ? 17 : t === 10 || t === 11 ? 18 : 16; }
function baseRows(y0, y1, near, ins, out, shd) { // the raw land of some rows: near = coarse mask of what can ever be seen, ins = inside the border
  const W4 = MW >> 2; for (let y = y0; y < y1; y++) for (let x = 0; x < MW; x++) { const o = (y - y0) * MW + x; if (!near[(y >> 2) * W4 + (x >> 2)]) { out[o] = LON0 + x / KX < interp(COAST, LAT0 - y / KY) - .02 && LAT0 - y / KY > 31 ? 0 : 2; continue; } const t = baseTerrain(x, y); out[o] = ins[o] ? rockAt(x, y, t) : t; const m = vn(x * .06, y * .06, 55) * .73 + vn(x * .126, y * .126, 56) * .27; shd[o] = m < .4 ? 0 : m < .6 ? 1 : 2; } }
function* baseLandCalc() { // shared between the computer's cores; if that is not possible it is done here, a little at a time
  const W4 = MW >> 2, H4 = Math.ceil(MH / 4), a = new Uint8Array(W4 * H4), near = new Uint8Array(W4 * H4), R = 6; for (let y = 0; y < H4; y++) for (let x = 0; x < W4; x++) if (inside[Math.min(MH - 1, y * 4) * MW + x * 4]) a[y * W4 + x] = 1;
  { const b = new Uint8Array(W4 * H4); for (let y = 0; y < H4; y++) { let last = -99; for (let x = 0; x < W4 + R; x++) { if (x < W4 && a[y * W4 + x]) last = x; if (x - R >= 0 && x - R < W4 && x - last <= 2 * R) b[y * W4 + x - R] = 1; } } for (let x = 0; x < W4; x++) { let last = -99; for (let y = 0; y < H4 + R; y++) { if (y < H4 && b[y * W4 + x]) last = y; if (y - R >= 0 && y - last <= 2 * R) near[(y - R) * W4 + x] = 1; } } } yield;
  const N = Math.min(6, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)), BAND = 240, jobs = []; for (let y = 0; y < MH; y += BAND) jobs.push([y, Math.min(MH, y + BAND)]); const all = jobs.length; let done = 0, bad = false, alive = performance.now(); const back = [], W = [];
  try { const src = `const TS=${TS},KM=${KM},LAT0=${LAT0},LON0=${LON0},KX=${KX},KY=${KY},MW=${MW},MH=${MH},T=${JSON.stringify(T)},COAST=${JSON.stringify(COAST)},RIFT=${JSON.stringify(RIFT)};const h2=${h2},fbm=${fbm},interp=${interp};${vn}\n${baseTerrain}\n${rockAt}\n${baseRows}\nlet near;onmessage=e=>{const q=e.data;if(q.near){near=q.near;return}const n=(q.b-q.a)*MW,o=new Uint8Array(n),s=new Uint8Array(n).fill(1);baseRows(q.a,q.b,near,q.ins,o,s);postMessage({a:q.a,b:q.b,o,s},[o.buffer,s.buffer])}`, url = URL.createObjectURL(new Blob([src], {type: 'text/javascript'})); const feed = w => { const j = jobs.shift(); if (!j) return; w.j = j; w.postMessage({a: j[0], b: j[1], ins: inside.slice(j[0] * MW, j[1] * MW)}); };
    for (let i = 0; i < N; i++) { const w = new Worker(url); w.onerror = () => { bad = true; }; w.onmessage = e => { const q = e.data; tmap.set(q.o, q.a * MW); shade.set(q.s, q.a * MW); w.j = null; done++; alive = performance.now(); feed(w); }; w.postMessage({near}); feed(w); W.push(w); }
    while (done < all && !bad && performance.now() - alive < 6000) yield 1; } catch (e) { bad = true; }
  if (done < all) { for (const w of W) { w.onmessage = null; if (w.j) jobs.push(w.j); } for (const [a, b] of jobs.splice(0)) for (let y = a; y < b; y += 2) { const e = Math.min(b, y + 2); baseRows(y, e, near, inside.subarray(y * MW, e * MW), tmap.subarray(y * MW, e * MW), shade.subarray(y * MW, e * MW)); yield; } } for (const w of W) w.terminate();
}
// Which ore sits in a rock tile (index into ORES, or -1).
const ORES = ['coal', 'copper', 'iron', 'salt', 'crystal'];
function oreAt(tx, ty) {
  if (ty >= MH) { if (typeof dun === 'undefined' || !dun || !dun.mine || !isCliff(tid(tx, ty))) return -1; const h = h2(tx + dun.f * 31, ty, 402), f = dun.f; return h < .05 ? 0 : h < .1 ? 1 : f > 3 && h < .13 ? 2 : f > 8 && h > .985 ? 4 : -1; } if (!isCliff(tid(tx, ty)) || S.ed && isCliff(S.ed[ty * MW + tx])) return -1; const h = h2(tx, ty, 401), lat = LAT0 - ty / KY, v = vn(tx * .3, ty * .3, 411); // veins
  if (v < .5) return -1; const south = lat < 30.2, dead = Math.abs(lat - 31.4) < .4 && LON0 + tx / KX > 35.2;
  if (h < .13) return 0; if (h < (south ? .4 : .2)) return 1; if (h < (south ? .43 : .235)) return 2; if (dead && h < .4) return 3; if (h > .991) return 4; return -1;
}
let tbase = null; const placed = new Map(); // tile index -> {k, ...}
const pAt = (tx, ty) => placed.get(ty * MW + tx);
let worldV = 0;
function dirty(tx, ty) { worldV++; const hit = new Set(); for (let y = -2; y <= 2; y += 2) for (let x = -2; x <= 2; x += 2) hit.add(((ty + y) >> 4) * 1000 + ((tx + x) >> 4)); for (const k of hit) { const c = chunks.get(k); if (c) (c.dirt ??= []).push([tx, ty]); } }
let quiet = false; function setTile(tx, ty, t, ed) { const i = ty * MW + tx; if (!quiet) coop.ev({t: 't', i, v: t}); tmap[i] = t; ed[i] = t; dirty(tx, ty); }
function resetWorld(ed, pl) { worldV++; tmap.set(tbase); dryWorld(); for (const i in ed) tmap[i] = ed[i]; placed.clear(); for (const i in pl) { const p = pl[i]; delete p.op; delete p.cl; delete p.by; delete p.busy; delete p.onS; placed.set(+i, p); } for (const i of placed.keys()) if (i < MW * MH && ed[i] === undefined && (isCliff(tmap[i]) || tmap[i] === 0)) tmap[i] = T.DIRT; chunks.clear(); }
// Clean shapes: rounded regions, no crumbs of rock to trip on, and no one-tile dead ends.
const ROAD = new Uint8Array(MW * MT);
function* tidy() {
  const soft = t => t > 3 && t !== T.WET, N = MW * MH, tmp = new Uint8Array(N), cnt = new Uint8Array(20);
  for (let pass = 0; pass < 2; pass++) { tmp.set(tmap.subarray(0, N)); for (let y = 2; y < MH - 2; y++) for (let x = y & 15 ? 2 : (yield, 2); x < MW - 2; x++) { const i = y * MW + x, t = tmp[i]; if (!inside[i] || !soft(t)) continue; if (tmp[i - 2] === t && tmp[i + 2] === t && tmp[i - 2 * MW] === t && tmp[i + 2 * MW] === t) continue; cnt.fill(0); let best = t, bn = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = tmp[i + b * MW + a]; if (soft(q)) { const n = ++cnt[q]; if (n > bn || n === bn && q === t) { bn = n; best = q; } } } tmap[i] = best; } }
  const seen = new Uint8Array(N), st = []; for (let i = 0; i < N; i++) { if (seen[i] || !inside[i] || !soft(tmap[i])) continue; const t = tmap[i], cl = isCliff(t), c = [i], nb = new Map(); seen[i] = 1; st.push(i); const lim = cl ? 90 : 420; while (st.length) { const p = st.pop(); for (const q of [p - 1, p + 1, p - MW, p + MW]) { if (q < 0 || q >= N) continue; const u = tmap[q]; if (u === t) { if (!seen[q]) { seen[q] = 1; st.push(q); if (c.length <= lim) c.push(q); } } else if (soft(u) && !isCliff(u)) nb.set(u, (nb.get(u) || 0) + 1); } } if (c.length <= lim && nb.size) { const to = [...nb].sort((a, b) => b[1] - a[1])[0][0]; for (const p of c) tmap[p] = to; } }
  // gaps narrower than three tiles between rocks are opened or closed
  tmp.set(tmap.subarray(0, N)); for (let y = 2; y < MH - 2; y++) for (let x = y & 15 ? 2 : (yield, 2); x < MW - 2; x++) { const i = y * MW + x; if (isCliff(tmp[i]) || tmp[i] < 4) continue; const h = isCliff(tmp[i - 1]) && (isCliff(tmp[i + 1]) || isCliff(tmp[i + 2])), v = isCliff(tmp[i - MW]) && (isCliff(tmp[i + MW]) || isCliff(tmp[i + 2 * MW])); if (h && v) tmap[i] = tmp[i - 1]; else if (h) { tmap[i - 1] = tmp[i]; } else if (v) tmap[i - MW] = tmp[i]; }
}
// The raw land is always the same, so it comes ready-made with the game (red: ground, green: light and dark, blue: how far the border is). Without the files it is worked out from scratch.
const LANDH = 1110; function* landFromFile() {
  const n = Math.ceil(MH / LANDH), L = Array.from({length: n}, (_, i) => { const q = {im: new Image(), st: 0}; q.im.onload = () => q.st = 1; q.im.onerror = () => q.st = 2; q.im.src = 'assets/land_' + i + '.webp'; return q; }), c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}); c.width = MW; c.height = LANDH; const t0 = performance.now();
  for (let k = 0; k < n; k++) { while (!L[k].st) { if (performance.now() - t0 > 60000) return false; yield 1; } if (L[k].st === 2 || L[k].im.width !== MW) return false; g.drawImage(L[k].im, 0, 0); yield 1; for (let y = 0; y < L[k].im.height; y += 37) { const h = Math.min(37, L[k].im.height - y), d = g.getImageData(0, y, MW, h).data; for (let i = 0, o = (k * LANDH + y) * MW; i < d.length; i += 4, o++) { tmap[o] = d[i]; shade[o] = d[i + 1]; inside[o] = d[i + 2]; } yield; } L[k].im = null; } return true;
}
function* genWorld() {
  if (!(yield* landFromFile())) { yield* buildEdge(); yield* baseLandCalc(); yield* tidy(); }
  for (let y = 0; y < MH; y++) { const la = LAT0 - y / KY, x1 = la > 32.55 ? Math.min(MW, Math.round((35.5 - LON0) * KX)) : MW, r = y * MW, to = la > 32.6 ? T.GRASS : la > 31.35 ? T.DRY : T.SAND; for (let i = r; i < r + x1; i++) if (tmap[i] === T.BASALT) tmap[i] = to; else if (tmap[i] === T.CB) tmap[i] = T.CL; for (let i = r; i < r + MW; i++) if (tmap[i] === T.FLOOR) tmap[i] = T.LIME; } // black rock belongs to the Golan
  const brush = (cx, cy, r, fn) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) { const X = Math.round(cx + x), Y = Math.round(cy + y); if (X >= 0 && Y >= 0 && X < MW && Y < MH) tmap[Y * MW + X] = fn(tmap[Y * MW + X]); } };
  for (const l of LANDMARKS) { // clear cliffs, give each landmark solid ground
    const gx = l.x / TS, gy = l.y / TS, g = {hermon: T.SNOW, gamla: T.GRASS, dor: T.SAND, apollonia: T.SAND, eshkol: T.DRY, mamshit: T.SAND, sodom: T.SALT, gadol: T.RED, shivta: T.SAND, avdat: T.LIME, arava: T.SAND, karkom: T.LIME, uvda: T.RED, nimrod: T.DRY, lachish: T.DRY, turbines: T.GRASS, ashkelon: T.SAND, arad: T.SAND, yeruham: T.SAND, einavdat: T.LIME, haibar: T.SAND, redcanyon: T.RED, beitguvrin: T.DRY, timna: T.RED, eilat: T.SAND, nikra: T.GRASS, akko: T.SAND, kinneret: T.GRASS, masada: T.SAND, eingedi: T.SAND, ramon: T.LIME, beersheva: T.SAND}[l.k] || {shore: T.SAND, dune: T.SAND, garden: T.MEADOW, crystal: T.LIME, camp: latOf(l.y) < 31 ? T.RED : T.DRY, fort: T.DRY, ruin: latOf(l.y) < 31.3 ? T.SAND : T.DRY, market: T.DRY, spring: latOf(l.y) < 31 ? T.SAND : T.GRASS}[l.t] || T.GRASS;
    const keepSea = ['nikra', 'akko', 'eilat', 'kinneret', 'jaffa', 'caesarea', 'apollonia'].includes(l.k);
    for (let y = -9; y <= 6; y++) for (let x = -11; x <= 11; x++) if (Math.hypot(x / 11, (y + 2) / 8) + (h2(x, y, 9) - .5) * .1 < 1) {
      const i = Math.round(gy + y) * MW + Math.round(gx + x); if (i >= 0 && i < tmap.length && !(keepSea && isWater(tmap[i]) && x < 0) && tmap[i] !== T.WET) tmap[i] = g;
    }
    if (l.k === 'dor' || l.t === 'shore') for (let y = -12; y <= 10; y++) for (let x = -15; x <= 15; x++) { const e = Math.hypot(x / 11, (y + 2) / 8), i = Math.round(gy + y) * MW + Math.round(gx + x); if (e >= .9 && e < 1.3 && tmap[i] === T.DEEP) tmap[i] = T.SHALLOW; } // the spit of sand gets a shallow edge
    for (let y = -5; y <= 5; y++) for (let x = -7; x <= 7; x++) { const v = Math.floor(h2(l.x, l.y, 13) * 5), n = (h2(l.x + x, l.y + y, 14) - .5) * .16; if (v === 0 ? Math.hypot(x, y) < 4.3 : v === 1 ? Math.abs(x) <= 5 && Math.abs(y) <= 3 && Math.abs(x) + Math.abs(y) < 8 : v === 2 ? Math.hypot(x / 6.2, y / 3.6) + n < 1 : v === 3 ? Math.abs(x) <= 3 && Math.abs(y) <= 4 || Math.abs(x) <= 5 && Math.abs(y) <= 2 : Math.hypot(x / 5.2, y / 4.4) + n * 2 < 1) { const i = Math.round(gy + 3 + y) * MW + Math.round(gx + 1 + x); if (!(isWater(tmap[i]) && Math.abs(x) > 3)) tmap[i] = T.COBBLE; } } if (['eingedi', 'einavdat', 'banias', 'yeruham', 'hula', 'eshkol', 'sataf'].includes(l.k) || l.t === 'spring' && !l.big) for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const e = Math.hypot(x / 4, y / 2.6) + (h2(x, y, 31) - .5) * .12, i = Math.round(gy - 3.5 + y) * MW + Math.round(gx + x); if (e < .85) tmap[i] = T.SHALLOW; else if (e < 1.2) tmap[i] = T.WET; } brush(l.sx / TS, l.sy / TS, 2, () => T.COBBLE);
  }
  for (const d of GATES) { brush(d.ex / TS, d.ey / TS - 1, 4, o => isWater(o) || isCliff(o) ? T.SAND : o); brush(d.ex / TS, d.ey / TS + .5, 2, () => T.COBBLE); }
  for (const [a, b] of ROADS) {
    const A = LM[a], B = LM[b], x0 = A.x / TS + 1, y0 = A.y / TS + 2.5, x1 = B.x / TS + 1, y1 = B.y / TS + 2.5, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.3), px = -(y1 - y0), py = x1 - x0, L = Math.hypot(px, py);
    const amp = Math.min(34, L * .13);
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(t * Math.PI) * amp * ((fbm(t * L * .03, a.length * 7 + b.length, 7) - .5) * 3.4);
      let x = x0 + (x1 - x0) * t + px / L * w, y = y0 + (y1 - y0) * t + py / L * w;
      if (LAT0 - y / KY > 31.3) { const m = (interp(COAST, LAT0 - y / KY) - LON0) * KX + 11; if (x < m) x = m; } // stay on land
      const inLm = LANDMARKS.some(l => Math.hypot(l.cx / TS - x, (l.cy / TS - y) * 1.6) < 6); if (inLm) continue;
      const near = Math.min(t, 1 - t) * n < 26;
      for (const e of [0, 1]) brush(x + e, y + e, 1, o => o === T.COBBLE ? o : o < 2 ? T.COBBLE : T.DIRT); { const X = Math.round(x), Y = Math.round(y); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (X + a >= 0 && X + a < MW && Y + b >= 0 && Y + b < MH) ROAD[(Y + b) * MW + X + a] = 1; }
    }
  }
  for (const k in BOSSPOS) { const [x, y] = BOSSPOS[k]; brush(x / TS, y / TS, 16, () => ({swamp: T.MUD, basalt: T.BASALT, king: T.SALT, griffon: T.GRASS, crabking: T.SAND, guardian: T.LIME, worm: T.SAND, leopard: T.RED, bear: T.SNOW, treant: T.GRASS, magma: T.BASALT}[k] ?? T.RED)); }
  yield; dressEdge(); yield; buildDungeons(); findCamps(); yield; findVillages(); yield; tbase = tmap.slice();
}

// The land is made a little at a time, so the opening keeps moving while it happens.
const makeWorld = () => new Promise(done => { const it = genWorld(), step = () => { const busy = typeof opening !== 'undefined' && opening && !opening.done && !document.hidden, t = performance.now(), lim = busy ? 9 : 60; while (performance.now() - t < lim) { const q = it.next(); if (q.done) return done(); if (q.value) break; } busy ? requestAnimationFrame(step) : setTimeout(step, 0); }; step(); });
// ---- chunk rendering ----
let texData = [], JX = new Int8Array(65536), JY = new Int8Array(65536);
function initTextures(img) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
  for (const t of TEX) texData.push(g.getImageData(t % 4 * 64, (t >> 2) * 64, 64, 64).data);
  const tn = (x, y, f, s) => { const m = 256 * f, X = Math.floor(x * f), Y = Math.floor(y * f), u = x * f - X, v = y * f - Y, w = (i, j) => h2((i + m) % m, (j + m) % m, s); return (w(X, Y) * (1 - u) + w(X + 1, Y) * u) * (1 - v) + (w(X, Y + 1) * (1 - u) + w(X + 1, Y + 1) * u) * v; };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    JX[y << 8 | x] = Math.round((tn(x, y, 1 / 16, 1) - .5) * 7 + (tn(x, y, 1 / 4, 2) - .5) * 2);
    JY[y << 8 | x] = Math.round((tn(x, y, 1 / 16, 3) - .5) * 7 + (tn(x, y, 1 / 4, 4) - .5) * 2);
  }
  const w = document.createElement('canvas'); w.width = w.height = 64; w.getContext('2d').drawImage(img, 64, 128, 64, 64, 0, 0, 64, 64);
  return w;
}
const pix = (px, py) => { // the four nearest tiles vote, which rounds every corner
  const n = (py & 255) << 8 | (px & 255), X = px + JX[n] - 8, Y = py + JY[n] - 8, i = X >> 4, j = Y >> 4, a = tid(i, j), b = tid(i + 1, j), c = tid(i, j + 1), d = tid(i + 1, j + 1); if (a === b && a === c && a === d) return a;
  const u = (X & 15) + .5, v = (Y & 15) + .5, wa = (16 - u) * (16 - v), wb = u * (16 - v), wc = (16 - u) * v, wd = u * v; const sa = wa + (b === a ? wb : 0) + (c === a ? wc : 0) + (d === a ? wd : 0), sb = wb + (c === b ? wc : 0) + (d === b ? wd : 0), sc = wc + (d === c ? wd : 0); let t = a, m = sa; if (b !== a && sb + (a === b ? wa : 0) > m) { m = sb; t = b; } if (c !== a && c !== b && sc > m) { m = sc; t = c; } if (d !== a && d !== b && d !== c && wd > m) t = d; return t;
};
const BLADE = [3, 1, 4, 2, 5, 2, 1, 3, 2, 4, 1, 3, 5, 1, 2, 4];
const green = t => t === T.GRASS || t === T.MEADOW || t === T.DRY;
const oid = (gx, gy) => gy < 3300 ? gy * 2000 + gx : 5e7 + (gy - 3300) * 2000 + gx, wild = id => id < 6.65e6 || id >= 5e7, planted = id => id >= 9e6 && id < 5e7;
const chunks = new Map();
let SEASON = 0; // 0 spring, 1 summer, 2 autumn, 3 winter
const STINT = [[1.03, 1.08, .95], [1.15, 1.02, .8], [1.16, .96, .74], [.93, .98, 1.02]];
const snowy = (px, py) => { const lat = latOf(py), lon = lonOf(px); return lat > 32.95 && lon > 35.36 && vn(px * .008, py * .008, 77) + (lat - 33) * .9 + (lon > 35.66 ? .16 : 0) > .72; };
// Painting a chunk can stop halfway and go on in the next frame, and a small change repaints only its own corner.
function* paintChunk(cx, cy, c, rx = 0, ry = 0, rw = CH, rh = CH) {
  const g = c.getContext('2d'), im = g.createImageData(rw, rh), d = im.data;
  const X0 = cx * CH + rx, Y0 = cy * CH + ry, W = rw + 4, pad = 20, M = new Uint8Array(W * (rh + pad * 2));
  for (let y = 0; y < rh + pad * 2; y++) { if (y % 24 === 23) yield; for (let x = 0; x < W; x++) M[y * W + x] = pix(X0 + x - 2, Y0 + y - pad); }
  for (let y = 0; y < rh; y++) { if (y % 24 === 23) yield; for (let x = 0; x < rw; x++) {
    const m = (y + pad) * W + x + 2, t = M[m], o = (y * rw + x) * 4, px = X0 + x, py = Y0 + y, q = ((py & 63) * 64 + (px & 63)) * 4, tx = texData[t];
    if (t < 2) {
      const up = M[m - 2 * W], land = up > 1 || M[m + 2 * W] > 1 || M[m - 2] > 1 || M[m + 2] > 1;
      if (land) { d[o] = 226; d[o + 1] = 247; d[o + 2] = 240; d[o + 3] = (px + py * 3 & 7) < 6 ? 225 : 90; continue; }
      const lat = latOf(py), lon = lonOf(px);
      if (t === 1) {
        const near = M[m - 8 * W] > 1 || M[m + 8 * W] > 1;
        if (lat < 31.9 && lat > 31) { d[o] = 196; d[o + 1] = 232; d[o + 2] = 222; d[o + 3] = 90; }
        else if (lat > 31 && lon > 35.3 && !(lat < 32.93 && lat > 32.71)) { d[o] = 44; d[o + 1] = 96; d[o + 2] = 84; d[o + 3] = 120; }
        else if (near) { d[o] = 240; d[o + 1] = 240; d[o + 2] = 200; d[o + 3] = 36; }
      } else {
        const dp = M[m - 6 * W] === 1 || M[m + 6 * W] === 1;
        if (lat < 31.9 && lat > 31 && lon > 35) { d[o] = 52; d[o + 1] = 150; d[o + 2] = 160; d[o + 3] = dp ? 110 : 175; }
        else { d[o] = 24; d[o + 1] = 78; d[o + 2] = 132; d[o + 3] = dp ? (px + py & 1 ? 130 : 185) : 205; }
      }
      continue;
    }
    let r = tx[q], gg = tx[q + 1], b = tx[q + 2], k = 1; const wsnow = SEASON === 3 && t < 16 && t !== T.COBBLE && t !== T.SNOW && py < MH * TS && snowy(px + JX[(py & 255) << 8 | (px & 255)] * 2, py); if (wsnow) { const w = texData[T.SNOW]; r = w[q]; gg = w[q + 1]; b = w[q + 2]; } else if (t === T.GRASS || t === T.MEADOW || t === T.DRY) { const z = STINT[SEASON]; r *= z[0]; gg *= z[1]; b *= z[2]; }
    
    if (t >= 16 && t < 19) {
      const nc = v => v < 16 || v === 19, F = 18; let dn = 0; for (let q = 1; q <= F; q++) if (nc(M[m + q * W])) { dn = q; break; }
      if (dn) { // rock face: a lit rim, layered stone, a dark foot
        if (dn === F) k = 1.34; else if (dn === F - 1) k = 1.12; else if (dn < 3) k = .34; else { const col = h2(px >> 2, py >> 5, 3), lay = (dn + (h2(px >> 4, 0, 7) * 3 | 0)) % 6; k = .6 + (dn / F) * .16 + (col - .5) * .12; if (lay === 0) k *= .74; else if (lay === 1) k *= 1.16; if (h2(px >> 1, dn >> 2, 5) > .93) k *= .7; }
      } else { k *= 1.1; if (nc(M[m - W]) || nc(M[m - 1]) || nc(M[m + 1])) k = 1.36; else if (nc(M[m - 3 * W])) k *= 1.08; }
    } else {
      if (t === T.FLOOR) k *= py >= MH * TS ? 1.85 : .9;
      let sh = 0; for (let q = 1; q <= 7; q++) { const u = M[m - q * W]; if (u >= 16 && u < 19) { sh = q; break; } } if (sh) k *= sh < 5 ? .62 : .78;
      if (green(t)) { // a bright rim on top, a dark lip where the turf ends
        const D = v => !green(v) && (v < 16 || v === 19); if (D(M[m + W])) k *= .58; else if (D(M[m + 2 * W])) k *= .76; else if (D(M[m - W])) k *= 1.16; else if (D(M[m - 1]) || D(M[m + 1])) k *= .8;
      } else if (t !== T.SNOW) { // blades of grass hang over whatever lies below them
        let g0 = 0; for (let q = 1; q <= 7; q++) if (green(M[m - q * W])) { g0 = q; break; }
        if (g0) { const L = BLADE[(px + (py >> 5) * 5) & 15]; if (g0 <= L) { const gt = M[m - g0 * W], tg = texData[gt], z = STINT[SEASON]; r = tg[q] * z[0]; gg = tg[q + 1] * z[1]; b = tg[q + 2] * z[2]; k = g0 === L ? .52 : .8; } else if (g0 <= L + 2) k *= .7; }
      } else { if (M[m + W] !== t && M[m + W] < 16) k *= .74; else if (M[m + 2 * W] !== t && M[m + 2 * W] < 16) k *= .88; }
      if (M[m + 2 * W] < 2 || M[m + 1] < 2 || M[m - 1] < 2) k *= .76;
      if ((t === T.MUD || t === T.FARM) && M[m - 2 * W] !== t) k *= .74;
      if (t === T.COBBLE) { if (M[m + W] !== t) k *= .5; else if (M[m + 3 * W] !== t) k *= .72; else if (M[m - W] !== t) k *= 1.12; else if (M[m - 1] !== t || M[m + 1] !== t) k *= .62; }
      if (t === T.DIRT && !sh) { const e = M[m - W] !== t || M[m - 1] !== t || M[m + 1] !== t; if (e && !green(M[m - W])) k *= .84; else if (M[m + W] !== t) k *= 1.1; }
    }
    if (py < MH * TS) { const q2 = inside[(py >> 4) * MW + (px >> 4)]; if (!q2) { const m2 = (r + gg + b) / 3; r = (r * .35 + m2 * .65) * .74 + 26; gg = (gg * .35 + m2 * .65) * .74 + 24; b = (b * .35 + m2 * .65) * .74 + 40; if ((px + py) % 8 === 0) k *= .9; } }
    d[o] = Math.min(255, r * k); d[o + 1] = Math.min(255, gg * k); d[o + 2] = Math.min(255, b * k); d[o + 3] = 255;
  } }
  g.putImageData(im, rx, ry); const part = rw < CH || rh < CH; if (part) { g.save(); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip(); }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const o = oreAt(cx * 16 + x, cy * 16 + y); if (o >= 0) { const a = ATLAS['ore_' + ORES[o]]; g.drawImage(AT.n, a[0], a[1], 16, 16, x * 16, y * 16 - 2, 16, 16); } }
  if (part) g.restore();
}
const newChunkC = () => { const c = document.createElement('canvas'); c.width = c.height = CH; return c; };
function renderChunk(cx, cy) { const c = newChunkC(); for (const _ of paintChunk(cx, cy, c)); return c; }
let chunkJob = null; // the one being painted ahead of time
function chunkStep(ms) { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (!chunkJob) { const n = nextChunk(); if (!n) return; const c = newChunkC(); chunkJob = {...n, c, it: paintChunk(n.cx, n.cy, c), v: worldV}; } const J = chunkJob; if (J.v !== worldV) { chunkJob = null; continue; } if (!J.it.next().done) continue; chunkJob = null; const k = J.cy * 1000 + J.cx, o = chunks.get(k); if (o) { if (o.stale) { o.stale = false; o.img = J.c; if (o.deco) o.deco = chunkDeco(J.cx, J.cy); } } else { trimChunks(); chunks.set(k, {img: J.c, objs: chunkObjects(J.cx, J.cy), deco: chunkDeco(J.cx, J.cy), last: frameNo}); } } }
function nextChunk() { // what is on screen and out of date first, then the rim around the screen on the side she walks to
  if (dun) return null; const x0 = Math.floor(cam.x / CH), x1 = Math.floor((cam.x + VW) / CH), y0 = Math.floor(cam.y / CH), y1 = Math.floor((cam.y + VH) / CH), ok = (x, y) => x >= 0 && y >= 0 && x * CH < MW * TS && y * CH < MH * TS; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = chunks.get(y * 1000 + x); if (ok(x, y) && c && c.stale) return {cx: x, cy: y}; }
  const mx = cam.x + VW / 2 + clamp((P.vx || 0) * 60, -190, 190), my = cam.y + VH / 2 + clamp((P.vy || 0) * 60, -190, 190); let best = null, bd = 1e9; for (let y = Math.floor((cam.y - 210) / CH); y <= Math.floor((cam.y + VH + 330) / CH); y++) for (let x = Math.floor((cam.x - 250) / CH); x <= Math.floor((cam.x + VW + 250) / CH); x++) { if (!ok(x, y)) continue; const c = chunks.get(y * 1000 + x); if (c && !c.stale) continue; const q = Math.max(Math.abs((x + .5) * CH - mx) - VW / 2, Math.abs((y + .5) * CH - my) - VH / 2); if (q < bd) { bd = q; best = {cx: x, cy: y}; } } return best;
}
function trimChunks() { while (chunks.size > 90) { let old = null; for (const [q, v] of chunks) if (!old || v.last < old[1].last) old = [q, v]; chunks.delete(old[0]); } }
function getChunk(cx, cy) {
  const k = cy * 1000 + cx; let c = chunks.get(k);
  if (c) { c.last = frameNo; if (c.dirt) { const L = c.dirt; c.dirt = null; if (!c.stale || dun) { for (const [tx, ty] of L) { const x0 = clamp(tx * TS - 40 - cx * CH, 0, CH), x1 = clamp(tx * TS + 56 - cx * CH, 0, CH), y0 = clamp(ty * TS - 44 - cy * CH, 0, CH), y1 = clamp(ty * TS + 64 - cy * CH, 0, CH); if (x1 > x0 && y1 > y0) for (const _ of paintChunk(cx, cy, c.img, x0, y0, x1 - x0, y1 - y0)); } if (c.deco) c.deco = chunkDeco(cx, cy); } } if (c.stale && dun) { c.stale = false; c.img = renderChunk(cx, cy); if (c.deco) c.deco = chunkDeco(cx, cy); } return c; }
  trimChunks();
  c = {img: renderChunk(cx, cy), objs: chunkObjects(cx, cy), deco: chunkDeco(cx, cy), last: frameNo}; chunks.set(k, c); return c;
}
let frameNo = 0;

// ---- objects ----
const OBJ = { // radius (0 = walk through), hits, drop
  olive:[7,4,'wood'],palm:[5,4,'date'],cypress:[5,3,'wood'],pine:[6,4,'wood'],euca:[6,4,'wood'],oak:[11,5,'wood'],sabra:[10,2,'sabra'],acacia:[5,3,'wood'],
  reeds:[0,1,'fiber'],anemone:[0,1,'seeds'],bush:[11,2,'fiber'],shrub:[0,1,'stick'],orange:[8,3,'orange'],vine:[24,3,'grape'],cedar:[7,4,'wood'],mustard:[0,1,'seeds'],
  rock_l:[13,4,'stone'],rock_b:[13,4,'stone'],rock_r:[14,4,'stone'],rock_s:[12,3,'salt'],jar:[7,1,'coin'],chest:[14,0,0],column:[12,6,'cut'],hay:[13,2,'wheat'],boat:[0,0,0],village:[0,0,0],sign:[4,0,0],tent:[20,0,0],well:[13,0,0],fire:[9,0,0]};
const TREEK = {olive: 1, palm: 1, cypress: 1, pine: 1, euca: 1, oak: 1, acacia: 1, cedar: 1};
const THIN = {olive: 1, palm: 1, cypress: 1, pine: 1, euca: 1, oak: 1, acacia: 1, orange: 1, cedar: 1, bush: 1, vine: 1, rock_l: 1, rock_b: 1, rock_r: 1}; // the new art is bigger, so fewer of each
function pickObj(t, lat, lon, h, r) {
  const n = lat > 32.4, coast = lat > 31.4 && (lon - interp(COAST, lat)) * KX < 68;
  const P = (list) => { let a = 0; for (const [k, p] of list) { a += THIN[k] ? p * (TREEK[k] ? .6 : .8) : p; if (h < a) return k; } return null; };
  switch (t) {
    case T.GRASS: return P(coast ? [['orange',.05],['euca',.04],['cypress',.03],['bush',.05],['anemone',.04],['rock_l',.02],['mustard',.05]] : n ? [['oak',.08],['pine',.06],['olive',.07],['bush',.05],['anemone',.05],['rock_l',.03],['cypress',.02]] : [['olive',.09],['pine',.05],['cypress',.03],['rock_l',.05],['bush',.04],['anemone',.03]]);
    case T.MEADOW: return P([['anemone',.07],['mustard',.05],['olive',.03],['bush',.04],['oak',.02]]);
    case T.DRY: return P([['sabra',.05],['olive',.04],['shrub',.07],['rock_l',.04],['mustard',.05],['hay',.015]]);
    case T.FARM: return P([['vine',.09],['hay',.03],['orange',.03]]);
    case T.LIME: return P(lat > 31.4 ? [['rock_l',.14],['olive',.06],['shrub',.05],['column',.012],['sabra',.02]] : [['rock_l',.13],['shrub',.06],['acacia',.02]]);
    case T.SAND: return P(coast ? [['palm',.035],['shrub',.03],['rock_l',.012]] : [['shrub',.045],['acacia',.025],['rock_r',.03],['palm',lat < 31.6 && lon > 35.05 ? .05 : .004]]);
    case T.DIRT: return P([['shrub',.06],['rock_l',.04],['acacia',.02]]);
    case T.RED: return P([['rock_r',.1],['shrub',.04],['acacia',.015],['rock_b',.02]]);
    case T.BASALT: return P([['rock_b',.13],['shrub',.05],['bush',.02]]);
    case T.FLOOR: return P([['rock_l',.03],['jar',.02],['rock_s',.02]]);
    case T.SNOW: return P([['cedar',.1],['rock_b',.04]]);
    case T.SALT: return P([['rock_s',.1],['shrub',.02]]);
    case T.MUD: return P([['reeds',.24],['bush',.03]]);
    case T.WET: return P([['reeds',lon > 35.3 ? .15 : 0],['rock_l',.02]]);
  }
  return null;
}
function chunkObjects(cx, cy) {
  const out = []; if (cy * CH >= (MH + DH) * TS - CH && dun && (dun.mine || dun.sub)) return MOB.filter(o => o.x >> 8 === cx && o.y >> 8 === cy); if (cy * CH >= MH * TS) return out;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const gx = cx * 8 + i, gy = cy * 8 + j, h = h2(gx, gy, 77);
    const x = Math.round(gx * 32 + 6 + h2(gx, gy, 78) * 20), y = Math.round(gy * 32 + 8 + h2(gx, gy, 79) * 20); if (y >= MH * TS) continue; /* the row of chunks on the seam also holds the dungeons */ const t = tileAt(x, y), din = inside[Math.floor(y / TS) * MW + Math.floor(x / TS)]; if (din && din < 7) continue;
    const grove = vn(gx * .16, gy * .16, 291), ti = Math.floor(y / TS) * MW + Math.floor(x / TS); let k = pickObj(t, latOf(y), lonOf(x), h, 0);
    if (ROAD[ti] || t === T.COBBLE) k = null; else if (TREES[k]) { if (grove < .44 && h2(gx, gy, 292) < .8) k = null; else if (grove > .5 && (gx + gy) % 2 && h2(gx, gy, 293) < .5) k = null; } else if (!k && grove > .6 && (gx + gy) % 2 === 0 && green(t) && h2(gx, gy, 294) < .45) k = pickObj(t, latOf(y), lonOf(x), h2(gx, gy, 295) * .3, 0);
    if (/^rock/.test(k || '') && vn(gx * .2, gy * .2, 297) < .5 && h2(gx, gy, 298) < .6) k = null; if (OBJ[k] && OBJ[k][0] && ROAD[ti + 1] | ROAD[ti - 1] | ROAD[ti + MW] | ROAD[ti - MW]) k = null;
    if (h > .996 && !isWater(t) && !isCliff(t)) k = h2(gx * 7 + 3, gy * 5 + 1, 299) < .32 ? 'chest' : null; else if (h > .988 && h2(gx * 3, gy * 7, 303) < .6 && !isWater(t) && !isCliff(t) && t !== T.COBBLE && !ROAD[ti]) k = 'jar';
    if (!k || OBJ[k][0] && (placed.has(ti) || S.ed && S.ed[ti] !== undefined)) continue;
    if (OBJ[k][0] && (isCliff(tileAt(x, y + 10)) || isCliff(tileAt(x, y - 10)))) continue;
    if (LANDMARKS.some(l => Math.abs(l.x + 14 - x) < 210 && Math.abs(l.y - y) < 260 && (Math.hypot(l.cx - x, (l.cy + 14 - y) * 1.25) < l.w * .6 + 24 || l.boxes.some(b => boxHit(b, siteBox(ATLAS[k] ? k : 'oak', x, y)) || x > b[0] - 14 && x < b[2] + 14 && y > b[1] && y < b[3] + 12)))) continue; if (NPCS.some(n => Math.abs(n.x - x) < (n.shop ? 104 : 62) && y > n.y - 16 && y < n.y + 104) || LANDMARKS.some(l => Math.abs(l.sx - x) < 56 && y > l.sy - 10 && y < l.sy + 96)) continue;
    if (GATES.some(d => Math.hypot(d.ex - x, d.ey - 14 - y) < 52) || inVill(x, y, 10)) continue; let arena = false; for (const b in BOSSPOS) if (Math.hypot(BOSSPOS[b][0] - x, BOSSPOS[b][1] - y) < 190 && OBJ[k][0]) arena = true; if (arena || CAMPS.some(c => Math.hypot(c.x - x, c.y - y) < 92 && k !== 'jar')) continue;
    out.push({k, x, y, r: OBJ[k][0], hits: OBJ[k][1], id: oid(gx, gy), shake: 0, flip: h2(gx, gy, 80) > .5});
  }
  for (const i in S.gt || {}) { const x = (i % MW) * TS + 8, y = Math.floor(i / MW) * TS + 10; if (x >> 8 === cx && y >> 8 === cy) out.push({k: S.gt[i], x, y, r: 6, hits: 4, id: 9e6 + +i, shake: 0, flip: i % 2 > 0}); }
  if (typeof respawn !== 'undefined') for (const o of out) if (respawn[o.id] > now) o.dead = 1;
  return out;
}
// Low growth: it bends in the wind and around your feet, and a blade cuts it.
function chunkDeco(cx, cy) {
  const near = LANDMARKS.find(l => Math.abs(l.x - cx * CH) < 420 && Math.abs(l.y - cy * CH) < 420); const out = []; if (cy * CH >= MH * TS) return out; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
    const gx = cx * 20 + i, gy = cy * 20 + j, h = h2(gx, gy, 501), x = Math.round(gx * 12.8 + h2(gx, gy, 502) * 10), y = Math.round(gy * 12.8 + h2(gx, gy, 503) * 10), t = tileAt(x, y); if (y >= MH * TS) continue; if (t < 4 && t !== T.SAND || isCliff(t) || t === T.COBBLE || t === T.FARM || t === T.FLOOR || t === T.SALT) continue; const ti = Math.floor(y / TS) * MW + Math.floor(x / TS); if (tileAt(x, y + 6) !== t || tileAt(x, y - 8) !== t || inside[ti] < 6) continue;
    if (near && near.boxes.some(b => x > b[0] - 5 && x < b[2] + 5 && y > b[1] + 12 && y < b[3] + 16)) continue; const f = vn(gx * .11, gy * .11, 511), q = h2(gx, gy, 504), rd = ROAD[ti]; let k = null;
    if (t === T.GRASS || t === T.MEADOW) { if (f > .59 && !rd) k = h < .3 ? (q < .7 ? 'g_tall' : 'g_low') : null; else if (h < .05) k = 'g_low'; const p = vn(gx * .16, gy * .16, 521); if (!k && !rd && h < .2 && p > .69) k = vn(gx * .06, gy * .06, 523) > .5 ? 'g_daisy' : 'g_lav'; if (!k && h > .992) k = q < .4 ? 'g_mush' : q < .7 ? 'g_fern' : q < .9 ? 'g_bell' : 'g_fly'; if (t === T.MEADOW && !k && h > .965) k = q < .5 ? 'g_daisy' : 'g_lav'; }
    else if (t === T.DRY) { if (f > .54 && !rd) k = h < .28 ? (q < .65 ? 'g_dry' : 'g_dlow') : null; else if (h < .04) k = 'g_dlow'; }
    else if (t === T.DIRT || t === T.LIME || t === T.BASALT) { if (h < .009) k = 'g_peb'; else if (h > .994 && t !== T.DIRT) k = 'g_moss'; else if (t !== T.DIRT && f > .68 && h < .16) k = 'g_dlow'; } else if (t === T.SAND || t === T.RED) { if (h < .007) k = 'g_peb'; else if (f > .7 && h < .1) k = 'g_dlow'; } else if (t === T.MUD) { if (f > .5 && h < .16) k = 'g_fern'; }
    if (k) out.push({k, x, y, f: q > .5}); }
  return out;
}
const REGIONS = [
  ['הר החרמון', (a, o) => Math.hypot((o - 35.84) * .85, a - 33.4) < .13],
  ['הכינרת', (a, o) => Math.hypot((o - 35.59) / .085, (a - 32.82) / .115) < 1],
  ['עמק החולה', (a, o) => Math.hypot((o - 35.6) / .07, (a - 33.08) / .1) < 1],
  ['ים המלח', (a, o) => Math.abs(o - 35.485) < .1 && Math.abs(a - 31.43) < .42],
  ['מפרץ אילת', (a, o) => a < 29.56 && Math.abs(o - 34.95) < .09],
  ['הים התיכון', (a, o) => a > 31 && o < interp(COAST, a) - .01],
  ['רמת הגולן', (a, o) => a > 32.62 && o > interp(RIFT, a) + .03],
  ['רמות המזרח', (a, o) => o > interp(RIFT, a) + .09],
  ['עמק הירדן', (a, o) => a > 31.7 && a < 32.72 && Math.abs(o - interp(RIFT, a)) < .09],
  ['הכרמל', (a, o) => a < 32.85 && a > 32.6 && o < 35.08],
  ['הגליל', a => a > 32.72],
  ['עמק יזרעאל', (a, o) => a > 32.48 && o > 35.05],
  ['מכתש רמון', (a, o) => Math.hypot((o - 34.86) / .21, (a - 30.57) / .1) < 1],
  ['הרי אילת', (a, o) => a < 29.98],
  ['הערבה', (a, o) => a < 31.08 && Math.abs(o - interp(RIFT, a)) < .09],
  ['מדבר יהודה', (a, o) => a > 31 && a < 32.1 && o > 35.24],
  ['מישור החוף', (a, o) => a > 31.42 && (o - interp(COAST, a)) * KX < 118],
  ['ההר', a => a > 31.42],
  ['הנגב', () => true]];
const regionAt = (x, y) => { const D = dunAt(x, y); if (D) return D.n; const a = latOf(y), o = lonOf(x); return REGIONS.find(r => r[1](a, o))[0]; };
