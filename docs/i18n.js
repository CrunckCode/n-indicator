// Hindi and Spanish. The app writes English; this turns each piece of text into the chosen language as it reaches the screen.
// Station, street and line names stay as they are on the signs. Notices written by the MTA and PATH stay in English.
// Each row: English | Spanish | Hindi. {n} a number, {t} a clock time, {$} a price, {s} any words. $1! means that part is translated too.
const Lang = { now: 'en', cache: new Map(), rules: null, text: `
Trains | Trenes | ट्रेनें
Stations | Estaciones | स्टेशन
Map | Mapa | नक्शा
Fares & more | Tarifas y más | किराया व अन्य
From | Desde | कहाँ से
To | Hasta | कहाँ तक
Leave now | Salir ahora | अभी निकलें
Now | Ahora | अभी
Pick a time | Elegir hora | समय चुनें
Station, address or bus | Estación, dirección o autobús | स्टेशन, पता या बस
Buses | Autobuses | बसें
Loading the timetable… | Cargando los horarios… | समय-सारणी लोड हो रही है…
Loading the buses… | Cargando los autobuses… | बसें लोड हो रही हैं…
Loading the bike stations… | Cargando las estaciones de bicicletas… | साइकिल स्टेशन लोड हो रहे हैं…
Finding the nearest stations… | Buscando las estaciones más cercanas… | सबसे नज़दीकी स्टेशन ढूँढ रहे हैं…
Looking up addresses… | Buscando direcciones… | पते ढूँढ रहे हैं…
min | min | मिनट
{n} min | $1 min | $1 मिनट
{n} h {n} min | $1 h $2 min | $1 घंटे $2 मिनट
{n} mi | $1 mi | $1 मील
{n} min walk | $1 min a pie | $1 मिनट पैदल
{t} to {t} | $1 a $2 | $1 से $2
{t} to {t}, {n} min | $1 a $2, $3 min | $1 से $2, $3 मिनट
{t} to {t}, {n} h {n} min | $1 a $2, $3 h $4 min | $1 से $2, $3 घंटे $4 मिनट
{t} to {t}, {n} min, with the walk | $1 a $2, $3 min, con la caminata | $1 से $2, $3 मिनट, पैदल मिलाकर
{t} to {t}, {n} h {n} min, with the walk | $1 a $2, $3 h $4 min, con la caminata | $1 से $2, $3 घंटे $4 मिनट, पैदल मिलाकर
{t}, arrives {t} | $1, llega $2 | $1, पहुँच $2
{t} from {s} | $1 desde $2 | $1, $2 से
{t} from | $1 desde | $1, यहाँ से:
Arrives {t} | Llega $1 | पहुँच $1
Arrive {t} | Llegada $1 | पहुँच $1
Leave by {t} | Salga antes de las $1 | $1 तक निकलें
Leave by {t}. | Salga antes de las $1. | $1 तक निकलें।
At the door {t} | En la puerta $1 | दरवाज़े पर $1
in {n} min | en $1 min | $1 मिनट में
Then {t} | Después $1 | फिर $1
Then {t}, {t} | Después $1, $2 | फिर $1, $2
Then {t}, {t}, {t} | Después $1, $2, $3 | फिर $1, $2, $3
Then {t}, {t}, {t}, {t} | Después $1, $2, $3, $4 | फिर $1, $2, $3, $4
{s}, {n} min walk. | $1, $2 min a pie. | $1, $2 मिनट पैदल।
No other in the next {n} hours | No hay otro en las próximas $1 horas | अगले $1 घंटों में और नहीं
No other in the next {n} minutes | No hay otro en los próximos $1 minutos | अगले $1 मिनट में और नहीं
{n} stops · to {s} | $1 paradas · hacia $2 | $1 स्टॉप · $2 की ओर
Change at {s} | Transbordo en $1 | यहाँ बदलें: $1
Via {s}, {n} min walk | Por $1, $2 min a pie | $1 होकर, $2 मिनट पैदल
Via {s} | Por $1 | $1 होकर
Fast | Rápido | तेज़
Slow | Lento | धीमी
Fastest | Más rápido | सबसे तेज़
Shortest | Más corto | सबसे छोटा
Live | En vivo | लाइव
on time | a tiempo | समय पर
{n} min late | $1 min tarde | $1 मिनट देर
{n} min early | $1 min antes | $1 मिनट पहले
Delayed | Con retraso | देर से
Show this route on the map | Ver esta ruta en el mapa | यह रास्ता नक्शे पर देखें
Alerts | Avisos | अलर्ट
Share | Compartir | साझा करें
Taxi | Taxi | टैक्सी
Help | Ayuda | मदद
Samsung phones can put an app to sleep when you rarely open it, and then alerts stay silent. To prevent that, open settings, tap Battery and choose Unrestricted. | Los Samsung pueden suspender una app que se abre poco, y entonces los avisos no suenan. Para evitarlo, abra los ajustes, toque Batería y elija Sin restricciones. | Samsung फ़ोन कम खुलने वाली ऐप को सुला सकता है, तब अलर्ट नहीं बजते। इससे बचने के लिए सेटिंग्स खोलें, बैटरी पर टैप करें और Unrestricted चुनें।
Put N-Indicator on your Home Screen | Ponga N-Indicator en la pantalla de inicio | N-Indicator को होम स्क्रीन पर रखें
Put it on your Home Screen | Ponerla en la pantalla de inicio | इसे होम स्क्रीन पर रखें
Show me how | Ver cómo | तरीका देखें
Not now | Ahora no | अभी नहीं
On this phone | En este teléfono | इस फ़ोन पर
Saved on this phone. It opens without internet. | Guardada en este teléfono. Se abre sin internet. | इस फ़ोन पर सेव है। बिना इंटरनेट भी खुलता है।
Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that. | Toque el menú en el extremo izquierdo de la barra de dirección y luego Compartir. En iOS 26 el menú son tres puntos a la derecha. Si ve un botón Compartir, tóquelo. | पते वाली पट्टी के बाएँ सिरे पर मेनू पर, फिर Share पर टैप करें। iOS 26 में मेनू दाईं ओर तीन बिंदु है। अगर Share बटन दिखे तो उसी पर टैप करें।
Tap View More or scroll down, then tap Add to Home Screen. | Toque Ver más o baje, y luego Añadir a pantalla de inicio. | View More पर टैप करें या नीचे जाएँ, फिर Add to Home Screen पर टैप करें।
Leave Open as Web App on and tap Add. | Deje activado Abrir como app web y toque Añadir. | Open as Web App चालू रहने दें और Add पर टैप करें।
Open N-Indicator from the Home Screen once while you have internet. After that it opens without internet too. | Abra N-Indicator una vez desde la pantalla de inicio con internet. Después también se abre sin internet. | इंटरनेट रहते हुए N-Indicator को एक बार होम स्क्रीन से खोलें। उसके बाद यह बिना इंटरनेट भी खुलेगा।
On iPhone there is no widget, alerts cannot ring while the app is closed, and PATH and NYC Ferry show timetable times instead of live times. | En iPhone no hay widget, los avisos no suenan con la app cerrada, y PATH y NYC Ferry muestran horarios fijos en lugar de tiempos en vivo. | iPhone पर विजेट नहीं है, ऐप बंद होने पर अलर्ट नहीं बजते, और PATH व NYC Ferry में लाइव के बजाय समय-सारणी के समय दिखते हैं।
Location is off. In the iPhone settings, open Privacy & Security, Location Services, Safari Websites and choose While Using the App. Or type an address. | La ubicación está desactivada. En los ajustes del iPhone, abra Privacidad y seguridad, Localización, Sitios web de Safari y elija Mientras se usa la app. O escriba una dirección. | लोकेशन बंद है। iPhone की सेटिंग्स में Privacy & Security, Location Services, Safari Websites खोलें और While Using the App चुनें। या पता लिखें।
This app cannot ring on an iPhone while it is closed. Set an alarm in the Clock app for the times below. | Esta app no puede sonar en un iPhone cuando está cerrada. Ponga una alarma en la app Reloj a las horas de abajo. | iPhone पर बंद होने पर यह ऐप नहीं बज सकता। नीचे दिए समय के लिए Clock ऐप में अलार्म लगाएँ।
Set it for {t}, for the {t} train from {s}. | Póngala a las $1, para el tren de las $2 desde $3. | $3 से $2 की ट्रेन के लिए $1 का अलार्म लगाएँ।
Set it for {t}. | Póngala a las $1. | $1 का अलार्म लगाएँ।
PATH live times show only in the Android app. | Los tiempos en vivo de PATH solo se ven en la app de Android. | PATH का लाइव समय सिर्फ़ Android ऐप में दिखता है।
NYC Ferry live times show only in the Android app. | Los tiempos en vivo de NYC Ferry solo se ven en la app de Android. | NYC Ferry का लाइव समय सिर्फ़ Android ऐप में दिखता है।
PATH and NYC Ferry live times show only in the Android app. | Los tiempos en vivo de PATH y NYC Ferry solo se ven en la app de Android. | PATH और NYC Ferry का लाइव समय सिर्फ़ Android ऐप में दिखता है।
These are official timetable times. | Estos son los horarios oficiales. | ये आधिकारिक समय-सारणी के समय हैं।
Share this trip | Compartir viaje | यात्रा साझा करें
Other ways to go | Otras rutas | दूसरे रास्ते
Later | Más tarde | बाद की ट्रेनें
Later trains | Trenes siguientes | बाद की ट्रेनें
Whole day | Todo el día | पूरा दिन
Back to the next trains | Volver a los próximos trenes | अगली ट्रेनों पर लौटें
Without a train | Sin tren | बिना ट्रेन के
Bus, no change | Autobús directo | सीधी बस
From {s}, {n} min walk in all | Desde $1, $2 min a pie en total | $1 से, कुल $2 मिनट पैदल
From {s}, about {n} mi | Desde $1, unas $2 mi | $1 से, लगभग $2 मील
Pick two different stations. | Elija dos estaciones distintas. | दो अलग स्टेशन चुनें।
No trains found for this trip. | No hay trenes para este viaje. | इस यात्रा के लिए ट्रेन नहीं मिली।
Try another date. | Pruebe otra fecha. | दूसरी तारीख़ चुनें।
No more trains for this trip today. | No hay más trenes hoy para este viaje. | आज इस यात्रा के लिए और ट्रेन नहीं है।
The next one is {s} at {t}. | El próximo es el $1 a las $2. | अगली $1 को $2 पर है।
See those trains | Ver esos trenes | वे ट्रेनें देखें
Walking is quicker. | Es más rápido caminar. | पैदल जाना ज़्यादा तेज़ है।
Walk it. | Vaya a pie. | पैदल जाएँ।
The whole way is about {n} min on foot. | Todo el camino son unos $1 min a pie. | पूरा रास्ता पैदल लगभग $1 मिनट है।
By train it is about {n} min. | En tren son unos $1 min. | ट्रेन से लगभग $1 मिनट।
{s} and {s} share the same nearest station, {s}. | $1! y $2! tienen la misma estación más cercana, $3. | $1! और $2! का सबसे नज़दीकी स्टेशन एक ही है, $3।
It is about {n} min on foot. | Son unos $1 min a pie. | पैदल लगभग $1 मिनट।
Start at | Empiece en | यहाँ से शुरू करें:
, {n} min walk from {s}. | , a $1 min a pie de $2!. | , $2! से $1 मिनट पैदल।
Get off at | Baje en | यहाँ उतरें:
, then walk {n} min to {s}. | , y camine $1 min hasta $2!. | , फिर $2! तक $1 मिनट पैदल।
where you are | donde está usted | आपकी जगह
you | usted | आप
The nearest station is {s}, {n} min walk, but it {s}. | La estación más cercana es $1, a $2 min a pie, pero $3!. | सबसे नज़दीकी स्टेशन $1 है, $2 मिनट पैदल, लेकिन $3!।
takes about {n} min longer in all and costs {$} more | tarda unos $1 min más en total y cuesta $2 más | कुल लगभग $1 मिनट ज़्यादा लगते हैं और $2 ज़्यादा ख़र्च होता है
takes about {n} min longer in all | tarda unos $1 min más en total | कुल लगभग $1 मिनट ज़्यादा लगते हैं
costs {$} more and saves only {n} min | cuesta $1 más y ahorra solo $2 min | $1 ज़्यादा लगता है और सिर्फ़ $2 मिनट बचते हैं
costs {$} more | cuesta $1 más | $1 ज़्यादा लगता है
needs one more change | requiere un transbordo más | एक बार और बदलना पड़ता है
means more walking | hay que caminar más | ज़्यादा चलना पड़ता है
is no faster in all | no es más rápido en total | कुल मिलाकर तेज़ नहीं है
No station is close to {s}. | No hay ninguna estación cerca de $1!. | $1! के पास कोई स्टेशन नहीं है।
A bus or a taxi may be better for the last part. | Un autobús o un taxi puede ser mejor para el último tramo. | आख़िरी हिस्से के लिए बस या टैक्सी बेहतर हो सकती है।
Stations near {s} | Estaciones cerca de $1! | $1! के पास के स्टेशन
{n} min in all, {s} | $1 min en total, $2+ | कुल $1 मिनट, $2+
NJ Transit ticket | billete de NJ Transit | NJ Transit टिकट
light rail ticket | billete de tren ligero | लाइट रेल टिकट
Metro-North ticket | billete de Metro-North | Metro-North टिकट
LIRR ticket | billete de LIRR | LIRR टिकट
Next trains, {t} | Próximos trenes, $1 | अगली ट्रेनें, $1
Next ferries, {t} | Próximos ferris, $1 | अगली फ़ेरी, $1
Next trains at {s}, {t} | Próximos trenes en $1, $2 | $1 पर अगली ट्रेनें, $2
Next ferries at {s}, {t} | Próximos ferris en $1, $2 | $1 पर अगली फ़ेरी, $2
No trains in the next {n} hours. | No hay trenes en las próximas $1 horas. | अगले $1 घंटों में कोई ट्रेन नहीं।
No trains in the next {n} minutes. | No hay trenes en los próximos $1 minutos. | अगले $1 मिनट में कोई ट्रेन नहीं।
No ferries in the next {n} hours. | No hay ferris en las próximas $1 horas. | अगले $1 घंटों में कोई फ़ेरी नहीं।
Plan a trip from here | Planear un viaje desde aquí | यहाँ से यात्रा बनाएँ
Track {s} | Vía $1 | ट्रैक $1
Buses near {s}, {t} | Autobuses cerca de $1!, $2 | $1! के पास बसें, $2
Citi Bike near {s} | Citi Bike cerca de $1! | $1! के पास Citi Bike
Printed bus times. | Horarios impresos de autobús. | बसों का छपा हुआ समय।
Live bus times are not in this app. | Esta app no tiene horarios de autobús en vivo. | इस ऐप में बसों का लाइव समय नहीं है।
No buses within a short walk in the next 90 minutes. | No hay autobuses cerca en los próximos 90 minutos. | अगले 90 मिनट में पास में कोई बस नहीं।
The app has all New York City buses, and the NJ Transit buses that stop near Harrison or a PATH station. | La app tiene todos los autobuses de Nueva York y los de NJ Transit que paran cerca de Harrison o de una estación PATH. | ऐप में न्यूयॉर्क शहर की सभी बसें और Harrison या PATH स्टेशन के पास रुकने वाली NJ Transit बसें हैं।
The MTA has printed its bus times up to 2 January 2027. | La MTA publicó sus horarios de autobús hasta el 2 de enero de 2027. | MTA ने बसों का समय 2 जनवरी 2027 तक छापा है।
After that this app repeats the same week, so check the sign at the stop. | Después esta app repite la misma semana, así que mire el cartel de la parada. | उसके बाद ऐप वही हफ़्ता दोहराता है, इसलिए स्टॉप का बोर्ड देख लें।
Show fewer | Mostrar menos | कम दिखाएँ
Show all {n} buses | Mostrar los $1 autobuses | सभी $1 बसें दिखाएँ
Whole {s} line | Toda la línea $1 | पूरी $1 लाइन
All buses at this stop | Todos los autobuses de esta parada | इस स्टॉप की सभी बसें
Tap a stop for its next buses. | Toque una parada para ver sus próximos autobuses. | अगली बसें देखने के लिए स्टॉप पर टैप करें।
This direction has no buses today on its main route. | Hoy no hay autobuses en esta dirección en su ruta principal. | आज इस दिशा में मुख्य रास्ते पर बस नहीं है।
Next buses at this stop, {t}. | Próximos autobuses en esta parada, $1. | इस स्टॉप पर अगली बसें, $1।
Printed times. | Horarios impresos. | छपा हुआ समय।
No buses here in the next 3 hours. | No hay autobuses aquí en las próximas 3 horas. | अगले 3 घंटों में यहाँ कोई बस नहीं।
{s} bus | Autobús $1 | बस $1
To {s} | Hacia $1 | $1 की ओर
Getting the number of bikes… | Consultando las bicicletas… | साइकिलों की गिनती ला रहे हैं…
Bikes and docks at {t}. | Bicicletas y puestos a las $1. | $1 पर साइकिलें और डॉक।
The number of bikes shows in the Android app, not on this page. | El número de bicicletas se ve en la app de Android, no en esta página. | साइकिलों की गिनती Android ऐप में दिखती है, इस पेज पर नहीं।
{n} bike | $1 bicicleta | $1 साइकिल
{n} bikes | $1 bicicletas | $1 साइकिलें
{n} e-bike | $1 eléctrica | $1 ई-बाइक
{n} e-bikes | $1 eléctricas | $1 ई-बाइक
{n} free dock | $1 puesto libre | $1 ख़ाली डॉक
{n} free docks | $1 puestos libres | $1 ख़ाली डॉक
{n} bikes, {n} e-bikes, {n} free docks | $1 bicicletas, $2 eléctricas, $3 puestos libres | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bikes, {n} e-bike, {n} free docks | $1 bicicletas, $2 eléctrica, $3 puestos libres | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bike, {n} e-bikes, {n} free docks | $1 bicicleta, $2 eléctricas, $3 puestos libres | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bike, {n} e-bike, {n} free docks | $1 bicicleta, $2 eléctrica, $3 puestos libres | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bikes, {n} e-bikes, {n} free dock | $1 bicicletas, $2 eléctricas, $3 puesto libre | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bikes, {n} e-bike, {n} free dock | $1 bicicletas, $2 eléctrica, $3 puesto libre | $1 साइकिलें, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bike, {n} e-bikes, {n} free dock | $1 bicicleta, $2 eléctricas, $3 puesto libre | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक
{n} bike, {n} e-bike, {n} free dock | $1 bicicleta, $2 eléctrica, $3 puesto libre | $1 साइकिल, $2 ई-बाइक, $3 ख़ाली डॉक
{n} docks | $1 puestos | $1 डॉक
Closed right now | Cerrada ahora | अभी बंद
Minutes are on foot. | Los minutos son a pie. | मिनट पैदल चलने के हैं।
Tap a station for the way there in Google Maps. | Toque una estación para ver cómo llegar en Google Maps. | रास्ता Google Maps में देखने के लिए स्टेशन पर टैप करें।
Without a membership: {$} to unlock, and e-bikes cost {$} a minute in New York or {$} in New Jersey. | Sin membresía: $1 para desbloquear, y las eléctricas cuestan $2 por minuto en Nueva York o $3 en Nueva Jersey. | बिना सदस्यता: अनलॉक $1, और ई-बाइक न्यूयॉर्क में $2 या न्यू जर्सी में $3 प्रति मिनट।
Without a membership: {$} to unlock, and e-bikes are charged by the minute. | Sin membresía: $1 para desbloquear, y las eléctricas se cobran por minuto. | बिना सदस्यता: अनलॉक $1, और ई-बाइक का किराया प्रति मिनट।
Rent in the Citi Bike app. | Alquile en la app de Citi Bike. | Citi Bike ऐप से किराए पर लें।
No Citi Bike station within a 15 minute walk. | No hay estación de Citi Bike a menos de 15 minutos a pie. | 15 मिनट पैदल दूरी में कोई Citi Bike स्टेशन नहीं।
In New Jersey, Citi Bike is in Jersey City and Hoboken. | En Nueva Jersey, Citi Bike está en Jersey City y Hoboken. | न्यू जर्सी में Citi Bike सिर्फ़ Jersey City और Hoboken में है।
Close | Cerrar | बंद करें
Where from? | ¿Desde dónde? | कहाँ से?
Where to? | ¿Adónde? | कहाँ जाना है?
Use my location | Usar mi ubicación | मेरी लोकेशन लें
My location | Mi ubicación | मेरी लोकेशन
near {s} | cerca de $1 | $1 के पास
near {s}, at {t} | cerca de $1, a las $2 | $1 के पास, $2 पर
Find the best station near you | Busca la mejor estación cerca de usted | आपके पास का सबसे अच्छा स्टेशन
Stations, buses and bikes near you | Estaciones, autobuses y bicicletas cerca de usted | आपके पास के स्टेशन, बसें और साइकिलें
Finding you… | Buscando su ubicación… | आपकी जगह ढूँढ रहे हैं…
You are about {n} miles from the nearest station here. | Está a unas $1 millas de la estación más cercana. | आप यहाँ के सबसे नज़दीकी स्टेशन से लगभग $1 मील दूर हैं।
Type an address instead. | Escriba una dirección. | इसके बजाय पता लिखें।
Location is off for N-Indicator. | La ubicación está desactivada para N-Indicator. | N-Indicator के लिए लोकेशन बंद है।
Allow it in the phone settings, or type an address. | Actívela en los ajustes del teléfono o escriba una dirección. | फ़ोन की सेटिंग में चालू करें, या पता लिखें।
This page may not read your location. | Esta página no puede leer su ubicación. | यह पेज आपकी लोकेशन नहीं पढ़ सकता।
It works in the Android app. | Funciona en la app de Android. | यह Android ऐप में चलता है।
Location is off for this page. | La ubicación está desactivada para esta página. | इस पेज के लिए लोकेशन बंद है।
Allow it in the browser, or type an address. | Actívela en el navegador o escriba una dirección. | ब्राउज़र में चालू करें, या पता लिखें।
Could not find you just now. | No pudimos ubicarlo ahora. | अभी आपकी जगह नहीं मिली।
Try again near a window or outside, or type an address. | Inténtelo cerca de una ventana o afuera, o escriba una dirección. | खिड़की के पास या बाहर फिर कोशिश करें, या पता लिखें।
Type a station, a famous place, or an address such as 11 Wall Street. | Escriba una estación, un lugar famoso o una dirección como 11 Wall Street. | स्टेशन, मशहूर जगह या पता लिखें, जैसे 11 Wall Street।
Type a station, an address, or a bus such as M15 or 40. | Escriba una estación, una dirección o un autobús como M15 o 40. | स्टेशन, पता या बस लिखें, जैसे M15 या 40।
Station, place or address | Estación, lugar o dirección | स्टेशन, जगह या पता
Addresses you used | Direcciones recientes | आपके इस्तेमाल किए पते
Stations and places | Estaciones y lugares | स्टेशन और जगहें
Streets and addresses | Calles y direcciones | सड़कें और पते
More stations | Más estaciones | और स्टेशन
also {s} | también $1 | $1 भी
Get off at {s} | Baje en $1 | $1 पर उतरें
Nearest station: {s}, {n} min walk | Estación más cercana: $1, a $2 min a pie | सबसे नज़दीकी स्टेशन: $1, $2 मिनट पैदल
Middle of the street. | Mitad de la calle. | सड़क का बीच।
Number not on file, so this uses the closest one. | Número no registrado; se usa el más cercano. | यह नंबर नहीं मिला, इसलिए सबसे पास वाला लिया है।
A long street: tap to add the house number. | Calle larga: toque para añadir el número. | लंबी सड़क: मकान नंबर जोड़ने के लिए टैप करें।
Type the house number in front of the street name. | Escriba el número antes del nombre de la calle. | सड़क के नाम से पहले मकान नंबर लिखें।
Nothing found. | No se encontró nada. | कुछ नहीं मिला।
Check the spelling, or type a house number and street, such as 350 5th Avenue. | Revise la ortografía o escriba número y calle, como 350 5th Avenue. | स्पेलिंग देखें, या मकान नंबर और सड़क लिखें, जैसे 350 5th Avenue।
Addresses cover the five boroughs, and the towns near PATH in New Jersey. | Hay direcciones de los cinco condados y de las ciudades cerca de PATH en Nueva Jersey. | पते पाँचों बरो और न्यू जर्सी में PATH के पास के शहरों के हैं।
Distance {n} mi. | Distancia $1 mi. | दूरी $1 मील।
, {n} min. | , $1 min. | , $1 मिनट।
, {n} h {n} min. | , $1 h $2 min. | , $1 घंटे $2 मिनट।
, {n} min. Distance {n} mi. | , $1 min. Distancia $2 mi. | , $1 मिनट। दूरी $2 मील।
, {n} h {n} min. Distance {n} mi. | , $1 h $2 min. Distancia $3 mi. | , $1 घंटे $2 मिनट। दूरी $3 मील।
, with {n} min of riding over about {n} miles. | , con $1 min en bicicleta por unas $2 millas. | , जिसमें लगभग $2 मील साइकिल, $1 मिनट।
. Fare: {s}. | . Tarifa: $1+. | । किराया: $1+।
Fare: {s}. | Tarifa: $1+. | किराया: $1+।
{$} in all. | $1 en total. | कुल $1।
{$} before that ticket. | $1 sin contar ese billete. | उस टिकट के बिना $1।
Includes {n} minutes of walking. | Incluye $1 minutos a pie. | इसमें $1 मिनट पैदल शामिल है।
subway {$} | metro $1 | सबवे $1
{$}, subway | $1, metro | $1, सबवे
LIRR off-peak {$} | LIRR hora valle $1 | LIRR ऑफ़-पीक $1
LIRR peak {$} | LIRR hora punta $1 | LIRR पीक $1
Metro-North off-peak {$} | Metro-North hora valle $1 | Metro-North ऑफ़-पीक $1
Metro-North peak {$} | Metro-North hora punta $1 | Metro-North पीक $1
{$}, LIRR off-peak | $1, LIRR hora valle | $1, LIRR ऑफ़-पीक
{$}, LIRR peak | $1, LIRR hora punta | $1, LIRR पीक
{$}, Metro-North off-peak | $1, Metro-North hora valle | $1, Metro-North ऑफ़-पीक
{$}, Metro-North peak | $1, Metro-North hora punta | $1, Metro-North पीक
your {s} (price not in this app) | su $1! (precio no incluido en la app) | आपका $1! (कीमत ऐप में नहीं)
NJ Transit bus ticket (price not in this app) | billete de autobús de NJ Transit (precio no incluido en la app) | NJ Transit बस टिकट (कीमत ऐप में नहीं)
{$}, express bus | $1, autobús exprés | $1, एक्सप्रेस बस
free | gratis | मुफ़्त
{$}, with a free change to the subway or another bus within 2 hours | $1, con transbordo gratis al metro o a otro autobús en 2 horas | $1, 2 घंटे में सबवे या दूसरी बस में मुफ़्त बदलाव
These are printed times, and buses can run late in traffic. | Son horarios impresos y los autobuses pueden retrasarse por el tráfico. | यह छपा हुआ समय है, ट्रैफ़िक में बस देर कर सकती है।
Walk to {s} | Camine hasta $1! | $1! तक पैदल जाएँ
Walk to the bus stop at {s} | Camine hasta la parada de $1 | बस स्टॉप $1 तक पैदल जाएँ
Ride to {s} | Pedalee hasta $1 | $1 तक साइकिल चलाएँ
About {n} min from {s}. | Unos $1 min desde $2!. | $2! से लगभग $1 मिनट।
About {n} min | Unos $1 min | लगभग $1 मिनट
About {n} min. | Unos $1 min. | लगभग $1 मिनट।
It has {s} and {s} now. | Ahora tiene $1! y $2!. | अभी वहाँ $1! और $2! हैं।
It has {s} now. | Ahora tiene $1!. | अभी वहाँ $1! हैं।
About {n} minutes, inside the same building. | Unos $1 minutos, dentro del mismo edificio. | लगभग $1 मिनट, उसी इमारत के अंदर।
Go out through the gates and follow the signs. | Salga por los torniquetes y siga los carteles. | गेट से बाहर निकलें और बोर्ड के पीछे चलें।
About {n} minutes, outside. | Unos $1 minutos, por la calle. | लगभग $1 मिनट, बाहर से।
It is a separate station. | Es otra estación. | यह अलग स्टेशन है।
About {n} minutes ({s}), heading {s} from the station. | Unos $1 minutos ($2!), hacia el $3! desde la estación. | स्टेशन से $3! की ओर लगभग $1 मिनट ($2!)।
From {s}, about {n} minutes ({s}), heading {s}. | Desde $1!, unos $2 minutos ($3!), hacia el $4!. | $1! से $4! की ओर लगभग $2 मिनट ($3!)।
{n} mile | $1 milla | $1 मील
{n} miles | $1 millas | $1 मील
very close | muy cerca | बहुत पास
north | norte | उत्तर
north-east | noreste | उत्तर-पूर्व
east | este | पूर्व
south-east | sureste | दक्षिण-पूर्व
south | sur | दक्षिण
south-west | suroeste | दक्षिण-पश्चिम
west | oeste | पश्चिम
north-west | noroeste | उत्तर-पश्चिम
Street by street in Google Maps | Calle por calle en Google Maps | Google Maps में रास्ता देखें
Take | Tome | लें:
Take the | Tome el | लें:
to {s} | hacia $1 | $1 की ओर
Get on at | Suba en | यहाँ चढ़ें:
Get on at {t}. | Suba a las $1. | $1 पर चढ़ें।
Get on at {t}. Get off at | Suba a las $1. Baje en | $1 पर चढ़ें। यहाँ उतरें:
at {t}. | a las $1. | $1 पर।
at {t}, the next stop. | a las $1, la próxima parada. | $1 पर, अगला स्टॉप।
at {t}, {n} stops later. | a las $1, $2 paradas después. | $1 पर, $2 स्टॉप बाद।
{s}. Buy your ticket before you board. | $1. Compre su billete antes de subir. | $1। चढ़ने से पहले टिकट ख़रीदें।
Step-free only | Solo sin escaleras | सिर्फ़ बिना सीढ़ी वाला रास्ता
Loading the elevator list… | Cargando los ascensores… | लिफ़्ट की सूची आ रही है…
Step-free station | Estación sin escaleras | बिना सीढ़ी वाला स्टेशन
Step-free for some trains only | Sin escaleras solo para algunos trenes | सिर्फ़ कुछ ट्रेनों के लिए बिना सीढ़ी
Not step-free | No es accesible sin escaleras | बिना सीढ़ी वाला नहीं
step-free | sin escaleras | बिना सीढ़ी
not step-free | con escaleras | सीढ़ियाँ हैं
uptown only | solo hacia el norte | सिर्फ़ उत्तर की ओर
downtown only | solo hacia el sur | सिर्फ़ दक्षिण की ओर
is not step-free. | tiene escaleras. | पर सीढ़ियाँ हैं।
{s} is not step-free. | $1 tiene escaleras. | $1 पर सीढ़ियाँ हैं।
There is no full step-free way to its platforms. The closest step-free stations: | No hay un camino completo sin escaleras hasta los andenes. Las estaciones sin escaleras más cercanas: | प्लेटफ़ॉर्म तक बिना सीढ़ी का पूरा रास्ता नहीं है। सबसे नज़दीकी बिना सीढ़ी वाले स्टेशन:
{n} min away | a $1 min | $1 मिनट दूर
Show all trains | Ver todos los trenes | सभी ट्रेनें देखें
No step-free trip found for this time. One of these stations may be step-free in one direction only, or at some hours only. | No hay viaje sin escaleras a esta hora. Puede que una de estas estaciones solo sea accesible en un sentido o a ciertas horas. | इस समय बिना सीढ़ी वाला रास्ता नहीं मिला। हो सकता है कोई स्टेशन सिर्फ़ एक दिशा में बिना सीढ़ी का हो।
Elevator out of service: | Ascensor fuera de servicio: | लिफ़्ट बंद है:
Out of service | Fuera de servicio | बंद
Working | Funciona | चालू
Elevator | Ascensor | लिफ़्ट
1 elevator out of service | 1 ascensor fuera de servicio | 1 लिफ़्ट बंद
{n} elevators out of service | $1 ascensores fuera de servicio | $1 लिफ़्ट बंद
Expected back today at {t}. | Vuelve hoy a las $1. | आज $1 तक चालू होने की उम्मीद।
Expected back {s} at {t}. | Vuelve el $1 a las $2. | $1 को $2 तक चालू होने की उम्मीद।
Check the elevators before you go. | Revise los ascensores antes de salir. | निकलने से पहले लिफ़्ट देख लें।
Step-free all the way. | Sin escaleras en todo el viaje. | पूरा रास्ता बिना सीढ़ी का है।
Step-free all the way. The MTA reports no subway elevator out of service on this trip. | Sin escaleras en todo el viaje. La MTA no informa de ascensores averiados en este viaje. | पूरा रास्ता बिना सीढ़ी का है। MTA के अनुसार इस यात्रा में कोई सबवे लिफ़्ट बंद नहीं है।
Step-free all the way when the elevators are working. | Sin escaleras si los ascensores funcionan. | लिफ़्ट चालू हों तो पूरा रास्ता बिना सीढ़ी का है।
Live elevator status shows in the Android app. | El estado de los ascensores se ve en la app de Android. | लिफ़्ट की ताज़ा स्थिति Android ऐप में दिखती है।
Elevator news is not in this app for {s}. | La app no tiene avisos de ascensores de $1. | $1 की लिफ़्ट की ख़बर इस ऐप में नहीं है।
Leave by the stairs at | Salga por las escaleras de | सीढ़ी से निकलें:
Leave by the elevator at | Salga por el ascensor de | लिफ़्ट से निकलें:
Leave by the escalator at | Salga por la escalera mecánica de | एस्केलेटर से निकलें:
Leave by the ramp at | Salga por la rampa de | रैंप से निकलें:
Leave by the exit at | Salga por la salida de | निकास से निकलें:
Leave by the entrance at | Salga por la entrada de | प्रवेश से निकलें:
Go in by the stairs at | Entre por las escaleras de | सीढ़ी से अंदर जाएँ:
Go in by the elevator at | Entre por el ascensor de | लिफ़्ट से अंदर जाएँ:
Go in by the escalator at | Entre por la escalera mecánica de | एस्केलेटर से अंदर जाएँ:
Go in by the ramp at | Entre por la rampa de | रैंप से अंदर जाएँ:
Go in by the exit at | Entre por la salida de | निकास से अंदर जाएँ:
Go in by the entrance at | Entre por la entrada de | प्रवेश से अंदर जाएँ:
{t} for {s} | $1 para $2 | $1 ($2)
{t} for {s}. | $1 para $2. | $1 ($2)।
{s}, train {n}. Buy your ticket before you board. | $1, tren $2. Compre su billete antes de subir. | $1, ट्रेन $2। चढ़ने से पहले टिकट ख़रीदें।
{s} ferry. Buy the ticket in the NYC Ferry app or at the machine on the dock. | Ferri $1. Compre el billete en la app NYC Ferry o en la máquina del muelle. | $1 फ़ेरी। टिकट NYC Ferry ऐप या घाट की मशीन से लें।
All stops | Todas las paradas | सभी स्टॉप
Change trains at {s} | Cambie de tren en $1 | $1 पर ट्रेन बदलें
Your next train leaves at {t}. | Su próximo tren sale a las $1. | आपकी अगली ट्रेन $1 पर है।
Follow the signs inside to {s}, about {n} minutes. | Siga los carteles hasta $1, unos $2 minutos. | अंदर बोर्ड देखकर $1 जाएँ, लगभग $2 मिनट।
Allow about {n} minutes. | Calcule unos $1 minutos. | लगभग $1 मिनट रखें।
Take the Staten Island Ferry | Tome el ferri de Staten Island | Staten Island फ़ेरी लें
Free. | Gratis. | मुफ़्त।
Allow about {n} minutes with the wait. | Calcule unos $1 minutos con la espera. | इंतज़ार समेत लगभग $1 मिनट रखें।
{s} is by {s}. | $1 está junto a $2. | $1, $2 के पास है।
Alerts for this trip | Avisos para este viaje | इस यात्रा के अलर्ट
Alerts ring in the Android app. | Los avisos suenan en la app de Android. | अलर्ट Android ऐप में बजते हैं।
A web page cannot ring once it is closed. | Una página web no puede sonar cuando está cerrada. | बंद होने पर वेब पेज नहीं बज सकता।
Notifications are off for N-Indicator, so alerts cannot ring. | Las notificaciones están desactivadas para N-Indicator y los avisos no pueden sonar. | N-Indicator की सूचनाएँ बंद हैं, इसलिए अलर्ट नहीं बज सकते।
Open settings | Abrir ajustes | सेटिंग खोलें
Train | Tren | ट्रेन
Time to leave | Hora de salir | निकलने का समय
For the {t} train. | Para el tren de las $1. | $1 की ट्रेन के लिए।
It is too late for this one, so pick a later train. | Ya es tarde para este; elija un tren posterior. | इसके लिए देर हो चुकी है, बाद की ट्रेन चुनें।
Rings at {t} for the {t} train from {s}. | Suena a las $1 para el tren de las $2 desde $3. | $3 से $2 की ट्रेन के लिए $1 पर बजेगा।
Minutes you need to reach {s} | Minutos que necesita para llegar a $1 | $1 पहुँचने में लगने वाले मिनट
Before each stop where you get off | Antes de cada parada donde baja | हर उतरने वाले स्टॉप से पहले
Before your stop | Antes de su parada | आपके स्टॉप से पहले
It goes by train times, so if your train is held up after you lose signal it can be early. | Se guía por los horarios; si su tren se retrasa y no hay señal, puede ser antes de tiempo. | यह ट्रेन के समय से चलता है, इसलिए सिग्नल न हो और ट्रेन रुक जाए तो समय जल्दी का हो सकता है।
It goes by train times, so if your train is held up after you lose signal it can ring early. | Se guía por los horarios; si su tren se retrasa y no hay señal, puede sonar antes. | यह ट्रेन के समय से चलता है, इसलिए सिग्नल न हो और ट्रेन रुक जाए तो पहले बज सकता है।
Last good train tonight | Último tren bueno de esta noche | आज रात की आख़िरी अच्छी ट्रेन
The {t}. | El de las $1. | $1 की।
After it the next one is at {t}. | Después, el próximo es a las $1. | इसके बाद अगली $1 पर है।
After it the trip takes about {n} min longer. | Después el viaje tarda unos $1 min más. | इसके बाद यात्रा लगभग $1 मिनट लंबी है।
It is the last one tonight. | Es el último de esta noche. | यह आज रात की आख़िरी है।
It is too late for a warning. | Ya es tarde para avisar. | चेतावनी के लिए देर हो चुकी है।
Rings at {t}. | Suena a las $1. | $1 पर बजेगा।
Last train: this trip has trains all night with no long gap, so there is no last train to miss. | Último tren: hay trenes toda la noche sin pausas largas, así que no hay un último tren que perder. | आख़िरी ट्रेन: इस यात्रा में पूरी रात ट्रेनें हैं, इसलिए छूटने वाली आख़िरी ट्रेन नहीं है।
Leave for {s} | Salir hacia $1 | $1 के लिए निकलें
Get off at {s} | Baje en $1 | $1 पर उतरें
Cancel | Cancelar | रद्द करें
Time to leave for {s} | Hora de salir hacia $1 | $1 के लिए निकलने का समय
Your {s} leaves {s} at {t}. | Su $1! sale de $2 a las $3. | आपकी $1!, $2 से $3 पर चलेगी।
Get off soon: {s} | Baje pronto: $1 | जल्द उतरें: $1
Due at {t}. | Llega a las $1. | $1 पर पहुँचेगी।
This is your last stop. | Es su última parada. | यह आपका आख़िरी स्टॉप है।
Then take the {s} to {s}. | Luego tome el $1! hacia $2. | फिर $2 की ओर $1! लें।
Last good train at {t} | Último tren bueno a las $1 | आख़िरी अच्छी ट्रेन $1 पर
Last good train to {s} | Último tren bueno hacia $1 | $1 की आख़िरी अच्छी ट्रेन
{s} → {s} | $1! → $2! | $1! → $2!
Copied. Paste it into a message. | Copiado. Péguelo en un mensaje. | कॉपी हो गया। संदेश में पेस्ट करें।
Select the text and copy it into a message. | Seleccione el texto y cópielo en un mensaje. | टेक्स्ट चुनकर संदेश में कॉपी करें।
My trip from {s} to {s} | Mi viaje de $1! a $2! | मेरी यात्रा: $1! से $2!
My trip from {s} to {s}, {s} | Mi viaje de $1! a $2!, $3 | मेरी यात्रा: $1! से $2!, $3
my location | mi ubicación | मेरी लोकेशन
Leaving {t}, arriving about {t}. | Salgo a las $1 y llego sobre las $2. | $1 पर निकलना, लगभग $2 पर पहुँचना।
{n}. {s} from {s} at {t}, off at {s} at {t}. | $1. $2! desde $3 a las $4, bajo en $5 a las $6. | $1. $3 से $2!, $4 पर; $5 पर $6 को उतरना।
Sent from N-Indicator | Enviado desde N-Indicator | N-Indicator से भेजा गया
Steps | Pasos | निर्देश
Clear | Quitar | हटाएँ
Suburbs | Afueras | उपनगर
City | Ciudad | शहर
All | Todo | पूरा
Rail map. Tap a station to see its trains. | Mapa de trenes. Toque una estación para ver sus trenes. | रेल नक्शा। ट्रेनें देखने के लिए स्टेशन पर टैप करें।
The map did not load. Try again. | El mapa no se cargó. Inténtelo de nuevo. | नक्शा लोड नहीं हुआ। फिर कोशिश करें।
Go from here | Salir de aquí | यहाँ से जाएँ
Go to here | Ir aquí | यहाँ जाएँ
Next trains | Próximos trenes | अगली ट्रेनें
Station: {s}. | Estación: $1. | स्टेशन: $1।
Famous places | Lugares famosos | मशहूर जगहें
Tap a place for trains from your starting station. | Toque un lugar para ver trenes desde su estación de salida. | अपने स्टेशन से ट्रेनें देखने के लिए जगह पर टैप करें।
Fares | Tarifas | किराया
Settings | Ajustes | सेटिंग
Language | Idioma | भाषा
Look | Apariencia | रंग-रूप
Same as phone | Igual que el teléfono | फ़ोन जैसा
Light | Claro | हल्का
Dark | Oscuro | गहरा
Station names and MTA or PATH notices stay in English. | Los nombres de estaciones y los avisos de la MTA o PATH siguen en inglés. | स्टेशन के नाम और MTA या PATH की सूचनाएँ अंग्रेज़ी में रहती हैं।
PATH, one ride | PATH, un viaje | PATH, एक यात्रा
PATH, from 3 January 2027 | PATH, desde el 3 de enero de 2027 | PATH, 3 जनवरी 2027 से
PATH, 65 and over or disability | PATH, mayores de 65 o con discapacidad | PATH, 65+ या दिव्यांग
half fare | media tarifa | आधा किराया
Subway, one ride | Metro, un viaje | सबवे, एक यात्रा
Subway, most you pay in 7 days with the same card | Metro, máximo en 7 días con la misma tarjeta | सबवे, एक ही कार्ड से 7 दिन में अधिकतम
Subway, reduced fare | Metro, tarifa reducida | सबवे, रियायती किराया
LIRR or Metro-North inside the city | LIRR o Metro-North dentro de la ciudad | शहर के अंदर LIRR या Metro-North
{$}, or {$} peak | $1, o $2 en hora punta | $1, या पीक में $2
LIRR and Metro-North farther out | LIRR y Metro-North más lejos | शहर के बाहर LIRR और Metro-North
shown with each trip | se muestra en cada viaje | हर यात्रा के साथ दिखता है
City bus, one ride | Autobús urbano, un viaje | सिटी बस, एक यात्रा
City express bus | Autobús exprés | एक्सप्रेस बस
NYC Ferry, one ride | NYC Ferry, un viaje | NYC Ferry, एक यात्रा
Citi Bike without a membership | Citi Bike sin membresía | बिना सदस्यता Citi Bike
{$} to unlock, e-bikes {$} a minute | $1 por desbloquear, eléctricas $2 por minuto | अनलॉक $1, ई-बाइक $2 प्रति मिनट
NJ Transit trains, buses and light rail | Trenes, autobuses y tren ligero de NJ Transit | NJ Transit ट्रेन, बस और लाइट रेल
see njtransit.com | ver njtransit.com | njtransit.com देखें
Harrison to a subway station | De Harrison a una estación de metro | Harrison से सबवे स्टेशन तक
{$}, PATH plus subway | $1, PATH más metro | $1, PATH और सबवे
Yellow taxi estimate | Cálculo de taxi amarillo | पीली टैक्सी का अनुमान
Distance, miles | Distancia, millas | दूरी, मील
Minutes stopped or slow | Minutos parado o lento | रुके या धीमे मिनट
When | Cuándo | कब
Area | Zona | इलाक़ा
Normal hours | Horario normal | सामान्य समय
Weekday 4 to 8 pm | Entre semana, 4 a 8 pm | कामकाजी दिन, शाम 4 से 8
Night, 8 pm to 6 am | Noche, 8 pm a 6 am | रात 8 से सुबह 6
Manhattan, 60 St or south | Manhattan, 60 St o al sur | Manhattan, 60 St या दक्षिण
Manhattan, 60 to 96 St | Manhattan, 60 a 96 St | Manhattan, 60 से 96 St
Outside those areas | Fuera de esas zonas | इन इलाक़ों के बाहर
About {$} | Unos $1 | लगभग $1
before tip and tolls, within New York City. | sin propina ni peajes, dentro de Nueva York. | टिप और टोल के बिना, न्यूयॉर्क शहर के अंदर।
Includes the state and city surcharges. | Incluye los recargos del estado y la ciudad. | राज्य और शहर के अधिभार शामिल हैं।
Service changes and help | Cambios de servicio y ayuda | सेवा में बदलाव और मदद
PATH live alerts | Avisos en vivo de PATH | PATH लाइव अलर्ट
Subway service status | Estado del metro | सबवे की स्थिति
PATH phone | Teléfono de PATH | PATH फ़ोन
MTA phone | Teléfono de la MTA | MTA फ़ोन
511, or 718-330-1234 | 511, o 718-330-1234 | 511, या 718-330-1234
Emergency | Emergencia | आपातकाल
New York City services | Servicios de la ciudad de Nueva York | न्यूयॉर्क शहर की सेवाएँ
Install on this phone | Instalar en este teléfono | इस फ़ोन में इंस्टॉल करें
Install N-Indicator | Instalar N-Indicator | N-Indicator इंस्टॉल करें
In Safari, tap Share, then Add to Home Screen. | En Safari, toque Compartir y luego Añadir a pantalla de inicio. | Safari में Share, फिर Add to Home Screen पर टैप करें।
Open the browser menu and choose Install app or Add to Home screen. | Abra el menú del navegador y elija Instalar app o Añadir a pantalla de inicio. | ब्राउज़र मेनू खोलें और Install app या Add to Home screen चुनें।
About | Acerca de | ऐप के बारे में
Developed by | Desarrollado por | बनाने वाले
Version {n} | Versión $1 | संस्करण $1
Getting live times… | Obteniendo horarios en vivo… | लाइव समय ला रहे हैं…
Printed timetable. | Horario impreso. | छपी समय-सारणी।
Live times work in the Android app, not on this page. | Los horarios en vivo funcionan en la app de Android, no en esta página. | लाइव समय Android ऐप में चलता है, इस पेज पर नहीं।
No internet. | Sin internet. | इंटरनेट नहीं है।
These are printed timetable times. | Son horarios impresos. | यह छपी समय-सारणी का समय है।
NJ Transit and light rail times are printed timetable times. | Los horarios de NJ Transit y tren ligero son impresos. | NJ Transit और लाइट रेल का समय छपी सारणी का है।
Live times are not available right now. | No hay horarios en vivo en este momento. | अभी लाइव समय नहीं मिल रहा।
Live at {t}. | En vivo a las $1. | $1 पर लाइव।
Unmarked trains are timetable times. | Los trenes sin marca usan el horario impreso. | बिना निशान वाली ट्रेनें समय-सारणी से हैं।
Live at {t}, except {s}: timetable times. | En vivo a las $1, excepto $2!: horario impreso. | $1 पर लाइव, $2! को छोड़कर: छपा समय।
some subway lines | algunas líneas del metro | कुछ सबवे लाइनें
PATH and some subway lines | PATH y algunas líneas del metro | PATH और कुछ सबवे लाइनें
Printed timetable for this date. | Horario impreso para esta fecha. | इस तारीख़ की छपी समय-सारणी।
Live times are for today only. | Los horarios en vivo son solo para hoy. | लाइव समय सिर्फ़ आज का है।
{n} more service change on these lines | $1 cambio más en estas líneas | इन लाइनों पर $1 और बदलाव
{n} more service changes on these lines | $1 cambios más en estas líneas | इन लाइनों पर $1 और बदलाव
Service change | Cambio de servicio | सेवा में बदलाव
No more detail given. | Sin más detalles. | और जानकारी नहीं दी गई।
Public holiday. | Día festivo. | सार्वजनिक छुट्टी।
The subway times are its holiday timetable. | El metro sigue su horario de festivo. | सबवे छुट्टी की समय-सारणी पर है।
PATH has not printed its times for this date yet, so PATH trains here follow its current timetable. | PATH aún no publicó horarios para esta fecha; se usa el horario actual. | PATH ने इस तारीख़ का समय अभी नहीं छापा, इसलिए मौजूदा समय दिखाया है।
{s}: no printed times for this date yet, so these follow the last printed week. | $1: aún no hay horarios para esta fecha; se usa la última semana publicada. | $1: इस तारीख़ का समय अभी नहीं छपा, इसलिए आख़िरी छपा हफ़्ता दिखाया है।
This app holds timetables from 22 December 2026 to 15 May 2027. | Esta app tiene horarios del 22 de diciembre de 2026 al 15 de mayo de 2027. | इस ऐप में 22 दिसंबर 2026 से 15 मई 2027 तक की समय-सारणी है।
Pick a date in that range. | Elija una fecha en ese periodo. | इसी बीच की तारीख़ चुनें।
The timetable did not load. | Los horarios no se cargaron. | समय-सारणी लोड नहीं हुई।
Check your connection and open the app again. | Revise su conexión y abra la app de nuevo. | इंटरनेट जाँचें और ऐप फिर खोलें।
Swap From and To | Intercambiar origen y destino | कहाँ से और कहाँ तक बदलें
Save this trip | Guardar este viaje | यह यात्रा सहेजें
Zoom out | Alejar | छोटा करें
Zoom in | Acercar | बड़ा करें
Date | Fecha | तारीख़
Time | Hora | समय
Light Rail | Tren ligero | लाइट रेल
Ferry | Ferri | फ़ेरी
{s} train | tren $1 | $1 ट्रेन
{s} ferry | ferri $1 | $1 फ़ेरी
` };
Lang.build = () => {
  const col = { es: 1, hi: 2 }[Lang.now], esc = s => s.replace(/[.*+?^()|[\]\\$]/g, '\\$&'), kind = { '{n}': '(\\d[\\d.,]*)', '{t}': '(\\d{1,2}:\\d\\d(?: [ap]m)?)', '{$}': '(\\$\\d[\\d.]*)', '{s}': '((?:(?!(?<!\\b(?:St|Mt))[.?] [A-Z$]).)+?)' };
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
    r = out.join(' ');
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
  let v = 'en'; try { v = JSON.parse(localStorage.getItem('ni-lang')) || 'en'; } catch {} Lang.now = ['es', 'hi'].includes(v) ? v : 'en'; Lang.loc = { en: 'en-US', es: 'es-US', hi: 'hi-IN-u-nu-latn' }[Lang.now]; document.documentElement.lang = Lang.now; if (Lang.now === 'en') return; Lang.build(); Lang.walk(document.body);
  new MutationObserver(l => { for (const m of l) { if (m.type === 'characterData') Lang.walk(m.target); else m.addedNodes.forEach(Lang.walk); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
};
if (typeof module !== 'undefined') module.exports = Lang; else Lang.start();
