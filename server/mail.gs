// Sends the log in codes of N-Indicator from your own Gmail, for free. This runs at script.google.com, not on Cloudflare.
// How to set it up: CLAUDE.md, part 19. Gmail lets a normal account send to 100 people a day this way.
// It can send only this one message. Someone who found the address and the key could not write anything else with it.

const WORDS = {
  en: ['Your N-Indicator code: ', 'Your log in code', 'Type this code in the app. It works for 10 minutes.', 'If you did not ask for it, ignore this email. Never give the code to anyone.'],
  es: ['Su código de N-Indicator: ', 'Su código para iniciar sesión', 'Escriba este código en la app. Sirve durante 10 minutos.', 'Si no lo pidió, ignore este correo. No dé el código a nadie.'],
  hi: ['आपका N-Indicator कोड: ', 'लॉग इन का कोड', 'यह कोड ऐप में लिखें। यह 10 मिनट तक चलेगा।', 'अगर आपने यह नहीं माँगा, तो इस ईमेल को छोड़ दें। कोड किसी को न दें।'],
  zh: ['您的 N-Indicator 验证码：', '登录验证码', '请在应用中输入此验证码，10 分钟内有效。', '如果不是您本人操作，请忽略此邮件。不要把验证码告诉任何人。'],
};

/** Run this once. It makes the key and shows it under "Execution log". Running it again makes a new key and ends the old one. */
function setup() {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KEY', key);
  console.log('MAIL_KEY: ' + key);
  console.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  let ok = false;
  try {
    const b = JSON.parse(e.postData.contents), key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (key && b.key === key && /^\d{6}$/.test(b.code) && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(b.to)) {
      const [subject, title, how, not] = WORDS[b.lang] || WORDS.en;
      MailApp.sendEmail({
        to: b.to, name: 'N-Indicator', subject: subject + b.code, body: [title, '', b.code, '', how, not, '', 'N-Indicator'].join('\n'),
        htmlBody: '<div style="background:#F4F5F7;padding:28px 12px;font-family:Helvetica,Arial,sans-serif;color:#101828"><div style="max-width:440px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E2E6EB">' +
          '<div style="background:#0F2C59;color:#fff;font-weight:bold;font-size:19px;padding:18px 24px">N<span style="color:#FF5A3C">-</span>Indicator</div><div style="padding:24px"><p style="font-size:20px;font-weight:bold;margin:0 0 6px">' + title + '</p><p style="margin:0;color:#545F70">' + how + '</p>' +
          '<p style="font-size:36px;font-weight:bold;letter-spacing:8px;background:#F4F5F7;border-radius:12px;text-align:center;padding:16px 0;margin:20px 0">' + b.code + '</p><p style="margin:0;color:#545F70;font-size:14px">' + not + '</p></div></div></div>',
      });
      ok = true;
    }
  } catch (err) { console.error(err.message); }
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}
