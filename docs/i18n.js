// Hindi and Spanish. The app writes English; this turns each piece of text into the chosen language as it reaches the screen.
// Station, street and line names stay as they are on the signs. Notices written by the MTA and PATH stay in English.
// Each row: English | Spanish | Hindi. {n} a number, {t} a clock time, {$} a price, {s} any words. $1! means that part is translated too.
const Lang = { now: 'en', cache: new Map(), rules: null, text: `
Trains | Trenes | ट्रेनें | 列车
Trip | Viaje | यात्रा | 行程
Menu | Menú | मेन्यू | 菜单
Leaves in | Sale en | निकलने में | 距发车
Leaves at | Sale a las | निकलने का समय | 发车时间
Arrives | Llega | पहुँच | 到达
At the door | En la puerta | दरवाज़े पर | 到门口
Start here | Empiece aquí | यहाँ से शुरू करें | 从这里开始
On the way | En camino | रास्ते में | 路上
Money | Dinero | पैसे | 费用
Where the times come from | De dónde vienen los horarios | समय कहाँ से आते हैं | 时刻来源
This app | Esta app | यह ऐप | 本应用
About this station | Sobre esta estación | इस स्टेशन के बारे में | 关于本站
Trains to the sights | Trenes a los lugares famosos | मशहूर जगहों की ट्रेनें | 前往景点的列车
What each ride costs | Cuánto cuesta cada viaje | हर सफ़र का किराया | 每次乘车的票价
Compare it with the train | Compárelo con el tren | ट्रेन से तुलना करें | 与列车比较
Language, text size, home and work | Idioma, tamaño del texto, casa y trabajo | भाषा, अक्षर का आकार, घर और काम | 语言、文字大小、家和工作地点
Phone numbers and official pages | Teléfonos y páginas oficiales | फ़ोन नंबर और आधिकारिक पेज | 电话号码和官方网页
Open it like any other app | Ábrala como cualquier otra app | इसे किसी भी ऐप की तरह खोलें | 像其他应用一样打开
Version, sources and developer | Versión, fuentes y desarrollador | संस्करण, स्रोत और डेवलपर | 版本、来源和开发者
Menu, Settings | Menú, Ajustes | मेन्यू, सेटिंग | 菜单，设置
Menu, Plan ahead | Menú, Planear con tiempo | मेन्यू, पहले से योजना | 菜单，提前计划
Menu, On the way | Menú, En camino | मेन्यू, रास्ते में | 菜单，路上
Menu, Money | Menú, Dinero | मेन्यू, पैसे | 菜单，费用
Menu, This app | Menú, Esta app | मेन्यू, यह ऐप | 菜单，本应用
Menu, at the top | Menú, arriba | मेन्यू, ऊपर | 菜单，在顶部
Trip, or Menu | Viaje, o Menú | यात्रा, या मेन्यू | 行程，或菜单
Stations | Estaciones | स्टेशन | 车站
Map | Mapa | नक्शा | 地图
From | Desde | कहाँ से | 出发地
To | Hasta | कहाँ तक | 目的地
Leave now | Salir ahora | अभी निकलें | 现在出发
Now | Ahora | अभी | 现在
Pick a time | Elegir hora | समय चुनें | 选择时间
Station, address or bus | Estación, dirección o autobús | स्टेशन, पता या बस | 车站、地址或巴士
Buses | Autobuses | बसें | 巴士
Loading the timetable… | Cargando los horarios… | समय-सारणी लोड हो रही है… | 正在加载时刻表…
Loading the buses… | Cargando los autobuses… | बसें लोड हो रही हैं… | 正在加载巴士…
Loading the bike stations… | Cargando las estaciones de bicicletas… | साइकिल स्टेशन लोड हो रहे हैं… | 正在加载单车站…
Finding the nearest stations… | Buscando las estaciones más cercanas… | सबसे नज़दीकी स्टेशन ढूँढ रहे हैं… | 正在查找最近的车站…
Looking up addresses… | Buscando direcciones… | पते ढूँढ रहे हैं… | 正在查找地址…
min | min | मिनट | 分钟
{n} min | $1 min | $1 मिनट | $1 分钟
{n} h {n} min | $1 h $2 min | $1 घंटे $2 मिनट | $1 小时 $2 分钟
{n} mi | $1 mi | $1 मील | $1 英里
{n} min walk | $1 min a pie | $1 मिनट पैदल | 步行 $1 分钟
{t} to {t} | $1 a $2 | $1 से $2 | $1 至 $2
{t} to {t}, {n} min | $1 a $2, $3 min | $1 से $2, $3 मिनट | $1 至 $2，$3 分钟
{t} to {t}, {n} h {n} min | $1 a $2, $3 h $4 min | $1 से $2, $3 घंटे $4 मिनट | $1 至 $2，$3 小时 $4 分钟
{t} to {t}, {n} min, with the walk | $1 a $2, $3 min, con la caminata | $1 से $2, $3 मिनट, पैदल मिलाकर | $1 至 $2，$3 分钟，含步行
{t} to {t}, {n} h {n} min, with the walk | $1 a $2, $3 h $4 min, con la caminata | $1 से $2, $3 घंटे $4 मिनट, पैदल मिलाकर | $1 至 $2，$3 小时 $4 分钟，含步行
{t}, arrives {t} | $1, llega $2 | $1, पहुँच $2 | $1 出发，$2 到达
{t} from {s} | $1 desde $2 | $1, $2 से | $1，从 $2 出发
{t} from | $1 desde | $1, यहाँ से: | $1 出发，从
Arrives {t} | Llega $1 | पहुँच $1 | $1 到达
Arrive {t} | Llegada $1 | पहुँच $1 | $1 到达
Leave by {t} | Salga antes de las $1 | $1 तक निकलें | 最晚 $1 出发
Leave by {t}. | Salga antes de las $1. | $1 तक निकलें। | 最晚 $1 出发。
At the door {t} | En la puerta $1 | दरवाज़े पर $1 | $1 到门口
in {n} min | en $1 min | $1 मिनट में | $1 分钟后
Then {t} | Después $1 | फिर $1 | 下一班 $1
Then {t}, {t} | Después $1, $2 | फिर $1, $2 | 之后 $1、$2
Then {t}, {t}, {t} | Después $1, $2, $3 | फिर $1, $2, $3 | 之后 $1、$2、$3
Then {t}, {t}, {t}, {t} | Después $1, $2, $3, $4 | फिर $1, $2, $3, $4 | 之后 $1、$2、$3、$4
{s}, {n} min walk. | $1, $2 min a pie. | $1, $2 मिनट पैदल। | $1，步行 $2 分钟。
No other in the next {n} hours | No hay otro en las próximas $1 horas | अगले $1 घंटों में और नहीं | 未来 $1 小时没有其他车次
No other in the next {n} minutes | No hay otro en los próximos $1 minutos | अगले $1 मिनट में और नहीं | 未来 $1 分钟没有其他车次
{n} stops · to {s} | $1 paradas · hacia $2 | $1 स्टॉप · $2 की ओर | $1 站 · 到 $2
Change at {s} | Transbordo en $1 | यहाँ बदलें: $1 | 在 $1 换乘
Via {s}, {n} min walk | Por $1, $2 min a pie | $1 होकर, $2 मिनट पैदल | 经 $1，步行 $2 分钟
Via {s} | Por $1 | $1 होकर | 经 $1
Fast | Rápido | तेज़ | 快车
Slow | Lento | धीमी | 慢车
Fastest | Más rápido | सबसे तेज़ | 最快
Shortest | Más corto | सबसे छोटा | 最短
Live | En vivo | लाइव | 实时
on time | a tiempo | समय पर | 准点
{n} min late | $1 min tarde | $1 मिनट देर | 晚点 $1 分钟
{n} min early | $1 min antes | $1 मिनट पहले | 提前 $1 分钟
Delayed | Con retraso | देर से | 晚点
Show this route on the map | Ver esta ruta en el mapa | यह रास्ता नक्शे पर देखें | 在地图上显示此路线
Alerts | Avisos | अलर्ट | 提醒
Share | Compartir | साझा करें | 分享
Taxi | Taxi | टैक्सी | 出租车
Help | Ayuda | मदद | 帮助
Samsung phones can put an app to sleep when you rarely open it, and then alerts stay silent. To prevent that, open settings, tap Battery and choose Unrestricted. | Los Samsung pueden suspender una app que se abre poco, y entonces los avisos no suenan. Para evitarlo, abra los ajustes, toque Batería y elija Sin restricciones. | Samsung फ़ोन कम खुलने वाली ऐप को सुला सकता है, तब अलर्ट नहीं बजते। इससे बचने के लिए सेटिंग्स खोलें, बैटरी पर टैप करें और Unrestricted चुनें। | 三星手机可能会让不常用的应用休眠，提醒就不会响。为避免这种情况，请打开设置，点“电池”，选择“不受限制”。
Put N-Indicator on your Home Screen | Ponga N-Indicator en la pantalla de inicio | N-Indicator को होम स्क्रीन पर रखें | 把 N-Indicator 放到主屏幕
Put it on your Home Screen | Ponerla en la pantalla de inicio | इसे होम स्क्रीन पर रखें | 放到主屏幕
Show me how | Ver cómo | तरीका देखें | 告诉我怎么做
Not now | Ahora no | अभी नहीं | 以后再说
On this phone | En este teléfono | इस फ़ोन पर | 在此手机上
Saved on this phone. It opens without internet. | Guardada en este teléfono. Se abre sin internet. | इस फ़ोन पर सेव है। बिना इंटरनेट भी खुलता है। | 已保存在此手机上，没有网络也能打开。
Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that. | Toque el menú en el extremo izquierdo de la barra de dirección y luego Compartir. En iOS 26 el menú son tres puntos a la derecha. Si ve un botón Compartir, tóquelo. | पते वाली पट्टी के बाएँ सिरे पर मेनू पर, फिर Share पर टैप करें। iOS 26 में मेनू दाईं ओर तीन बिंदु है। अगर Share बटन दिखे तो उसी पर टैप करें। | 点地址栏左侧的菜单，再点“共享”。在 iOS 26 上，菜单是右侧的三个点。如果看到“共享”按钮，直接点它。
Tap View More or scroll down, then tap Add to Home Screen. | Toque Ver más o baje, y luego Añadir a pantalla de inicio. | View More पर टैप करें या नीचे जाएँ, फिर Add to Home Screen पर टैप करें। | 点“查看更多”或向下滚动，再点“添加到主屏幕”。
Leave Open as Web App on and tap Add. | Deje activado Abrir como app web y toque Añadir. | Open as Web App चालू रहने दें और Add पर टैप करें। | 保持“作为网页 App 打开”开启，然后点“添加”。
Open N-Indicator from the Home Screen once while you have internet. After that it opens without internet too. | Abra N-Indicator una vez desde la pantalla de inicio con internet. Después también se abre sin internet. | इंटरनेट रहते हुए N-Indicator को एक बार होम स्क्रीन से खोलें। उसके बाद यह बिना इंटरनेट भी खुलेगा। | 联网时从主屏幕打开一次 N-Indicator。之后没有网络也能打开。
On iPhone there is no widget, alerts cannot ring while the app is closed, and PATH and NYC Ferry show timetable times instead of live times. | En iPhone no hay widget, los avisos no suenan con la app cerrada, y PATH y NYC Ferry muestran horarios fijos en lugar de tiempos en vivo. | iPhone पर विजेट नहीं है, ऐप बंद होने पर अलर्ट नहीं बजते, और PATH व NYC Ferry में लाइव के बजाय समय-सारणी के समय दिखते हैं। | iPhone 上没有小组件，应用关闭时提醒不会响，PATH 和 NYC Ferry 显示时刻表时间而非实时时间。
Location is off. In the iPhone settings, open Privacy & Security, Location Services, Safari Websites and choose While Using the App. Or type an address. | La ubicación está desactivada. En los ajustes del iPhone, abra Privacidad y seguridad, Localización, Sitios web de Safari y elija Mientras se usa la app. O escriba una dirección. | लोकेशन बंद है। iPhone की सेटिंग्स में Privacy & Security, Location Services, Safari Websites खोलें और While Using the App चुनें। या पता लिखें। | 定位已关闭。请在 iPhone 设置中打开“隐私与安全性”、“定位服务”、“Safari 网站”，选择“使用 App 期间”。也可以输入地址。
This app cannot ring on an iPhone while it is closed. Set an alarm in the Clock app for the times below. | Esta app no puede sonar en un iPhone cuando está cerrada. Ponga una alarma en la app Reloj a las horas de abajo. | iPhone पर बंद होने पर यह ऐप नहीं बज सकता। नीचे दिए समय के लिए Clock ऐप में अलार्म लगाएँ। | 此应用关闭时无法在 iPhone 上响铃。请在“时钟”应用中按以下时间设置闹钟。
Set it for {t}, for the {t} train from {s}. | Póngala a las $1, para el tren de las $2 desde $3. | $3 से $2 की ट्रेन के लिए $1 का अलार्म लगाएँ। | 设为 $1，乘 $2 从 $3 出发的列车。
Set it for {t}. | Póngala a las $1. | $1 का अलार्म लगाएँ। | 设为 $1。
PATH live times show only in the Android app. | Los tiempos en vivo de PATH solo se ven en la app de Android. | PATH का लाइव समय सिर्फ़ Android ऐप में दिखता है। | PATH 实时时间仅在 Android 应用中显示。
NYC Ferry live times show only in the Android app. | Los tiempos en vivo de NYC Ferry solo se ven en la app de Android. | NYC Ferry का लाइव समय सिर्फ़ Android ऐप में दिखता है। | NYC Ferry 实时时间仅在 Android 应用中显示。
PATH and NYC Ferry live times show only in the Android app. | Los tiempos en vivo de PATH y NYC Ferry solo se ven en la app de Android. | PATH और NYC Ferry का लाइव समय सिर्फ़ Android ऐप में दिखता है। | PATH 和 NYC Ferry 实时时间仅在 Android 应用中显示。
These are official timetable times. | Estos son los horarios oficiales. | ये आधिकारिक समय-सारणी के समय हैं। | 这些是官方时刻表时间。
Share this trip | Compartir viaje | यात्रा साझा करें | 分享此行程
Other ways to go | Otras rutas | दूसरे रास्ते | 其他走法
Later | Más tarde | बाद की ट्रेनें | 更晚
Later trains | Trenes siguientes | बाद की ट्रेनें | 更晚的列车
Whole day | Todo el día | पूरा दिन | 全天
Back to the next trains | Volver a los próximos trenes | अगली ट्रेनों पर लौटें | 返回最近的列车
Without a train | Sin tren | बिना ट्रेन के | 不坐火车
Bus, no change | Autobús directo | सीधी बस | 巴士，无需换乘
From {s}, {n} min walk in all | Desde $1, $2 min a pie en total | $1 से, कुल $2 मिनट पैदल | 从 $1 出发，共步行 $2 分钟
From {s}, about {n} mi | Desde $1, unas $2 mi | $1 से, लगभग $2 मील | 从 $1 出发，约 $2 英里
Pick two different stations. | Elija dos estaciones distintas. | दो अलग स्टेशन चुनें। | 请选择两个不同的车站。
No trains found for this trip. | No hay trenes para este viaje. | इस यात्रा के लिए ट्रेन नहीं मिली। | 没有找到此行程的列车。
Try another date. | Pruebe otra fecha. | दूसरी तारीख़ चुनें। | 请换一个日期。
No more trains for this trip today. | No hay más trenes hoy para este viaje. | आज इस यात्रा के लिए और ट्रेन नहीं है। | 今天此行程没有更多列车。
The next one is {s} at {t}. | El próximo es el $1 a las $2. | अगली $1 को $2 पर है। | 下一班是 $1 $2。
See those trains | Ver esos trenes | वे ट्रेनें देखें | 查看这些列车
Walking is quicker. | Es más rápido caminar. | पैदल जाना ज़्यादा तेज़ है। | 步行更快。
Walk it. | Vaya a pie. | पैदल जाएँ। | 走路去。
The whole way is about {n} min on foot. | Todo el camino son unos $1 min a pie. | पूरा रास्ता पैदल लगभग $1 मिनट है। | 全程步行约 $1 分钟。
By train it is about {n} min. | En tren son unos $1 min. | ट्रेन से लगभग $1 मिनट। | 坐车约 $1 分钟。
{s} and {s} share the same nearest station, {s}. | $1! y $2! tienen la misma estación más cercana, $3. | $1! और $2! का सबसे नज़दीकी स्टेशन एक ही है, $3। | $1! 和 $2! 最近的车站都是 $3。
It is about {n} min on foot. | Son unos $1 min a pie. | पैदल लगभग $1 मिनट। | 步行约 $1 分钟。
Start at | Empiece en | यहाँ से शुरू करें: | 起点站：
, {n} min walk from {s}. | , a $1 min a pie de $2!. | , $2! से $1 मिनट पैदल। | ，从 $2! 步行 $1 分钟。
Get off at | Baje en | यहाँ उतरें: | 下车站：
, then walk {n} min to {s}. | , y camine $1 min hasta $2!. | , फिर $2! तक $1 मिनट पैदल। | ，然后步行 $1 分钟到 $2!。
where you are | donde está usted | आपकी जगह | 您所在的位置
you | usted | आप | 您
The nearest station is {s}, {n} min walk, but it {s}. | La estación más cercana es $1, a $2 min a pie, pero $3!. | सबसे नज़दीकी स्टेशन $1 है, $2 मिनट पैदल, लेकिन $3!। | 最近的车站是 $1，步行 $2 分钟，但$3!。
takes about {n} min longer in all and costs {$} more | tarda unos $1 min más en total y cuesta $2 más | कुल लगभग $1 मिनट ज़्यादा लगते हैं और $2 ज़्यादा ख़र्च होता है | 全程多约 $1 分钟，并多花 $2
takes about {n} min longer in all | tarda unos $1 min más en total | कुल लगभग $1 मिनट ज़्यादा लगते हैं | 全程多约 $1 分钟
costs {$} more and saves only {n} min | cuesta $1 más y ahorra solo $2 min | $1 ज़्यादा लगता है और सिर्फ़ $2 मिनट बचते हैं | 多花 $1，只省 $2 分钟
costs {$} more | cuesta $1 más | $1 ज़्यादा लगता है | 多花 $1
needs one more change | requiere un transbordo más | एक बार और बदलना पड़ता है | 需要多换乘一次
means more walking | hay que caminar más | ज़्यादा चलना पड़ता है | 要走更多路
is no faster in all | no es más rápido en total | कुल मिलाकर तेज़ नहीं है | 全程并不更快
No station is close to {s}. | No hay ninguna estación cerca de $1!. | $1! के पास कोई स्टेशन नहीं है। | $1! 附近没有车站。
A bus or a taxi may be better for the last part. | Un autobús o un taxi puede ser mejor para el último tramo. | आख़िरी हिस्से के लिए बस या टैक्सी बेहतर हो सकती है। | 最后一段坐巴士或出租车可能更好。
Stations near {s} | Estaciones cerca de $1! | $1! के पास के स्टेशन | $1! 附近的车站
{n} min in all, {s} | $1 min en total, $2+ | कुल $1 मिनट, $2+ | 全程 $1 分钟，$2+
NJ Transit ticket | billete de NJ Transit | NJ Transit टिकट | NJ Transit 车票
light rail ticket | billete de tren ligero | लाइट रेल टिकट | 轻轨车票
Metro-North ticket | billete de Metro-North | Metro-North टिकट | Metro-North 车票
LIRR ticket | billete de LIRR | LIRR टिकट | LIRR 车票
Next trains, {t} | Próximos trenes, $1 | अगली ट्रेनें, $1 | 下一班列车，$1
Next ferries, {t} | Próximos ferris, $1 | अगली फ़ेरी, $1 | 下一班渡轮，$1
Next trains at {s}, {t} | Próximos trenes en $1, $2 | $1 पर अगली ट्रेनें, $2 | $1 的下一班列车，$2
Next ferries at {s}, {t} | Próximos ferris en $1, $2 | $1 पर अगली फ़ेरी, $2 | $1 的下一班渡轮，$2
No trains in the next {n} hours. | No hay trenes en las próximas $1 horas. | अगले $1 घंटों में कोई ट्रेन नहीं। | 未来 $1 小时没有列车。
No trains in the next {n} minutes. | No hay trenes en los próximos $1 minutos. | अगले $1 मिनट में कोई ट्रेन नहीं। | 未来 $1 分钟没有列车。
No ferries in the next {n} hours. | No hay ferris en las próximas $1 horas. | अगले $1 घंटों में कोई फ़ेरी नहीं। | 未来 $1 小时没有渡轮。
Plan a trip from here | Planear un viaje desde aquí | यहाँ से यात्रा बनाएँ | 从这里规划行程
Track {s} | Vía $1 | ट्रैक $1 | $1 站台
Buses near {s}, {t} | Autobuses cerca de $1!, $2 | $1! के पास बसें, $2 | $1! 附近的巴士，$2
Citi Bike near {s} | Citi Bike cerca de $1! | $1! के पास Citi Bike | $1! 附近的 Citi Bike
Printed bus times. | Horarios impresos de autobús. | बसों का छपा हुआ समय। | 巴士时间为印刷时刻表时间。
Live bus times are not in this app. | Esta app no tiene horarios de autobús en vivo. | इस ऐप में बसों का लाइव समय नहीं है। | 本应用没有巴士实时时间。
No buses within a short walk in the next 90 minutes. | No hay autobuses cerca en los próximos 90 minutos. | अगले 90 मिनट में पास में कोई बस नहीं। | 未来90分钟内，步行范围内没有巴士。
The app has all New York City buses, and the NJ Transit buses that stop near Harrison or a PATH station. | La app tiene todos los autobuses de Nueva York y los de NJ Transit que paran cerca de Harrison o de una estación PATH. | ऐप में न्यूयॉर्क शहर की सभी बसें और Harrison या PATH स्टेशन के पास रुकने वाली NJ Transit बसें हैं। | 本应用包含纽约市所有巴士，以及在 Harrison 或 PATH 车站附近停靠的 NJ Transit 巴士。
The MTA has printed its bus times up to 2 January 2027. | La MTA publicó sus horarios de autobús hasta el 2 de enero de 2027. | MTA ने बसों का समय 2 जनवरी 2027 तक छापा है। | MTA 公布的巴士时间到2027年1月2日为止。
After that this app repeats the same week, so check the sign at the stop. | Después esta app repite la misma semana, así que mire el cartel de la parada. | उसके बाद ऐप वही हफ़्ता दोहराता है, इसलिए स्टॉप का बोर्ड देख लें। | 之后本应用重复同一周的时间，请查看车站的标牌。
Show fewer | Mostrar menos | कम दिखाएँ | 收起
Show all {n} buses | Mostrar los $1 autobuses | सभी $1 बसें दिखाएँ | 显示全部 $1 路巴士
Whole {s} line | Toda la línea $1 | पूरी $1 लाइन | $1 全线
All buses at this stop | Todos los autobuses de esta parada | इस स्टॉप की सभी बसें | 此站的所有巴士
Tap a stop for its next buses. | Toque una parada para ver sus próximos autobuses. | अगली बसें देखने के लिए स्टॉप पर टैप करें। | 点一个车站查看下一班巴士。
This direction has no buses today on its main route. | Hoy no hay autobuses en esta dirección en su ruta principal. | आज इस दिशा में मुख्य रास्ते पर बस नहीं है। | 此方向的主线今天没有巴士。
Next buses at this stop, {t}. | Próximos autobuses en esta parada, $1. | इस स्टॉप पर अगली बसें, $1। | 此站的下一班巴士，$1。
Printed times. | Horarios impresos. | छपा हुआ समय। | 印刷时刻表时间。
No buses here in the next 3 hours. | No hay autobuses aquí en las próximas 3 horas. | अगले 3 घंटों में यहाँ कोई बस नहीं। | 未来3小时这里没有巴士。
{s} bus | Autobús $1 | बस $1 | $1 路巴士
To {s} | Hacia $1 | $1 की ओर | 前往 $1
Getting the number of bikes… | Consultando las bicicletas… | साइकिलों की गिनती ला रहे हैं… | 正在获取单车数量…
Bikes and docks at {t}. | Bicicletas y puestos a las $1. | $1 पर साइकिलें और डॉक। | $1 的单车和车位数。
The number of bikes shows in the Android app, not on this page. | El número de bicicletas se ve en la app de Android, no en esta página. | साइकिलों की गिनती Android ऐप में दिखती है, इस पेज पर नहीं। | 单车数量在 Android 应用中显示，本页不显示。
{n} bike | $1 bicicleta | $1 साइकिल | $1 辆单车
{n} bikes | $1 bicicletas | $1 साइकिलें | $1 辆单车
{n} e-bike | $1 eléctrica | $1 ई-बाइक | $1 辆电动单车
{n} e-bikes | $1 eléctricas | $1 ई-बाइक | $1 辆电动单车
{n} free dock | $1 puesto libre | $1 ख़ाली डॉक | $1 个空车位
{n} free docks | $1 puestos libres | $1 ख़ाली डॉक | $1 个空车位
{n} bikes, {n} e-bikes, {n} free docks | $1 bicicletas, $2 eléctricas, $3 puestos libres | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bikes, {n} e-bike, {n} free docks | $1 bicicletas, $2 eléctrica, $3 puestos libres | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bike, {n} e-bikes, {n} free docks | $1 bicicleta, $2 eléctricas, $3 puestos libres | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bike, {n} e-bike, {n} free docks | $1 bicicleta, $2 eléctrica, $3 puestos libres | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bikes, {n} e-bikes, {n} free dock | $1 bicicletas, $2 eléctricas, $3 puesto libre | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bikes, {n} e-bike, {n} free dock | $1 bicicletas, $2 eléctrica, $3 puesto libre | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bike, {n} e-bikes, {n} free dock | $1 bicicleta, $2 eléctricas, $3 puesto libre | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} bike, {n} e-bike, {n} free dock | $1 bicicleta, $2 eléctrica, $3 puesto libre | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक | $1 辆单车，$2 辆电动单车，$3 个空车位
{n} docks | $1 puestos | $1 डॉक | $1 个车位
Closed right now | Cerrada ahora | अभी बंद | 现在关闭
Minutes are on foot. | Los minutos son a pie. | मिनट पैदल चलने के हैं। | 分钟数为步行时间。
Tap a station for the way there in Google Maps. | Toque una estación para ver cómo llegar en Google Maps. | रास्ता Google Maps में देखने के लिए स्टेशन पर टैप करें। | 点一个站点，在 Google 地图中查看路线。
Without a membership: {$} to unlock, and e-bikes cost {$} a minute in New York or {$} in New Jersey. | Sin membresía: $1 para desbloquear, y las eléctricas cuestan $2 por minuto en Nueva York o $3 en Nueva Jersey. | बिना सदस्यता: अनलॉक $1, और ई-बाइक न्यूयॉर्क में $2 या न्यू जर्सी में $3 प्रति मिनट। | 非会员：解锁 $1，电动单车在纽约每分钟 $2，在新泽西每分钟 $3。
Without a membership: {$} to unlock, and e-bikes are charged by the minute. | Sin membresía: $1 para desbloquear, y las eléctricas se cobran por minuto. | बिना सदस्यता: अनलॉक $1, और ई-बाइक का किराया प्रति मिनट। | 非会员：解锁 $1，电动单车按分钟收费。
Rent in the Citi Bike app. | Alquile en la app de Citi Bike. | Citi Bike ऐप से किराए पर लें। | 请在 Citi Bike 应用中租车。
No Citi Bike station within a 15 minute walk. | No hay estación de Citi Bike a menos de 15 minutos a pie. | 15 मिनट पैदल दूरी में कोई Citi Bike स्टेशन नहीं। | 步行15分钟内没有 Citi Bike 站点。
In New Jersey, Citi Bike is in Jersey City and Hoboken. | En Nueva Jersey, Citi Bike está en Jersey City y Hoboken. | न्यू जर्सी में Citi Bike सिर्फ़ Jersey City और Hoboken में है। | 在新泽西，Citi Bike 位于 Jersey City 和 Hoboken。
Close | Cerrar | बंद करें | 关闭
Where from? | ¿Desde dónde? | कहाँ से? | 从哪里出发？
Where to? | ¿Adónde? | कहाँ जाना है? | 去哪里？
Use my location | Usar mi ubicación | मेरी लोकेशन लें | 使用我的位置
My location | Mi ubicación | मेरी लोकेशन | 我的位置
near {s} | cerca de $1 | $1 के पास | $1 附近
near {s}, at {t} | cerca de $1, a las $2 | $1 के पास, $2 पर | $1 附近，$2
Find the best station near you | Busca la mejor estación cerca de usted | आपके पास का सबसे अच्छा स्टेशन | 查找离您最合适的车站
Stations, buses and bikes near you | Estaciones, autobuses y bicicletas cerca de usted | आपके पास के स्टेशन, बसें और साइकिलें | 您附近的车站、巴士和单车
Finding you… | Buscando su ubicación… | आपकी जगह ढूँढ रहे हैं… | 正在定位…
You are about {n} miles from the nearest station here. | Está a unas $1 millas de la estación más cercana. | आप यहाँ के सबसे नज़दीकी स्टेशन से लगभग $1 मील दूर हैं। | 您离这里最近的车站约 $1 英里。
Type an address instead. | Escriba una dirección. | इसके बजाय पता लिखें। | 请改为输入地址。
Location is off for N-Indicator. | La ubicación está desactivada para N-Indicator. | N-Indicator के लिए लोकेशन बंद है। | N-Indicator 的定位已关闭。
Allow it in the phone settings, or type an address. | Actívela en los ajustes del teléfono o escriba una dirección. | फ़ोन की सेटिंग में चालू करें, या पता लिखें। | 请在手机设置中允许，或输入地址。
This page may not read your location. | Esta página no puede leer su ubicación. | यह पेज आपकी लोकेशन नहीं पढ़ सकता। | 本页可能无法读取您的位置。
It works in the Android app. | Funciona en la app de Android. | यह Android ऐप में चलता है। | 在 Android 应用中可以使用。
Location is off for this page. | La ubicación está desactivada para esta página. | इस पेज के लिए लोकेशन बंद है। | 本页的定位已关闭。
Allow it in the browser, or type an address. | Actívela en el navegador o escriba una dirección. | ब्राउज़र में चालू करें, या पता लिखें। | 请在浏览器中允许，或输入地址。
Could not find you just now. | No pudimos ubicarlo ahora. | अभी आपकी जगह नहीं मिली। | 刚才无法定位。
Try again near a window or outside, or type an address. | Inténtelo cerca de una ventana o afuera, o escriba una dirección. | खिड़की के पास या बाहर फिर कोशिश करें, या पता लिखें। | 请靠近窗户或到室外再试，或输入地址。
Type a station, a famous place, or an address such as 11 Wall Street. | Escriba una estación, un lugar famoso o una dirección como 11 Wall Street. | स्टेशन, मशहूर जगह या पता लिखें, जैसे 11 Wall Street। | 输入车站、著名景点或地址，例如 11 Wall Street。
Type a station, an address, or a bus such as M15 or 40. | Escriba una estación, una dirección o un autobús como M15 o 40. | स्टेशन, पता या बस लिखें, जैसे M15 या 40। | 输入车站、地址或巴士，例如 M15 或 40。
Station, place or address | Estación, lugar o dirección | स्टेशन, जगह या पता | 车站、地点或地址
Addresses you used | Direcciones recientes | आपके इस्तेमाल किए पते | 您用过的地址
Stations and places | Estaciones y lugares | स्टेशन और जगहें | 车站和地点
Streets and addresses | Calles y direcciones | सड़कें और पते | 街道和地址
More stations | Más estaciones | और स्टेशन | 更多车站
also {s} | también $1 | $1 भी | 也叫 $1
Get off at {s} | Baje en $1 | $1 पर उतरें | 在 $1 下车
Nearest station: {s}, {n} min walk | Estación más cercana: $1, a $2 min a pie | सबसे नज़दीकी स्टेशन: $1, $2 मिनट पैदल | 最近的车站：$1，步行 $2 分钟
Middle of the street. | Mitad de la calle. | सड़क का बीच। | 街道中段。
Number not on file, so this uses the closest one. | Número no registrado; se usa el más cercano. | यह नंबर नहीं मिला, इसलिए सबसे पास वाला लिया है। | 没有此门牌号，使用最接近的一个。
A long street: tap to add the house number. | Calle larga: toque para añadir el número. | लंबी सड़क: मकान नंबर जोड़ने के लिए टैप करें। | 这条街很长：点这里添加门牌号。
Type the house number in front of the street name. | Escriba el número antes del nombre de la calle. | सड़क के नाम से पहले मकान नंबर लिखें। | 请在街名前输入门牌号。
Nothing found. | No se encontró nada. | कुछ नहीं मिला। | 没有找到。
Check the spelling, or type a house number and street, such as 350 5th Avenue. | Revise la ortografía o escriba número y calle, como 350 5th Avenue. | स्पेलिंग देखें, या मकान नंबर और सड़क लिखें, जैसे 350 5th Avenue। | 请检查拼写，或输入门牌号和街名，例如 350 5th Avenue。
Addresses cover the five boroughs, and the towns near PATH in New Jersey. | Hay direcciones de los cinco condados y de las ciudades cerca de PATH en Nueva Jersey. | पते पाँचों बरो और न्यू जर्सी में PATH के पास के शहरों के हैं। | 地址涵盖纽约五个区，以及新泽西 PATH 沿线的城镇。
Distance {n} mi. | Distancia $1 mi. | दूरी $1 मील। | 距离 $1 英里。
, {n} min. | , $1 min. | , $1 मिनट। | ，$1 分钟。
, {n} h {n} min. | , $1 h $2 min. | , $1 घंटे $2 मिनट। | ，$1 小时 $2 分钟。
, {n} min. Distance {n} mi. | , $1 min. Distancia $2 mi. | , $1 मिनट। दूरी $2 मील। | ，$1 分钟。距离 $2 英里。
, {n} h {n} min. Distance {n} mi. | , $1 h $2 min. Distancia $3 mi. | , $1 घंटे $2 मिनट। दूरी $3 मील। | ，$1 小时 $2 分钟。距离 $3 英里。
, with {n} min of riding over about {n} miles. | , con $1 min en bicicleta por unas $2 millas. | , जिसमें लगभग $2 मील साइकिल, $1 मिनट। | ，乘车 $1 分钟，约 $2 英里。
. Fare: {s}. | . Tarifa: $1+. | । किराया: $1+। | 。票价：$1+。
Fare: {s}. | Tarifa: $1+. | किराया: $1+। | 票价：$1+。
{$} in all. | $1 en total. | कुल $1। | 共 $1。
{$} before that ticket. | $1 sin contar ese billete. | उस टिकट के बिना $1। | 不含该车票为 $1。
Includes {n} minutes of walking. | Incluye $1 minutos a pie. | इसमें $1 मिनट पैदल शामिल है। | 含步行 $1 分钟。
subway {$} | metro $1 | सबवे $1 | 地铁 $1
{$}, subway | $1, metro | $1, सबवे | $1，地铁
LIRR off-peak {$} | LIRR hora valle $1 | LIRR ऑफ़-पीक $1 | LIRR 非高峰 $1
LIRR peak {$} | LIRR hora punta $1 | LIRR पीक $1 | LIRR 高峰 $1
Metro-North off-peak {$} | Metro-North hora valle $1 | Metro-North ऑफ़-पीक $1 | Metro-North 非高峰 $1
Metro-North peak {$} | Metro-North hora punta $1 | Metro-North पीक $1 | Metro-North 高峰 $1
{$}, LIRR off-peak | $1, LIRR hora valle | $1, LIRR ऑफ़-पीक | $1，LIRR 非高峰
{$}, LIRR peak | $1, LIRR hora punta | $1, LIRR पीक | $1，LIRR 高峰
{$}, Metro-North off-peak | $1, Metro-North hora valle | $1, Metro-North ऑफ़-पीक | $1，Metro-North 非高峰
{$}, Metro-North peak | $1, Metro-North hora punta | $1, Metro-North पीक | $1，Metro-North 高峰
your {s} (price not in this app) | su $1! (precio no incluido en la app) | आपका $1! (कीमत ऐप में नहीं) | 您的$1!（本应用无此价格）
NJ Transit bus ticket (price not in this app) | billete de autobús de NJ Transit (precio no incluido en la app) | NJ Transit बस टिकट (कीमत ऐप में नहीं) | NJ Transit 巴士车票（本应用无此价格）
{$}, express bus | $1, autobús exprés | $1, एक्सप्रेस बस | $1，快速巴士
free | gratis | मुफ़्त | 免费
{$}, with a free change to the subway or another bus within 2 hours | $1, con transbordo gratis al metro o a otro autobús en 2 horas | $1, 2 घंटे में सबवे या दूसरी बस में मुफ़्त बदलाव | $1，2小时内可免费换乘一次地铁或另一路巴士
These are printed times, and buses can run late in traffic. | Son horarios impresos y los autobuses pueden retrasarse por el tráfico. | यह छपा हुआ समय है, ट्रैफ़िक में बस देर कर सकती है। | 这些是印刷时刻表时间，遇堵车巴士可能晚到。
Walk to {s} | Camine hasta $1! | $1! तक पैदल जाएँ | 步行到 $1!
Walk to the bus stop at {s} | Camine hasta la parada de $1 | बस स्टॉप $1 तक पैदल जाएँ | 步行到 $1 巴士站
Ride to {s} | Pedalee hasta $1 | $1 तक साइकिल चलाएँ | 骑车到 $1
About {n} min from {s}. | Unos $1 min desde $2!. | $2! से लगभग $1 मिनट। | 离 $2! 约 $1 分钟。
About {n} min | Unos $1 min | लगभग $1 मिनट | 约 $1 分钟
About {n} min. | Unos $1 min. | लगभग $1 मिनट। | 约 $1 分钟。
It has {s} and {s} now. | Ahora tiene $1! y $2!. | अभी वहाँ $1! और $2! हैं। | 现在有 $1! 和 $2!。
It has {s} now. | Ahora tiene $1!. | अभी वहाँ $1! हैं। | 现在有 $1!。
About {n} minutes, inside the same building. | Unos $1 minutos, dentro del mismo edificio. | लगभग $1 मिनट, उसी इमारत के अंदर। | 约 $1 分钟，在同一栋楼内。
Go out through the gates and follow the signs. | Salga por los torniquetes y siga los carteles. | गेट से बाहर निकलें और बोर्ड के पीछे चलें। | 出闸机后跟随指示牌。
About {n} minutes, outside. | Unos $1 minutos, por la calle. | लगभग $1 मिनट, बाहर से। | 约 $1 分钟，在室外。
It is a separate station. | Es otra estación. | यह अलग स्टेशन है। | 这是另一个车站。
About {n} minutes ({s}), heading {s} from the station. | Unos $1 minutos ($2!), hacia el $3! desde la estación. | स्टेशन से $3! की ओर लगभग $1 मिनट ($2!)। | 约 $1 分钟（$2!），出站后往$3!走。
From {s}, about {n} minutes ({s}), heading {s}. | Desde $1!, unos $2 minutos ($3!), hacia el $4!. | $1! से $4! की ओर लगभग $2 मिनट ($3!)। | 从 $1! 出发，约 $2 分钟（$3!），往$4!走。
{n} mile | $1 milla | $1 मील | $1 英里
{n} miles | $1 millas | $1 मील | $1 英里
very close | muy cerca | बहुत पास | 非常近
north | norte | उत्तर | 北
north-east | noreste | उत्तर-पूर्व | 东北
east | este | पूर्व | 东
south-east | sureste | दक्षिण-पूर्व | 东南
south | sur | दक्षिण | 南
south-west | suroeste | दक्षिण-पश्चिम | 西南
west | oeste | पश्चिम | 西
north-west | noroeste | उत्तर-पश्चिम | 西北
Street by street in Google Maps | Calle por calle en Google Maps | Google Maps में रास्ता देखें | 在 Google 地图中查看逐街路线
Take | Tome | लें: | 乘坐
Take the | Tome el | लें: | 乘坐
to {s} | hacia $1 | $1 की ओर | 前往 $1
Get on at | Suba en | यहाँ चढ़ें: | 上车站：
Get on at {t}. | Suba a las $1. | $1 पर चढ़ें। | $1 上车。
Get on at {t}. Get off at | Suba a las $1. Baje en | $1 पर चढ़ें। यहाँ उतरें: | $1 上车。下车站：
at {t}. | a las $1. | $1 पर। | $1。
at {t}, the next stop. | a las $1, la próxima parada. | $1 पर, अगला स्टॉप। | $1，下一站就是。
at {t}, {n} stops later. | a las $1, $2 paradas después. | $1 पर, $2 स्टॉप बाद। | $1，$2 站之后。
{s}. Buy your ticket before you board. | $1. Compre su billete antes de subir. | $1। चढ़ने से पहले टिकट ख़रीदें। | $1。上车前请先买票。
Step-free only | Solo sin escaleras | सिर्फ़ बिना सीढ़ी वाला रास्ता | 仅无障碍
Loading the elevator list… | Cargando los ascensores… | लिफ़्ट की सूची आ रही है… | 正在加载电梯列表…
Step-free station | Estación sin escaleras | बिना सीढ़ी वाला स्टेशन | 无障碍车站
Step-free for some trains only | Sin escaleras solo para algunos trenes | सिर्फ़ कुछ ट्रेनों के लिए बिना सीढ़ी | 仅部分列车无障碍
Not step-free | No es accesible sin escaleras | बिना सीढ़ी वाला नहीं | 没有无障碍设施
step-free | sin escaleras | बिना सीढ़ी | 无障碍
not step-free | con escaleras | सीढ़ियाँ हैं | 没有无障碍设施
uptown only | solo hacia el norte | सिर्फ़ उत्तर की ओर | 仅上城方向
downtown only | solo hacia el sur | सिर्फ़ दक्षिण की ओर | 仅下城方向
is not step-free. | tiene escaleras. | पर सीढ़ियाँ हैं। | 没有无障碍设施。
{s} is not step-free. | $1 tiene escaleras. | $1 पर सीढ़ियाँ हैं। | $1 没有无障碍设施。
There is no full step-free way to its platforms. The closest step-free stations: | No hay un camino completo sin escaleras hasta los andenes. Las estaciones sin escaleras más cercanas: | प्लेटफ़ॉर्म तक बिना सीढ़ी का पूरा रास्ता नहीं है। सबसे नज़दीकी बिना सीढ़ी वाले स्टेशन: | 没有完整的无障碍通道到站台。最近的无障碍车站：
{n} min away | a $1 min | $1 मिनट दूर | $1 分钟路程
Show all trains | Ver todos los trenes | सभी ट्रेनें देखें | 显示所有列车
No step-free trip found for this time. One of these stations may be step-free in one direction only, or at some hours only. | No hay viaje sin escaleras a esta hora. Puede que una de estas estaciones solo sea accesible en un sentido o a ciertas horas. | इस समय बिना सीढ़ी वाला रास्ता नहीं मिला। हो सकता है कोई स्टेशन सिर्फ़ एक दिशा में बिना सीढ़ी का हो। | 此时间没有无障碍行程。其中一个车站可能只有一个方向或某些时段无障碍。
Elevator out of service: | Ascensor fuera de servicio: | लिफ़्ट बंद है: | 停用的电梯：
Out of service | Fuera de servicio | बंद | 停用
Working | Funciona | चालू | 正常运行
Elevator | Ascensor | लिफ़्ट | 电梯
1 elevator out of service | 1 ascensor fuera de servicio | 1 लिफ़्ट बंद | 1 部电梯停用
{n} elevators out of service | $1 ascensores fuera de servicio | $1 लिफ़्ट बंद | $1 部电梯停用
Expected back today at {t}. | Vuelve hoy a las $1. | आज $1 तक चालू होने की उम्मीद। | 预计今天 $1 恢复。
Expected back {s} at {t}. | Vuelve el $1 a las $2. | $1 को $2 तक चालू होने की उम्मीद। | 预计 $1 $2 恢复。
Check the elevators before you go. | Revise los ascensores antes de salir. | निकलने से पहले लिफ़्ट देख लें। | 出发前请查看电梯状态。
Step-free all the way. | Sin escaleras en todo el viaje. | पूरा रास्ता बिना सीढ़ी का है। | 全程无障碍。
Step-free all the way. The MTA reports no subway elevator out of service on this trip. | Sin escaleras en todo el viaje. La MTA no informa de ascensores averiados en este viaje. | पूरा रास्ता बिना सीढ़ी का है। MTA के अनुसार इस यात्रा में कोई सबवे लिफ़्ट बंद नहीं है। | 全程无障碍。MTA 显示此行程没有停用的地铁电梯。
Step-free all the way when the elevators are working. | Sin escaleras si los ascensores funcionan. | लिफ़्ट चालू हों तो पूरा रास्ता बिना सीढ़ी का है। | 电梯正常时全程无障碍。
Live elevator status shows in the Android app. | El estado de los ascensores se ve en la app de Android. | लिफ़्ट की ताज़ा स्थिति Android ऐप में दिखती है। | 电梯实时状态在 Android 应用中显示。
Elevator news is not in this app for {s}. | La app no tiene avisos de ascensores de $1. | $1 की लिफ़्ट की ख़बर इस ऐप में नहीं है। | 本应用没有 $1 的电梯消息。
Leave by the stairs at | Salga por las escaleras de | सीढ़ी से निकलें: | 从此处楼梯出站：
Leave by the elevator at | Salga por el ascensor de | लिफ़्ट से निकलें: | 从此处电梯出站：
Leave by the escalator at | Salga por la escalera mecánica de | एस्केलेटर से निकलें: | 从此处扶梯出站：
Leave by the ramp at | Salga por la rampa de | रैंप से निकलें: | 从此处坡道出站：
Leave by the exit at | Salga por la salida de | निकास से निकलें: | 从此出口出站：
Leave by the entrance at | Salga por la entrada de | प्रवेश से निकलें: | 从此入口出站：
Go in by the stairs at | Entre por las escaleras de | सीढ़ी से अंदर जाएँ: | 从此处楼梯进站：
Go in by the elevator at | Entre por el ascensor de | लिफ़्ट से अंदर जाएँ: | 从此处电梯进站：
Go in by the escalator at | Entre por la escalera mecánica de | एस्केलेटर से अंदर जाएँ: | 从此处扶梯进站：
Go in by the ramp at | Entre por la rampa de | रैंप से अंदर जाएँ: | 从此处坡道进站：
Go in by the exit at | Entre por la salida de | निकास से अंदर जाएँ: | 从此出口进站：
Go in by the entrance at | Entre por la entrada de | प्रवेश से अंदर जाएँ: | 从此入口进站：
{t} for {s} | $1 para $2 | $1 ($2) | $1，去 $2
{t} for {s}. | $1 para $2. | $1 ($2)। | $1，去 $2。
{s}, train {n}. Buy your ticket before you board. | $1, tren $2. Compre su billete antes de subir. | $1, ट्रेन $2। चढ़ने से पहले टिकट ख़रीदें। | $1，$2 次列车。上车前请先买票。
{s} ferry. Buy the ticket in the NYC Ferry app or at the machine on the dock. | Ferri $1. Compre el billete en la app NYC Ferry o en la máquina del muelle. | $1 फ़ेरी। टिकट NYC Ferry ऐप या घाट की मशीन से लें। | $1 渡轮。请在 NYC Ferry 应用或码头售票机买票。
All stops | Todas las paradas | सभी स्टॉप | 所有车站
Change trains at {s} | Cambie de tren en $1 | $1 पर ट्रेन बदलें | 在 $1 换乘
Your next train leaves at {t}. | Su próximo tren sale a las $1. | आपकी अगली ट्रेन $1 पर है। | 下一班列车 $1 出发。
Follow the signs inside to {s}, about {n} minutes. | Siga los carteles hasta $1, unos $2 minutos. | अंदर बोर्ड देखकर $1 जाएँ, लगभग $2 मिनट। | 在站内跟随指示牌到 $1，约 $2 分钟。
Allow about {n} minutes. | Calcule unos $1 minutos. | लगभग $1 मिनट रखें। | 请预留约 $1 分钟。
Take the Staten Island Ferry | Tome el ferri de Staten Island | Staten Island फ़ेरी लें | 乘坐史泰登岛渡轮
Free. | Gratis. | मुफ़्त। | 免费。
Allow about {n} minutes with the wait. | Calcule unos $1 minutos con la espera. | इंतज़ार समेत लगभग $1 मिनट रखें। | 连等待请预留约 $1 分钟。
{s} is by {s}. | $1 está junto a $2. | $1, $2 के पास है। | $1 在 $2 旁边。
Alerts for this trip | Avisos para este viaje | इस यात्रा के अलर्ट | 此行程的提醒
Alerts ring in the Android app. | Los avisos suenan en la app de Android. | अलर्ट Android ऐप में बजते हैं। | 提醒在 Android 应用中响铃。
A web page cannot ring once it is closed. | Una página web no puede sonar cuando está cerrada. | बंद होने पर वेब पेज नहीं बज सकता। | 网页关闭后无法响铃。
Notifications are off for N-Indicator, so alerts cannot ring. | Las notificaciones están desactivadas para N-Indicator y los avisos no pueden sonar. | N-Indicator की सूचनाएँ बंद हैं, इसलिए अलर्ट नहीं बज सकते। | N-Indicator 的通知已关闭，提醒无法响铃。
Open settings | Abrir ajustes | सेटिंग खोलें | 打开设置
Train | Tren | ट्रेन | 列车
Time to leave | Hora de salir | निकलने का समय | 该出发了
For the {t} train. | Para el tren de las $1. | $1 की ट्रेन के लिए। | 乘 $1 的列车。
It is too late for this one, so pick a later train. | Ya es tarde para este; elija un tren posterior. | इसके लिए देर हो चुकी है, बाद की ट्रेन चुनें। | 这班已来不及，请选更晚的列车。
Rings at {t} for the {t} train from {s}. | Suena a las $1 para el tren de las $2 desde $3. | $3 से $2 की ट्रेन के लिए $1 पर बजेगा। | $1 响铃，乘 $2 从 $3 出发的列车。
Minutes you need to reach {s} | Minutos que necesita para llegar a $1 | $1 पहुँचने में लगने वाले मिनट | 您到 $1 所需的分钟数
Before each stop where you get off | Antes de cada parada donde baja | हर उतरने वाले स्टॉप से पहले | 每次下车前
Before your stop | Antes de su parada | आपके स्टॉप से पहले | 到站前
It goes by train times, so if your train is held up after you lose signal it can be early. | Se guía por los horarios; si su tren se retrasa y no hay señal, puede ser antes de tiempo. | यह ट्रेन के समय से चलता है, इसलिए सिग्नल न हो और ट्रेन रुक जाए तो समय जल्दी का हो सकता है। | 按列车时间计算，如果没有信号后列车延误，提醒可能偏早。
It goes by train times, so if your train is held up after you lose signal it can ring early. | Se guía por los horarios; si su tren se retrasa y no hay señal, puede sonar antes. | यह ट्रेन के समय से चलता है, इसलिए सिग्नल न हो और ट्रेन रुक जाए तो पहले बज सकता है। | 按列车时间计算，如果没有信号后列车延误，响铃可能偏早。
Last good train tonight | Último tren bueno de esta noche | आज रात की आख़िरी अच्छी ट्रेन | 今晚最后一班合适的列车
The {t}. | El de las $1. | $1 की। | $1 的那班。
After it the next one is at {t}. | Después, el próximo es a las $1. | इसके बाद अगली $1 पर है। | 之后下一班是 $1。
After it the trip takes about {n} min longer. | Después el viaje tarda unos $1 min más. | इसके बाद यात्रा लगभग $1 मिनट लंबी है। | 之后全程多约 $1 分钟。
It is the last one tonight. | Es el último de esta noche. | यह आज रात की आख़िरी है। | 这是今晚最后一班。
It is too late for a warning. | Ya es tarde para avisar. | चेतावनी के लिए देर हो चुकी है। | 已来不及提醒。
Rings at {t}. | Suena a las $1. | $1 पर बजेगा। | $1 响铃。
Last train: this trip has trains all night with no long gap, so there is no last train to miss. | Último tren: hay trenes toda la noche sin pausas largas, así que no hay un último tren que perder. | आख़िरी ट्रेन: इस यात्रा में पूरी रात ट्रेनें हैं, इसलिए छूटने वाली आख़िरी ट्रेन नहीं है। | 末班车：此行程整晚都有车，间隔不长，不会错过末班车。
Leave for {s} | Salir hacia $1 | $1 के लिए निकलें | 出发去 $1
Get off at {s} | Baje en $1 | $1 पर उतरें | 在 $1 下车
Cancel | Cancelar | रद्द करें | 取消
Time to leave for {s} | Hora de salir hacia $1 | $1 के लिए निकलने का समय | 该出发去 $1 了
Your {s} leaves {s} at {t}. | Su $1! sale de $2 a las $3. | आपकी $1!, $2 से $3 पर चलेगी। | 您的 $1! 在 $2 于 $3 出发。
Get off soon: {s} | Baje pronto: $1 | जल्द उतरें: $1 | 快下车了：$1
Due at {t}. | Llega a las $1. | $1 पर पहुँचेगी। | $1 到站。
This is your last stop. | Es su última parada. | यह आपका आख़िरी स्टॉप है। | 这是您的最后一站。
Then take the {s} to {s}. | Luego tome el $1! hacia $2. | फिर $2 की ओर $1! लें। | 然后乘 $1! 到 $2。
Last good train at {t} | Último tren bueno a las $1 | आख़िरी अच्छी ट्रेन $1 पर | 最后一班合适的列车 $1
Last good train to {s} | Último tren bueno hacia $1 | $1 की आख़िरी अच्छी ट्रेन | 去 $1 的最后一班合适列车
{s} → {s} | $1! → $2! | $1! → $2! | $1! → $2!
Copied. Paste it into a message. | Copiado. Péguelo en un mensaje. | कॉपी हो गया। संदेश में पेस्ट करें। | 已复制。请粘贴到消息中。
Select the text and copy it into a message. | Seleccione el texto y cópielo en un mensaje. | टेक्स्ट चुनकर संदेश में कॉपी करें। | 请选中文字并复制到消息中。
My trip from {s} to {s} | Mi viaje de $1! a $2! | मेरी यात्रा: $1! से $2! | 我从 $1! 到 $2! 的行程
My trip from {s} to {s}, {s} | Mi viaje de $1! a $2!, $3 | मेरी यात्रा: $1! से $2!, $3 | 我从 $1! 到 $2! 的行程，$3
my location | mi ubicación | मेरी लोकेशन | 我的位置
Leaving {t}, arriving about {t}. | Salgo a las $1 y llego sobre las $2. | $1 पर निकलना, लगभग $2 पर पहुँचना। | $1 出发，约 $2 到达。
{n}. {s} from {s} at {t}, off at {s} at {t}. | $1. $2! desde $3 a las $4, bajo en $5 a las $6. | $1. $3 से $2!, $4 पर; $5 पर $6 को उतरना। | $1. $2!，$4 从 $3 出发，$6 在 $5 下车。
Sent from N-Indicator | Enviado desde N-Indicator | N-Indicator से भेजा गया | 来自 N-Indicator
Steps | Pasos | निर्देश | 步骤
Clear | Quitar | हटाएँ | 清除
Suburbs | Afueras | उपनगर | 郊区
City | Ciudad | शहर | 市区
All | Todo | पूरा | 全部
Rail map. Tap a station to see its trains. | Mapa de trenes. Toque una estación para ver sus trenes. | रेल नक्शा। ट्रेनें देखने के लिए स्टेशन पर टैप करें। | 铁路图。点一个车站查看列车。
The map did not load. Try again. | El mapa no se cargó. Inténtelo de nuevo. | नक्शा लोड नहीं हुआ। फिर कोशिश करें। | 地图没有加载。请重试。
Go from here | Salir de aquí | यहाँ से जाएँ | 从这里出发
Go to here | Ir aquí | यहाँ जाएँ | 去这里
Next trains | Próximos trenes | अगली ट्रेनें | 下一班列车
Station: {s}. | Estación: $1. | स्टेशन: $1। | 车站：$1。
Famous places | Lugares famosos | मशहूर जगहें | 著名景点
Tap a place for trains from your starting station. | Toque un lugar para ver trenes desde su estación de salida. | अपने स्टेशन से ट्रेनें देखने के लिए जगह पर टैप करें। | 点一个地点，查看从您的出发站过去的列车。
Fares | Tarifas | किराया | 票价
Settings | Ajustes | सेटिंग | 设置
Language | Idioma | भाषा | 语言
Look | Apariencia | रंग-रूप | 外观
Same as phone | Igual que el teléfono | फ़ोन जैसा | 跟随手机
Light | Claro | हल्का | 浅色
Dark | Oscuro | गहरा | 深色
Station names and MTA or PATH notices stay in English. | Los nombres de estaciones y los avisos de la MTA o PATH siguen en inglés. | स्टेशन के नाम और MTA या PATH की सूचनाएँ अंग्रेज़ी में रहती हैं। | 站名以及 MTA 或 PATH 的通知保持英文。
PATH, one ride | PATH, un viaje | PATH, एक यात्रा | PATH，单程
PATH, from 3 January 2027 | PATH, desde el 3 de enero de 2027 | PATH, 3 जनवरी 2027 से | PATH，自2027年1月3日起
PATH, 65 and over or disability | PATH, mayores de 65 o con discapacidad | PATH, 65+ या दिव्यांग | PATH，65岁及以上或残障人士
half fare | media tarifa | आधा किराया | 半价
Subway, one ride | Metro, un viaje | सबवे, एक यात्रा | 地铁，单程
Subway, most you pay in 7 days with the same card | Metro, máximo en 7 días con la misma tarjeta | सबवे, एक ही कार्ड से 7 दिन में अधिकतम | 地铁，同一张卡7天内最高收费
Subway, reduced fare | Metro, tarifa reducida | सबवे, रियायती किराया | 地铁，优惠票价
LIRR or Metro-North inside the city | LIRR o Metro-North dentro de la ciudad | शहर के अंदर LIRR या Metro-North | 市内的 LIRR 或 Metro-North
{$}, or {$} peak | $1, o $2 en hora punta | $1, या पीक में $2 | $1，高峰 $2
LIRR and Metro-North farther out | LIRR y Metro-North más lejos | शहर के बाहर LIRR और Metro-North | 更远的 LIRR 和 Metro-North
shown with each trip | se muestra en cada viaje | हर यात्रा के साथ दिखता है | 在每个行程中显示
City bus, one ride | Autobús urbano, un viaje | सिटी बस, एक यात्रा | 市内巴士，单程
City express bus | Autobús exprés | एक्सप्रेस बस | 市内快速巴士
NYC Ferry, one ride | NYC Ferry, un viaje | NYC Ferry, एक यात्रा | NYC Ferry，单程
Citi Bike without a membership | Citi Bike sin membresía | बिना सदस्यता Citi Bike | Citi Bike，非会员
{$} to unlock, e-bikes {$} a minute | $1 por desbloquear, eléctricas $2 por minuto | अनलॉक $1, ई-बाइक $2 प्रति मिनट | 解锁 $1，电动单车每分钟 $2
NJ Transit trains, buses and light rail | Trenes, autobuses y tren ligero de NJ Transit | NJ Transit ट्रेन, बस और लाइट रेल | NJ Transit 火车、巴士和轻轨
see njtransit.com | ver njtransit.com | njtransit.com देखें | 见 njtransit.com
Harrison to a subway station | De Harrison a una estación de metro | Harrison से सबवे स्टेशन तक | Harrison 到地铁站
{$}, PATH plus subway | $1, PATH más metro | $1, PATH और सबवे | $1，PATH 加地铁
Yellow taxi estimate | Cálculo de taxi amarillo | पीली टैक्सी का अनुमान | 黄色出租车估价
Distance, miles | Distancia, millas | दूरी, मील | 距离（英里）
Minutes stopped or slow | Minutos parado o lento | रुके या धीमे मिनट | 停车或慢行分钟数
When | Cuándo | कब | 时间
Area | Zona | इलाक़ा | 区域
Normal hours | Horario normal | सामान्य समय | 平常时段
Weekday 4 to 8 pm | Entre semana, 4 a 8 pm | कामकाजी दिन, शाम 4 से 8 | 工作日下午4点至8点
Night, 8 pm to 6 am | Noche, 8 pm a 6 am | रात 8 से सुबह 6 | 夜间，晚上8点至早上6点
Manhattan, 60 St or south | Manhattan, 60 St o al sur | Manhattan, 60 St या दक्षिण | 曼哈顿，60街及以南
Manhattan, 60 to 96 St | Manhattan, 60 a 96 St | Manhattan, 60 से 96 St | 曼哈顿，60街至96街
Outside those areas | Fuera de esas zonas | इन इलाक़ों के बाहर | 以上区域之外
About {$} | Unos $1 | लगभग $1 | 约 $1
before tip and tolls, within New York City. | sin propina ni peajes, dentro de Nueva York. | टिप और टोल के बिना, न्यूयॉर्क शहर के अंदर। | 不含小费和过路费，限纽约市内。
Includes the state and city surcharges. | Incluye los recargos del estado y la ciudad. | राज्य और शहर के अधिभार शामिल हैं। | 含州和市附加费。
Service changes and help | Cambios de servicio y ayuda | सेवा में बदलाव और मदद | 运营变更与帮助
Report a problem | Avisar de un problema | समस्या बताएँ | 报告问题
It is too crowded | Hay demasiada gente | बहुत भीड़ है | 太拥挤
This entrance is closed | Esta entrada está cerrada | यह प्रवेश द्वार बंद है | 此入口关闭
An elevator is not working | Un ascensor no funciona | लिफ़्ट काम नहीं कर रही | 电梯坏了
An entrance is closed | Una entrada está cerrada | कोई प्रवेश द्वार बंद है | 有入口关闭
Others see it when two people say the same. | Los demás lo ven cuando dos personas dicen lo mismo. | जब दो लोग यही बताते हैं, तब यह दूसरों को दिखता है। | 两个人报告相同情况后，其他人才会看到。
No name and no location are sent. | No se envía ni su nombre ni su ubicación. | आपका नाम या लोकेशन नहीं भेजी जाती। | 不会发送姓名和位置。
Riders say it is crowded | Los pasajeros dicen que hay mucha gente | यात्री बताते हैं कि यहाँ भीड़ है | 乘客反映这里拥挤
Riders say an entrance is closed | Los pasajeros dicen que una entrada está cerrada | यात्री बताते हैं कि एक प्रवेश द्वार बंद है | 乘客反映有入口关闭
Riders say an elevator is not working | Los pasajeros dicen que un ascensor no funciona | यात्री बताते हैं कि एक लिफ़्ट बंद है | 乘客反映电梯坏了
Riders say this entrance is closed. | Los pasajeros dicen que esta entrada está cerrada. | यात्री बताते हैं कि यह प्रवेश द्वार बंद है। | 乘客反映此入口关闭。
Go to another entrance | Ir a otra entrada | दूसरे प्रवेश द्वार पर जाएँ | 去另一个入口
Not crowded now | Ya no hay tanta gente | अब भीड़ नहीं है | 现在不挤
It is open | Está abierta | यह खुला है | 开着
It works again | Ya funciona | अब चल रही है | 已恢复
{n} people | $1 personas | $1 लोग | $1 人
just now | ahora mismo | अभी-अभी | 刚刚
{n} min ago | hace $1 min | $1 मिनट पहले | $1 分钟前
{n} h ago | hace $1 h | $1 घंटे पहले | $1 小时前
You already said this. Thank you. | Ya lo dijo. Gracias. | आप यह बता चुके हैं। धन्यवाद। | 您已经报告过了。谢谢。
You can report only a station you are at. | Solo puede avisar de una estación en la que está. | आप सिर्फ़ उसी स्टेशन के बारे में बता सकते हैं जहाँ आप हैं। | 您只能报告您所在的车站。
Sending… | Enviando… | भेज रहे हैं… | 正在发送…
That is many reports in a short time. Try again in an hour. | Son muchos avisos en poco tiempo. Inténtelo en una hora. | कम समय में बहुत सारी सूचनाएँ हो गईं। एक घंटे बाद फिर कोशिश करें। | 短时间内报告太多。请一小时后再试。
Thank you. Others see it when a second person says the same. | Gracias. Los demás lo verán cuando otra persona diga lo mismo. | धन्यवाद। जब दूसरा व्यक्ति भी यही बताएगा, तब यह सबको दिखेगा। | 谢谢。另一个人报告相同情况后，其他人会看到。
Thank you. Your answer counts against the report. | Gracias. Su respuesta cuenta en contra del aviso. | धन्यवाद। आपका जवाब इस सूचना के ख़िलाफ़ गिना जाएगा। | 谢谢。您的回答会抵消该报告。
This could not be sent. Check your internet and try again. | No se pudo enviar. Revise su internet e inténtelo de nuevo. | यह भेजा नहीं जा सका। इंटरनेट देखें और फिर कोशिश करें। | 无法发送。请检查网络后重试。
On iPhone there is no widget, alerts cannot ring while the app is closed, and NYC Ferry shows timetable times instead of live times. | En el iPhone no hay widget, las alertas no suenan con la app cerrada y NYC Ferry muestra los horarios impresos en vez de los tiempos en vivo. | iPhone पर विजेट नहीं है, ऐप बंद होने पर अलर्ट नहीं बजते, और NYC Ferry का लाइव समय नहीं, समय-सारणी वाला समय दिखता है। | iPhone 上没有小组件，应用关闭时提醒不会响，NYC Ferry 显示时刻表时间而非实时时间。
PATH live alerts | Avisos en vivo de PATH | PATH लाइव अलर्ट | PATH 实时通知
Subway service status | Estado del metro | सबवे की स्थिति | 地铁运营状态
PATH phone | Teléfono de PATH | PATH फ़ोन | PATH 电话
MTA phone | Teléfono de la MTA | MTA फ़ोन | MTA 电话
511, or 718-330-1234 | 511, o 718-330-1234 | 511, या 718-330-1234 | 511，或 718-330-1234
Emergency | Emergencia | आपातकाल | 紧急情况
New York City services | Servicios de la ciudad de Nueva York | न्यूयॉर्क शहर की सेवाएँ | 纽约市政服务
Install on this phone | Instalar en este teléfono | इस फ़ोन में इंस्टॉल करें | 安装到此手机
Install N-Indicator | Instalar N-Indicator | N-Indicator इंस्टॉल करें | 安装 N-Indicator
In Safari, tap Share, then Add to Home Screen. | En Safari, toque Compartir y luego Añadir a pantalla de inicio. | Safari में Share, फिर Add to Home Screen पर टैप करें। | 在 Safari 中点“共享”，再点“添加到主屏幕”。
Open the browser menu and choose Install app or Add to Home screen. | Abra el menú del navegador y elija Instalar app o Añadir a pantalla de inicio. | ब्राउज़र मेनू खोलें और Install app या Add to Home screen चुनें। | 打开浏览器菜单，选择“安装应用”或“添加到主屏幕”。
About | Acerca de | ऐप के बारे में | 关于
Developed by | Desarrollado por | बनाने वाले | 开发者
Version {n} | Versión $1 | संस्करण $1 | 版本 $1
Getting live times… | Obteniendo horarios en vivo… | लाइव समय ला रहे हैं… | 正在获取实时时间…
Printed timetable. | Horario impreso. | छपी समय-सारणी। | 印刷时刻表。
Live times work in the Android app, not on this page. | Los horarios en vivo funcionan en la app de Android, no en esta página. | लाइव समय Android ऐप में चलता है, इस पेज पर नहीं। | 实时时间在 Android 应用中提供，本页没有。
No internet. | Sin internet. | इंटरनेट नहीं है। | 没有网络。
These are printed timetable times. | Son horarios impresos. | यह छपी समय-सारणी का समय है। | 这些是印刷时刻表时间。
NJ Transit and light rail times are printed timetable times. | Los horarios de NJ Transit y tren ligero son impresos. | NJ Transit और लाइट रेल का समय छपी सारणी का है। | NJ Transit 和轻轨时间为印刷时刻表时间。
Live times are not available right now. | No hay horarios en vivo en este momento. | अभी लाइव समय नहीं मिल रहा। | 现在没有实时时间。
Live at {t}. | En vivo a las $1. | $1 पर लाइव। | $1 的实时信息。
Unmarked buses are printed times. | Los autobuses sin marca usan el horario impreso. | बिना निशान वाली बसें छपे समय से हैं। | 未标注的巴士为印刷时刻表时间。
Light rail times are printed timetable times. | Los horarios del tren ligero son impresos. | लाइट रेल का समय छपी सारणी का है। | 轻轨时间为印刷时刻表时间。
light rail | tren ligero | लाइट रेल | 轻轨
NJ Transit bus times are printed times. | Los horarios de los autobuses de NJ Transit son impresos. | NJ Transit बसों का समय छपा हुआ है। | NJ Transit 巴士时间为印刷时刻表时间。
seen {n} min ago | visto hace $1 min | $1 मिनट पहले दिखी | $1 分钟前上报
Only bus times marked Live are live. | Solo los horarios de autobús marcados En vivo son en vivo. | सिर्फ़ लाइव लिखे बस समय लाइव हैं। | 只有标注“实时”的巴士时间是实时的。
The time at your stop is live. | La hora en su parada es en vivo. | आपके स्टॉप का समय लाइव है। | 您所在站点的时间是实时的。
The arrival is worked out from it. | La llegada se calcula a partir de ella. | पहुँचने का समय उसी से निकाला गया है। | 到达时间据此推算。
Unmarked trains are timetable times. | Los trenes sin marca usan el horario impreso. | बिना निशान वाली ट्रेनें समय-सारणी से हैं। | 未标注的列车为时刻表时间。
Live at {t}, except {s}: timetable times. | En vivo a las $1, excepto $2!: horario impreso. | $1 पर लाइव, $2! को छोड़कर: छपा समय। | $1 的实时信息，但 $2! 为时刻表时间。
some subway lines | algunas líneas del metro | कुछ सबवे लाइनें | 部分地铁线路
PATH and some subway lines | PATH y algunas líneas del metro | PATH और कुछ सबवे लाइनें | PATH 和部分地铁线路
Printed timetable for this date. | Horario impreso para esta fecha. | इस तारीख़ की छपी समय-सारणी। | 此日期的印刷时刻表。
Live times are for today only. | Los horarios en vivo son solo para hoy. | लाइव समय सिर्फ़ आज का है। | 实时时间仅限今天。
{n} more service change on these lines | $1 cambio más en estas líneas | इन लाइनों पर $1 और बदलाव | 这些线路还有 $1 项运营变更
{n} more service changes on these lines | $1 cambios más en estas líneas | इन लाइनों पर $1 और बदलाव | 这些线路还有 $1 项运营变更
Service change | Cambio de servicio | सेवा में बदलाव | 运营变更
No more detail given. | Sin más detalles. | और जानकारी नहीं दी गई। | 没有更多细节。
Public holiday. | Día festivo. | सार्वजनिक छुट्टी। | 公众假日。
The subway times are its holiday timetable. | El metro sigue su horario de festivo. | सबवे छुट्टी की समय-सारणी पर है। | 地铁时间为假日时刻表。
PATH has not printed its times for this date yet, so PATH trains here follow its current timetable. | PATH aún no publicó horarios para esta fecha; se usa el horario actual. | PATH ने इस तारीख़ का समय अभी नहीं छापा, इसलिए मौजूदा समय दिखाया है। | PATH 尚未公布此日期的时间，这里按现行时刻表显示。
{s}: no printed times for this date yet, so these follow the last printed week. | $1: aún no hay horarios para esta fecha; se usa la última semana publicada. | $1: इस तारीख़ का समय अभी नहीं छपा, इसलिए आख़िरी छपा हफ़्ता दिखाया है। | $1：此日期的时间尚未公布，按最近公布的一周显示。
This app holds timetables from 22 December 2026 to 15 May 2027. | Esta app tiene horarios del 22 de diciembre de 2026 al 15 de mayo de 2027. | इस ऐप में 22 दिसंबर 2026 से 15 मई 2027 तक की समय-सारणी है। | 本应用包含2026年12月22日至2027年5月15日的时刻表。
Pick a date in that range. | Elija una fecha en ese periodo. | इसी बीच की तारीख़ चुनें। | 请选择此范围内的日期。
The timetable did not load. | Los horarios no se cargaron. | समय-सारणी लोड नहीं हुई। | 时刻表没有加载。
Check your connection and open the app again. | Revise su conexión y abra la app de nuevo. | इंटरनेट जाँचें और ऐप फिर खोलें। | 请检查网络，然后重新打开应用。
Swap From and To | Intercambiar origen y destino | कहाँ से और कहाँ तक बदलें | 交换出发地和目的地
Save this trip | Guardar este viaje | यह यात्रा सहेजें | 保存此行程
Zoom out | Alejar | छोटा करें | 缩小
Zoom in | Acercar | बड़ा करें | 放大
Date | Fecha | तारीख़ | 日期
Time | Hora | समय | 时间
Light Rail | Tren ligero | लाइट रेल | 轻轨
Ferry | Ferri | फ़ेरी | 渡轮
{s} train | tren $1 | $1 ट्रेन | $1 列车
{s} ferry | ferri $1 | $1 फ़ेरी | $1 渡轮
I'm lost | Me perdí | मैं खो गया | 我迷路了
Guide me to the train | Guíeme al tren | ट्रेन तक रास्ता दिखाएँ | 带我去坐车
The right entrance, and if you will make it | La entrada correcta, y si llega a tiempo | सही प्रवेश द्वार, और ट्रेन मिलेगी या नहीं | 正确的入口，以及能否赶上
Start this trip | Empezar este viaje | यह यात्रा शुरू करें | 开始此行程
To {s} PATH | Hacia $1 PATH | $1 PATH की ओर | 前往 $1 PATH
Stand still for a moment, outside if you can. | Quédese quieto un momento, afuera si puede. | एक पल रुकें, हो सके तो बाहर। | 请原地站一会儿，最好在室外。
Hurry | Dese prisa | जल्दी करें | 快一点
Hurry. | Dese prisa. | जल्दी करें। | 快一点。
You will make it | Llega a tiempo | ट्रेन मिल जाएगी | 您能赶上
You will make it. | Llega a tiempo. | ट्रेन मिल जाएगी। | 您能赶上。
Take the {t} | Tome el de las $1 | $1 वाली लें | 乘 $1 的
Take the {t}. | Tome el de las $1. | $1 वाली लें। | 乘 $1 的。
The {t} leaves in {n} min. | El de las $1 sale en $2 min. | $1 वाली $2 मिनट में निकलेगी। | $1 的那班 $2 分钟后出发。
If you miss it, the next one is at {t}. | Si lo pierde, el siguiente es a las $1. | छूट जाए तो अगली $1 पर है। | 如果错过，下一班是 $1。
Walk now, with no stops. | Camine ya, sin parar. | अभी चलें, रुकें नहीं। | 现在就走，不要停。
Walk normally: you have {n} min to spare. | Camine normal: le sobran $1 min. | आराम से चलें: $1 मिनट बचे हैं। | 正常走：还有 $1 分钟富余。
You would miss the {t}. | Perdería el de las $1. | $1 वाली छूट जाएगी। | 您会错过 $1 的那班。
No need to rush: it leaves in {n} min. | No hay prisa: sale en $1 min. | जल्दी नहीं: $1 मिनट में निकलेगी। | 不用赶：$1 分钟后出发。
No train to catch now | No hay tren que tomar ahora | अभी कोई ट्रेन नहीं | 现在没有要赶的列车
See the later trains on the first screen. | Vea los siguientes trenes en la primera pantalla. | पहली स्क्रीन पर बाद की ट्रेनें देखें। | 在首页查看更晚的列车。
You are {s} away | Está a $1! | आप $1! दूर हैं | 您离这里还有 $1!
That is too far to walk. | Es demasiado lejos para ir a pie. | पैदल जाने के लिए बहुत दूर है। | 步行太远了。
Set From to your location, and the app will find a closer station. | Ponga su ubicación en Desde y la app buscará una estación más cercana. | "कहाँ से" में अपनी लोकेशन चुनें, ऐप पास का स्टेशन ढूँढेगा। | 把出发地设为您的位置，应用会找更近的车站。
I cannot see where you are | No puedo ver dónde está | आपकी जगह नहीं दिख रही | 无法看到您的位置
I cannot see where you are. | No puedo ver dónde está. | आपकी जगह नहीं दिख रही। | 无法看到您的位置。
Go outside or near a window. | Salga o acérquese a una ventana. | बाहर या खिड़की के पास जाएँ। | 请到室外或靠近窗户。
Underground there is no signal for this. | Bajo tierra no hay señal para esto. | ज़मीन के नीचे इसका सिग्नल नहीं मिलता। | 地下没有定位信号。
Allow it in the phone settings. | Permítala en los ajustes del teléfono. | फ़ोन की सेटिंग में अनुमति दें। | 请在手机设置中允许。
In the iPhone settings, open Privacy & Security, Location Services, Safari Websites and choose While Using the App. | En los ajustes del iPhone, abra Privacidad y seguridad, Localización, Sitios web de Safari y elija Al usar la app. | iPhone की सेटिंग में Privacy & Security, Location Services, Safari Websites खोलें और While Using the App चुनें। | 请在 iPhone 设置中打开“隐私与安全性”、“定位服务”、“Safari 网站”，选择“使用 App 期间”。
It works in the Android app and on the website. | Funciona en la app de Android y en el sitio web. | यह Android ऐप और वेबसाइट पर चलता है। | 在 Android 应用和网站上可以使用。
Allow it in the browser. | Permítala en el navegador. | ब्राउज़र में अनुमति दें। | 请在浏览器中允许。
{n} ft | $1 ft | $1 फ़ुट | $1 英尺
{n} ft. | $1 ft. | $1 फ़ुट। | $1 英尺。
{n} mi. | $1 mi. | $1 मील। | $1 英里。
You are here | Está aquí | आप पहुँच गए | 您在这里
Look for the sign and go in. | Busque el cartel y entre. | बोर्ड देखें और अंदर जाएँ। | 找到标牌后进去。
Go {s}. | Vaya hacia el $1!. | $1! की ओर जाएँ। | $1!走。
Up on this arrow is north. | Arriba en esta flecha es el norte. | इस तीर में ऊपर उत्तर है। | 此箭头向上为北。
It is {s}. | Está $1!. | यह $1! है। | 它在$1!。
straight ahead | justo adelante | ठीक सामने | 正前方
behind you | detrás de usted | आपके पीछे | 您身后
to your right | a su derecha | आपके दाएँ | 您右边
to your left | a su izquierda | आपके बाएँ | 您左边
ahead, to your right | adelante, a la derecha | आगे, दाईं ओर | 右前方
ahead, to your left | adelante, a la izquierda | आगे, बाईं ओर | 左前方
Entrance | Entrada | प्रवेश द्वार | 入口
Stairs | Escaleras | सीढ़ियाँ | 楼梯
Escalator | Escalera eléctrica | एस्केलेटर | 扶梯
Ramp | Rampa | रैंप | 坡道
Station | Estación | स्टेशन | 车站
Main entrance | Entrada principal | मुख्य प्रवेश द्वार | 主入口
{s}, {s} side | $1!, lado $2! | $1!, $2! तरफ़ | $1!，$2!侧
Street photo | Foto de la calle | गली की फ़ोटो | 街景照片
The app does not have the doors of this station, so the arrow goes to the middle of it. | La app no tiene las puertas de esta estación, así que la flecha va al centro. | ऐप में इस स्टेशन के द्वार नहीं हैं, इसलिए तीर बीच की ओर है। | 本应用没有此站的门口信息，箭头指向车站中心。
Follow the signs from there. | Siga los carteles desde allí. | वहाँ से बोर्ड देखें। | 到那里后请跟随标牌。
Loading the entrances… | Cargando las entradas… | प्रवेश द्वार लोड हो रहे हैं… | 正在加载入口…
Your entrance | Su entrada | आपका प्रवेश द्वार | 您的入口
Other entrances | Otras entradas | दूसरे प्रवेश द्वार | 其他入口
You | Usted | आप | 您
Turn on voice | Activar la voz | आवाज़ चालू करें | 打开语音
Voice is on | Voz activada | आवाज़ चालू है | 语音已打开
Voice is on. | Voz activada. | आवाज़ चालू है। | 语音已打开。
Voice directions | Indicaciones por voz | बोलकर रास्ता बताएँ | 语音导航
Off | No | बंद | 关
On | Sí | चालू | 开
I am on the train | Ya estoy en el tren | मैं ट्रेन में हूँ | 我已上车
At the station | En la estación | स्टेशन पर | 在车站
Look for the PATH sign for New York | Busque el cartel de PATH para New York | New York वाला PATH बोर्ड देखें | 找去纽约方向的 PATH 标牌
Look for the PATH sign for New Jersey | Busque el cartel de PATH para New Jersey | New Jersey वाला PATH बोर्ड देखें | 找去新泽西方向的 PATH 标牌
Look for the PATH sign for New York. | Busque el cartel de PATH para New York. | New York वाला PATH बोर्ड देखें। | 找去纽约方向的 PATH 标牌。
Look for the PATH sign for New Jersey. | Busque el cartel de PATH para New Jersey. | New Jersey वाला PATH बोर्ड देखें। | 找去新泽西方向的 PATH 标牌。
Look for the sign {s}. | Busque el cartel $1. | $1 वाला बोर्ड देखें। | 找标牌 $1。
This station has separate entrances for each direction, and you cannot cross over inside. | Esta estación tiene entradas distintas para cada sentido y no se puede cruzar por dentro. | यहाँ हर दिशा का अलग प्रवेश द्वार है, और अंदर से पार नहीं जा सकते। | 此站每个方向有各自的入口，站内不能互通。
The arrow goes to the right one. | La flecha lleva a la correcta. | तीर सही द्वार की ओर है। | 箭头指向正确的入口。
Tap your card or phone at the gate | Pase su tarjeta o teléfono en el torniquete | गेट पर कार्ड या फ़ोन लगाएँ | 在闸机刷卡或手机
Take the train marked {s} | Tome el tren que dice $1 | $1 लिखी ट्रेन लें | 乘坐标有 $1 的列车
Take the train marked {s}. | Tome el tren que dice $1. | $1 लिखी ट्रेन लें। | 乘坐标有 $1 的列车。
Take the boat marked {s} | Tome el barco que dice $1 | $1 लिखी नाव लें | 乘坐标有 $1 的船
Go to the dock | Vaya al muelle | घाट पर जाएँ | 前往码头
Look for | Busque | देखें: | 请找
on the sign | en el cartel | बोर्ड पर | 在标牌上
on the sign, with the word {s} | en el cartel, con la palabra $1 | बोर्ड पर, $1 शब्द के साथ | 在标牌上，并有 $1 字样
This entrance serves only your direction. | Esta entrada es solo para su sentido. | यह द्वार सिर्फ़ आपकी दिशा के लिए है। | 此入口只通往您的方向。
This entrance leads to both directions. | Esta entrada lleva a los dos sentidos. | यह द्वार दोनों दिशाओं के लिए है। | 此入口通往两个方向。
If the sign says only {s}, that side is for the other direction. | Si el cartel dice solo $1, ese lado es para el otro sentido. | बोर्ड पर सिर्फ़ $1 लिखा हो, तो वह तरफ़ उल्टी दिशा की है। | 如果标牌上只写 $1，那一侧是另一个方向。
Cross the street. | Cruce la calle. | सड़क पार करें। | 过马路。
Follow the signs to | Siga los carteles hacia | इन बोर्ड के साथ चलें: | 跟随标牌前往
Find your train on the departure board | Busque su tren en el tablero de salidas | प्रस्थान बोर्ड पर अपनी ट्रेन देखें | 在出发信息屏上找到您的列车
The board shows the track. | El tablero muestra la vía. | बोर्ड पर ट्रैक लिखा होता है। | 屏幕上显示站台。
Track {s}. | Vía $1. | ट्रैक $1। | $1 站台。
Buy your ticket before you board | Compre el boleto antes de subir | चढ़ने से पहले टिकट ख़रीदें | 上车前请先买票
The entrance is at {s}. | La entrada está en $1!. | प्रवेश द्वार $1! पर है। | 入口在 $1!。
You are at the entrance. | Está en la entrada. | आप प्रवेश द्वार पर हैं। | 您已到入口。
You are going away from the entrance. | Se está alejando de la entrada. | आप प्रवेश द्वार से दूर जा रहे हैं। | 您正在远离入口。
This phone has no voice for this language yet. | Este teléfono aún no tiene voz para este idioma. | इस फ़ोन में इस भाषा की आवाज़ नहीं है। | 此手机还没有这种语言的语音。
Add it in the phone settings, under Text-to-speech. | Agréguela en los ajustes del teléfono, en Texto a voz. | फ़ोन की सेटिंग में Text-to-speech से जोड़ें। | 请在手机设置的“文字转语音”中添加。
You are near {s} | Está cerca de $1 | आप $1 के पास हैं | 您在 $1 附近
You are near {s}. | Está cerca de $1. | आप $1 के पास हैं। | 您在 $1 附近。
This may be off by {s}. | Puede haber un error de $1!. | इसमें $1! तक का फ़र्क़ हो सकता है। | 误差可能有 $1!。
The nearest station | La estación más cercana | सबसे नज़दीकी स्टेशन | 最近的车站
The nearest station is {s}, {n} min walk. | La estación más cercana es $1, a $2 min a pie. | सबसे नज़दीकी स्टेशन $1 है, $2 मिनट पैदल। | 最近的车站是 $1，步行 $2 分钟。
The middle of the station | El centro de la estación | स्टेशन का बीच | 车站中心
Other stations near you | Otras estaciones cerca de usted | आपके पास दूसरे स्टेशन | 您附近的其他车站
Tell someone where I am | Decir a alguien dónde estoy | किसी को बताएँ मैं कहाँ हूँ | 告诉别人我在哪里
I am near | Estoy cerca de | मैं इसके पास हूँ: | 我在这附近：
I am inside a station | Estoy dentro de una estación | मैं स्टेशन के अंदर हूँ | 我在车站里面
Inside a station? | ¿Dentro de una estación? | स्टेशन के अंदर हैं? | 在车站里面？
Read the name on the wall and pick it here. | Lea el nombre en la pared y elíjalo aquí. | दीवार पर लिखा नाम पढ़ें और यहाँ चुनें। | 看墙上的站名，在这里选择。
In danger? Call | ¿En peligro? Llame al | ख़तरे में हैं? कॉल करें | 有危险？请拨打
Account | Cuenta | खाता | 账户
Optional. The app works without an account. Log in to keep your saved trips, home, work and settings when you change phones. | Opcional. La app funciona sin cuenta. Inicie sesión para conservar sus viajes guardados, su casa, su trabajo y sus ajustes al cambiar de teléfono. | यह ज़रूरी नहीं है। ऐप बिना खाते के भी चलता है। फ़ोन बदलने पर सेव की गई यात्राएँ, घर, काम की जगह और सेटिंग बनी रहें, इसके लिए लॉग इन करें। | 可选。没有账户也能使用本应用。登录后，换手机时可保留已存行程、家、工作地点和设置。
Continue with Google | Continuar con Google | Google से जारी रखें | 使用 Google 继续
Logging in… | Iniciando sesión… | लॉग इन हो रहा है… | 正在登录…
Logged in as | Sesión iniciada como | इस खाते से लॉग इन हैं | 已登录：
Your trips, home, work and settings are saved in your account. | Sus viajes, su casa, su trabajo y sus ajustes están guardados en su cuenta. | आपकी यात्राएँ, घर, काम की जगह और सेटिंग आपके खाते में सेव हैं। | 您的行程、家、工作地点和设置已保存在账户中。
Not saved yet. It will try again when you have internet. | Aún no se ha guardado. Se intentará de nuevo cuando tenga internet. | अभी सेव नहीं हुआ। इंटरनेट आने पर फिर कोशिश होगी। | 尚未保存。联网后会再试。
Log out | Cerrar sesión | लॉग आउट | 退出登录
Delete account | Eliminar cuenta | खाता मिटाएँ | 删除账户
Privacy | Privacidad | निजता | 隐私
Logging in needs internet. | Para iniciar sesión se necesita internet. | लॉग इन के लिए इंटरनेट चाहिए। | 登录需要联网。
You are not logged in. Nothing was changed. | No ha iniciado sesión. No se cambió nada. | आप लॉग इन नहीं हैं। कुछ नहीं बदला। | 您没有登录。没有任何更改。
Log in did not finish. Open N-Indicator where you started and try again there. | No se terminó de iniciar sesión. Abra N-Indicator donde empezó e inténtelo allí. | लॉग इन पूरा नहीं हुआ। N-Indicator वहीं खोलें जहाँ से शुरू किया था और फिर कोशिश करें। | 登录未完成。请在最初的地方打开 N-Indicator 再试。
Log in did not finish. Try again. | No se terminó de iniciar sesión. Inténtelo de nuevo. | लॉग इन पूरा नहीं हुआ। फिर कोशिश करें। | 登录未完成。请重试。
You were logged out. Your trips are still on this phone. | Se cerró su sesión. Sus viajes siguen en este teléfono. | आप लॉग आउट हो गए। आपकी यात्राएँ इस फ़ोन में हैं। | 您已被退出登录。行程仍在此手机上。
You are logged out. Your trips are still on this phone. | Ha cerrado la sesión. Sus viajes siguen en este teléfono. | आप लॉग आउट हैं। आपकी यात्राएँ इस फ़ोन में हैं। | 您已退出登录。行程仍在此手机上。
Delete your account? | ¿Eliminar su cuenta? | क्या खाता मिटाना है? | 删除您的账户？
This deletes your account and everything saved in it, for good. What is on this phone stays here. | Esto elimina para siempre su cuenta y todo lo guardado en ella. Lo que está en este teléfono se queda aquí. | इससे आपका खाता और उसमें सेव सब कुछ हमेशा के लिए मिट जाएगा। जो इस फ़ोन में है, वह यहीं रहेगा। | 这会永久删除您的账户和其中保存的所有内容。此手机上的内容会保留。
Keep my account | Conservar mi cuenta | खाता रहने दें | 保留账户
Delete for good | Eliminar para siempre | हमेशा के लिए मिटाएँ | 永久删除
Your account is deleted. | Su cuenta fue eliminada. | आपका खाता मिटा दिया गया। | 您的账户已删除。
Please log in again. | Inicie sesión de nuevo. | फिर से लॉग इन करें। | 请重新登录。
This did not work. Check your internet and try again. | No funcionó. Revise su internet e inténtelo de nuevo. | यह नहीं हो पाया। इंटरनेट देखें और फिर कोशिश करें। | 没有成功。请检查网络后重试。
Work | Trabajo | काम | 工作
Set my work | Guardar mi trabajo | काम की जगह सेट करें | 设置工作地点
Where is work? | ¿Dónde está su trabajo? | काम की जगह कहाँ है? | 工作地点在哪里？
Home → Work | Casa → Trabajo | घर → काम | 家 → 工作
Work → Home | Trabajo → Casa | काम → घर | 工作 → 家
Set my home, for the way back | Guardar mi casa, para volver | घर सेट करें, वापसी के लिए | 设置我的家，用于回程
Set my home | Guardar mi casa | घर सेट करें | 设置我的家
Home, for the way back | Casa, para volver | घर, वापसी के लिए | 家，用于回程
Where is home? | ¿Dónde está su casa? | घर कहाँ है? | 家在哪里？
Which station are you in? | ¿En qué estación está? | आप किस स्टेशन में हैं? | 您在哪个车站？
Type the name on the station wall. | Escriba el nombre que ve en la pared. | दीवार पर लिखा नाम टाइप करें। | 输入车站墙上的站名。
Take me home | Llévame a casa | घर ले चलें | 带我回家
{s}: about {n} min | $1: unos $2 min | $1: लगभग $2 मिनट | $1：约 $2 分钟
{s}: about {n} min. {s} from {s} at {t} | $1: unos $2 min. $3! desde $4 a las $5 | $1: लगभग $2 मिनट। $3!, $4 से $5 पर | $1：约 $2 分钟。$3!，$5 从 $4 出发
You are close to home. | Está cerca de casa. | आप घर के पास हैं। | 您离家很近。
{s}: {n} ft. | $1: $2 ft. | $1: $2 फ़ुट। | $1：$2 英尺。
{s}: {n} mi. | $1: $2 mi. | $1: $2 मील। | $1：$2 英里。
No way home found right now: {s}. | No se encontró ruta a casa ahora: $1. | अभी घर का रास्ता नहीं मिला: $1। | 现在找不到回家的路：$1。
Next trains here | Próximos trenes aquí | यहाँ की अगली ट्रेनें | 这里的下一班列车
No trains in the next hour. | No hay trenes en la próxima hora. | अगले एक घंटे में ट्रेन नहीं। | 未来一小时没有列车。
Your trip now | Su viaje ahora | आपकी अभी की यात्रा | 您当前的行程
Open | Abrir | खोलें | 打开
Leaves {s} at {t}, in {n} min. | Sale de $1 a las $2, en $3 min. | $1 से $2 पर, $3 मिनट में। | $2 从 $1 出发，还有 $3 分钟。
At {t}, in {n} min. | A las $1, en $2 min. | $1 पर, $2 मिनट में। | $1，还有 $2 分钟。
{n} more stops. | Faltan $1 paradas. | $1 स्टॉप बाकी। | 还有 $1 站。
Next: {s}. | Siguiente: $1. | अगला: $1। | 下一站：$1。
Get off at the next stop: {s} | Baje en la próxima parada: $1 | अगले स्टॉप पर उतरें: $1 | 下一站下车：$1
Get off at the next stop: {s}. | Baje en la próxima parada: $1. | अगले स्टॉप पर उतरें: $1। | 下一站下车：$1。
Get off at {s} at {t}. | Baje en $1 a las $2. | $2 पर $1 उतरें। | $2 在 $1 下车。
Get ready. | Prepárese. | तैयार रहें। | 请准备。
Change here. | Haga transbordo aquí. | यहाँ ट्रेन बदलें। | 在这里换乘。
Take the {s} from {s} at {t}. | Tome el $1! de $2 a las $3. | $2 से $3 पर $1! लें। | $3 从 $2 乘 $1!。
It is marked {s}. | Dice $1. | उस पर $1 लिखा है। | 标有 $1。
You are at {s} | Está en $1 | आप $1 पर हैं | 您在 $1
Now walk to {s}. | Ahora camine a $1. | अब $1 तक पैदल जाएँ। | 现在步行到 $1。
You have arrived at {s}. | Llegó a $1. | आप $1 पहुँच गए। | 您已到达 $1。
Leave the station by {s}. | Salga de la estación por $1!. | $1! से बाहर निकलें। | 从 $1! 出站。
Follow the exit signs. | Siga los carteles de salida. | निकास के बोर्ड देखें। | 跟随出口标牌。
Still to come | Lo que falta | अभी बाकी | 接下来
{s} {t} → {s} {t} | $1 $2 → $3 $4 | $1 $2 → $3 $4 | $1 $2 → $3 $4
Arrives {t}, {s}. | Llega $1, $2. | $1 पर पहुँच, $2। | $1 到达，$2。
Arrives {t}. | Llega $1. | $1 पर पहुँच। | $1 到达。
Show me the entrance | Muéstreme la entrada | प्रवेश द्वार दिखाएँ | 告诉我入口在哪里
Plans changed? | ¿Cambio de planes? | योजना बदली? | 计划有变？
I missed the train | Perdí el tren | ट्रेन छूट गई | 我错过了列车
I missed my stop | Me pasé de mi parada | मेरा स्टॉप छूट गया | 我坐过站了
Problem on this line | Problema en esta línea | इस लाइन में दिक़्क़त | 这条线路有问题
End this trip | Terminar este viaje | यात्रा ख़त्म करें | 结束此行程
Use the new way | Usar la ruta nueva | नया रास्ता लें | 使用新路线
Keep my trip | Seguir con mi viaje | मेरी यात्रा रखें | 保留原行程
New way: | Ruta nueva: | नया रास्ता: | 新路线：
There is no other way right now. | No hay otra ruta ahora. | अभी दूसरा रास्ता नहीं है। | 现在没有其他路线。
Which stop are you at, or coming to? | ¿En qué parada está, o a cuál llega? | आप किस स्टॉप पर हैं, या कौन सा आ रहा है? | 您在哪一站，或快到哪一站？
{s} is the last stop of this train. | $1 es la última parada de este tren. | $1 इस ट्रेन का आख़िरी स्टॉप है। | $1 是这班车的终点站。
From {s} | Desde $1 | $1 से | 从 $1 出发
From {s}. | Desde $1. | $1 से। | 从 $1 出发。
From {s}, without the {s} | Desde $1, sin el $2! | $1 से, $2! के बिना | 从 $1 出发，不乘 $2!
From {s}, without the {s}. | Desde $1, sin el $2!. | $1 से, $2! के बिना। | 从 $1 出发，不乘 $2!。
Get off at {s}, without the {s} | Baje en $1, sin el $2! | $1 पर उतरें, $2! के बिना | 在 $1 下车，不乘 $2!
Get off at {s}, without the {s}. | Baje en $1, sin el $2!. | $1 पर उतरें, $2! के बिना। | 在 $1 下车，不乘 $2!。
There is no other way from {s} without the {s}. | No hay otra ruta desde $1 sin el $2!. | $1 से $2! के बिना कोई रास्ता नहीं। | 从 $1 出发，不乘 $2! 就没有其他路线。
Staying on is best. | Es mejor seguir en él. | इसी में रहना बेहतर है। | 继续乘坐最好。
{t} from {s}. | $1 desde $2. | $1, $2 से। | $1 从 $2 出发。
{t} from {s}. Arrives {t}. | $1 desde $2. Llega $3. | $1, $2 से। $3 पर पहुँच। | $1 从 $2 出发。$3 到达。
{t} from {s}, then | $1 desde $2, luego | $1, $2 से, फिर | $1 从 $2 出发，然后
You will miss your change | Perderá su transbordo | आपका बदलाव छूट जाएगा | 您会赶不上换乘
You will miss your change. | Perderá su transbordo. | आपका बदलाव छूट जाएगा। | 您会赶不上换乘。
Your train reaches {s} at {t}, and the {s} leaves at {t}. | Su tren llega a $1 a las $2, y el $3! sale a las $4. | आपकी ट्रेन $2 पर $1 पहुँचेगी, और $3! $4 पर निकलेगी। | 您的列车 $2 到 $1，而 $3! 在 $4 出发。
Are you still at {s}? | ¿Sigue en $1? | क्या आप अभी $1 पर हैं? | 您还在 $1 吗？
Are you still at {s}?. | ¿Sigue en $1? | क्या आप अभी $1 पर हैं? | 您还在 $1 吗？
It looks like you missed the train. | Parece que perdió el tren. | लगता है ट्रेन छूट गई। | 您似乎错过了列车。
You went past {s} | Se pasó de $1 | आप $1 से आगे निकल गए | 您已坐过 $1
You went past {s}. | Se pasó de $1. | आप $1 से आगे निकल गए। | 您已坐过 $1。
You are near {s}. Get off there. | Está cerca de $1. Baje allí. | आप $1 के पास हैं। वहाँ उतरें। | 您在 $1 附近。请在那里下车。
There is a faster way now | Ahora hay una ruta más rápida | अब तेज़ रास्ता है | 现在有更快的路线
There is a faster way now. | Ahora hay una ruta más rápida. | अब तेज़ रास्ता है। | 现在有更快的路线。
Your train is late or slow. | Su tren va tarde o lento. | आपकी ट्रेन देर से या धीमी है। | 您的列车晚点或较慢。
This one gets there {n} min sooner. | Este llega $1 min antes. | यह $1 मिनट पहले पहुँचेगी। | 这条路线早到 $1 分钟。
Bus and train together | Autobús y tren juntos | बस और ट्रेन साथ में | 巴士加火车
Bus times are printed times, and buses can run late in traffic. | Los horarios de autobús son los publicados, y el tráfico puede retrasarlos. | बस के समय छपे हुए समय हैं, और ट्रैफ़िक में बसें देर कर सकती हैं। | 巴士时间为印刷时刻表时间，遇堵车可能晚到。
Leave a little early. | Salga un poco antes. | थोड़ा पहले निकलें। | 请提前一点出发。
Plan ahead | Planear con tiempo | पहले से योजना | 提前计划
My usual trip | Mi viaje habitual | मेरी रोज़ की यात्रा | 我的常用行程
A warning before you leave | Un aviso antes de salir | निकलने से पहले चेतावनी | 出发前提醒
Planned changes | Cambios previstos | तय बदलाव | 计划变更
Weekend work, or any date | Obras de fin de semana o de otra fecha | सप्ताहांत का काम, या कोई भी तारीख़ | 周末施工，或任意日期
Send feedback | Enviar comentarios | राय भेजें | 发送反馈
A problem or an idea | Un problema o una idea | कोई समस्या या सुझाव | 问题或想法
Pick the days and the time, and get a warning when your lines have a problem. | Elija los días y la hora, y reciba un aviso cuando sus líneas tengan un problema. | दिन और समय चुनें, और आपकी लाइनों में दिक़्क़त होने पर चेतावनी पाएँ। | 选择日期和时间，您的线路有问题时会提醒您。
Your phone checks your lines before you leave and warns you when there is a problem. | Su teléfono revisa sus líneas antes de salir y le avisa si hay un problema. | निकलने से पहले आपका फ़ोन आपकी लाइनें देखता है और दिक़्क़त होने पर चेतावनी देता है। | 手机会在您出发前检查线路，有问题时提醒您。
This works with the app closed. | Funciona con la app cerrada. | यह ऐप बंद होने पर भी चलता है। | 应用关闭时也有效。
The app checks your lines before you leave and shows it at the top of the first screen. | La app revisa sus líneas antes de salir y lo muestra arriba en la primera pantalla. | निकलने से पहले ऐप आपकी लाइनें देखता है और पहली स्क्रीन पर सबसे ऊपर दिखाता है। | 应用会在您出发前检查线路，并显示在首页顶部。
It can warn you only while it is open on this phone. | Solo puede avisarle mientras está abierta en este teléfono. | यह इस फ़ोन पर खुला होने पर ही चेतावनी दे सकता है। | 只有在此手机上打开时才能提醒您。
The Android app also warns you when it is closed. | La app de Android también avisa cuando está cerrada. | Android ऐप बंद होने पर भी चेतावनी देता है। | Android 应用在关闭时也会提醒您。
Use {s} instead | Usar $1 | इसकी जगह $1 रखें | 改用 $1
Days | Días | दिन | 日期
I leave at | Salgo a las | मैं निकलता हूँ | 出发时间
I go back at (leave empty for no way back) | Vuelvo a las (vacío si no hay regreso) | वापसी का समय (वापसी न हो तो खाली छोड़ें) | 返回时间（不返回则留空）
Check this long before | Revisar con esta antelación | इतना पहले देखें | 提前多久检查
Tell me also when all is well | Avisarme también cuando todo va bien | सब ठीक हो तब भी बताएँ | 一切正常时也告诉我
One message for each trip, so you know the check was made. | Un mensaje por viaje, para saber que se revisó. | हर यात्रा का एक संदेश, ताकि पता चले कि जाँच हुई। | 每个行程一条消息，让您知道已经检查过。
Turn off | Desactivar | बंद करें | 关闭
Save | Guardar | सेव करें | 保存
It follows the notices of the MTA and PATH. | Sigue los avisos de la MTA y de PATH. | यह MTA और PATH की सूचनाएँ देखता है। | 依据 MTA 和 PATH 的通知。
NJ Transit and buses are not checked. | No se revisan NJ Transit ni los autobuses. | NJ Transit और बसें नहीं देखी जातीं। | 不检查 NJ Transit 和巴士。
A delay that nobody has reported yet cannot be shown. | No se puede mostrar un retraso que nadie ha anunciado. | जिस देरी की सूचना अभी नहीं आई, वह दिख नहीं सकती। | 还没有人报告的延误无法显示。
Pick at least one day. | Elija al menos un día. | कम से कम एक दिन चुनें। | 请至少选择一天。
Problem on your usual trip | Problema en su viaje habitual | आपकी रोज़ की यात्रा में दिक़्क़त | 您的常用行程有问题
Your usual trip looks fine | Su viaje habitual va bien | आपकी रोज़ की यात्रा ठीक दिख रही है | 您的常用行程看起来正常
Your usual trip | Su viaje habitual | आपकी रोज़ की यात्रा | 您的常用行程
No problems are reported right now. | No hay problemas anunciados ahora. | अभी किसी दिक़्क़त की सूचना नहीं है। | 现在没有报告问题。
Your usual trip was not checked | No se revisó su viaje habitual | आपकी रोज़ की यात्रा की जाँच नहीं हो पाई | 您的常用行程没有检查
There was no internet. Open the app before you leave. | No había internet. Abra la app antes de salir. | इंटरनेट नहीं था। निकलने से पहले ऐप खोलें। | 当时没有网络。出发前请打开应用。
PATH shows delays right now. | PATH muestra retrasos ahora. | PATH पर अभी देरी दिख रही है। | PATH 现在有延误。
This page cannot read the notices. | Esta página no puede leer los avisos. | यह पेज सूचनाएँ नहीं पढ़ सकता। | 本页无法读取通知。
They show in the Android app and on the website. | Se ven en la app de Android y en el sitio web. | वे Android ऐप और वेबसाइट पर दिखती हैं। | 通知在 Android 应用和网站上显示。
Planned work needs internet. | Los cambios previstos necesitan internet. | तय काम देखने के लिए इंटरनेट चाहिए। | 查看计划施工需要联网。
Loading the notices… | Cargando los avisos… | सूचनाएँ लोड हो रही हैं… | 正在加载通知…
Another date | Otra fecha | दूसरी तारीख़ | 其他日期
Your trip on {s} | Su viaje el $1 | $1 को आपकी यात्रा | 您在 $1 的行程
1 planned change on this trip. | 1 cambio previsto en este viaje. | इस यात्रा में 1 तय बदलाव। | 此行程有 1 项计划变更。
{n} planned changes on this trip. | $1 cambios previstos en este viaje. | इस यात्रा में $1 तय बदलाव। | 此行程有 $1 项计划变更。
No planned changes found for this trip. | No se encontraron cambios previstos para este viaje. | इस यात्रा में कोई तय बदलाव नहीं मिला। | 没有找到此行程的计划变更。
Find a way without the {s} | Buscar una ruta sin el $1! | $1! के बिना रास्ता ढूँढें | 找一条不乘 $1! 的路线
All other lines | Las demás líneas | बाकी सभी लाइनें | 所有其他线路
No other planned changes found for this day. | No se encontraron otros cambios previstos para este día. | इस दिन कोई और तय बदलाव नहीं मिला। | 这一天没有找到其他计划变更。
{n} smaller notices | $1 avisos menores | $1 छोटी सूचनाएँ | $1 条较小的通知
These are the MTA's notices for the subway, LIRR and Metro-North. | Son los avisos de la MTA para el metro, el LIRR y Metro-North. | ये सबवे, LIRR और Metro-North के लिए MTA की सूचनाएँ हैं। | 这些是 MTA 关于地铁、LIRR 和 Metro-North 的通知。
It can add more until the day itself, and the times in this app do not include them. | Puede añadir más hasta ese mismo día, y los horarios de esta app no los incluyen. | उस दिन तक और सूचनाएँ जुड़ सकती हैं, और इस ऐप के समय में वे शामिल नहीं हैं। | 当天之前可能还会增加，本应用的时间未计入这些变更。
PATH planned changes | Cambios previstos de PATH | PATH के तय बदलाव | PATH 计划变更
Without the {s} | Sin el $1! | $1! के बिना | 不乘 $1!
There is no other way without the {s}. | No hay otra ruta sin el $1!. | $1! के बिना कोई और रास्ता नहीं है। | 不乘 $1! 就没有其他路线。
Planned work this weekend | Obras previstas este fin de semana | इस सप्ताहांत तय काम | 本周末计划施工
1 change on this trip | 1 cambio en este viaje | इस यात्रा में 1 बदलाव | 此行程有 1 项变更
{n} changes on this trip | $1 cambios en este viaje | इस यात्रा में $1 बदलाव | 此行程有 $1 项变更
Tell Deepak what went wrong, or what you wish the app did. | Cuéntele a Deepak qué falló o qué le gustaría que hiciera la app. | दीपक को बताएँ कि क्या ग़लत हुआ, या आप ऐप में क्या चाहते हैं। | 告诉 Deepak 哪里有问题，或您希望应用有什么功能。
Something is wrong | Algo está mal | कुछ ग़लत है | 有问题
An idea | Una idea | एक सुझाव | 想法
Something else | Otra cosa | कुछ और | 其他
Your message | Su mensaje | आपका संदेश | 您的消息
Which trip or screen was it? | ¿Qué viaje o pantalla era? | कौन सी यात्रा या स्क्रीन थी? | 哪个行程或界面？
Send | Enviar | भेजें | 发送
Your message goes to the developer with the app version, the kind of phone and the language. | Su mensaje llega al desarrollador con la versión de la app, el tipo de teléfono y el idioma. | आपका संदेश ऐप के वर्शन, फ़ोन के प्रकार और भाषा के साथ डेवलपर को जाता है। | 消息会连同应用版本、手机类型和语言发送给开发者。
Your name, account and location are not sent, so please do not write private things. | No se envían su nombre, su cuenta ni su ubicación, así que no escriba cosas privadas. | आपका नाम, खाता और लोकेशन नहीं भेजे जाते, इसलिए निजी बातें न लिखें। | 不会发送您的姓名、账户和位置，所以请不要写私人内容。
It is deleted after 180 days. | Se borra a los 180 días. | यह 180 दिन बाद मिटा दिया जाता है। | 180天后删除。
Write a few words first. | Escriba primero unas palabras. | पहले कुछ शब्द लिखें। | 请先写几个字。
This needs internet. Your message stays here until you send it. | Esto necesita internet. Su mensaje queda aquí hasta que lo envíe. | इसके लिए इंटरनेट चाहिए। भेजने तक संदेश यहीं रहेगा। | 需要联网。您的消息会保留在这里直到发送。
That is many messages in a short time. Try again in an hour. | Son muchos mensajes en poco tiempo. Inténtelo en una hora. | कम समय में बहुत संदेश हो गए। एक घंटे बाद कोशिश करें। | 短时间内消息太多。请一小时后再试。
Thank you. | Gracias. | धन्यवाद। | 谢谢。
Your message was sent. | Su mensaje fue enviado. | आपका संदेश भेज दिया गया। | 您的消息已发送。
Today | Hoy | आज | 今天
Show the steps | Ver los pasos | चरण दिखाएँ | 显示步骤
{n} min walk in all | $1 min a pie en total | कुल $1 मिनट पैदल | 共步行 $1 分钟
1 smaller notice | 1 aviso menor | 1 छोटी सूचना | 1 条较小的通知
Every day | Todos los días | हर दिन | 每一天
Choose where you are and where you go. The app shows the next trains, when you arrive and what it costs. | Elija dónde está y adónde va. La app muestra los próximos trenes, la hora de llegada y el precio. | चुनें कि आप कहाँ हैं और कहाँ जाना है। ऐप अगली ट्रेनें, पहुँचने का समय और किराया दिखाता है। | 选择您在哪里、要去哪里。应用会显示下一班列车、到达时间和费用。
Every train in one app | Todos los trenes en una app | सारी ट्रेनें एक ऐप में | 所有列车，一个应用
Subway, PATH, NJ Transit, LIRR, Metro-North, city buses, NYC Ferry and Citi Bike. | Metro, PATH, NJ Transit, LIRR, Metro-North, autobuses, NYC Ferry y Citi Bike. | सबवे, PATH, NJ Transit, LIRR, Metro-North, शहर की बसें, NYC Ferry और Citi Bike। | 地铁、PATH、NJ Transit、LIRR、Metro-North、市内巴士、NYC Ferry 和 Citi Bike。
Live times and delays | Horas en vivo y retrasos | लाइव समय और देरी | 实时时间和延误
Live means the time comes from the railroad or the bus right now. Every other time is from the printed timetable. NJ Transit has printed times only. | En vivo significa que la hora viene ahora mismo del ferrocarril o del autobús. Las demás horas son del horario publicado. NJ Transit solo tiene horarios publicados. | लाइव का मतलब है कि समय अभी सीधे रेलवे या बस से आ रहा है। बाकी हर समय छपी समय-सारणी से है। NJ Transit का सिर्फ़ छपा हुआ समय है। | “实时”表示时间此刻直接来自铁路或巴士。其他时间均来自印刷时刻表。NJ Transit 只有印刷时刻表时间。
Compare the fastest trip and the shortest one. When it helps, a bus and a train are joined in one trip. | Compare el viaje más rápido y el más corto. Cuando conviene, une un autobús y un tren en un solo viaje. | सबसे तेज़ और सबसे छोटी यात्रा की तुलना करें। फ़ायदा हो तो बस और ट्रेन एक ही यात्रा में जुड़ जाती हैं। | 比较最快和最短的行程。有帮助时，会把巴士和火车组合成一个行程。
Type any address | Escriba cualquier dirección | कोई भी पता लिखें | 输入任意地址
The app finds the best station near it and shows the walk. It knows New York City addresses even without internet. | La app busca la mejor estación cercana y muestra la caminata. Conoce las direcciones de Nueva York incluso sin internet. | ऐप पास का सबसे अच्छा स्टेशन ढूँढकर पैदल रास्ता दिखाता है। न्यूयॉर्क शहर के पते इसे बिना इंटरनेट के भी पता हैं। | 应用会找到附近最合适的车站并显示步行路线。没有网络也能识别纽约市的地址。
Works without internet | Funciona sin internet | बिना इंटरनेट के चलता है | 无需网络
Timetables, routes, the map and fares are saved in the app. Only live times and notices need internet. | Los horarios, las rutas, el mapa y las tarifas están guardados en la app. Solo las horas en vivo y los avisos necesitan internet. | समय-सारणी, रास्ते, नक्शा और किराया ऐप में ही हैं। सिर्फ़ लाइव समय और सूचनाओं को इंटरनेट चाहिए। | 时刻表、路线、地图和票价都保存在应用中。只有实时时间和通知需要联网。
Rail map | Mapa de trenes | रेल नक्शा | 铁路图
See every line on one map, with the famous places. Your trip can be drawn on it. | Vea todas las líneas en un mapa, con los lugares famosos. Su viaje se puede dibujar en él. | सारी लाइनें और मशहूर जगहें एक नक्शे पर देखें। आपकी यात्रा भी उस पर दिख सकती है। | 在一张图上查看所有线路和著名景点。您的行程也可以画在上面。
Finding your way | Encontrar el camino | रास्ता ढूँढना | 找路
The right entrance | La entrada correcta | सही प्रवेश द्वार | 正确的入口
An arrow points to the entrance for your train and counts down the distance. It also says if you will make it. | Una flecha señala la entrada para su tren y muestra la distancia. También dice si llegará a tiempo. | तीर आपकी ट्रेन के प्रवेश द्वार की ओर दिखाता है और दूरी बताता है। यह भी बताता है कि ट्रेन मिलेगी या नहीं। | 箭头指向您要坐的列车入口，并显示剩余距离。还会告诉您能否赶上。
One button shows where you are, the nearest stations and the way home. | Un botón muestra dónde está, las estaciones más cercanas y el camino a casa. | एक बटन बताता है कि आप कहाँ हैं, पास के स्टेशन कौन से हैं और घर का रास्ता क्या है। | 一个按钮显示您在哪里、最近的车站和回家的路。
Follow your trip | Seguir su viaje | यात्रा के साथ-साथ | 跟随行程
Start a trip and the app says when to change and where to get off. If plans change, it finds a new way. | Empiece un viaje y la app dice cuándo cambiar y dónde bajar. Si cambian los planes, busca otra ruta. | यात्रा शुरू करें और ऐप बताएगा कि कब बदलना है और कहाँ उतरना है। योजना बदले तो नया रास्ता ढूँढता है। | 开始行程后，应用会告诉您何时换乘、在哪里下车。计划有变时会找新路线。
The phone can say each step in English, Spanish, Hindi or Chinese. | El teléfono puede decir cada paso en inglés, español, hindi o chino. | फ़ोन हर क़दम अंग्रेज़ी, स्पेनिश, हिन्दी या चीनी में बोल सकता है। | 手机可以用英语、西班牙语、印地语或中文说出每一步。
Know before you go | Antes de salir | निकलने से पहले | 出发前先知道
Save your trip to work. Before you leave, the app checks your lines and warns you when there is a problem. On Android this works with the app closed. | Guarde su viaje al trabajo. Antes de salir, la app revisa sus líneas y le avisa si hay un problema. En Android funciona con la app cerrada. | काम की यात्रा सेव करें। निकलने से पहले ऐप आपकी लाइनें देखता है और दिक़्क़त होने पर बताता है। Android पर यह ऐप बंद होने पर भी चलता है। | 保存上班行程。应用会在您出发前检查线路，有问题时提醒您。在 Android 上，应用关闭时也有效。
See the planned work for the weekend or any date, and find a way around it. | Vea las obras previstas para el fin de semana u otra fecha, y busque una ruta alternativa. | सप्ताहांत या किसी भी तारीख़ का तय काम देखें, और उससे बचने का रास्ता ढूँढें। | 查看周末或任意日期的计划施工，并找到绕行路线。
Trip alerts | Avisos de viaje | यात्रा अलर्ट | 行程提醒
Get told when to leave, where to get off and when the last good train goes. On iPhone the app shows the time to set in the Clock app. | Reciba avisos de cuándo salir, dónde bajar y cuándo pasa el último buen tren. En iPhone la app muestra la hora para poner en Reloj. | कब निकलना है, कहाँ उतरना है और आख़िरी अच्छी ट्रेन कब है, यह बताया जाता है। iPhone पर ऐप वह समय दिखाता है जो घड़ी ऐप में लगाना है। | 提醒您何时出发、在哪里下车、最后一班合适的列车何时开出。在 iPhone 上，应用会显示需要在“时钟”中设置的时间。
Fares and taxi | Tarifas y taxi | किराया और टैक्सी | 票价和出租车
See the price of each trip, and compare it with a yellow taxi. | Vea el precio de cada viaje y compárelo con un taxi amarillo. | हर यात्रा का किराया देखें, और पीली टैक्सी से तुलना करें। | 查看每个行程的价格，并与黄色出租车比较。
For everyone | Para todos | सबके लिए | 适合每个人
Step-free trips | Viajes sin escalones | बिना सीढ़ी की यात्रा | 无障碍行程
Tap the wheelchair button to use only stations with elevators. The app shows subway elevators that are out of service. | Toque el botón de la silla de ruedas para usar solo estaciones con ascensor. La app muestra los ascensores del metro que no funcionan. | सिर्फ़ लिफ़्ट वाले स्टेशनों के लिए व्हीलचेयर बटन दबाएँ। ऐप सबवे की बंद लिफ़्टें भी दिखाता है। | 点轮椅按钮，只使用有电梯的车站。应用会显示停用的地铁电梯。
Rider reports | Avisos de pasajeros | यात्रियों की सूचनाएँ | 乘客报告
Say that a station is crowded, an entrance is closed or an elevator is broken. Others see it when a second person says the same. | Avise que una estación está llena, una entrada cerrada o un ascensor roto. Los demás lo ven cuando otra persona dice lo mismo. | बताएँ कि स्टेशन पर भीड़ है, प्रवेश द्वार बंद है या लिफ़्ट ख़राब है। दूसरा व्यक्ति भी यही कहे तो सबको दिखता है। | 报告车站拥挤、入口关闭或电梯故障。另一个人报告相同情况后，其他人会看到。
Your things | Sus cosas | आपकी चीज़ें | 您的内容
Home, work and saved trips | Casa, trabajo y viajes guardados | घर, काम और सेव की गई यात्राएँ | 家、工作地点和已存行程
Your usual places are one tap away. Tap the star to save a trip. | Sus lugares de siempre están a un toque. Toque la estrella para guardar un viaje. | आपकी रोज़ की जगहें एक टैप पर। यात्रा सेव करने के लिए तारे पर टैप करें। | 常用地点一点就到。点星标保存行程。
The first screen, or Menu | La primera pantalla, o Menú | पहली स्क्रीन, या मेन्यू | 首屏，或菜单
New York trains, made simple | Los trenes de Nueva York, más fáciles | न्यूयॉर्क की ट्रेनें, अब आसान | 纽约列车，简单好用
Opening N-Indicator… | Abriendo N-Indicator… | N-Indicator खुल रहा है… | 正在打开 N-Indicator…
Your saved trips come back on a new phone | Sus viajes guardados vuelven en un teléfono nuevo | नए फ़ोन पर सेव की गई यात्राएँ वापस मिलती हैं | 换新手机后，已存行程会自动恢复
Home and work are one tap away | Casa y trabajo, a un toque | घर और काम बस एक टैप दूर | 回家、上班，一点即查
We never keep where you have been | Nunca guardamos dónde ha estado | आप कहाँ गए थे, यह हम कभी नहीं रखते | 我们从不记录您去过哪里
New here? Your account is made the first time you log in. | ¿Es nuevo? Su cuenta se crea la primera vez que inicia sesión. | पहली बार? पहले लॉग इन पर आपका खाता अपने आप बन जाता है। | 第一次使用？首次登录时会自动创建账户。
or | o | या | 或
Email address | Correo electrónico | ईमेल पता | 邮箱地址
Continue | Continuar | जारी रखें | 继续
Continue with email | Continuar con correo | ईमेल से जारी रखें | 使用邮箱继续
We send you a code. There is no password to remember. | Le enviamos un código. No hay contraseña que recordar. | हम आपको एक कोड भेजते हैं। कोई पासवर्ड याद नहीं रखना। | 我们会发送验证码，无需记住密码。
We keep your name, email, saved trips and settings. Never where you have been. | Guardamos su nombre, correo, viajes guardados y ajustes. Nunca dónde ha estado. | हम आपका नाम, ईमेल, सेव की गई यात्राएँ और सेटिंग रखते हैं। आप कहाँ गए थे, यह कभी नहीं। | 我们保存您的姓名、邮箱、已存行程和设置，从不记录您去过哪里。
Continue without an account | Continuar sin cuenta | बिना खाते के जारी रखें | 不登录，继续使用
Check your email | Revise su correo | अपना ईमेल देखें | 请查看邮箱
We sent a code of 6 digits to | Enviamos un código de 6 dígitos a | हमने 6 अंकों का कोड यहाँ भेजा है: | 我们已将 6 位验证码发送到
Your code | Su código | आपका कोड | 验证码
The code works for 10 minutes. If you cannot find the email, look in spam. | El código sirve durante 10 minutos. Si no encuentra el correo, busque en spam. | कोड 10 मिनट तक चलता है। ईमेल न मिले तो स्पैम में देखें। | 验证码 10 分钟内有效。如果找不到邮件，请查看垃圾邮件。
Send a new code | Enviar otro código | नया कोड भेजें | 重新发送验证码
New code in {n} s | Otro código en $1 s | नया कोड $1 सेकंड में | $1 秒后可重新发送
Use another email | Usar otro correo | दूसरा ईमेल इस्तेमाल करें | 使用其他邮箱
You are logged in | Ha iniciado sesión | आप लॉग इन हैं | 您已登录
See my account | Ver mi cuenta | मेरा खाता देखें | 查看我的账户
One moment. | Un momento. | एक पल रुकें। | 请稍候。
Sending the code… | Enviando el código… | कोड भेजा जा रहा है… | 正在发送验证码…
Type your email address. | Escriba su correo electrónico. | अपना ईमेल पता लिखें। | 请输入邮箱地址。
This email address does not look right. | Este correo no parece correcto. | यह ईमेल पता सही नहीं लगता। | 邮箱地址似乎不正确。
That is many codes in a short time. Try again later, or continue with Google. | Son muchos códigos en poco tiempo. Inténtelo más tarde o continúe con Google. | कम समय में बहुत कोड माँगे गए। बाद में कोशिश करें, या Google से जारी रखें। | 短时间内请求次数过多。请稍后再试，或使用 Google 登录。
No more emails can be sent today. Continue with Google, or try again tomorrow. | Hoy no se pueden enviar más correos. Continúe con Google o inténtelo mañana. | आज और ईमेल नहीं भेजे जा सकते। Google से जारी रखें, या कल फिर कोशिश करें। | 今天无法再发送邮件。请使用 Google 登录，或明天再试。
The email could not be sent. Try again later, or continue with Google. | No se pudo enviar el correo. Inténtelo más tarde o continúe con Google. | ईमेल नहीं भेजा जा सका। बाद में कोशिश करें, या Google से जारी रखें। | 邮件发送失败。请稍后再试，或使用 Google 登录。
Type the 6 digits from the email. | Escriba los 6 dígitos del correo. | ईमेल में दिए 6 अंक लिखें। | 请输入邮件中的 6 位数字。
That code is not right. Check it and try again. | Ese código no es correcto. Revíselo e inténtelo de nuevo. | यह कोड सही नहीं है। देखकर फिर कोशिश करें। | 验证码不正确。请核对后重试。
This code has ended. Ask for a new one. | Este código ya no sirve. Pida otro. | यह कोड अब नहीं चलेगा। नया कोड माँगें। | 此验证码已失效。请重新获取。
An account, if you want one | Una cuenta, si la quiere | चाहें तो खाता | 想要的话，可以有账户
Log in with Google or your email to get your saved trips, home and work back on a new phone. The app works without it, and never keeps where you have been. | Inicie sesión con Google o con su correo para recuperar sus viajes, su casa y su trabajo en otro teléfono. La app funciona sin ella y nunca guarda dónde ha estado. | नए फ़ोन पर अपनी यात्राएँ, घर और काम वापस पाने के लिए Google या अपने ईमेल से लॉग इन करें। ऐप इसके बिना भी चलता है, और आप कहाँ गए थे यह कभी नहीं रखता। | 用 Google 或邮箱登录，换新手机时可找回已存行程、家和工作地点。没有账户也能用，而且从不记录您去过哪里。
Share a trip | Compartir un viaje | यात्रा साझा करें | 分享行程
Send your trip as a message, with the times and the changes. | Envíe su viaje en un mensaje, con las horas y los transbordos. | समय और बदलाव के साथ अपनी यात्रा संदेश में भेजें। | 把行程作为消息发送，包括时间和换乘。
Home screen widget | Widget en la pantalla de inicio | होम स्क्रीन विजेट | 主屏幕小组件
See the next trains from Harrison without opening the app. Android only. | Vea los próximos trenes desde Harrison sin abrir la app. Solo en Android. | ऐप खोले बिना Harrison की अगली ट्रेनें देखें। सिर्फ़ Android पर। | 不打开应用就能看到从 Harrison 出发的下一班列车。仅限 Android。
Tell the developer about a problem or an idea. | Cuente al desarrollador un problema o una idea. | डेवलपर को समस्या या सुझाव बताएँ। | 告诉开发者问题或想法。
Trip, From or To | Viaje, Desde o Hasta | यात्रा, कहाँ से या कहाँ तक | 行程，出发地或目的地
Trip, Guide me to the train | Viaje, Guíeme al tren | यात्रा, ट्रेन तक रास्ता दिखाएँ | 行程，带我去坐车
I'm lost, at the top | Me perdí, arriba | ऊपर, मैं खो गया | 我迷路了，在顶部
Trip, Alerts | Viaje, Avisos | यात्रा, अलर्ट | 行程，提醒
Trip, Share | Viaje, Compartir | यात्रा, साझा करें | 行程，分享
Where: | Dónde: | कहाँ: | 位置：
What N-Indicator can do | Qué puede hacer N-Indicator | N-Indicator क्या कर सकता है | N-Indicator 能做什么
New York trains on your phone, in simple words. This page lists what works in version 22. | Los trenes de Nueva York en su teléfono, en palabras sencillas. Esta página muestra lo que funciona en la versión 22. | आसान शब्दों में, आपके फ़ोन पर न्यूयॉर्क की ट्रेनें। इस पेज पर वर्शन 22 में चलने वाली चीज़ें हैं। | 手机上的纽约列车，简单易懂。本页列出版本22的功能。
Open the app | Abrir la app | ऐप खोलें | 打开应用
N-Indicator is developed by Deepak Chaudhary. It is not connected to the MTA, PATH, NJ Transit or m-Indicator. | N-Indicator es desarrollada por Deepak Chaudhary. No está vinculada a la MTA, PATH, NJ Transit ni m-Indicator. | N-Indicator को Deepak Chaudhary ने बनाया है। इसका MTA, PATH, NJ Transit या m-Indicator से कोई संबंध नहीं है। | N-Indicator 由 Deepak Chaudhary 开发，与 MTA、PATH、NJ Transit 或 m-Indicator 无关。
Log in or create an account | Inicie sesión o cree una cuenta | लॉग इन करें या खाता बनाएँ | 登录或创建账户
What this app can do | Qué puede hacer esta app | यह ऐप क्या कर सकता है | 这个应用能做什么
Every feature in simple words | Cada función en palabras sencillas | हर सुविधा आसान शब्दों में | 用简单的话介绍每项功能
Log in | Iniciar sesión | लॉग इन | 登录
Go to the airport | Ir al aeropuerto | एयरपोर्ट जाएँ | 去机场
JFK, Newark or LaGuardia | JFK, Newark o LaGuardia | JFK, Newark या LaGuardia | JFK、纽瓦克或拉瓜迪亚
I'm on my way | Voy en camino | मैं रास्ते में हूँ | 我在路上
A link family can follow | Un enlace para su familia | परिवार के लिए लिंक | 家人可以查看的链接
Toilets | Baños | शौचालय | 洗手间
In stations near you | En estaciones cercanas | पास के स्टेशनों में | 附近车站内
What a week costs | Lo que cuesta una semana | एक हफ़्ते का ख़र्च | 一周花多少钱
The cheapest way to pay | La forma más barata de pagar | भुगतान का सबसे सस्ता तरीका | 最省钱的付费方式
Text size | Tamaño del texto | अक्षरों का आकार | 文字大小
Normal | Normal | सामान्य | 标准
Large | Grande | बड़ा | 大
Extra large | Muy grande | बहुत बड़ा | 特大
Nearest toilets | Baños más cercanos | सबसे पास के शौचालय | 最近的洗手间
Toilet in this station | Baño en esta estación | इस स्टेशन में शौचालय | 本站有洗手间
Open now | Abierto ahora | अभी खुला है | 现在开放
Closed now | Cerrado ahora | अभी बंद है | 现在关闭
Enter at | Entre por | यहाँ से जाएँ: | 入口：
Open 7 am to 7 pm. Closed noon to 1 pm for cleaning. | Abierto de 7 am a 7 pm. Cerrado de 12 a 1 pm por limpieza. | सुबह 7 से शाम 7 बजे तक खुला। सफ़ाई के लिए दोपहर 12 से 1 बजे तक बंद। | 早上7点至晚上7点开放。中午12点至下午1点清洁关闭。
Open {t} to {t}. | Abierto de $1 a $2. | $1 से $2 तक खुला। | 开放时间 $1 至 $2。
The hours are not published. | No se publica el horario. | समय प्रकाशित नहीं है। | 未公布开放时间。
This could not be loaded. Try again with internet. | No se pudo cargar. Inténtelo con internet. | यह लोड नहीं हो पाया। इंटरनेट के साथ फिर कोशिश करें। | 无法加载。请联网后重试。
The nearest first, from where you are. | Primero los más cercanos a usted. | सबसे पास वाले पहले, आप जहाँ हैं वहाँ से। | 按离您的距离排列，最近的在前。
The nearest first, from {s}. | Primero los más cercanos a $1. | सबसे पास वाले पहले, $1 से। | 按离 $1 的距离排列，最近的在前。
Location is off | La ubicación está desactivada | लोकेशन बंद है | 定位已关闭
here | aquí | यहीं | 就在这里
From the MTA's list of December 2026. | De la lista de la MTA de diciembre de 2026. | MTA की दिसंबर 2026 की सूची से। | 来自 MTA 2026年12月的列表。
A toilet can close without notice. | Un baño puede cerrar sin aviso. | शौचालय बिना सूचना बंद हो सकता है। | 洗手间可能临时关闭。
PATH does not publish a list of toilets. | PATH no publica una lista de baños. | PATH शौचालयों की सूची प्रकाशित नहीं करता। | PATH 没有公布洗手间列表。
MTA list | Lista de la MTA | MTA की सूची | MTA 列表
Airport | Aeropuerto | एयरपोर्ट | 机场
Terminal | Terminal | टर्मिनल | 航站楼
Terminal {s} | Terminal $1 | टर्मिनल $1 | $1 航站楼
Flight date | Fecha del vuelo | उड़ान की तारीख़ | 航班日期
Flight time | Hora del vuelo | उड़ान का समय | 航班时间
Be at the airport before the flight | Llegar antes del vuelo | उड़ान से इतना पहले पहुँचें | 提前多久到机场
{n} hours | $1 horas | $1 घंटे | $1 小时
There by {t}. | Llegar a las $1. | $1 तक वहाँ पहुँचें। | $1 前到达。
Leave by | Salga antes de las | इस समय तक निकलें | 最晚出发时间
You should have left at | Debía haber salido a las | आपको इस समय निकलना था | 您本应在此时出发
Fare: {s} | Tarifa: $1! | किराया: $1! | 票价：$1!
{s} {$} + {s} {$}. {$} in all. | $1! $2 + $3! $4. $5 en total. | $1! $2 + $3! $4। कुल $5। | $1! $2 + $3! $4。共 $5。
{s} {$} + {s} {$} + {s} {$}. {$} in all. | $1! $2 + $3! $4 + $5! $6. $7 en total. | $1! $2 + $3! $4 + $5! $6। कुल $7। | $1! $2 + $3! $4 + $5! $6。共 $7。
{s} {$}. | $1! $2. | $1! $2। | $1! $2。
NJ Transit with AirTrain | NJ Transit con AirTrain | NJ Transit, AirTrain सहित | NJ Transit（含 AirTrain）
subway and bus | metro y autobús | सबवे और बस | 地铁和巴士
subway | metro | सबवे | 地铁
Take the AirTrain to your terminal | Tome el AirTrain a su terminal | AirTrain से अपने टर्मिनल जाएँ | 乘 AirTrain 到您的航站楼
Follow the AirTrain signs. | Siga los carteles de AirTrain. | AirTrain के बोर्ड देखें। | 跟随 AirTrain 标志。
It stops at every terminal and takes 10 to 20 minutes with the wait. | Para en todas las terminales y tarda de 10 a 20 minutos con la espera. | यह हर टर्मिनल पर रुकती है और इंतज़ार मिलाकर 10 से 20 मिनट लेती है। | 每个航站楼都停，连等车约10到20分钟。
Pay $8.75 with the same card or phone at the gates. | Pague $8.75 con la misma tarjeta o teléfono en la entrada. | गेट पर उसी कार्ड या फ़ोन से $8.75 दें। | 在闸机用同一张卡或手机支付 $8.75。
Use your train ticket at the gates: the AirTrain is already paid. | Use su boleto de tren en la entrada: el AirTrain ya está pagado. | गेट पर ट्रेन का टिकट दिखाएँ: AirTrain का किराया उसमें शामिल है। | 在闸机使用火车票：已包含 AirTrain 费用。
The free Q70 bus does not stop at Terminal A. | El autobús gratis Q70 no para en la Terminal A. | मुफ़्त Q70 बस टर्मिनल A पर नहीं रुकती। | 免费的 Q70 巴士不停 A 航站楼。
The Q70 bus is free. Get on at any door. | El autobús Q70 es gratis. Suba por cualquier puerta. | Q70 बस मुफ़्त है। किसी भी दरवाज़े से चढ़ें। | Q70 巴士免费，任何车门均可上车。
The Newark AirTrain is being replaced. | Están reemplazando el AirTrain de Newark. | Newark का AirTrain बदला जा रहा है। | 纽瓦克 AirTrain 正在更换。
On some weekdays buses run instead, so check before you go. | Algunos días laborables hay autobuses en su lugar, así que revise antes de salir. | कुछ कामकाजी दिनों में उसकी जगह बसें चलती हैं, इसलिए जाने से पहले देख लें। | 部分工作日由巴士代替，出发前请查看。
This plan has 15 more minutes for that. | Este plan tiene 15 minutos más para eso. | इस योजना में इसके लिए 15 मिनट ज़्यादा हैं। | 本方案已为此多留15分钟。
Look at your ticket for the terminal. The AirTrain stops at all of them. | Mire su terminal en el boleto. El AirTrain para en todas. | टर्मिनल अपने टिकट पर देखें। AirTrain सब पर रुकती है। | 请在机票上查看航站楼。AirTrain 每个都停。
No way found that arrives in time. | No se encontró una ruta que llegue a tiempo. | समय पर पहुँचने का रास्ता नहीं मिला। | 找不到能按时到达的路线。
To start somewhere else, change From on the first screen. | Para salir de otro lugar, cambie Desde en la primera pantalla. | कहीं और से शुरू करने के लिए पहली स्क्रीन पर "कहाँ से" बदलें। | 如需从别处出发，请在首页更改“出发地”。
Airlines often ask for 2 hours, and 3 for a flight to another country. | Las aerolíneas suelen pedir 2 horas, y 3 para vuelos a otro país. | एयरलाइन अक्सर 2 घंटे पहले बुलाती हैं, और दूसरे देश के लिए 3 घंटे। | 航空公司通常要求提前2小时，国际航班提前3小时。
Take an earlier train if you have bags. | Tome un tren antes si lleva maletas. | सामान हो तो पहले की ट्रेन लें। | 如有行李，请乘更早的一班。
Airport website | Sitio del aeropuerto | एयरपोर्ट की वेबसाइट | 机场网站
the terminal | la terminal | टर्मिनल | 航站楼
Count each way as one ride. | Cuente cada ida o vuelta como un viaje. | हर तरफ़ की यात्रा को एक गिनें। | 单程算一次。
A change inside the subway, or from subway to bus, is not a new ride. | Un transbordo en el metro, o del metro al autobús, no es otro viaje. | सबवे में बदलना, या सबवे से बस लेना, नई यात्रा नहीं है। | 地铁内换乘或地铁转巴士不算新的一次。
PATH rides in a week | Viajes en PATH por semana | हफ़्ते में PATH यात्राएँ | 每周乘 PATH 次数
Subway and bus rides in a week | Viajes en metro y autobús por semana | हफ़्ते में सबवे और बस यात्राएँ | 每周乘地铁和巴士次数
Fewer | Menos | कम | 减少
More | Más | ज़्यादा | 增加
I have a reduced fare | Tengo tarifa reducida | मेरा किराया रियायती है | 我享有优惠票价
65 and over, or a disability. | 65 años o más, o discapacidad. | 65 या उससे ज़्यादा उम्र, या विकलांगता। | 65岁及以上，或残障人士。
The cheapest way: about {$} a week | Lo más barato: unos $1 por semana | सबसे सस्ता तरीका: लगभग $1 प्रति हफ़्ता | 最省钱：每周约 $1
About {$} in 30 days. | Unos $1 en 30 días. | 30 दिन में लगभग $1। | 30天约 $1。
Reduced fare | Tarifa reducida | रियायती किराया | 优惠票价
For 65 and over, or a disability, with the PATH reduced fare card. | Para 65 años o más, o discapacidad, con la tarjeta de tarifa reducida de PATH. | 65 या उससे ज़्यादा उम्र या विकलांगता वालों के लिए, PATH के रियायती कार्ड से। | 65岁及以上或残障人士，需使用 PATH 优惠卡。
Pay each ride | Pagar cada viaje | हर यात्रा का भुगतान | 按次付费
Tap a bank card or phone, $3.50 a ride. | Toque con tarjeta bancaria o teléfono, $3.50 por viaje. | बैंक कार्ड या फ़ोन टैप करें, $3.50 प्रति यात्रा। | 刷银行卡或手机，每次 $3.50。
10, 20 or 40 trips | 10, 20 o 40 viajes | 10, 20 या 40 यात्राएँ | 10、20 或 40 次票
On a TAPP card, $3.35 a ride. | En una tarjeta TAPP, $3.35 por viaje. | TAPP कार्ड पर, $3.35 प्रति यात्रा। | 使用 TAPP 卡，每次 $3.35。
7-day pass | Pase de 7 días | 7 दिन का पास | 7天通票
$46.25, any number of rides. | $46.25, todos los viajes que quiera. | $46.25, जितनी चाहें यात्राएँ। | $46.25，不限次数。
30-day pass | Pase de 30 días | 30 दिन का पास | 30天通票
$142 for 30 days, any number of rides. | $142 por 30 días, todos los viajes que quiera. | 30 दिन के लिए $142, जितनी चाहें यात्राएँ। | 30天 $142，不限次数。
Cheapest | Más barato | सबसे सस्ता | 最便宜
{$} a week | $1 por semana | $1 प्रति हफ़्ता | 每周 $1
Subway and bus | Metro y autobús | सबवे और बस | 地铁和巴士
Tap the same card or phone each time | Use siempre la misma tarjeta o teléfono | हर बार वही कार्ड या फ़ोन टैप करें | 每次刷同一张卡或手机
After {$} in 7 days the rest is free. You save {$}. | Después de $1 en 7 días el resto es gratis. Ahorra $2. | 7 दिन में $1 के बाद बाकी मुफ़्त है। आप $2 बचाते हैं। | 7天内满 $1 后其余免费。您省 $2。
After {$} in 7 days the rest is free. You reach that with {n} rides. | Después de $1 en 7 días el resto es gratis. Llega a eso con $2 viajes. | 7 दिन में $1 के बाद बाकी मुफ़्त है। यह $2 यात्राओं में हो जाता है। | 7天内满 $1 后其余免费。乘 $2 次即可达到。
PATH prices from 3 January 2027. | Precios de PATH desde el 3 de enero de 2027. | PATH के दाम 3 जनवरी 2027 से। | PATH 票价自2027年1月3日起。
PATH and the subway are paid apart. | PATH y el metro se pagan por separado. | PATH और सबवे का किराया अलग-अलग है। | PATH 与地铁分别付费。
Express buses, LIRR, Metro-North and NJ Transit are not counted here. | No se cuentan aquí los autobuses exprés, el LIRR, Metro-North ni NJ Transit. | एक्सप्रेस बसें, LIRR, Metro-North और NJ Transit यहाँ नहीं गिने गए। | 此处不含快速巴士、LIRR、Metro-North 和 NJ Transit。
PATH fares | Tarifas de PATH | PATH का किराया | PATH 票价
MTA fares | Tarifas de la MTA | MTA का किराया | MTA 票价
This needs internet. | Esto necesita internet. | इसके लिए इंटरनेट चाहिए। | 需要联网。
Making the link… | Creando el enlace… | लिंक बन रहा है… | 正在生成链接…
The link could not be made. Check your internet and try again. | No se pudo crear el enlace. Revise su internet e inténtelo de nuevo. | लिंक नहीं बन पाया। इंटरनेट देखें और फिर कोशिश करें। | 无法生成链接。请检查网络后重试。
Follow my trip here: | Siga mi viaje aquí: | मेरी यात्रा यहाँ देखें: | 在这里查看我的行程：
Sharing has stopped. The link no longer shows your trip. | Ya no se comparte. El enlace ya no muestra su viaje. | साझा करना बंद हो गया। लिंक अब आपकी यात्रा नहीं दिखाता। | 已停止分享。链接不再显示您的行程。
There is no internet, so the link shows the old times until it ends by itself. | No hay internet, así que el enlace muestra las horas anteriores hasta que termine solo. | इंटरनेट नहीं है, इसलिए अपने आप ख़त्म होने तक लिंक पुराना समय दिखाएगा। | 没有网络，链接在自动失效前会显示旧时间。
Family can follow this trip and see when you arrive. They see your stations and times, not where you are. | Su familia puede seguir este viaje y ver cuándo llega. Ven sus estaciones y horas, no dónde está. | परिवार यह यात्रा और आपके पहुँचने का समय देख सकता है। उन्हें स्टेशन और समय दिखते हैं, आपकी लोकेशन नहीं। | 家人可以查看此行程和到达时间。他们只看到车站和时间，看不到您的位置。
Share a link to this trip | Compartir un enlace de este viaje | इस यात्रा का लिंक साझा करें | 分享此行程的链接
The last change was not sent. It will try again. | No se envió el último cambio. Se intentará de nuevo. | आख़िरी बदलाव नहीं भेजा गया। फिर कोशिश होगी। | 上次更改未发送，将自动重试。
They can see that you arrived. | Pueden ver que llegó. | वे देख सकते हैं कि आप पहुँच गए। | 他们可以看到您已到达。
Your trip is being shared. Changes are sent while this app is open. | Su viaje se está compartiendo. Los cambios se envían mientras la app está abierta. | आपकी यात्रा साझा हो रही है। ऐप खुला रहने पर बदलाव भेजे जाते हैं। | 正在分享您的行程。应用打开时会发送更新。
Send the link | Enviar el enlace | लिंक भेजें | 发送链接
Stop sharing | Dejar de compartir | साझा करना बंद करें | 停止分享
I have arrived | Ya llegué | मैं पहुँच गया | 我已到达
Loading the trip… | Cargando el viaje… | यात्रा लोड हो रही है… | 正在加载行程…
These are train times from the traveler's phone, not their position. | Son las horas de tren del teléfono de quien viaja, no su ubicación. | ये यात्री के फ़ोन से मिले ट्रेन के समय हैं, उनकी लोकेशन नहीं। | 这是旅客手机上的列车时间，不是其位置。
The link ends by itself after the trip. | El enlace termina solo después del viaje. | यात्रा के बाद लिंक अपने आप ख़त्म हो जाता है। | 行程结束后链接会自动失效。
Arrived at {s} | Llegó a $1 | $1 पहुँच गए | 已到达 $1
Arrived | Llegó | पहुँच गए | 已到达
The trip is over. | El viaje terminó. | यात्रा पूरी हुई। | 行程已结束。
Should have arrived at {t} | Debía llegar a las $1 | $1 पर पहुँच जाना था | 应已于 $1 到达
The phone has not said so yet. | El teléfono aún no lo ha confirmado. | फ़ोन ने अभी इसकी पुष्टि नहीं की। | 手机尚未确认。
Off the last train, now walking | Bajó del último tren y va a pie | आख़िरी ट्रेन से उतरकर अब पैदल | 已下最后一班车，正在步行
Changing at {s} | Transbordo en $1 | $1 पर बदल रहे हैं | 正在 $1 换乘
Waiting at {s} | Esperando en $1 | $1 पर इंतज़ार | 正在 $1 等车
The {s} train leaves at {t}. | El tren $1 sale a las $2. | $1 ट्रेन $2 पर निकलेगी। | $1 列车 $2 出发。
On the {s} train | En el tren $1 | $1 ट्रेन में | 正在乘坐 $1 列车
Gets off at {s} at {t}. | Baja en $1 a las $2. | $2 पर $1 उतरेंगे। | $2 在 $1 下车。
Arrives in {n} min | Llega en $1 min | $1 मिनट में पहुँचेंगे | $1 分钟后到达
Arrives now | Llega ahora | अभी पहुँच रहे हैं | 即将到达
The phone has sent nothing for {n} min, so these are the last known times. | El teléfono no ha enviado nada en $1 min; son las últimas horas conocidas. | फ़ोन ने $1 मिनट से कुछ नहीं भेजा, इसलिए ये आख़िरी मालूम समय हैं। | 手机已 $1 分钟没有更新，以下是最后已知时间。
Updated {n} min ago | Actualizado hace $1 min | $1 मिनट पहले अपडेट हुआ | $1 分钟前更新
Updated just now | Actualizado ahora mismo | अभी अपडेट हुआ | 刚刚更新
No connection | Sin conexión | कनेक्शन नहीं है | 没有连接
Check your internet. This page tries again by itself. | Revise su internet. Esta página lo intenta de nuevo sola. | इंटरनेट देखें। यह पेज अपने आप फिर कोशिश करता है। | 请检查网络。本页会自动重试。
This trip has ended | Este viaje terminó | यह यात्रा ख़त्म हो गई | 此行程已结束
The traveler stopped sharing, or the trip is over. | Quien viaja dejó de compartir, o el viaje terminó. | यात्री ने साझा करना बंद किया, या यात्रा पूरी हो गई। | 旅客已停止分享，或行程已结束。
This link is not complete | Este enlace no está completo | यह लिंक अधूरा है | 此链接不完整
Ask for the link again. | Pida el enlace de nuevo. | लिंक फिर से माँगें। | 请重新索取链接。
At the airport, and on the way | En el aeropuerto y en camino | एयरपोर्ट और रास्ते में | 去机场和路上
Choose the airport and the flight time. The app says when to leave, each step and the full fare, with the AirTrain. | Elija el aeropuerto y la hora del vuelo. La app dice cuándo salir, cada paso y el precio total, con el AirTrain. | एयरपोर्ट और उड़ान का समय चुनें। ऐप बताता है कि कब निकलना है, हर क़दम और AirTrain सहित पूरा किराया। | 选择机场和航班时间。应用会告诉您何时出发、每一步怎么走，以及含 AirTrain 的总票价。
Send a link so family can see your trains and when you arrive. It is off until you start it, shows stations and times, not your position, and ends by itself. | Envíe un enlace para que su familia vea sus trenes y cuándo llega. Está apagado hasta que lo inicie, muestra estaciones y horas, no su ubicación, y termina solo. | लिंक भेजें ताकि परिवार आपकी ट्रेनें और पहुँचने का समय देख सके। आपके शुरू करने तक यह बंद रहता है, स्टेशन और समय दिखाता है, लोकेशन नहीं, और अपने आप ख़त्म हो जाता है। | 发送链接，让家人看到您乘坐的列车和到达时间。由您开启，只显示车站和时间，不显示位置，并会自动失效。
Count your rides, and the app shows the cheapest way to pay for a week. | Cuente sus viajes y la app muestra la forma más barata de pagar una semana. | अपनी यात्राएँ गिनें, और ऐप हफ़्ते भर का सबसे सस्ता तरीका दिखाता है। | 填写乘车次数，应用会显示一周最省钱的付费方式。
Easier to read and hear | Más fácil de leer y oír | पढ़ने और सुनने में आसान | 更易看、更易听
Choose larger text. The screens also work with the phone's screen reader, TalkBack or VoiceOver. | Elija un texto más grande. Las pantallas también funcionan con el lector del teléfono, TalkBack o VoiceOver. | बड़े अक्षर चुनें। स्क्रीनें फ़ोन के स्क्रीन रीडर TalkBack या VoiceOver के साथ भी चलती हैं। | 可选择更大的文字。界面也支持手机的读屏功能 TalkBack 或 VoiceOver。
Four languages | Cuatro idiomas | चार भाषाएँ | 四种语言
English, Spanish, Hindi and Chinese, with a light or a dark look. | Inglés, español, hindi y chino, con aspecto claro u oscuro. | अंग्रेज़ी, स्पेनिश, हिन्दी और चीनी, हल्के या गहरे रंग में। | 英语、西班牙语、印地语和中文，可选浅色或深色外观。
In the station building | En el edificio de la estación | स्टेशन की इमारत में | 在车站大楼内
Lower level, Dining Concourse | Nivel inferior, zona de comidas | निचली मंज़िल, खाने की जगह | 下层，餐饮区
Moynihan Train Hall: concourse and first floor | Moynihan Train Hall: vestíbulo y primer piso | Moynihan Train Hall: कॉनकोर्स और पहली मंज़िल | Moynihan Train Hall：大厅和一楼
NJ Transit concourse. At night also the 8th Avenue side | Vestíbulo de NJ Transit. De noche también el lado de la 8th Avenue | NJ Transit कॉनकोर्स। रात में 8th Avenue की तरफ़ भी | NJ Transit 大厅。夜间另有8th Avenue一侧
On the concourse, not at the platforms | En el vestíbulo, no en los andenes | कॉनकोर्स पर, प्लैटफ़ॉर्म पर नहीं | 在大厅，不在站台
Meet in the middle | Encontrarse a mitad de camino | बीच में मिलें | 在中间碰面
A fair place for two people | Un lugar justo para dos | दो लोगों के लिए बराबर की जगह | 对两个人都公平的地点
Underground mode | Modo subterráneo | भूमिगत मोड | 地下模式
Your stops, with no signal | Sus paradas, sin señal | बिना सिग्नल के आपके स्टॉप | 没有信号也能看到您的车站
Night route | Ruta nocturna | रात का रास्ता | 夜间路线
Fewer changes, less waiting | Menos transbordos y espera | कम बदलाव, कम इंतज़ार | 少换乘，少等待
New to New York | Nuevo en Nueva York | न्यूयॉर्क में नए | 初到纽约
How it all works, step by step | Cómo funciona todo, paso a paso | सब कैसे चलता है, क़दम दर क़दम | 一步步了解如何乘车
Where do you start? | ¿Desde dónde sale? | आप कहाँ से निकलेंगे? | 您从哪里出发？
Where does the other person start? | ¿Desde dónde sale la otra persona? | दूसरा व्यक्ति कहाँ से निकलेगा? | 对方从哪里出发？
Choose a station or an address | Elija una estación o dirección | स्टेशन या पता चुनें | 选择车站或地址
You start from | Usted sale de | आप यहाँ से निकलेंगे | 您的出发地
The other person starts from | La otra persona sale de | दूसरा व्यक्ति यहाँ से निकलेगा | 对方的出发地
Two people, two places. The app finds stations that both reach at about the same time. | Dos personas, dos lugares. La app busca estaciones a las que ambos llegan casi al mismo tiempo. | दो लोग, दो जगहें। ऐप ऐसे स्टेशन ढूँढता है जहाँ दोनों लगभग एक ही समय पहुँचें। | 两个人，两个地点。应用会找出双方差不多同时到达的车站。
You both leave at | Ambos salen a las | दोनों इस समय निकलेंगे | 双方出发时间
That is tomorrow. | Eso es mañana. | यह कल का समय है। | 这是明天的时间。
Near {s} | Cerca de $1 | $1 के पास | 靠近 $1
You: {n} min | Usted: $1 min | आप: $1 मिनट | 您：$1 分钟
The other person: {n} min | La otra persona: $1 min | दूसरा व्यक्ति: $1 मिनट | 对方：$1 分钟
Show my way | Ver mi ruta | मेरा रास्ता दिखाएँ | 显示我的路线
Show their way | Ver su ruta | उनका रास्ता दिखाएँ | 显示对方的路线
Send this place | Enviar este lugar | यह जगह भेजें | 发送此地点
The minutes include waiting for the train and use the printed timetable. | Los minutos incluyen la espera del tren y usan el horario publicado. | इन मिनटों में ट्रेन का इंतज़ार शामिल है और ये छपी समय-सारणी से हैं। | 分钟数包含等车时间，依据印刷时刻表。
No station found that both can reach. | No se encontró una estación a la que ambos puedan llegar. | ऐसा स्टेशन नहीं मिला जहाँ दोनों पहुँच सकें। | 找不到双方都能到达的车站。
Let us meet at | Nos vemos en | यहाँ मिलते हैं: | 我们在这里见：
No change | Sin transbordo | कोई बदलाव नहीं | 无需换乘
1 change | 1 transbordo | 1 बदलाव | 换乘 1 次
{n} changes | $1 transbordos | $1 बदलाव | 换乘 $1 次
{n} min waiting on platforms | $1 min de espera en andenes | प्लैटफ़ॉर्म पर $1 मिनट इंतज़ार | 站台等待 $1 分钟
{n} min walk outside | $1 min a pie por la calle | बाहर $1 मिनट पैदल | 室外步行 $1 分钟
No walk outside between trains | Sin caminar por la calle entre trenes | ट्रेनों के बीच बाहर पैदल नहीं | 换乘时无需走到室外
The trip with the fewest changes, the least walking outside and the shortest waits. | El viaje con menos transbordos, menos caminata por la calle y menos espera. | सबसे कम बदलाव, बाहर सबसे कम पैदल और सबसे कम इंतज़ार वाली यात्रा। | 换乘最少、室外步行最少、等待最短的行程。
It is not always the quickest. | No siempre es el más rápido. | यह हमेशा सबसे तेज़ नहीं होती। | 不一定是最快的。
For 11 pm tonight. | Para las 11 pm de hoy. | आज रात 11 बजे के लिए। | 按今晚11点计算。
Go to my home instead | Ir a mi casa | इसके बजाय मेरे घर जाएँ | 改为回我家
Leave at | Salga a las | इस समय निकलें | 出发时间
The quickest way arrives {n} min sooner, but it has {s}. | La ruta más rápida llega $1 min antes, pero tiene $2!. | सबसे तेज़ रास्ता $1 मिनट पहले पहुँचता है, लेकिन उसमें $2! हैं। | 最快的路线早到 $1 分钟，但$2!。
no change | cero transbordos | कोई बदलाव नहीं | 无需换乘
This trip has trains all night with no long gap. | Este viaje tiene trenes toda la noche sin pausas largas. | इस यात्रा में पूरी रात बिना लंबे अंतर के ट्रेनें हैं। | 此行程整晚都有车，间隔不长。
Warn me before the last train | Avisarme antes del último tren | आख़िरी ट्रेन से पहले चेतावनी दें | 末班车前提醒我
At night | De noche | रात में | 夜间
Wait near the middle of the platform. | Espere cerca del centro del andén. | प्लैटफ़ॉर्म के बीच के पास इंतज़ार करें। | 请在站台中部附近等车。
The conductor rides in the middle of most subway trains. | El conductor va en el centro de la mayoría de los trenes del metro. | ज़्यादातर सबवे ट्रेनों में कंडक्टर बीच में होता है। | 多数地铁列车的乘务员在列车中部。
Check the letter or number on the train. | Revise la letra o el número del tren. | ट्रेन पर लिखा अक्षर या नंबर देखें। | 请核对列车上的字母或数字。
Many lines change after 10 pm. | Muchas líneas cambian después de las 10 pm. | रात 10 बजे के बाद कई लाइनें बदल जाती हैं। | 许多线路在晚上10点后有变化。
If you feel unsafe, call 911 or use the Help Point on the platform. | Si no se siente seguro, llame al 911 o use el Help Point del andén. | असुरक्षित लगे तो 911 पर कॉल करें या प्लैटफ़ॉर्म पर Help Point इस्तेमाल करें। | 如感到不安全，请拨打911或使用站台上的 Help Point。
The app compares changes, walks and waits. | La app compara transbordos, caminatas y esperas. | ऐप बदलाव, पैदल दूरी और इंतज़ार की तुलना करता है। | 应用比较的是换乘、步行和等待。
It does not know how safe a street or a station is. | No sabe qué tan segura es una calle o una estación. | उसे नहीं पता कि कोई सड़क या स्टेशन कितना सुरक्षित है। | 它不知道某条街或某个车站是否安全。
Fewer changes, less waiting, and the last good train | Menos transbordos, menos espera y el último buen tren | कम बदलाव, कम इंतज़ार और आख़िरी अच्छी ट्रेन | 少换乘、少等待，以及最后一班合适的列车
Help me in every trip | Ayudarme en cada viaje | हर यात्रा में मेरी मदद करें | 在每个行程中帮助我
Adds simple explanations to the steps of each trip. | Añade explicaciones sencillas a los pasos de cada viaje. | हर यात्रा के चरणों में आसान समझ जोड़ता है। | 在每个行程的步骤中加入简单说明。
Read aloud | Leer en voz alta | पढ़कर सुनाएँ | 朗读
Stop reading | Dejar de leer | पढ़ना बंद करें | 停止朗读
How to pay | Cómo pagar | भुगतान कैसे करें | 如何付费
Tap a bank card, a phone or a watch at the gate. | Toque con una tarjeta bancaria, un teléfono o un reloj en la entrada. | गेट पर बैंक कार्ड, फ़ोन या घड़ी टैप करें। | 在闸机刷银行卡、手机或手表。
You do not need to buy a ticket for the subway or the bus. | No necesita comprar un boleto para el metro ni el autobús. | सबवे या बस के लिए टिकट ख़रीदने की ज़रूरत नहीं। | 坐地铁或巴士无需买票。
Use the same card or phone every time. | Use siempre la misma tarjeta o teléfono. | हर बार वही कार्ड या फ़ोन इस्तेमाल करें। | 每次使用同一张卡或同一部手机。
After $35 in 7 days the rest of the week is free. | Después de $35 en 7 días, el resto de la semana es gratis. | 7 दिन में $35 के बाद बाकी हफ़्ता मुफ़्त है। | 7天内满 $35 后，该周其余乘车免费。
PATH is a separate railroad. | PATH es un tren aparte. | PATH एक अलग रेल है। | PATH 是另一家铁路。
You tap and pay again when you change between PATH and the subway. | Paga de nuevo al cambiar entre PATH y el metro. | PATH और सबवे के बीच बदलने पर फिर से टैप और भुगतान करना होता है। | 在 PATH 和地铁之间换乘时需再次刷卡付费。
For NJ Transit, LIRR and Metro-North, buy the ticket in their app or at a machine before you board. | Para NJ Transit, LIRR y Metro-North, compre el boleto en su app o en una máquina antes de subir. | NJ Transit, LIRR और Metro-North के लिए चढ़ने से पहले उनके ऐप या मशीन से टिकट लें। | 乘坐 NJ Transit、LIRR 和 Metro-North 前，请在其应用或售票机买票。
Uptown and downtown | Uptown y downtown | अपटाउन और डाउनटाउन | 上城和下城方向
Uptown means north, where the street numbers get bigger. | Uptown es hacia el norte, donde los números de las calles suben. | अपटाउन यानी उत्तर, जहाँ सड़कों के नंबर बढ़ते हैं। | Uptown 指北边，街道号码变大。
Downtown means south, where they get smaller. | Downtown es hacia el sur, donde bajan. | डाउनटाउन यानी दक्षिण, जहाँ नंबर घटते हैं। | Downtown 指南边，号码变小。
In other parts of the city the sign names a place, such as Manhattan or Brooklyn. | En otras partes de la ciudad el cartel nombra un lugar, como Manhattan o Brooklyn. | शहर के दूसरे हिस्सों में बोर्ड पर जगह का नाम होता है, जैसे Manhattan या Brooklyn। | 在城市其他地区，标牌写的是地名，如 Manhattan 或 Brooklyn。
Read the sign before you go in. | Lea el cartel antes de entrar. | अंदर जाने से पहले बोर्ड पढ़ें। | 进站前请看清标牌。
Some entrances serve only one direction, and you would pay again to cross over. | Algunas entradas sirven solo una dirección, y tendría que pagar otra vez para cruzar. | कुछ प्रवेश द्वार सिर्फ़ एक दिशा के लिए हैं, और दूसरी तरफ़ जाने के लिए फिर भुगतान करना पड़ेगा। | 有些入口只通往一个方向，走错需重新付费。
Local and express | Local y expreso | लोकल और एक्सप्रेस | 慢车和快车
A local train stops at every station. | Un tren local para en todas las estaciones. | लोकल ट्रेन हर स्टेशन पर रुकती है। | 慢车（local）每站都停。
An express skips some. | Un expreso se salta algunas. | एक्सप्रेस कुछ स्टेशन छोड़ देती है। | 快车（express）会跳过一些站。
Check that your train stops where you get off. | Verifique que su tren pare donde usted baja. | देख लें कि आपकी ट्रेन वहाँ रुकती है जहाँ उतरना है। | 请确认列车停靠您的下车站。
This app only shows trains that do. | Esta app solo muestra trenes que paran allí. | यह ऐप सिर्फ़ वही ट्रेनें दिखाता है जो रुकती हैं। | 本应用只显示会停靠的列车。
On the subway map, a black dot is a local stop and a white dot is an express stop too. | En el mapa del metro, un punto negro es parada local y uno blanco también es parada expresa. | सबवे के नक्शे पर काला बिंदु लोकल स्टॉप है और सफ़ेद बिंदु एक्सप्रेस स्टॉप भी है। | 在地铁图上，黑点是慢车站，白点是快车也停的站。
Which train to take | Qué tren tomar | कौन सी ट्रेन लें | 该坐哪班车
Follow the letter or the number, not only the color. | Siga la letra o el número, no solo el color. | अक्षर या नंबर देखें, सिर्फ़ रंग नहीं। | 看字母或数字，不要只看颜色。
Lines with the same color go to different places. | Líneas del mismo color van a lugares distintos. | एक ही रंग की लाइनें अलग-अलग जगह जाती हैं। | 同色线路去往不同的地方。
Look at the front or side of the train. | Mire el frente o el costado del tren. | ट्रेन के आगे या किनारे देखें। | 看列车的正面或侧面。
It shows the letter or number and the last station. | Muestra la letra o el número y la última estación. | वहाँ अक्षर या नंबर और आख़िरी स्टेशन लिखा होता है। | 上面显示字母或数字以及终点站。
Two different trains can use the same platform, so read the sign on each one. | Dos trenes distintos pueden usar el mismo andén, así que lea el letrero de cada uno. | दो अलग ट्रेनें एक ही प्लैटफ़ॉर्म पर आ सकती हैं, इसलिए हर ट्रेन का बोर्ड पढ़ें। | 同一站台可能有不同列车，请看清每班车的标识。
Changing trains | Cambiar de tren | ट्रेन बदलना | 换乘
Follow the signs with the letter or number of your next train. | Siga los carteles con la letra o el número de su próximo tren. | अगली ट्रेन के अक्षर या नंबर वाले बोर्ड देखते हुए चलें। | 跟随标有下一班车字母或数字的指示牌。
If you stay inside the gates, you do not pay again. | Si no sale por los torniquetes, no paga otra vez. | गेट के अंदर ही रहें तो फिर से भुगतान नहीं करना पड़ता। | 不出闸机就不用再付费。
On weekends and late at night many lines run differently. | Los fines de semana y tarde en la noche muchas líneas cambian. | सप्ताहांत और देर रात कई लाइनें अलग तरह से चलती हैं। | 周末和深夜许多线路的走法不同。
Look at Planned changes before you go. | Mire Cambios previstos antes de salir. | निकलने से पहले "तय बदलाव" देखें। | 出发前请查看“计划变更”。
On the platform and the train | En el andén y en el tren | प्लैटफ़ॉर्म और ट्रेन में | 在站台和车上
Stand behind the yellow line, and let people get off first. | Espere detrás de la línea amarilla y deje bajar primero. | पीली लाइन के पीछे खड़े रहें, और पहले लोगों को उतरने दें। | 站在黄线后面，先下后上。
If the doors are closing, wait for the next train. | Si las puertas se están cerrando, espere el próximo tren. | दरवाज़े बंद हो रहे हों तो अगली ट्रेन का इंतज़ार करें। | 车门正在关闭时，请等下一班。
If you drop something on the tracks, never climb down. | Si se le cae algo a las vías, nunca baje. | पटरी पर कुछ गिर जाए तो कभी नीचे न उतरें। | 东西掉到轨道上时，千万不要下去捡。
Ask a worker for help. | Pida ayuda a un empleado. | किसी कर्मचारी से मदद माँगें। | 请找工作人员帮忙。
If you need help | Si necesita ayuda | मदद चाहिए तो | 需要帮助时
Tap I'm lost at the top. | Toque Estoy perdido, arriba. | ऊपर "मैं खो गया" पर टैप करें। | 点顶部的“我迷路了”。
It shows where you are and the way home. | Muestra dónde está y el camino a casa. | यह बताता है कि आप कहाँ हैं और घर का रास्ता क्या है। | 它会显示您的位置和回家的路。
The Help Point on the platform calls a worker. | El Help Point del andén llama a un empleado. | प्लैटफ़ॉर्म का Help Point कर्मचारी को बुलाता है। | 站台上的 Help Point 可呼叫工作人员。
In an emergency, call 911. | En una emergencia, llame al 911. | आपात स्थिति में 911 पर कॉल करें। | 紧急情况请拨打911。
For questions about the subway, call 511. | Para preguntas sobre el metro, llame al 511. | सबवे के बारे में सवाल हो तो 511 पर कॉल करें। | 地铁相关问题请拨打511。
Stay inside the gates. | No salga por los torniquetes. | गेट के अंदर ही रहें। | 不要出闸机。
You do not pay again. | No paga otra vez. | फिर से भुगतान नहीं करना है। | 无需再次付费。
Tap the same card or phone again. | Toque de nuevo con la misma tarjeta o teléfono. | वही कार्ड या फ़ोन फिर से टैप करें। | 再次刷同一张卡或手机。
The change is free within 2 hours. | El transbordo es gratis dentro de 2 horas. | 2 घंटे के अंदर बदलना मुफ़्त है। | 2小时内换乘免费。
Tap your bank card or phone at the gate. | Toque con su tarjeta bancaria o teléfono en la entrada. | गेट पर अपना बैंक कार्ड या फ़ोन टैप करें। | 在闸机刷银行卡或手机。
One ride costs {$}. | Un viaje cuesta $1. | एक यात्रा $1 की है। | 每次 $1。
The subway is paid apart. | El metro se paga por separado. | सबवे का किराया अलग है। | 地铁需另外付费。
Follow the sign {s}. | Siga el cartel $1. | $1 वाले बोर्ड के साथ चलें। | 跟随标牌 $1。
Uptown means north. | Uptown es hacia el norte. | अपटाउन यानी उत्तर। | Uptown 指北边。
Downtown means south. | Downtown es hacia el sur. | डाउनटाउन यानी दक्षिण। | Downtown 指南边。
This train is faster: it skips 1 stop on the way. | Este tren es más rápido: se salta 1 parada en el camino. | यह ट्रेन तेज़ है: रास्ते में 1 स्टॉप छोड़ती है। | 这班车更快：途中跳过1站。
This train is faster: it skips {n} stops on the way. | Este tren es más rápido: se salta $1 paradas en el camino. | यह ट्रेन तेज़ है: रास्ते में $1 स्टॉप छोड़ती है। | 这班车更快：途中跳过 $1 站。
Do not take | No tome | यह न लें: | 不要乘坐
here. It does not stop where you get off. | aquí. No para donde usted baja. | यहाँ से। यह वहाँ नहीं रुकती जहाँ आपको उतरना है। | 它不停您的下车站。
Underground | Bajo tierra | भूमिगत | 地下
There is no signal. | No hay señal. | सिग्नल नहीं है। | 没有信号。
These are the last known times. | Son las últimas horas conocidas. | ये आख़िरी मालूम समय हैं। | 以下是最后已知的时间。
This works with no signal. | Funciona sin señal. | यह बिना सिग्नल के चलता है। | 没有信号也能使用。
If the train is late, tap the stop you are at, and the times move. | Si el tren va tarde, toque la parada donde está y las horas se ajustan. | ट्रेन लेट हो तो जिस स्टॉप पर हैं उसे टैप करें, समय बदल जाएगा। | 如果列车晚点，点您所在的车站，时间会随之调整。
These are the stops of your train. | Estas son las paradas de su tren. | ये आपकी ट्रेन के स्टॉप हैं। | 这些是您列车的停靠站。
On the train this works with no signal. | En el tren funciona sin señal. | ट्रेन में यह बिना सिग्नल के चलता है। | 在车上没有信号也能使用。
Get off here | Baje aquí | यहाँ उतरें | 在这里下车
Last stop passed | Última parada pasada | पिछला स्टॉप | 刚过的车站
How late is it usually? | ¿Cuánto se retrasa normalmente? | आम तौर पर कितनी देर होती है? | 通常晚点多久？
{n} of 10 trains are less than 5 min late. | $1 de cada 10 trenes llegan con menos de 5 min de retraso. | 10 में से $1 ट्रेनें 5 मिनट से कम लेट होती हैं। | 10 班车中有 $1 班晚点不到5分钟。
{n} of 10 are more than 10 min late. | $1 de cada 10 llegan más de 10 min tarde. | 10 में से $1 ट्रेनें 10 मिनट से ज़्यादा लेट होती हैं। | 10 班中有 $1 班晚点超过10分钟。
Almost none are more than 10 min late. | Casi ninguno llega más de 10 min tarde. | लगभग कोई भी 10 मिनट से ज़्यादा लेट नहीं होती। | 几乎没有晚点超过10分钟的。
Between {t} and {t}, from {n} checks on {n} days. | Entre las $1 y las $2, según $3 controles en $4 días. | $1 और $2 के बीच, $4 दिनों की $3 जाँचों से। | $1 至 $2 之间，来自 $4 天的 $3 次检查。
Not enough checks yet for this hour. | Aún no hay suficientes controles para esta hora. | इस घंटे के लिए अभी काफ़ी जाँचें नहीं हुईं। | 此时段的检查次数还不够。
For visitors, and at night | Para visitantes y de noche | नए लोगों के लिए, और रात में | 为初来者和夜间出行
Short lessons about paying, uptown and downtown, and local and express trains. Turn on the help, and every trip explains itself and can be read aloud. | Lecciones cortas sobre pagar, uptown y downtown, y trenes locales y expresos. Active la ayuda y cada viaje se explica solo y se puede leer en voz alta. | भुगतान, अपटाउन और डाउनटाउन, और लोकल व एक्सप्रेस ट्रेनों पर छोटे पाठ। मदद चालू करें, और हर यात्रा ख़ुद समझाती है और पढ़कर सुनाई जा सकती है। | 关于付费、上城下城方向、慢车快车的简短说明。打开帮助后，每个行程都有解释，并可朗读。
See each stop of your train and when to get off, with no signal. If the train is late, tap the stop you are at. | Vea cada parada de su tren y cuándo bajar, sin señal. Si el tren va tarde, toque la parada donde está. | बिना सिग्नल के अपनी ट्रेन का हर स्टॉप और उतरने का समय देखें। ट्रेन लेट हो तो जिस स्टॉप पर हैं उसे टैप करें। | 没有信号也能看到列车的每一站和下车时间。列车晚点时，点您所在的车站即可。
Late in the evening the app finds the trip with fewer changes, less walking outside and shorter waits, and tells you about the last good train. | Por la noche la app busca el viaje con menos transbordos, menos caminata por la calle y menos espera, y le informa del último buen tren. | देर शाम ऐप कम बदलाव, बाहर कम पैदल और कम इंतज़ार वाली यात्रा ढूँढता है, और आख़िरी अच्छी ट्रेन बताता है। | 深夜时，应用会找换乘少、室外步行少、等待短的行程，并告诉您最后一班合适的列车。
Two people enter where they are, and the app finds stations that both reach at about the same time. | Dos personas escriben dónde están, y la app busca estaciones a las que ambas llegan casi al mismo tiempo. | दो लोग अपनी जगह डालें, और ऐप ऐसे स्टेशन ढूँढता है जहाँ दोनों लगभग एक साथ पहुँचें। | 两个人输入各自的位置，应用会找出双方差不多同时到达的车站。
The app counts how late each line runs at each hour, and shows it with your trip. It appears after a few days of counting. | La app cuenta cuánto se retrasa cada línea a cada hora y lo muestra con su viaje. Aparece después de unos días de conteo. | ऐप गिनता है कि हर लाइन हर घंटे कितनी लेट चलती है, और यात्रा के साथ दिखाता है। यह कुछ दिन की गिनती के बाद दिखता है। | 应用统计每条线路在每个时段的晚点情况，并在行程中显示。统计几天后才会出现。
Trip, tap a trip | Viaje, toque un viaje | यात्रा, किसी यात्रा पर टैप करें | 行程，点一个行程
Open ones near you | Abiertos cerca de usted | आपके पास के खुले शौचालय | 您附近开放的洗手间
Toilets near you | Baños cerca de usted | आपके पास के शौचालय | 您附近的洗手间
You found it closed | Usted lo encontró cerrado | आपको यह बंद मिला | 您发现它已关闭
You could not find it | Usted no lo encontró | आपको यह नहीं मिला | 您没有找到它
Riders say it is closed | Otros usuarios dicen que está cerrado | यात्री कहते हैं कि यह बंद है | 乘客说它已关闭
Riders say it is not there | Otros usuarios dicen que no está ahí | यात्री कहते हैं कि यह वहाँ नहीं है | 乘客说那里没有
Hours not known | Horario desconocido | समय मालूम नहीं | 开放时间未知
It may be closed: today is a holiday | Puede estar cerrado: hoy es feriado | बंद हो सकता है: आज छुट्टी है | 今天是节假日，可能关闭
It may still be open: it closes later in warm months | Puede seguir abierto: cierra más tarde en los meses cálidos | अभी खुला हो सकता है: गर्म महीनों में देर से बंद होता है | 可能仍开放：天暖的月份关门较晚
Closed for now, says the city | Cerrado por ahora, según la ciudad | शहर के अनुसार फ़िलहाल बंद | 市政府称暂时关闭
Probably closed for the winter | Probablemente cerrado por el invierno | शायद सर्दियों के लिए बंद | 冬季可能关闭
Should be open, day and night | Debería estar abierto día y noche | दिन-रात खुला होना चाहिए | 应全天开放
Should be open until {t} | Debería estar abierto hasta las $1 | $1 तक खुला होना चाहिए | 应开放至 $1
Closed now. Opens at {t} | Cerrado ahora. Abre a las $1 | अभी बंद है। $1 पर खुलेगा | 现在关闭。$1 开放
Closed now. Opens tomorrow at {t} | Cerrado ahora. Abre mañana a las $1 | अभी बंद है। कल $1 पर खुलेगा | 现在关闭。明天 $1 开放
For customers | Para clientes | ग्राहकों के लिए | 仅限顾客
Costs money | Es de pago | पैसे लगते हैं | 收费
Changing table | Cambiador de bebés | बच्चे बदलने की मेज़ | 婴儿护理台
Portable toilet | Baño portátil | पोर्टेबल शौचालय | 移动厕所
Not all year | No todo el año | पूरे साल नहीं | 非全年开放
Ask for the key | Pida la llave | चाबी माँगें | 需索取钥匙
No fare needed | No hace falta pagar pasaje | किराया नहीं लगेगा | 无需购票
Inside a building, open to all | Dentro de un edificio, abierto a todos | इमारत के अंदर, सबके लिए खुला | 在大楼内，对所有人开放
Maybe behind security | Quizás después del control de seguridad | शायद सुरक्षा जाँच के बाद | 可能在安检区内
Public toilet | Baño público | सार्वजनिक शौचालय | 公共洗手间
Floor {n} | Piso $1 | मंज़िल $1 | $1 层
Below the street | Debajo de la calle | सड़क के नीचे | 地面以下
In the station. Enter at | En la estación. Entre por | स्टेशन में। यहाँ से जाएँ: | 在车站内。入口：
Open day and night. | Abierto día y noche. | दिन-रात खुला। | 全天开放。
Nobody publishes the hours of this one. | Nadie publica el horario de este baño. | इसका समय कोई प्रकाशित नहीं करता। | 没有公布这个洗手间的开放时间。
Closed | Cerrado | बंद | 关闭
Show only | Mostrar solo | सिर्फ़ ये दिखाएँ | 只显示
No purchase | Sin comprar | बिना ख़रीदारी | 无需消费
The nearest that should be open | El más cercano que debería estar abierto | सबसे पास वाला, जो खुला होना चाहिए | 最近的、应该开放的
The nearest one | El más cercano | सबसे पास वाला | 最近的
Take me there | Llévame ahí | मुझे वहाँ ले चलें | 带我去
None within 3 miles with these choices. | Ninguno a menos de 3 millas con estas opciones. | इन विकल्पों के साथ 3 मील के अंदर कोई नहीं। | 按这些条件，3 英里内没有。
All the toilets near you are closed now. | Todos los baños cercanos están cerrados ahora. | आपके पास के सभी शौचालय अभी बंद हैं। | 您附近的洗手间现在都已关闭。
The app knows no toilet within 3 miles. | La app no conoce ningún baño a menos de 3 millas. | ऐप को 3 मील के अंदर कोई शौचालय नहीं मालूम। | 本应用没有 3 英里内的洗手间信息。
Others near you | Otros cerca de usted | आपके पास के दूसरे | 附近的其他洗手间
Show more | Mostrar más | और दिखाएँ | 显示更多
Closed now or not found | Cerrados ahora o no encontrados | अभी बंद या नहीं मिले | 现在关闭或找不到
Hours come from the city, the MTA and OpenStreetMap. | Los horarios vienen de la ciudad, la MTA y OpenStreetMap. | समय शहर, MTA और OpenStreetMap से हैं। | 开放时间来自市政府、MTA 和 OpenStreetMap。
A toilet can still be closed. | Aun así, un baño puede estar cerrado. | फिर भी शौचालय बंद हो सकता है। | 洗手间仍可能关闭。
Where you are stays on this phone. | Su ubicación se queda en este teléfono. | आप कहाँ हैं, यह इसी फ़ोन में रहता है। | 您的位置只保留在本手机上。
All toilets | Todos los baños | सभी शौचालय | 所有洗手间
Near {s} and {s} | Cerca de $1 y $2 | $1 और $2 के पास | 靠近 $1 和 $2
Try this one instead | Pruebe este otro | इसकी जगह यह आज़माएँ | 改去这一个
The arrow goes to the middle of the station. | La flecha va al centro de la estación. | तीर स्टेशन के बीच की ओर जाता है। | 箭头指向车站中央。
The toilet may be behind the gates, and then you pay a fare to reach it. | El baño puede estar después de los torniquetes, y entonces se paga un pasaje para llegar. | शौचालय गेट के अंदर हो सकता है, तब वहाँ जाने के लिए किराया देना होगा। | 洗手间可能在闸机内，那样需要付车费才能进入。
The arrow goes to the address, not to the door. | La flecha va a la dirección, no a la puerta. | तीर पते की ओर जाता है, दरवाज़े की ओर नहीं। | 箭头指向地址，而不是门口。
Ask inside if you do not see a sign. | Pregunte adentro si no ve un letrero. | साइन न दिखे तो अंदर पूछें। | 如果没有看到标志，请到里面询问。
What did you find? | ¿Qué encontró? | आपको क्या मिला? | 您发现了什么？
It is closed | Está cerrado | यह बंद है | 它关闭了
It is open now | Está abierto | यह खुला है | 它是开着的
I cannot find it | No lo encuentro | मुझे नहीं मिल रहा | 我找不到
Others see it when two people say the same. Only the toilet and your answer are sent, not your name or location. | Otros lo ven cuando dos personas dicen lo mismo. Solo se envían el baño y su respuesta, no su nombre ni su ubicación. | जब दो लोग एक ही बात कहें, तब दूसरों को दिखता है। सिर्फ़ शौचालय और आपका जवाब भेजा जाता है, आपका नाम या लोकेशन नहीं। | 两个人说法相同时，其他人才会看到。只发送洗手间和您的回答，不发送您的姓名或位置。
Your answer stays on this phone, and the app will not send you there again for now. | Su respuesta se queda en este teléfono y, por ahora, la app no lo enviará ahí de nuevo. | आपका जवाब इसी फ़ोन में रहता है, और ऐप फ़िलहाल आपको वहाँ दोबारा नहीं भेजेगा। | 您的回答只保存在本手机上，本应用暂时不会再带您去那里。
Opening hours | Horario | खुलने का समय | 开放时间
These are the winter hours. In warm months it closes later. | Este es el horario de invierno. En los meses cálidos cierra más tarde. | यह सर्दियों का समय है। गर्म महीनों में देर से बंद होता है। | 这是冬季时间。天暖的月份关门较晚。
The app will not send you there again for now. | Por ahora la app no lo enviará ahí de nuevo. | ऐप फ़िलहाल आपको वहाँ दोबारा नहीं भेजेगा। | 本应用暂时不会再带您去那里。
It could not be sent to others. | No se pudo enviar a los demás. | यह दूसरों को नहीं भेजा जा सका। | 未能发送给其他人。
Map of the streets between you and the toilet | Mapa de las calles entre usted y el baño | आपके और शौचालय के बीच की सड़कों का नक्शा | 您与洗手间之间的街道地图
The toilet | El baño | शौचालय | 洗手间
Other toilets | Otros baños | दूसरे शौचालय | 其他洗手间
See the nearest toilets that should be open now, with an arrow that leads you there. If one is closed or you cannot find it, say so and the app shows the next one. | Vea los baños más cercanos que deberían estar abiertos ahora, con una flecha que lo lleva. Si uno está cerrado o no lo encuentra, dígalo y la app muestra el siguiente. | सबसे पास के वे शौचालय देखें जो अभी खुले होने चाहिए, और तीर आपको वहाँ ले जाएगा। अगर कोई बंद हो या न मिले, तो बताएँ और ऐप अगला दिखाएगा। | 查看最近的、现在应该开放的洗手间，箭头会带您过去。如果关闭或找不到，请告诉应用，它会显示下一个。
Toilets: New York City open data, November 2026, the MTA and OpenStreetMap. | Baños: datos abiertos de la ciudad de Nueva York, noviembre de 2026, la MTA y OpenStreetMap. | शौचालय: न्यूयॉर्क शहर का ओपन डेटा, नवंबर 2026, MTA और OpenStreetMap। | 洗手间：纽约市开放数据（2026年11月）、MTA 和 OpenStreetMap。
Mon | Lun | सोम | 周一
Tue | Mar | मंगल | 周二
Wed | Mié | बुध | 周三
Thu | Jue | गुरु | 周四
Fri | Vie | शुक्र | 周五
Sat | Sáb | शनि | 周六
Sun | Dom | रवि | 周日
Step-free | Sin escaleras | बिना सीढ़ी | 无台阶
What do you need? | ¿Qué necesita? | आपको क्या चाहिए? | 您需要什么？
Search the app | Buscar en la app | ऐप में खोजें | 在应用中搜索
Toilet, airport, a station… | Baño, aeropuerto, estación… | शौचालय, एयरपोर्ट, स्टेशन… | 洗手间、机场、车站…
Type what you need in your own words, or the name of a station. | Escriba lo que necesita con sus palabras, o el nombre de una estación. | जो चाहिए उसे अपने शब्दों में लिखें, या स्टेशन का नाम लिखें। | 用您自己的话输入需要什么，或输入车站名称。
Toilet | Baño | टॉयलेट | 厕所
Wheelchair | Silla de ruedas | व्हीलचेयर | 轮椅
Last train | Último tren | आख़िरी ट्रेन | 末班车
Dark mode | Modo oscuro | डार्क लुक | 深色
Used lately | Usado hace poco | हाल में इस्तेमाल किया | 最近使用
See every feature | Ver todas las funciones | सभी सुविधाएँ देखें | 查看所有功能
In this app | En esta app | इस ऐप में | 本应用中
Trains to an address | Trenes a una dirección | किसी पते तक ट्रेन | 前往地址的列车
Try one short word, such as toilet or airport. | Pruebe con una palabra corta, como baño o aeropuerto. | एक छोटा शब्द आज़माएँ, जैसे टॉयलेट या एयरपोर्ट। | 请试试一个简短的词，例如厕所或机场。
Ask for it | Pedirla | इसकी माँग करें | 提出需求
Tap a dock to see its boats or to plan a trip. | Toque un muelle para ver sus barcos o planear un viaje. | नाव देखने या यात्रा बनाने के लिए किसी घाट पर टैप करें। | 点一个码头，查看船班或规划行程。
Hold a finger on an empty part of the home screen, tap Widgets, and choose N-Indicator. | Mantenga el dedo en una parte vacía de la pantalla de inicio, toque Widgets y elija N-Indicator. | होम स्क्रीन की ख़ाली जगह पर उँगली दबाए रखें, विजेट टैप करें और N-Indicator चुनें। | 长按主屏幕的空白处，点“小组件”，然后选择 N-Indicator。
It shows the next trains from Harrison. | Muestra los próximos trenes desde Harrison. | यह Harrison से अगली ट्रेनें दिखाता है। | 它显示从 Harrison 出发的下一班列车。
Help and about | Ayuda e información | मदद और जानकारी | 帮助与关于
Menu, Help and about | Menú, Ayuda e información | मेन्यू, मदद और जानकारी | 菜单，帮助与关于
Sights, night route, meeting up | Lugares famosos, noche, encuentros | मशहूर जगहें, रात, मुलाक़ात | 景点、夜间路线、见面
A link for family, stops with no signal | Un enlace para la familia, paradas sin señal | परिवार के लिए लिंक, बिना सिग्नल के स्टॉप | 给家人的链接、无信号时的停靠站
What a week costs, yellow taxi | Costo de una semana, taxi amarillo | हफ़्ते का ख़र्च, पीली टैक्सी | 一周费用、黄色出租车
Phone numbers, all features, feedback | Teléfonos, todas las funciones, comentarios | फ़ोन नंबर, सभी सुविधाएँ, सुझाव | 电话号码、所有功能、反馈
Your trips on a new phone | Sus viajes en un teléfono nuevo | नए फ़ोन पर आपकी यात्राएँ | 在新手机上找回您的行程
Your trips are saved | Sus viajes están guardados | आपकी यात्राएँ सेव हैं | 您的行程已保存
Where to go, and when it is open | Dónde ir y cuándo está abierto | कहाँ जाएँ, और कब खुला है | 去哪里，何时开放
Where you are, and the way home | Dónde está y el camino a casa | आप कहाँ हैं, और घर का रास्ता | 您在哪里，以及回家的路
When to leave, and where to get off | Cuándo salir y dónde bajar | कब निकलें, और कहाँ उतरें | 何时出发，在哪里下车
Before the long gaps at night | Antes de las esperas largas de la noche | रात के लंबे इंतज़ार से पहले | 在夜间长时间等待之前
Elevators and ramps, no stairs | Ascensores y rampas, sin escaleras | लिफ़्ट और रैंप, सीढ़ी नहीं | 电梯和坡道，无需走楼梯
Tap the star to keep it | Toque la estrella para guardarlo | सेव करने के लिए तारे पर टैप करें | 点星标即可保存
Send the times to a friend | Envíe los horarios a un amigo | दोस्त को समय भेजें | 把时间发给朋友
Leave later, or on another day | Salir más tarde u otro día | बाद में या किसी और दिन निकलें | 晚些或改天出发
With the steps of each trip | Con los pasos de cada viaje | हर यात्रा के स्टेप के साथ | 在每个行程的步骤中
Next trains at a station | Próximos trenes en una estación | किसी स्टेशन पर अगली ट्रेनें | 车站的下一班列车
Every line, and what is live | Todas las líneas, y lo que va en vivo | हर लाइन, और क्या लाइव है | 所有线路及实时信息
Buses near you | Autobuses cerca de usted | आपके पास की बसें | 您附近的巴士
The next buses at each stop | Los próximos autobuses en cada parada | हर स्टॉप पर अगली बसें | 每个站点的下一班巴士
Bikes and free docks near you | Bicicletas y anclajes libres cerca de usted | आपके पास साइकिलें और ख़ाली डॉक | 您附近的单车和空车桩
The next boats at each dock | Los próximos barcos en cada muelle | हर घाट पर अगली नावें | 每个码头的下一班船
Every line on one map | Todas las líneas en un mapa | सभी लाइनें एक नक्शे पर | 一张地图看所有线路
Go to an address | Ir a una dirección | किसी पते पर जाएँ | 前往一个地址
Type a street and a number | Escriba una calle y un número | गली और नंबर लिखें | 输入街道和门牌号
Crowded, closed or broken | Lleno, cerrado o averiado | भीड़, बंद या ख़राब | 拥挤、关闭或故障
One tap for the way back | Un toque para volver | एक टैप में वापसी का रास्ता | 一点即可查看回程
One tap for the way there | Un toque para ir | एक टैप में जाने का रास्ता | 一点即可查看去程
English, Spanish, Hindi or Chinese | Inglés, español, hindi o chino | अंग्रेज़ी, स्पेनिश, हिंदी या चीनी | 英语、西班牙语、印地语或中文
Light or dark | Claro u oscuro | लाइट या डार्क | 浅色或深色
Larger letters | Letras más grandes | बड़े अक्षर | 更大的字
The phone says each step | El teléfono dice cada paso | फ़ोन हर स्टेप बोलता है | 手机读出每一步
The next trains without opening the app | Los próximos trenes sin abrir la app | ऐप खोले बिना अगली ट्रेनें | 无需打开应用即可查看下一班列车
Search for anything | Busque lo que necesite | कुछ भी खोजें | 搜索任何内容
Tap the magnifying glass and type what you need in your own words, such as toilet, airport or wheelchair. It finds features, stations and addresses, and forgives spelling mistakes. | Toque la lupa y escriba lo que necesita con sus palabras, como baño, aeropuerto o silla de ruedas. Encuentra funciones, estaciones y direcciones, y perdona las faltas de ortografía. | आवर्धक लेंस पर टैप करें और जो चाहिए उसे अपने शब्दों में लिखें, जैसे टॉयलेट, एयरपोर्ट या व्हीलचेयर। यह सुविधाएँ, स्टेशन और पते ढूँढता है, और वर्तनी की ग़लती भी समझ लेता है। | 点放大镜，用您自己的话输入需要什么，例如厕所、机场或轮椅。它能找到功能、车站和地址，拼写有误也没关系。
At the top of every screen | Arriba en cada pantalla | हर स्क्रीन के ऊपर | 每个页面的顶部
Wrong train | Tren equivocado | ग़लत ट्रेन | 坐错车
Where to get off, and the way back | Dónde bajar y cómo volver | कहाँ उतरें, और वापसी का रास्ता | 在哪里下车，怎样返回
Stop on the way | Parada en el camino | रास्ते में रुकना | 顺路停一下
A pharmacy or groceries near your trip | Una farmacia o comida cerca de su viaje | आपकी यात्रा के पास दवा या किराने की दुकान | 行程附近的药店或超市
Wrong train, a shop, a link for family | Tren equivocado, una tienda, un enlace para la familia | ग़लत ट्रेन, दुकान, परिवार के लिए लिंक | 坐错车、商店、给家人的链接
I am on the wrong train | Estoy en el tren equivocado | मैं ग़लत ट्रेन में हूँ | 我坐错车了
Which train are you on? | ¿En qué tren está? | आप किस ट्रेन में हैं? | 您在哪班列车上？
You got on at {s}. | Subió en $1. | आप $1 से चढ़े। | 您在 $1 上车。
You want to go to {s}. | Quiere ir a $1. | आप $1 जाना चाहते हैं। | 您要去 $1。
The train you planned | El tren que tenía previsto | जो ट्रेन आपने चुनी थी | 您原计划的列车
The app knows no train that left there in the last 45 minutes. | La app no conoce ningún tren que saliera de allí en los últimos 45 minutos. | ऐप को पिछले 45 मिनट में वहाँ से निकली कोई ट्रेन नहीं मिली। | 应用没有找到过去 45 分钟内从那里开出的列车。
Other trains at this station | Otros trenes en esta estación | इस स्टेशन की दूसरी ट्रेनें | 本站的其他列车
I got on somewhere else | Subí en otra estación | मैं कहीं और से चढ़ा/चढ़ी | 我在别的车站上车
I want to go somewhere else | Quiero ir a otro lugar | मुझे कहीं और जाना है | 我要去别的地方
Where did you get on? | ¿Dónde subió? | आप कहाँ से चढ़े? | 您在哪里上车？
This train has reached its last stop | Este tren llegó a su última parada | यह ट्रेन अपने आख़िरी स्टॉप पर पहुँच गई है | 本次列车已到终点站
There is no way from here right now | Ahora no hay ruta desde aquí | अभी यहाँ से कोई रास्ता नहीं है | 现在从这里没有路线
Get off at the next stop and ask the station staff. | Baje en la próxima parada y pregunte al personal de la estación. | अगले स्टॉप पर उतरें और स्टेशन के कर्मचारी से पूछें। | 请在下一站下车并询问车站工作人员。
Find a way from a station | Buscar una ruta desde una estación | किसी स्टेशन से रास्ता ढूँढें | 从某个车站查找路线
Another train | Otro tren | दूसरी ट्रेन | 另一班列车
Stay on. This train goes there. | Quédese en el tren. Este tren va allí. | ट्रेन में रहें। यह ट्रेन वहाँ जाती है। | 不用下车。本次列车会到那里。
The next stop, at {t}, in {n} min. | La próxima parada, a las $1, en $2 min. | अगला स्टॉप, $1 पर, $2 मिनट में। | 下一站，$1，$2 分钟后。
It is {n} stops from here. | Faltan $1 paradas. | यहाँ से $1 स्टॉप। | 还有 $1 站。
Then | Después | फिर | 然后
Cross to the other side inside the station. | Cruce al otro lado dentro de la estación. | स्टेशन के अंदर ही दूसरी तरफ़ जाएँ। | 在站内走到对面站台。
Here you must go out and across the street, and pay again ({$}). | Aquí hay que salir, cruzar la calle y pagar otra vez ($1). | यहाँ बाहर निकलकर सड़क पार करनी होगी और फिर से किराया देना होगा ($1)। | 在这里必须出站、过马路，并重新付费（$1）。
Cross to the other side. | Cruce al otro lado. | दूसरी तरफ़ जाएँ। | 走到对面站台。
The app does not know if there is a way inside, so look for a sign before you go out through the gates. | La app no sabe si hay paso por dentro, así que busque un letrero antes de salir por los torniquetes. | ऐप को नहीं पता कि अंदर से रास्ता है या नहीं, इसलिए गेट से बाहर जाने से पहले साइन देखें। | 应用不知道站内是否有通道，所以出闸前请先看指示牌。
Follow the sign | Siga el letrero | इस साइन के पीछे चलें: | 跟随指示牌
That is {n} min later than planned. | Son $1 min más tarde de lo previsto. | यह योजना से $1 मिनट देर है। | 比原计划晚 $1 分钟。
If you miss that stop, get off at {s} at {t}. | Si se pasa esa parada, baje en $1 a las $2. | वह स्टॉप छूट जाए तो $2 पर $1 उतरें। | 如果错过那一站，请在 $1 下车（$2）。
Follow this way | Seguir esta ruta | इस रास्ते पर चलें | 按这条路线走
Stops of this train | Paradas de este tren | इस ट्रेन के स्टॉप | 本次列车的停靠站
Is the time wrong? | ¿La hora no es correcta? | समय ग़लत है? | 时间不对？
Tap the stop you are at. | Toque la parada donde está. | जिस स्टॉप पर आप हैं उसे छुएँ। | 点按您所在的车站。
Stay on. | Quédese en el tren. | ट्रेन में रहें। | 不用下车。
Then take the {s} from {s} at {t}. | Después tome el $1! desde $2 a las $3. | फिर $3 पर $2 से $1! लें। | 然后 $3 在 $2 乘 $1!。
Choose a trip first, with two different stations. | Primero elija un viaje, con dos estaciones distintas. | पहले दो अलग स्टेशनों वाली यात्रा चुनें। | 请先选择一个有两个不同车站的行程。
A shop near a station of your trip to | Una tienda cerca de una estación de su viaje a | इस यात्रा के किसी स्टेशन के पास दुकान: | 行程中某站附近的商店，前往
Pharmacy | Farmacia | दवा की दुकान | 药店
Groceries | Comida | किराना | 超市
Time in the shop | Tiempo en la tienda | दुकान में समय | 在店内的时间
Looking for shops… | Buscando tiendas… | दुकानें ढूँढ रहे हैं… | 正在查找商店…
No extra time | Sin tiempo extra | कोई अतिरिक्त समय नहीं | 不多花时间
No extra time. | Sin tiempo extra. | कोई अतिरिक्त समय नहीं। | 不多花时间。
Adds {n} min | Añade $1 min | $1 मिनट ज़्यादा | 多花 $1 分钟
Adds {n} min. | Añade $1 min. | $1 मिनट ज़्यादा। | 多花 $1 分钟。
Get off at {s}, {n} min walk | Baje en $1, $2 min a pie | $1 पर उतरें, $2 मिनट पैदल | 在 $1 下车，步行 $2 分钟
Before your train, {n} min walk | Antes de su tren, $1 min a pie | आपकी ट्रेन से पहले, $1 मिनट पैदल | 上车之前，步行 $1 分钟
You pay one more subway fare, {$} | Paga otro pasaje de metro, $1 | सबवे का एक और किराया, $1 | 需再付一次地铁票，$1
You pay one more subway fare, {$}. | Paga otro pasaje de metro, $1. | सबवे का एक और किराया, $1। | 需再付一次地铁票，$1。
You pay one more PATH fare, {$} | Paga otro pasaje de PATH, $1 | PATH का एक और किराया, $1 | 需再付一次 PATH 票，$1
You pay one more PATH fare, {$}. | Paga otro pasaje de PATH, $1. | PATH का एक और किराया, $1। | 需再付一次 PATH 票，$1。
You may need another ticket | Quizá necesite otro billete | दूसरा टिकट लग सकता है | 可能需要另买一张票
You may need another ticket. | Quizá necesite otro billete. | दूसरा टिकट लग सकता है। | 可能需要另买一张票。
A small shop | Una tienda pequeña | छोटी दुकान | 小商店
The shops on this trip are closed at that time. | Las tiendas de este viaje están cerradas a esa hora. | इस यात्रा की दुकानें उस समय बंद हैं। | 这个行程上的商店那时都已关门。
The app knows no such shop near the stations of this trip. | La app no conoce ninguna tienda así cerca de las estaciones de este viaje. | ऐप को इस यात्रा के स्टेशनों के पास ऐसी कोई दुकान नहीं मिली। | 应用没有找到这个行程车站附近的此类商店。
Others on the way | Otras en el camino | रास्ते में और दुकानें | 顺路的其他商店
Closed at that time | Cerradas a esa hora | उस समय बंद | 那时已关门
Shops and hours come from OpenStreetMap and Overture Maps. | Las tiendas y los horarios vienen de OpenStreetMap y Overture Maps. | दुकानें और समय OpenStreetMap और Overture Maps से हैं। | 商店和营业时间来自 OpenStreetMap 和 Overture Maps。
They can be out of date. | Pueden estar desactualizados. | ये पुराने हो सकते हैं। | 信息可能已过时。
If it matters, call before you go. | Si es importante, llame antes de ir. | ज़रूरी हो तो जाने से पहले फ़ोन करें। | 如果很重要，去之前请先打电话。
Call the shop | Llamar a la tienda | दुकान को फ़ोन करें | 打电话给商店
All shops | Todas las tiendas | सभी दुकानें | 所有商店
Walk to | Camine a | पैदल जाएँ: | 步行到
{n} min walk from {s} | $1 min a pie desde $2 | $2 से $1 मिनट पैदल | 从 $2 步行 $1 分钟
Be at {s} by {t} | Esté en $1 antes de las $2 | $2 तक $1 पहुँचें | 请在 $2 前到 $1
Be back at {s} by {t} | Vuelva a $1 antes de las $2 | $2 तक $1 वापस आएँ | 请在 $2 前回到 $1
{n} min in the shop | $1 min en la tienda | दुकान में $1 मिनट | 在店内 $1 分钟
Add this stop to my trip | Añadir esta parada a mi viaje | यह पड़ाव मेरी यात्रा में जोड़ें | 把这一站加入我的行程
Be back by {t} | Vuelva antes de las $1 | $1 तक वापस आएँ | 请在 $1 前回来
Be back by {t}. | Vuelva antes de las $1. | $1 तक वापस आएँ। | 请在 $1 前回来。
Back to your trip | Volver a su viaje | अपनी यात्रा पर वापस | 返回您的行程
Show me the shop | Mostrarme la tienda | मुझे दुकान दिखाएँ | 带我去商店
The shop | La tienda | दुकान | 商店
Map of the streets between you and the shop | Mapa de las calles entre usted y la tienda | आपके और दुकान के बीच की सड़कों का नक्शा | 您与商店之间的街道地图
Stop at a shop on the way | Parar en una tienda en el camino | रास्ते में दुकान पर रुकें | 顺路去一家商店
Say which train you are on. | Diga en qué tren está. | बताएँ कि आप किस ट्रेन में हैं। | 选择您所在的列车。
The app says where to get off and how to get back, also with no signal in the tunnel. | La app dice dónde bajar y cómo volver, también sin señal en el túnel. | ऐप बताता है कि कहाँ उतरें और वापस कैसे आएँ, सुरंग में बिना सिग्नल के भी। | 应用会告诉您在哪里下车、怎样返回，隧道里没有信号也能用。
Find a pharmacy or groceries near a station of your trip, with the minutes the stop adds and the opening hours when they are known. | Encuentre una farmacia o comida cerca de una estación de su viaje, con los minutos que añade la parada y el horario cuando se conoce. | अपनी यात्रा के किसी स्टेशन के पास दवा या किराने की दुकान ढूँढें, साथ में कितने मिनट ज़्यादा लगेंगे और खुलने का समय, जब पता हो। | 在行程的某个车站附近找药店或超市，并显示多花的分钟数和已知的营业时间。
` };
Lang.build = () => {
  const col = { es: 1, hi: 2, zh: 3 }[Lang.now], esc = s => s.replace(/[.*+?^()|[\]\\$]/g, '\\$&'), kind = { '{n}': '(\\d[\\d.,]*)', '{t}': '(\\d{1,2}:\\d\\d(?: [ap]m)?)', '{$}': '(\\$\\d[\\d.]*)', '{s}': '((?:(?!(?<!\\b(?:St|Mt))[.?] [A-Z$]).)+?)' };
  Lang.exact = new Map(); Lang.rules = [];
  for (const line of Lang.text.trim().split('\n')) { const c = line.split(' | '), out = c[col].trim(); /\{[nts$]\}/.test(c[0]) ? Lang.rules.push([RegExp('^' + c[0].split(/(\{[nts$]\})/).map(p => kind[p] || esc(p)).join('') + '$'), out, c[0].replace(/\{.\}/g, '').length + (c[0].includes('{s}') ? 0 : 500)]) : Lang.exact.set(c[0], out); }
  Lang.rules.sort((a, b) => b[2] - a[2]); Lang.cache.clear();
};
// One whole piece of text, or null when no row covers it
Lang.one = t => {
  const x = Lang.exact.get(t); if (x != null) return x;
  for (const [re, out] of Lang.rules) { const m = t.match(re); if (m) return out.replace(/\$(\d)([!+])?/g, (_, n, f) => f === '!' ? Lang.tr(m[n]) : f === '+' ? m[n].split(' + ').map(Lang.tr).join(' + ') : m[n]); }
  return null;
};
Lang.parts = t => {
  for (const c of [' · ', ' + ']) if (t.includes(c)) return t.split(c).map(x => Lang.tr(x)).join(c);
  if (/^\d/.test(t) && t.includes(', ')) { const dot = t.endsWith('.'), l = (dot ? t.slice(0, -1) : t).split(', ').map(x => Lang.one(x) ?? (x.includes(' + ') ? Lang.tr(x) : x)); return l.join(', ') + (dot ? '.' : ''); }
  return t;
};
Lang.tr = text => {
  if (Lang.now === 'en' || !text || !/[A-Za-z]{2}/.test(text)) return text; const hit = Lang.cache.get(text); if (hit != null) return hit;
  const t = text.replace(/\s+/g, ' ').trim(), pad = s => text.match(/^\s*/)[0] + s + text.match(/\s*$/)[0]; let r = Lang.one(t);
  // Not one known sentence: try it sentence by sentence, joining as many as one row covers, then the parts of each
  if (r == null) {
    const p = t.split(/(?<=(?<!\b(?:St|Mt|Jct|Univ|E|W|N|S|Dr))[.?])\s+(?=[A-Z$\d])/), out = [];
    for (let i = 0; i < p.length;) { let k = p.length, o = null; for (; k > i; k--) if ((o = Lang.one(p.slice(i, k).join(' '))) != null) break; if (o == null) { o = Lang.parts(p[i]); k = i + 1; } out.push(o); i = k; }
    r = out.join(Lang.now === 'zh' ? '' : ' ');
  }
  if (Lang.cache.size > 5000) Lang.cache.clear(); r = pad(r); Lang.cache.set(text, r); return r;
};
Lang.walk = root => {
  if (root.nodeType === 3) { const p = root.parentElement; if (p && !p.closest('[data-raw],script,style,svg')) { const n = Lang.tr(root.data); if (n !== root.data) root.data = n; } return; }
  if (root.nodeType !== 1 || root.closest('[data-raw],svg')) return;
  for (const a of ['placeholder', 'aria-label']) for (const e of [root, ...root.querySelectorAll(`[${a}]`)]) if (e.hasAttribute(a)) { e.dataset.en ||= e.getAttribute(a); const n = Lang.tr(e.dataset.en); if (e.getAttribute(a) !== n) e.setAttribute(a, n); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(Lang.walk);
};
// Chooses the language before anything is drawn. A change of language reloads the page, so nothing is left half translated.
Lang.start = () => {
  let v = 'en'; try { v = JSON.parse(localStorage.getItem('ni-lang')) || window.LANG_ || 'en'; } catch {} Lang.now = ['es', 'hi', 'zh'].includes(v) ? v : 'en'; Lang.loc = { en: 'en-US', es: 'es-US', hi: 'hi-IN-u-nu-latn', zh: 'zh-CN' }[Lang.now]; document.documentElement.lang = Lang.now === 'zh' ? 'zh-Hans' : Lang.now; if (Lang.now === 'en') return; Lang.build(); Lang.walk(document.body);
  new MutationObserver(l => { for (const m of l) { if (m.type === 'characterData') Lang.walk(m.target); else m.addedNodes.forEach(Lang.walk); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
};
if (typeof module !== 'undefined') module.exports = Lang; else Lang.start();
