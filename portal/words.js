/*
 * Persian for the client page, and the ready step names in three languages.
 * PORTAL_FA: every word of the page (the same keys as STR.en in app.js).
 * PORTAL_WORD(text, lang): a project made from a template keeps its names in one language. When a text is one of the ready ones
 * (templates.js), it comes back in the client's language. A text that the team wrote stays as it is.
 */
window.PORTAL_FA = {
  pageTitle: 'صفحهٔ مشتریان میراس', brand: 'میراس', skip: 'رفتن به محتوا', signOut: 'خروج',
  langLabel: 'زبان', footer: 'لوسیل، قطر', toDark: 'حالت تیره', toLight: 'حالت روشن', menu: 'بخش‌ها',
  pgHome: 'نمای کلی', pgReview: 'منتظر شما', pgSteps: 'مراحل', pgFiles: 'فایل‌ها', pgMessages: 'پیام‌ها', pgNumbers: 'آمار',
  tileSteps: 'مرحلهٔ انجام‌شده', tileFiles: 'فایل', tileWait: 'منتظر شما', tileMsgs: 'پیام', tileOf: '{n} از {total}',
  latestNone: 'پیام‌های تیم اینجا دیده می‌شود.', writeUs: 'برای ما بنویسید', filesNone: 'فایل‌های شما اینجا دیده می‌شود.', prevStep: 'مرحلهٔ قبل', nextStep: 'مرحلهٔ بعد',
  welcomeTitle: 'خوش آمدید.', welcomeLead: 'نام خود را بنویسید تا پروژه‌هایتان باز شود.', yourName: 'نام شما', open: 'باز کردن', opening: 'در حال باز شدن…',
  errNameEmpty: 'نام خود را بنویسید.', errOldLink: 'این لینک دیگر کار نمی‌کند. لینک جدید را از ما بخواهید.',
  signinTitle: 'خوش آمدید.', signinLead: 'نام خود و کدی را که برایتان فرستادیم بنویسید.', noLink: 'برای ورود، لینک خصوصی را که برایتان فرستادیم باز کنید.',
  previewBanner: 'پیش‌نمایش: مشتری این صفحه را می‌بیند. اینجا کد لازم نیست.', errPreviewNone: 'هیچ مشتری این نام لینک را ندارد. آدرس را بررسی کنید و دوباره امتحان کنید.',
  videoPosterNote: 'فایل ویدیو. لینک بعداً اضافه می‌شود.', nameHint: 'کنار نظرهای شما نشان داده می‌شود.',
  codeLabel: 'کد ورود', codeHint: 'سه گروه چهارتایی از حرف یا عدد.', errCodeEmpty: 'کد ورود را بنویسید.',
  errMismatch: 'این کد با این لینک جور نیست. بررسی کنید و دوباره امتحان کنید.', errLocked: 'کد چند بار اشتباه وارد شد. {m} دقیقه صبر کنید و دوباره امتحان کنید.',
  errNetwork: 'به سرور وصل نشدیم. اینترنت خود را بررسی کنید و دوباره امتحان کنید.', errGeneric: 'مشکلی پیش آمد. کمی بعد دوباره امتحان کنید.',
  errSessionEnded: 'زمان ورود شما تمام شد. نام خود را دوباره بنویسید.', errInvalid: 'نوشته‌ها را بررسی کنید و دوباره امتحان کنید.', errGone: 'این مورد دیگر اینجا نیست. صفحه تازه شد.',
  hello: 'سلام، {name}.', needsTitle: 'منتظر نظر شما', needsNone: 'چیزی منتظر شما نیست.', noProjects: 'هنوز پروژه‌ای نیست. تیم میراس آن را اینجا اضافه می‌کند.',
  factStatus: 'وضعیت', factPriority: 'اولویت', factStart: 'تاریخ شروع', factDue: 'تاریخ تحویل', factOwner: 'مسئول', factType: 'نوع', factVersion: 'نسخه', factFile: 'فایل', factSize: 'حجم',
  prio_low: 'کم', prio_normal: 'معمولی', prio_high: 'زیاد', due: 'تحویل: {date}', ownerLine: 'مسئول: {name}', progressA: 'مراحل تأییدشده:', progressB: 'از', progressC: 'مرحله',
  timeline: 'مراحل پروژه', projectsNav: 'پروژه‌های شما', process: 'مراحل کار', stepsDone: '{done} از {total} مرحله انجام شد', stepOf: 'مرحلهٔ {n} از {total}', allDone: 'همهٔ مراحل انجام شد',
  lineNow: 'در حال کار روی: {title}', lineWait: 'منتظر شما: {title}', lineNext: 'بعدی: {title}', lineChanges: 'در حال اعمال تغییرات شما: {title}', lineDone: 'پروژهٔ شما آماده است.',
  wordDone: 'انجام شد', wordNow: 'اکنون', wordWait: 'نوبت شما', wordChanges: 'تغییرات', wordNext: 'بعدی', wordLater: 'بعداً',
  ringLabel: '{n}٪ انجام شد', ringWord: 'انجام شد', reviewNow: 'اکنون ببینید', openStep: 'باز کردن {title}', seeFiles: 'فایل‌ها را ببینید', stepEmpty: 'هنوز چیزی در این مرحله گذاشته نشده است.',
  latest: 'آخرین پیام تیم', reply: 'پاسخ', shared: 'فایل‌های تازه', seeAll: 'دیدن همه ({n})', seeLess: 'نمایش کمتر',
  svc_video: 'ویدیو', svc_social: 'شبکه‌های اجتماعی', svc_brand: 'برند', svc_web: 'وب‌سایت', svc_campaign: 'کمپین', svc_photo: 'عکاسی',
  st_pending: 'شروع نشده', st_in_progress: 'در حال انجام', st_waiting: 'منتظر شما', st_approved: 'تأیید شد', st_changes: 'تغییر خواسته شد',
  ps_planning: 'برنامه‌ریزی', ps_in_progress: 'در حال انجام', ps_review: 'بررسی', ps_live: 'منتشر شده', ps_done: 'تمام شد',
  fs_draft: 'پیش‌نویس', fs_in_review: 'در حال بررسی', fs_approved: 'تأیید شد', fs_changes: 'تغییر خواسته شد', fs_published: 'منتشر شد',
  kind_image: 'عکس', kind_video: 'ویدیو', kind_post: 'طرح پست', kind_document: 'سند', kind_link: 'لینک', unit_B: 'بایت', unit_KB: 'کیلوبایت', unit_MB: 'مگابایت',
  noFile: 'هنوز فایلی نیست', fileMissing: 'این فایل الان در دسترس نیست.', openFile: 'باز کردن فایل', openLink: 'باز کردن لینک', openDoc: 'باز کردن سند', viewFile: 'دیدن «{title}»', openFileOf: 'باز کردن «{title}»',
  previewFail: 'این فایل اینجا نشان داده نمی‌شود.', videoFail: 'مرورگر شما این ویدیو را پخش نمی‌کند.', like: 'پسندیدم', dislike: 'نپسندیدم', reactionGroup: 'نظر شما دربارهٔ «{title}»',
  approveBtn: 'تأیید', changesBtn: 'نیاز به تغییر', edit: 'ویرایش', remove: 'حذف', save: 'ذخیره', removeAsk: 'این نظر حذف شود؟', removeYes: 'بله، حذف شود',
  confirmAsk: '{name}، برای تأیید «بله» را بزنید. تأیید برگشت ندارد.', confirmAskNoName: 'برای تأیید «بله» را بزنید. تأیید برگشت ندارد.', confirmYes: 'بله، تأیید می‌کنم',
  errApproved: 'این مورد قبلاً تأیید شده است.', commentSaved: 'نظر ذخیره شد.', commentGone: 'نظر حذف شد.', details: 'جزئیات',
  decisionApproved: '{name} در {date} تأیید کرد.', decisionChanges: '{name} در {date} تغییر خواست:', decisionChangesNoNote: '{name} در {date} تغییر خواست.',
  commentsCount: 'نظرها ({n})', projectComments: 'پیام‌ها', noComments: 'هنوز پیامی نیست.', earlier: 'دیدن پیام‌های قبلی ({n})', composerLabel: 'پیام بنویسید', composerOn: 'نظر دربارهٔ «{title}»', ctxClear: 'برداشتن فایل',
  commentOnFile: 'نظر دربارهٔ این فایل', commentShort: 'نظر', sendComment: 'فرستادن', commentEmpty: 'اول چیزی بنویسید.', commentSent: 'فرستاده شد. تیم میراس باخبر شد.', counter: '{n} / {max}', roleTeam: 'تیم',
  numbers: 'آمار', earlierMonths: 'ماه‌های قبل ({n})', figFollowers: 'دنبال‌کننده', figReach: 'دسترسی', figEngagement: 'تعامل', figImpressions: 'نمایش', notReported: 'گزارش نشده', viewShot: 'اسکرین‌شات',
  shotNote: 'این اسکرین‌شات در این مرورگر در دسترس نیست.', shotAlt: 'اسکرین‌شات: {title}', loading: 'در حال بارگذاری…', approveTitle: 'این را تأیید می‌کنید؟',
  approveText: 'شما «{title}» را در {project} تأیید می‌کنید. مرحلهٔ «{step}» تأییدشده نشان داده می‌شود.', approveConfirm: 'تأیید', cancel: 'انصراف', close: 'بستن',
  changesTitle: 'چه چیزی باید تغییر کند؟', changesText: '«{title}» در {project}. مرحلهٔ «{step}» نشان می‌دهد که تغییر خواسته شده است.', changesLabel: 'نظر شما', changesHint: 'دقیق بنویسید. این نظر به تیم میراس می‌رسد.',
  changesSend: 'فرستادن درخواست', changesEmpty: 'بنویسید چه چیزی باید تغییر کند.', approveDone: 'تأیید شد: «{step}».', changesDone: 'درخواست فرستاده شد: «{step}».',
  plat_instagram: 'Instagram', plat_facebook: 'Facebook', plat_tiktok: 'TikTok', plat_linkedin: 'LinkedIn', plat_youtube: 'YouTube', plat_x: 'X', plat_snapchat: 'Snapchat', plat_website: 'وب‌سایت', plat_other: 'دیگر'
};

