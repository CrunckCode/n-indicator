// Finds a feature of the app from everyday words, in any of the four languages and in Hindi typed with English letters. No screen code.
// Each row: key | the name on the screen | one short line | words in English | Spanish | Hindi, and Hindi in English letters | Chinese
// A new feature needs a row here, a case in openFeature (app.js) and, for a new name, a row in i18n.js.
const Finder = { text: `
wc | Toilets | Where to go, and when it is open | toilet washroom restroom bathroom loo wc pee lavatory changing baby diaper | baño baños aseo aseos servicio servicios sanitario inodoro | शौचालय टॉयलेट बाथरूम वॉशरूम पेशाब सुलभ shauchalay sauchalay bathrum tatti peshab susu sulabh | 厕所 洗手间 卫生间 公厕 如厕
lost | I'm lost | Where you are, and the way home | lost where am i location position nearest near me find myself confused help way home | perdido perdida donde estoy ubicación cerca volver casa | खो गया गुम रास्ता भटक नज़दीक लोकेशन kho gaya gum rasta bhatak nazdeek kaha hoon | 迷路 我在哪 位置 附近 回家
wrong | Wrong train | Where to get off, and the way back | wrong train direction express skipped missed stop went past uptown instead downtown mistake turn back other way opposite | tren equivocado equivocada dirección contraria error volver atrás expreso pasé parada | ग़लत ट्रेन उल्टी दिशा वापस लौटना छूट गया galat train galti ulti disha wapas direction | 坐错 坐错车 坐反 反方向 错车 坐过站 返回
stop | Stop on the way | A pharmacy or groceries near your trip | pharmacy drugstore medicine groceries grocery supermarket food shop shopping store milk bread errand on way home cvs walgreens duane reade | farmacia medicina comida supermercado compras tienda leche pan bodega de camino | दवा दवाई केमिस्ट किराना राशन दुकान सामान ख़रीदना dawa dawai dukaan kirana rashan saman medical chemist | 药店 药房 买药 超市 买菜 杂货 商店 购物 顺路
guide | Guide me to the train | The right entrance, and if you will make it | entrance exit stairs gate door arrow direction walk station find way platform compass catch make it | entrada salida escaleras puerta flecha dirección andén brújula alcanzar | प्रवेश द्वार गेट सीढ़ी दरवाज़ा रास्ता दिशा तीर प्लेटफॉर्म gate seedhi darwaza disha platform kaunsa | 入口 出口 楼梯 方向 站台 箭头 指南针
air | Go to the airport | JFK, Newark or LaGuardia | airport flight plane fly jfk newark ewr laguardia lga airtrain terminal luggage travel | aeropuerto vuelo avión volar terminal maleta equipaje | हवाई अड्डा एयरपोर्ट फ़्लाइट उड़ान विमान सामान hawai adda flight udaan vimaan | 机场 飞机 航班 肯尼迪 纽瓦克 拉瓜迪亚 行李
usual | My usual trip | A warning before you leave | usual daily commute office work every day morning routine warning problem school job | habitual diario trabajo oficina todos los días aviso mañana escuela rutina | रोज़ रोज़ाना ऑफिस काम सुबह चेतावनी स्कूल daftar roz rozana subah kaam office | 每天 通勤 上班 日常 提醒 上学
works | Planned changes | Weekend work, or any date | planned changes weekend work closed closure construction maintenance service change not running shutdown block saturday sunday | cambios previstos fin de semana obras cerrado cerrada mantenimiento sábado domingo corte | बदलाव वीकेंड काम बंद मरम्मत शनिवार रविवार badlav band marammat shanivar ravivar | 计划 变更 周末 施工 停运 维修 关闭 周六 周日
night | Night route | Fewer changes, less waiting | night late evening dark midnight safe | noche nocturna tarde medianoche oscuro | रात देर अंधेरा आधी raat der andhera | 夜间 晚上 深夜 半夜
meet | Meet in the middle | A fair place for two people | meet friend middle halfway together two people date meeting between | encontrarse quedar amigo amiga mitad medio juntos reunirse punto | मिलना दोस्त बीच साथ मुलाक़ात milna dost beech mulaqat | 见面 朋友 中间 碰面 会合
pl | Famous places | Trains to the sights | famous places sights tourist attractions sightseeing visit museum park statue liberty bridge monuments see | lugares famosos turismo turista atracciones visitar museo monumentos | मशहूर जगह घूमना पर्यटन दर्शनीय ghumna mashhoor jagah paryatan | 景点 名胜 旅游 观光 参观 博物馆
onway | I'm on my way | A link family can follow | on my way follow family track send live link tracking eta mother parents friend share arrival | en camino seguir familia enlace rastrear madre padres | रास्ते में परिवार लिंक माँ पीछा raste parivar family link maa | 在路上 家人 跟踪 链接 到达 分享
under | Underground mode | Your stops, with no signal | underground tunnel no signal offline internet stops network without wifi next stop | subterráneo túnel sin señal paradas internet próxima parada | भूमिगत सुरंग सिग्नल नेटवर्क स्टॉप बिना इंटरनेट surang signal network bina internet | 地下 隧道 没信号 没网 离线 停靠站
fare | Fares | What each ride costs | fare fares price cost ticket money pay payment how much metrocard omny tap card pass discount senior | tarifa tarifas precio costo billete boleto pagar dinero cuánto tarjeta descuento | किराया टिकट कीमत दाम पैसे भुगतान कार्ड कितना kiraya paisa paise ticket kitna daam bhugtan | 票价 车票 多少钱 价格 付款 刷卡 优惠
week | What a week costs | The cheapest way to pay | week weekly month monthly pass cheapest cheap save cost cap unlimited | semana semanal mes mensual abono barato ahorrar pase | हफ़्ता महीना पास सस्ता बचत hafta mahina pass sasta bachat | 每周 一周 每月 月票 周票 便宜 省钱
taxi | Yellow taxi estimate | Compare it with the train | taxi cab uber lyft car ride estimate | taxi coche carro auto | टैक्सी कैब गाड़ी ऑटो taxi gaadi gadi auto | 出租车 打车 的士 网约车
new | New to New York | How it all works, step by step | new visitor tourist beginner first time learn how works uptown downtown local express lesson rules tips use guide | nuevo nueva visitante principiante primera vez aprender cómo funciona consejos | नया नए पहली बार सीखना कैसे अपटाउन डाउनटाउन naya pehli baar seekhna kaise | 新手 初来 第一次 学习 怎么坐 上城 下城 快车
alerts | Trip alerts | When to leave, and where to get off | alert alerts alarm reminder remind notify notification wake bell get off stop sleep | alerta alertas alarma recordatorio aviso notificación despertar bajar | अलर्ट अलार्म याद सूचना उतरना जगाना alarm yaad utarna jagana suchna | 提醒 闹钟 通知 下车 叫醒
last | Last good train tonight | Before the long gaps at night | last train tonight final | último último tren esta noche | आख़िरी अंतिम ट्रेन रात aakhri akhri antim | 末班车 最后一班 末班
step | Step-free trips | Elevators and ramps, no stairs | step free wheelchair elevator lift ramp stroller pram disabled disability accessible accessibility stairs escalator knee | silla de ruedas ascensor elevador rampa cochecito discapacidad accesible escaleras sin escalones | व्हीलचेयर लिफ़्ट रैंप विकलांग दिव्यांग बिना सीढ़ी wheelchair lift viklang divyang bina seedhi | 轮椅 电梯 无障碍 坡道 婴儿车 残疾
save | Save this trip | Tap the star to keep it | save star favorite favourite bookmark keep saved trips | guardar favorito favoritos estrella guardado | सेव पसंदीदा सहेजें save pasandida | 收藏 保存 星标
share | Share a trip | Send the times to a friend | share send message whatsapp text friend | compartir enviar mensaje amigo | शेयर भेजना संदेश share bhejna whatsapp | 分享 发送 微信
time | Pick a time | Leave later, or on another day | time date later tomorrow schedule calendar timetable day plan future | hora fecha después mañana horario calendario día | समय तारीख़ बाद कल समय-सारणी samay tarikh kal baad time table | 时间 日期 明天 以后 时刻表
late | How late is it usually? | With the steps of each trip | late delay delays delayed usually on time reliable punctual | retraso retrasos tarde puntual demora | देर लेट देरी समय पर der late deri | 晚点 延误 准时
stn | Next trains at a station | Every line, and what is live | station board departures next train platform | estación salidas próximos trenes | स्टेशन अगली ट्रेन station agli train | 车站 下一班 发车
bus | Buses near you | The next buses at each stop | bus buses stop mta | autobús autobuses bus parada guagua camión | बस बसें bus | 巴士 公交 公交车
bike | Citi Bike | Bikes and free docks near you | bike bikes bicycle cycle citibike citi ebike | bicicleta bicicletas bici | साइकिल cycle saikil | 单车 自行车 共享单车
ferry | NYC Ferry | The next boats at each dock | ferry boat boats ship dock water pier | ferri barco barcos muelle | फ़ेरी नाव जहाज़ naav boat | 渡轮 轮渡 船 码头
map | Rail map | Every line on one map | map lines network picture subway | mapa plano líneas metro | नक्शा मैप लाइन naksha map | 地图 线路图 地铁图
addr | Go to an address | Type a street and a number | address street house building hotel destination go avenue | dirección calle casa edificio hotel ir | पता गली सड़क होटल pata gali sadak hotel jana | 地址 街道 酒店 去
report | Report a problem | Crowded, closed or broken | report crowded crowd broken closed entrance elevator problem rush | informar lleno roto cerrado problema ascensor | शिकायत भीड़ ख़राब टूटा shikayat bheed kharab toota | 报告 拥挤 坏了 故障 问题
homeset | Set my home | One tap for the way back | home house set my place live | casa hogar mi casa | घर मेरा ghar | 家 我的家 住处
workset | Set my work | One tap for the way there | work office job set | trabajo oficina | काम ऑफिस दफ़्तर kaam daftar | 公司 工作 办公室
lang | Language | English, Spanish, Hindi or Chinese | language english spanish hindi chinese translate | idioma inglés español hindi chino traducir | भाषा हिंदी हिन्दी अंग्रेज़ी bhasha hindi angrezi | 语言 中文 英文 翻译
look | Look | Light or dark | dark light mode night theme color colour black white screen brightness | oscuro claro modo tema color pantalla | डार्क लाइट रंग काला dark light rang kala | 深色 浅色 夜间模式 主题 颜色
size | Text size | Larger letters | text size font bigger large larger letters small read eyes zoom | texto tamaño letra letras grande leer | अक्षर बड़ा फ़ॉन्ट आकार akshar bada font | 字体 大字 文字大小 放大
voice | Voice directions | The phone says each step | voice speak sound audio read aloud talk hear spoken | voz hablar sonido audio leer | आवाज़ बोलना सुनना aawaz awaaz bolna sunna | 语音 声音 朗读 播报
set | Settings | Language, text size, home and work | settings options preferences change | ajustes configuración opciones | सेटिंग settings | 设置 选项
acct | Account | Your trips on a new phone | account log in login sign in signin signup sign up google email password log out logout profile delete account | cuenta iniciar sesión entrar correo contraseña cerrar sesión eliminar perfil | खाता लॉग इन ईमेल पासवर्ड khata login account | 账户 登录 注册 邮箱 密码 退出 注销
help | Service changes and help | Phone numbers and official pages | help phone number call police emergency 911 511 contact status official lost property bag wallet found mta | ayuda teléfono número policía emergencia contacto objetos perdidos bolso | मदद फ़ोन नंबर पुलिस आपातकाल सामान madad phone number police | 帮助 电话 警察 紧急 失物 联系
widget | Home screen widget | The next trains without opening the app | widget home screen | widget pantalla de inicio | विजेट होम स्क्रीन widget | 小组件 桌面
install | Install on this phone | Open it like any other app | install download app icon iphone android add home screen | instalar descargar icono | इंस्टॉल डाउनलोड install download | 安装 下载
feedback | Send feedback | A problem or an idea | feedback idea suggest suggestion complaint bug wrong contact developer message | comentarios opinión idea sugerencia queja error | सुझाव राय शिकायत गलत sujhav shikayat galat | 反馈 建议 意见 错误
all | What this app can do | Every feature in simple words | features everything list what can do guide explain | funciones todo lista qué puede | सुविधाएँ सब कुछ सूची suvidha sab kuch | 功能 所有 列表
about | About | Version, sources and developer | about version developer who made deepak chaudhary source | acerca versión desarrollador quién | बारे संस्करण डेवलपर किसने barey kisne banaya | 关于 版本 开发者
` };
// Small letters, without accents and without the dot under Hindi letters, so that "bano" finds "baño"
Finder.norm = s => String(s).toLowerCase().replace(/['’]/g, '').normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
Finder.list = Finder.text.trim().split('\n').map(l => { const [k, t, s, ...w] = l.split(' | '); return { k, t, s, w: Finder.norm(w.join(' ')).split(' '), name: Finder.norm(t).split(' ') }; });
// Words that say nothing about what is wanted. They count only when nothing else was typed.
Finder.skip = new Set(Finder.norm(`a an the is are am i me my in on at to of for and or do does can how what where when which there please want need show find get go near nearest nearby closest here this it with train trains app use open turn
el la los las un una de del en para por y o como donde cuando que hay quiero necesito mi cerca mas cercano tren trenes aqui esta abrir buscar
कहाँ कहां कैसे क्या है हैं का की के को में से पर मुझे मेरा मेरी पास और यह चाहिए ट्रेन kahan kaha kaise kya hai hain ka ki ke ko mein se par mujhe mera meri paas aur yeh chahiye wala`).split(' '));
Finder.cjk = /[\u3400-\u9fff]/;
// One letter wrong, missing, extra or swapped; two in a long word. The first letter must be right.
Finder.close = (a, b) => {
  const max = a.length < 5 ? 0 : a.length < 9 ? 1 : 2; if (!max || a[0] !== b[0] || Math.abs(a.length - b.length) > max) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length] <= max;
};
// The features that fit, best first. Each has sure: false when only a guess at a misspelled word, or a part of the words, fits. tr: puts a name into the rider's language
Finder.search = (q, tr = x => x, on = () => true) => {
  const all = Finder.norm(q).split(' ').filter(Boolean); if (!all.length) return [];
  const sense = all.filter(x => !Finder.skip.has(x)), words = sense.length ? sense : all, out = [];
  Finder.list.forEach((f, n) => {
    if (!on(f.k)) return; const name = [...f.name, ...Finder.norm(tr(f.t)).split(' ')]; let sum = 0, hit = 0, sure = true;
    for (const w of words) {
      let s = 0;
      if (Finder.cjk.test(w)) { for (const x of [...f.w, ...name]) if (Finder.cjk.test(x)) s = Math.max(s, x === w ? 10 : w.includes(x) ? 6 + x.length : x.includes(w) ? 6 : 0); }
      else { const best = l => { let b = 0; for (const x of l) b = Math.max(b, x === w ? 10 : w.length > 1 && x.startsWith(w) ? 7 : Finder.close(w, x) ? 4 : 0); return b; }; const a = best(name), b = best(f.w); s = Math.max(a && a + 2, b); }
      if (s) { hit++; sum += s; if (s < 5) sure = false; }
    }
    if (hit) out.push({ ...f, hit, sum, sure: sure && hit === words.length, n });
  });
  const most = Math.max(0, ...out.map(x => x.hit)), top = Math.max(0, ...out.filter(x => x.hit === most).map(x => x.sum));
  return out.filter(x => x.hit === most && x.sum >= top * .45).sort((a, b) => b.sum - a.sum || a.n - b.n).slice(0, 6);
};
if (typeof module !== 'undefined') module.exports = Finder;