(function () {
  'use strict';
  var FA = {
    'Video production': 'تولید ویدیو', 'From brief to final films. The client approves the story before filming and sees a rough cut before the fine cut.': 'از بریف تا فیلم نهایی. شما داستان را قبل از فیلم‌برداری تأیید می‌کنید و تدوین اولیه را قبل از تدوین نهایی می‌بینید.',
    'Brief': 'بریف', 'Goal, audience, and the messages that must appear.': 'هدف، مخاطب و پیام‌هایی که باید دیده شود.', 'Creative brief': 'بریف خلاقانه',
    'Script and storyboard': 'فیلم‌نامه و استوری‌برد', 'The client approves the story before anything is filmed.': 'قبل از فیلم‌برداری، شما داستان را تأیید می‌کنید.', 'Script': 'فیلم‌نامه', 'Storyboard': 'استوری‌برد',
    'Production': 'تولید', 'Shoot or animate the scenes, and keep reference stills.': 'فیلم‌برداری یا ساخت انیمیشن صحنه‌ها، همراه با عکس‌های مرجع.', 'Reference stills': 'عکس‌های مرجع',
    'Rough cut': 'تدوین اولیه', 'The first edit, for notes.': 'اولین تدوین، برای نظر دادن.', 'Fine cut': 'تدوین نهایی', 'Notes applied and timing locked.': 'نظرها اعمال و زمان‌بندی نهایی شد.',
    'Delivery': 'تحویل', 'Every size, with captions.': 'همهٔ اندازه‌ها، همراه با زیرنویس.', 'Final films, 16:9 and 9:16': 'فیلم‌های نهایی، 16:9 و 9:16', 'Captions': 'زیرنویس',
    'Monthly social media': 'شبکه‌های اجتماعی ماهانه', 'One month of posts: planned, approved as a batch, scheduled and reported.': 'پست‌های یک ماه: برنامه‌ریزی، تأیید یک‌جا، زمان‌بندی و گزارش.',
    'Plan': 'برنامه', 'Goals, themes and key dates for the month.': 'هدف‌ها، موضوع‌ها و تاریخ‌های مهم ماه.', 'Monthly plan': 'برنامهٔ ماه', 'Content calendar': 'تقویم محتوا',
    'Concepts': 'ایده‌ها', 'Post ideas and visual directions.': 'ایدهٔ پست‌ها و سبک تصویری.', 'Concept boards': 'بورد ایده‌ها', 'Copy': 'متن', 'Arabic and English captions, with hashtags.': 'کپشن عربی و انگلیسی، همراه با هشتگ.',
    'Design': 'طراحی', 'Graphics and short videos.': 'طرح‌ها و ویدیوهای کوتاه.', 'Graphics': 'طرح‌ها', 'Short videos': 'ویدیوهای کوتاه', 'Client approval': 'تأیید شما', 'The client approves the whole month before anything is scheduled.': 'قبل از زمان‌بندی، شما کل ماه را تأیید می‌کنید.',
    'Post batch': 'مجموعهٔ پست‌ها', 'Schedule and report': 'زمان‌بندی و گزارش', 'Posts scheduled, published and reported.': 'پست‌ها زمان‌بندی، منتشر و گزارش می‌شود.', 'Monthly report': 'گزارش ماه',
    'Brand identity': 'هویت برند', 'From discovery to the files: name, logo, visual system and guidelines.': 'از شناخت تا فایل‌ها: نام، لوگو، سیستم تصویری و راهنما.', 'Discovery': 'شناخت', 'Interviews and a review of competitors.': 'گفت‌وگو و بررسی رقبا.', 'Discovery notes': 'یادداشت‌های شناخت',
    'Positioning and naming': 'جایگاه و نام‌گذاری', 'The message, the tone, and the name options.': 'پیام، لحن و گزینه‌های نام.', 'Brand platform': 'پلتفرم برند', 'Logo concepts': 'طرح‌های لوگو', 'Three directions, then one refined.': 'سه مسیر، سپس کامل کردن یکی.', 'Final logo': 'لوگوی نهایی',
    'Visual system': 'سیستم تصویری', 'Colour, type and icons.': 'رنگ، فونت و آیکون.', 'Visual guidelines': 'راهنمای تصویری', 'Pattern set': 'الگوها', 'Applications': 'کاربردها', 'Mock-ups on the key items.': 'نمونه روی موارد اصلی.',
    'Handover': 'تحویل فایل‌ها', 'Guidelines and the full file package.': 'راهنما و بستهٔ کامل فایل‌ها.', 'Brand guidelines': 'راهنمای برند', 'File package': 'بستهٔ فایل‌ها',
    'Website': 'وب‌سایت', 'Structure first, then design, content, build and launch.': 'اول ساختار، سپس طراحی، محتوا، ساخت و انتشار.', 'Sitemap': 'نقشهٔ سایت', 'Pages, goals, and who owns each page’s content.': 'صفحه‌ها، هدف‌ها و مسئول محتوای هر صفحه.',
    'Wireframes': 'طرح اولیهٔ صفحه‌ها', 'Layouts without visuals.': 'چیدمان، بدون تصویر.', 'Desktop and mobile designs.': 'طراحی برای کامپیوتر و موبایل.', 'Page designs': 'طراحی صفحه‌ها', 'Content': 'محتوا', 'Copy and images, checked.': 'متن و عکس، بررسی‌شده.', 'Copy deck': 'متن کامل',
    'Build and test': 'ساخت و آزمایش', 'Staging review and fixes.': 'بررسی نسخهٔ آزمایشی و اصلاح.', 'Staging site': 'سایت آزمایشی', 'Launch': 'انتشار', 'Live site, redirects and analytics.': 'سایت اصلی، انتقال لینک‌ها و آمار.', 'Live site': 'سایت اصلی',
    'Campaign and ads': 'کمپین و تبلیغات', 'One message across channels, approved before launch and reported after.': 'یک پیام در همهٔ کانال‌ها، تأیید قبل از انتشار و گزارش بعد از آن.', 'Objectives': 'هدف‌ها', 'Goal, budget, KPIs and dates.': 'هدف، بودجه، شاخص‌ها و تاریخ‌ها.', 'Campaign brief': 'بریف کمپین',
    'Audiences and channels': 'مخاطبان و کانال‌ها', 'Who we reach, where, and how the budget is split.': 'به چه کسی، کجا، و با چه تقسیم بودجه‌ای می‌رسیم.', 'Media plan': 'برنامهٔ رسانه', 'One message, two or three directions.': 'یک پیام، دو یا سه مسیر.', 'Every size and language.': 'همهٔ اندازه‌ها و زبان‌ها.', 'Ad set': 'مجموعهٔ تبلیغ', 'Cut-downs': 'نسخه‌های کوتاه',
    'Copy, visuals and links, approved together.': 'متن، تصویر و لینک، تأیید با هم.', 'Ad copy': 'متن تبلیغ', 'Launch and report': 'انتشار و گزارش', 'Monitored, then reported.': 'پیگیری، سپس گزارش.', 'Ad library': 'کتابخانهٔ تبلیغ', 'Results': 'نتیجه‌ها',
    'Photo shoot': 'عکاسی', 'Plan the shoot, capture it, choose images together, retouch and deliver.': 'برنامه‌ریزی، عکاسی، انتخاب عکس‌ها با هم، روتوش و تحویل.', 'Shot list': 'فهرست عکس‌ها', 'Shots, locations and talent.': 'عکس‌ها، مکان‌ها و افراد.', 'Call sheet': 'برنامهٔ روز', 'Time, place, crew and props.': 'زمان، مکان، گروه و وسایل.',
    'Shoot day': 'روز عکاسی', 'Capture, with a log of every set-up.': 'عکاسی، با ثبت همهٔ صحنه‌ها.', 'Behind the scenes': 'پشت صحنه', 'Selects': 'انتخاب‌ها', 'The client picks from the contact sheet.': 'شما از میان عکس‌ها انتخاب می‌کنید.', 'Contact sheet': 'همهٔ عکس‌ها در یک نگاه', 'Retouch': 'روتوش', 'Final edits in the agreed style.': 'ویرایش نهایی با سبک توافق‌شده.',
    'Final images': 'عکس‌های نهایی', 'The full set and social crops.': 'مجموعهٔ کامل و اندازه‌های شبکه‌های اجتماعی.', 'Full set': 'مجموعهٔ کامل', 'Social crops': 'اندازه‌های شبکه‌های اجتماعی',
    'Blank': 'خالی', 'Three stages to start from. Add, rename or remove any of them.': 'سه مرحله برای شروع.', 'What the client needs, and why.': 'نیاز شما، و دلیل آن.', 'Work': 'کار', 'The main work.': 'کار اصلی.', 'Client review': 'بررسی شما', 'The client reviews and answers.': 'شما بررسی می‌کنید و پاسخ می‌دهید.'
  };
  var index = Object.create(null);
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.en === 'string') {
      var all = { en: o.en, ar: o.ar, fa: FA[o.en] || o.en };
      if (!index[o.en]) index[o.en] = all;
      if (o.ar && !index[o.ar]) index[o.ar] = all;
      return;
    }
    Object.keys(o).forEach(function (k) { walk(o[k]); });
  })(window.PORTAL_TEMPLATES);

  window.PORTAL_WORD = function (text, lang) {
    var s = String(text == null ? '' : text), hit = index[s.trim()];
    if (hit) return hit[lang] || s;
    // "Video production · Company": a new project is named after its template
    var i = s.indexOf(' · ');
    var first = i > 0 ? index[s.slice(0, i).trim()] : null;
    return first ? (first[lang] || s.slice(0, i)) + s.slice(i) : s;
  };
})();
