/* MIRAS client portal: sign-in and the client's view of their projects.
 * Plain browser script, no dependencies. Needs portal/api.js first (window.PortalAPI).
 * Every piece of stored text (names, titles, notes, comments) goes through esc() before it reaches innerHTML.
 * Language: English or Arabic (RTL). Remembered in localStorage 'miras-lang'; ?lang=en|ar wins and is remembered.
 *
 * The client's view is light, top to bottom: the company; "What we need from you" (a card for each file waiting for a decision,
 * with the picture, Like, Dislike, Approve and Request changes); then each project: its title, a line of facts, one line per
 * step (only a step that needs the client is open; approved steps stay on one line), the files that are not waiting as small
 * thumbnails (a picture opens one), and one shared comment thread with one comment box; then the monthly numbers.
 * Type, version and file name sit in a closed "Details". Nothing here changes the data rules in api.js.
 */
(function () {
  'use strict';

  var PA = window.PortalAPI;
  var LANG_KEY = 'miras-lang';
  var SLUG_KEY = 'miras.portal.slug';
  var COMMENT_MAX = 2000;
  var NOTE_MAX = 1000;
  var THREAD_SHOW = 5;   // comments shown before "Show earlier comments"
  var SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

  // ---------------------------------------------------------------- strings
  var STR = {
    en: {
      pageTitle: 'MIRAS client portal', brand: 'MIRAS', skip: 'Skip to content', signOut: 'Sign out',
      langLabel: 'Language', footer: 'Lusail, Qatar',
      signinTitle: 'Sign in to your projects.',
      signinLead: 'Enter the access code we sent you.',
      noLink: 'Open the private link we sent you to sign in.',
      previewBanner: 'Preview: this is the page the client sees. No code is needed here.',
      errPreviewNone: 'No client uses that link name. Check the address and try again.',
      videoPosterNote: 'Video file. The link is added later.',
      nameLabel: 'Your name (optional)', nameHint: 'Shown on your comments. Leave it blank to use the name we have.',
      codeLabel: 'Access code', codeHint: 'Three groups of four letters or numbers.',
      signIn: 'Sign in', signingIn: 'Signing in…',
      errCodeEmpty: 'Enter your access code.',
      errMismatch: 'That code does not match this link. Check it and try again.',
      errLocked: 'Too many wrong codes. Wait {m} minutes and try again.',
      errNetwork: 'We could not reach the portal. Check your connection and try again.',
      errGeneric: 'Something went wrong. Try again in a moment.',
      errSessionEnded: 'Your session has ended. Sign in again.',
      errInvalid: 'Check what you entered and try again.',
      errGone: 'That item is no longer here. The page has been refreshed.',
      hello: 'Hello, {name}.',
      needsTitle: 'What we need from you',
      needsNone: 'Nothing is waiting for you.',
      noProjects: 'No projects yet. The Miras team will add them here.',
      factStatus: 'Status', factPriority: 'Priority', factStart: 'Start date', factDue: 'Due date', factOwner: 'Owner',
      factType: 'Type', factVersion: 'Version', factFile: 'File', factSize: 'Size',
      prio_low: 'Low', prio_normal: 'Normal', prio_high: 'High',
      due: 'Due {date}', ownerLine: 'Owner: {name}',
      progressA: 'Steps approved:', progressB: 'of', progressC: 'steps',
      timeline: 'Project steps',
      svc_video: 'Video', svc_social: 'Social media', svc_brand: 'Brand', svc_web: 'Website', svc_campaign: 'Campaign', svc_photo: 'Photo',
      st_pending: 'Not started', st_in_progress: 'In progress', st_waiting: 'Waiting for you', st_approved: 'Approved', st_changes: 'Changes requested',
      ps_planning: 'Planning', ps_in_progress: 'In progress', ps_review: 'Review', ps_live: 'Live', ps_done: 'Done',
      fs_draft: 'Draft', fs_in_review: 'In review', fs_approved: 'Approved', fs_changes: 'Changes requested', fs_published: 'Published',
      kind_image: 'Image', kind_video: 'Video', kind_post: 'Post design', kind_document: 'Document', kind_link: 'Link',
      unit_B: 'B', unit_KB: 'KB', unit_MB: 'MB',
      noFile: 'No file yet', fileMissing: 'This file is not available right now.',
      openFile: 'Open file', openLink: 'Open link', openDoc: 'Open document', viewFile: 'View "{title}"', openFileOf: 'Open "{title}"',
      previewFail: 'This file cannot be shown here.',
      videoFail: 'Your browser cannot play this video.',
      like: 'Like', dislike: 'Dislike', reactionGroup: 'Your reaction to "{title}"',
      approveBtn: 'Approve', changesBtn: 'Request changes',
      details: 'Details',
      decisionApproved: 'Approved by {name} on {date}.',
      decisionChanges: 'Changes requested by {name} on {date}:',
      decisionChangesNoNote: 'Changes requested by {name} on {date}.',
      commentsCount: 'Comments ({n})', projectComments: 'Comments', noComments: 'No comments yet.', earlier: 'Show earlier comments ({n})',
      composerLabel: 'Write a comment', composerOn: 'Comment on "{title}"', ctxClear: 'Remove file',
      commentOnFile: 'Comment on this file', commentShort: 'Comment',
      sendComment: 'Send comment',
      commentEmpty: 'Write a comment before sending.', commentSent: 'Comment sent. The Miras team has been told.',
      counter: '{n} / {max}', roleTeam: 'Team',
      numbers: 'Numbers', earlierMonths: 'Earlier months ({n})',
      figFollowers: 'Followers', figReach: 'Reach', figEngagement: 'Engagement', figImpressions: 'Impressions',
      notReported: 'Not reported', viewShot: 'Screenshot',
      shotNote: 'This screenshot is not available in this browser.', shotAlt: 'Screenshot: {title}', loading: 'Loading…',
      approveTitle: 'Approve this?',
      approveText: 'You approve "{title}" in {project}. The step "{step}" will show as approved.',
      approveConfirm: 'Approve', cancel: 'Cancel', close: 'Close',
      changesTitle: 'Request changes',
      changesText: '"{title}" in {project}. The step "{step}" will show that changes were requested.',
      changesLabel: 'What should change?', changesHint: 'Be specific. The Miras team receives this note.',
      changesSend: 'Send request', changesEmpty: 'Write what should change, so the team knows what to do.',
      approveDone: 'Approved. "{step}" is now marked as approved.',
      changesDone: 'Request sent. "{step}" now shows that changes were requested.',
      plat_instagram: 'Instagram', plat_facebook: 'Facebook', plat_tiktok: 'TikTok', plat_linkedin: 'LinkedIn',
      plat_youtube: 'YouTube', plat_x: 'X', plat_snapchat: 'Snapchat', plat_website: 'Website', plat_other: 'Other'
    },
    ar: {
      pageTitle: 'بوابة عملاء ميراس', brand: 'ميراس', skip: 'انتقل إلى المحتوى', signOut: 'تسجيل الخروج',
      langLabel: 'اللغة', footer: 'لوسيل، قطر',
      signinTitle: 'سجّل دخولك إلى مشاريعك.',
      signinLead: 'أدخل رمز الوصول الذي أرسلناه إليك.',
      noLink: 'افتح الرابط الخاص الذي أرسلناه إليك لتسجيل الدخول.',
      previewBanner: 'معاينة: هذه الصفحة التي يراها العميل. لا حاجة إلى رمز هنا.',
      errPreviewNone: 'لا يستخدم أي عميل اسم الرابط هذا. تحقّق من العنوان وحاول مرة أخرى.',
      videoPosterNote: 'ملف فيديو. يُضاف الرابط لاحقًا.',
      nameLabel: 'اسمك (اختياري)', nameHint: 'يظهر على تعليقاتك. اتركه فارغًا لاستخدام الاسم المسجّل لدينا.',
      codeLabel: 'رمز الوصول', codeHint: 'ثلاث مجموعات، كل منها أربعة أحرف أو أرقام.',
      signIn: 'تسجيل الدخول', signingIn: 'جارٍ تسجيل الدخول…',
      errCodeEmpty: 'أدخل رمز الوصول.',
      errMismatch: 'هذا الرمز لا يطابق هذا الرابط. تحقق منه وحاول مرة أخرى.',
      errLocked: 'محاولات كثيرة بأرقام خاطئة. انتظر {m} دقيقة ثم حاول مرة أخرى.',
      errNetwork: 'تعذّر الوصول إلى البوابة. تحقق من اتصالك ثم حاول مرة أخرى.',
      errGeneric: 'حدث خطأ ما. حاول مرة أخرى بعد قليل.',
      errSessionEnded: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
      errInvalid: 'تحقق مما كتبته ثم حاول مرة أخرى.',
      errGone: 'لم يعد هذا العنصر متاحًا. تم تحديث الصفحة.',
      hello: 'مرحبًا، {name}.',
      needsTitle: 'ما نحتاجه منك',
      needsNone: 'لا يوجد شيء بانتظارك.',
      noProjects: 'لا توجد مشاريع بعد. سيضيفها فريق ميراس هنا.',
      factStatus: 'الحالة', factPriority: 'الأولوية', factStart: 'تاريخ البدء', factDue: 'موعد التسليم', factOwner: 'المسؤول',
      factType: 'النوع', factVersion: 'الإصدار', factFile: 'الملف', factSize: 'الحجم',
      prio_low: 'منخفضة', prio_normal: 'عادية', prio_high: 'عالية',
      due: 'موعد التسليم: {date}', ownerLine: 'المسؤول: {name}',
      progressA: 'المراحل المعتمدة:', progressB: 'من', progressC: 'مراحل',
      timeline: 'مراحل المشروع',
      svc_video: 'فيديو', svc_social: 'التواصل الاجتماعي', svc_brand: 'العلامة التجارية', svc_web: 'موقع إلكتروني', svc_campaign: 'حملة', svc_photo: 'تصوير',
      st_pending: 'لم تبدأ', st_in_progress: 'قيد التنفيذ', st_waiting: 'بانتظار مراجعتك', st_approved: 'تمت الموافقة', st_changes: 'تم طلب تعديلات',
      ps_planning: 'التخطيط', ps_in_progress: 'قيد التنفيذ', ps_review: 'المراجعة', ps_live: 'قيد النشر', ps_done: 'مكتمل',
      fs_draft: 'مسودة', fs_in_review: 'قيد المراجعة', fs_approved: 'تمت الموافقة', fs_changes: 'تم طلب تعديلات', fs_published: 'منشور',
      kind_image: 'صورة', kind_video: 'فيديو', kind_post: 'تصميم منشور', kind_document: 'مستند', kind_link: 'رابط',
      unit_B: 'بايت', unit_KB: 'كيلوبايت', unit_MB: 'ميغابايت',
      noFile: 'لا يوجد ملف بعد', fileMissing: 'هذا الملف غير متاح حاليًا.',
      openFile: 'فتح الملف', openLink: 'فتح الرابط', openDoc: 'فتح المستند', viewFile: 'عرض "{title}"', openFileOf: 'فتح "{title}"',
      previewFail: 'تعذّر عرض هذا الملف هنا.',
      videoFail: 'متصفحك لا يستطيع تشغيل هذا الفيديو.',
      like: 'إعجاب', dislike: 'لا يعجبني', reactionGroup: 'تفاعلك مع "{title}"',
      approveBtn: 'اعتماد', changesBtn: 'طلب تعديلات',
      details: 'التفاصيل',
      decisionApproved: 'اعتمده {name} في {date}.',
      decisionChanges: 'طلب {name} تعديلات في {date}:',
      decisionChangesNoNote: 'طلب {name} تعديلات في {date}.',
      commentsCount: 'التعليقات ({n})', projectComments: 'التعليقات', noComments: 'لا توجد تعليقات بعد.', earlier: 'عرض التعليقات الأقدم ({n})',
      composerLabel: 'اكتب تعليقًا', composerOn: 'تعليق على "{title}"', ctxClear: 'إزالة الملف',
      commentOnFile: 'علّق على هذا الملف', commentShort: 'تعليق',
      sendComment: 'إرسال التعليق',
      commentEmpty: 'اكتب تعليقًا قبل الإرسال.', commentSent: 'تم إرسال التعليق. أُبلغ فريق ميراس.',
      counter: '{n} / {max}', roleTeam: 'الفريق',
      numbers: 'الأرقام', earlierMonths: 'الأشهر السابقة ({n})',
      figFollowers: 'المتابعون', figReach: 'الوصول', figEngagement: 'التفاعل', figImpressions: 'مرات الظهور',
      notReported: 'غير مسجَّل', viewShot: 'لقطة الشاشة',
      shotNote: 'لقطة الشاشة غير متاحة في هذا المتصفح.', shotAlt: 'لقطة شاشة: {title}', loading: 'جارٍ التحميل…',
      approveTitle: 'هل تريد اعتماد هذا؟',
      approveText: 'أنت تعتمد "{title}" في مشروع {project}. ستظهر مرحلة "{step}" كمعتمدة.',
      approveConfirm: 'اعتماد', cancel: 'إلغاء', close: 'إغلاق',
      changesTitle: 'طلب تعديلات',
      changesText: '"{title}" في مشروع {project}. ستُظهر مرحلة "{step}" أنه تم طلب تعديلات.',
      changesLabel: 'ما الذي يجب تغييره؟', changesHint: 'كن محددًا. تصل هذه الملاحظة إلى فريق ميراس.',
      changesSend: 'إرسال الطلب', changesEmpty: 'اكتب ما يجب تغييره حتى يعرف الفريق ما عليه فعله.',
      approveDone: 'تم الاعتماد. مرحلة "{step}" معتمدة الآن.',
      changesDone: 'تم إرسال الطلب. مرحلة "{step}" تُظهر الآن أنه تم طلب تعديلات.',
      plat_instagram: 'Instagram', plat_facebook: 'Facebook', plat_tiktok: 'TikTok', plat_linkedin: 'LinkedIn',
      plat_youtube: 'YouTube', plat_x: 'X', plat_snapchat: 'Snapchat', plat_website: 'الموقع الإلكتروني', plat_other: 'أخرى'
    }
  };

  // Small line icons (24 x 24, drawn with the current text colour). They always sit next to a word or have a text label.
  var THUMB_UP = '<path d="M8 10.5V20H4.5a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1H8z"/><path d="M8 10.5l3.4-6.3a1.7 1.7 0 0 1 2.3.8c.2.4.3.8.3 1.2V9h5a1.7 1.7 0 0 1 1.7 2l-1.2 7a2 2 0 0 1-2 1.7H8"/>';
  var ICONS = {
    like: THUMB_UP,
    dislike: '<g transform="rotate(180 12 12)">' + THUMB_UP + '</g>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    pencil: '<path d="M4 20l.9-4L16 4.9a2 2 0 0 1 2.8 0l.3.3a2 2 0 0 1 0 2.8L8 19.1z"/><path d="M14 7l3 3"/>',
    chat: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 4v-4H6a2 2 0 0 1-2-2z"/>',
    play: '<path d="M8.5 5.5v13l10-6.5z"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 3.5 3.5L15 14l5 5"/>',
    post: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9.5h16M9.5 9.5V20"/>',
    doc: '<path d="M6 3.5h8l4 4V20.5H6z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    chev: '<path d="M7 10l5 5 5-5"/>',
    cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.5-3.6 3.4-5.5 7-5.5s6.5 1.9 7 5.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    video: '<rect x="3.5" y="6.5" width="12" height="11" rx="1.5"/><path d="M15.5 10.5l5-3v9l-5-3z"/>',
    brand: '<path d="M12 3.5l8 8.5-8 8.5-8-8.5z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z"/>',
    megaphone: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18.5 9.5a4 4 0 0 1 0 5"/>',
    camera: '<path d="M4 8.5h3.5L9 6h6l1.5 2.5H20v10.5H4z"/><circle cx="12" cy="13.5" r="3.2"/>',
    tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.2"/>'
  };
  var KIND_ICON = { image: 'image', video: 'play', post: 'post', document: 'doc', link: 'link' };
  var SVC_ICON = { video: 'video', social: 'chat', brand: 'brand', web: 'globe', campaign: 'megaphone', photo: 'camera' };

  var ICON_SVG = {
    pending: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/>',
    in_progress: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
    waiting: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
    approved: '<path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    changes: '<path d="M14 7.5 9.5 12l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.2"/>'
  };
  var TIDE_PATH = 'M0 8 C 25 0, 50 0, 75 8 S 125 16, 150 8 S 200 0, 225 8 S 275 16, 300 8 S 350 0, 375 8 S 425 16, 450 8 S 500 0, 525 8 S 575 16, 600 8 S 650 0, 675 8 S 725 16, 750 8 S 800 0, 825 8 S 875 16, 900 8 S 950 0, 975 8 S 1025 16, 1050 8 S 1100 0, 1125 8 S 1175 16, 1200 8';

  // ---------------------------------------------------------------- state
  var state = {
    lang: 'en',
    slug: '',
    preview: false,        // true when the page is open as the team's preview (local mode only, no code)
    data: null,            // the last project() response
    busy: false,
    drafts: {},            // unsent comment text, by composer key
    openMore: {},          // closed "Details" the viewer opened, by key
    stepView: {},          // a step the viewer opened or closed: { status, open }, by step id
    openFile: null,        // the file opened under its thumbnail
    ctx: {},               // the file a project's comment box is about, by project id
    threadAll: {},         // projects whose whole comment thread is shown
    focusKey: null,        // element to focus after the next render
    opener: null,          // element that opened a dialog
    action: null,          // the approve or changes dialog's pending action
    signinErr: null,       // last sign-in error (an error object, or { key })
    signinDraft: { name: '', code: '' }
  };

  // ---------------------------------------------------------------- helpers
  function el(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }

  function t(key, vars) {
    var dict = STR[state.lang] || STR.en;
    var s = dict[key] != null ? dict[key] : STR.en[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : ''; });
    return s;
  }

  // Same as t(), but every value is escaped: the result is safe for innerHTML.
  function th(key, vars) {
    var safe = {};
    Object.keys(vars || {}).forEach(function (k) { safe[k] = esc(vars[k]); });
    var dict = STR[state.lang] || STR.en;
    var s = dict[key] != null ? dict[key] : STR.en[key] || key;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return safe[k] != null ? safe[k] : ''; });
  }

  function locale() { return state.lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB'; }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || '');
    try {
      return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
    } catch (e) { return d.toISOString(); }
  }

  // A calendar date (YYYY-MM-DD, as the team sets due dates): no time, no time zone shift.
  function fmtDay(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
    if (!m) return String(ymd || '');
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    try {
      return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: state.lang === 'ar' ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
    } catch (e) { return String(ymd); }
  }

  function dueText(ymd) { return ymd ? t('due', { date: fmtDay(ymd) }) : t('noDue'); }

  function fmtMonth(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    if (!m) return String(ym || '');
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
    try {
      return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
    } catch (e) { return ym; }
  }

  function fmtNum(v) {
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(v);
  }

  // File size from bytes: 512 B, 180 KB, 1.2 MB. Null when there is no size.
  function fmtSize(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes < 0) return null;
    var nf = function (v, digits) { return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(v); };
    if (bytes < 1024) return nf(bytes, 0) + ' ' + t('unit_B');
    if (bytes < 1024 * 1024) { var kb = bytes / 1024; return nf(kb, kb < 10 ? 1 : 0) + ' ' + t('unit_KB'); }
    return nf(bytes / (1024 * 1024), 1) + ' ' + t('unit_MB');
  }

  function counterText(n) { return t('counter', { n: n, max: COMMENT_MAX }); }

  function byCreated(a, b) { return String(a.createdAt) < String(b.createdAt) ? -1 : String(a.createdAt) > String(b.createdAt) ? 1 : 0; }

  function byPosition(a, b) { return (a.position || 0) - (b.position || 0); }

  function svgIcon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICON_SVG[name] || '') + '</svg>';
  }

  function platformLabel(p) { return t('plat_' + p) === 'plat_' + p ? String(p) : t('plat_' + p); }

  function kindLabel(k) { return t('kind_' + k) === 'kind_' + k ? String(k) : t('kind_' + k); }

  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked: keep going */ } }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function readSlug() { try { return sessionStorage.getItem(SLUG_KEY) || ''; } catch (e) { return ''; } }
  function writeSlug(v) { try { if (v) sessionStorage.setItem(SLUG_KEY, v); else sessionStorage.removeItem(SLUG_KEY); } catch (e) { /* ignore */ } }

  function slugFromLocation() {
    var raw = '';
    var q = /[?&]c=([^&#]*)/.exec(location.search);
    try {
      if (q) raw = decodeURIComponent(q[1]);
      else {
        var m = /\/portal\/([^/?#]+)\/?$/.exec(location.pathname);
        if (m) raw = decodeURIComponent(m[1]);
      }
    } catch (e) { raw = ''; }
    raw = raw.trim().toLowerCase();
    return SLUG_RE.test(raw) ? raw : '';
  }

  function pickLang() {
    var q = /[?&]lang=(en|ar)(?![\w-])/.exec(location.search);
    if (q) return q[1];
    var saved = load(LANG_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
    return /^ar\b/i.test(navigator.language || '') ? 'ar' : 'en';
  }

  function langHref(lang) {
    var u = new URL(location.href);
    u.searchParams.set('lang', lang);
    return u.pathname + u.search + u.hash;
  }

  function setBusy(on) { state.busy = !!on; }

  function announce(text) {
    var s = el('status');
    if (s) s.textContent = text || '';
  }

  function showErr(node, text) {
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
  }

  function hideErr(node) { showErr(node, ''); }

  function errorText(e, ctx) {
    if (!e) return t('errGeneric');
    if (e.key) return t(e.key);
    if (e.reason === 'locked') return t('errLocked', { m: Math.max(1, Math.ceil((e.retryAfter || 900) / 60)) });
    if (e.code === 'unauthorised') return ctx === 'signin' ? t('errMismatch') : t('errSessionEnded');
    if (e.code === 'invalid') return ctx === 'signin' ? t('errCodeEmpty') : t('errInvalid');
    if (e.code === 'not_found') return t('errGone');
    if (e.code === 'server') return e.status ? t('errGeneric') : t('errNetwork');
    return t('errGeneric');
  }

  // ---------------------------------------------------------------- language and static text
  function applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (node) {
      node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
    });
    updateChangesCounter();
  }

  function applyLang() {
    var html = document.documentElement;
    html.setAttribute('lang', state.lang);
    html.setAttribute('dir', state.lang === 'ar' ? 'rtl' : 'ltr');
    document.title = t('pageTitle');
    document.querySelectorAll('.lang a[data-lang]').forEach(function (a) {
      var l = a.getAttribute('data-lang');
      a.setAttribute('href', langHref(l));
      if (l === state.lang) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    applyStatic();
  }

  function setLang(lang) {
    state.lang = lang === 'ar' ? 'ar' : 'en';
    store(LANG_KEY, state.lang);
    applyLang();
  }

  // ---------------------------------------------------------------- rendering: sign in
  var TIDE_SVG = '<svg class="tide tide-hero" viewBox="0 0 1200 16" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="' + TIDE_PATH + '"/></svg>';

  function renderSignin() {
    var err = state.signinErr ? errorText(state.signinErr, 'signin') : '';
    var hasLink = !!state.slug;
    var draft = state.signinDraft;
    var html =
      '<section class="signin" aria-labelledby="signin-title">' +
        '<div class="signin-hero"><div class="signin-hero-in">' +
          '<h1 id="signin-title" class="signin-title">' + esc(t('signinTitle')) + '</h1>' +
          '<p class="signin-lead">' + esc(t('signinLead')) + '</p>' +
        '</div>' + TIDE_SVG + '</div>' +
        '<div class="signin-body"><div class="card">';
    if (hasLink) {
      html +=
        '<form class="card-form" id="signin-form" novalidate>' +
          '<div class="field">' +
            '<label class="field-label" for="in-name">' + esc(t('nameLabel')) + '</label>' +
            '<input id="in-name" class="input" name="name" type="text" autocomplete="name" maxlength="120" value="' + esc(draft.name) + '" aria-describedby="in-name-hint">' +
            '<p class="hint" id="in-name-hint">' + esc(t('nameHint')) + '</p>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field-label" for="in-code">' + esc(t('codeLabel')) + '</label>' +
            '<input id="in-code" class="input" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="' + esc(draft.code) + '" aria-required="true" aria-describedby="in-code-hint err-signin"' + (err ? ' aria-invalid="true"' : '') + '>' +
            '<p class="hint" id="in-code-hint">' + esc(t('codeHint')) + '</p>' +
          '</div>' +
          '<p class="field-error" id="err-signin" role="alert"' + (err ? '' : ' hidden') + '>' + esc(err) + '</p>' +
          '<div class="submit-row"><button class="btn btn-primary" type="submit" id="signin-btn">' + esc(t('signIn')) + '</button></div>' +
        '</form>';
    } else {
      html += '<p class="notice" role="alert">' + esc(err || t('noLink')) + '</p>';
    }
    html += '</div></div></section>';
    el('view').innerHTML = html;
  }

  // ---------------------------------------------------------------- rendering: the client's view
  function findDeliverable(id) {
    var out = null;
    ((state.data && state.data.projects) || []).forEach(function (p) {
      (p.deliverables || []).forEach(function (d) {
        if (d.id === id && !out) {
          var s = (p.steps || []).find(function (x) { return x.id === d.stepId; }) || { id: d.stepId, title: '' };
          out = { d: d, p: p, s: s };
        }
      });
    });
    return out;
  }

  // A file waits for a decision when its stage waits for the client and the client has not decided on that file yet.
  function isWaiting(s, d) {
    return !!s && s.status === 'waiting' && d.status !== 'approved' && d.status !== 'changes' && d.status !== 'published';
  }

  // Every file that a decision is waiting for, in project and stage order.
  function waitingItems(projects) {
    var out = [];
    projects.forEach(function (p) {
      (p.steps || []).slice().sort(byPosition).forEach(function (s) {
        if (s.status !== 'waiting') return;
        (p.deliverables || []).filter(function (d) { return d.stepId === s.id && isWaiting(s, d); }).slice().sort(byCreated).forEach(function (d) {
          out.push({ p: p, s: s, d: d });
        });
      });
    });
    return out;
  }

  function ico(name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  // Files already resolved to an address are written straight into the page, so a re-render does not blank the pictures.
  var urlCache = {};
  function srcAttr(ref, attr) { return urlCache[ref] ? ' ' + attr + '="' + esc(urlCache[ref]) + '"' : ''; }

  // A stage or project status: a word on a tag (the dot and the colour only back the word up).
  function statusTag(status) {
    var cls = status === 'waiting' ? 'tag-waiting' : status === 'approved' ? 'tag-approved' : status === 'changes' ? 'tag-changes' : status === 'in_progress' ? 'tag-progress' : '';
    return '<span class="tag ' + cls + '"><span>' + esc(t('st_' + status)) + '</span></span>';
  }

  // A file's status in words. In review and published are shown in the same colours as the stage states.
  function fileStatusTag(status) {
    var s = status || 'draft';
    var cls = s === 'approved' ? 'tag-approved' : s === 'changes' ? 'tag-changes' : s === 'published' ? 'tag-done' : s === 'in_review' ? 'tag-waiting' : '';
    return '<span class="tag ' + cls + '"><span>' + esc(t('fs_' + s)) + '</span></span>';
  }

  // The same, as a quiet line under a thumbnail: a small icon and the word.
  function fileStatusLine(status) {
    var s = status || 'draft';
    var icon = s === 'approved' || s === 'published' ? 'approved' : s === 'changes' ? 'changes' : s === 'in_review' ? 'waiting' : 'pending';
    return '<span class="thumb-status">' + svgIcon(icon) + '<span>' + esc(t('fs_' + s)) + '</span></span>';
  }

  function projectStatusTag(status) {
    var cls = status === 'in_progress' ? 'tag-progress' : status === 'done' ? 'tag-done' : '';
    return '<span class="tag ' + cls + '"><span>' + esc(t('ps_' + status)) + '</span></span>';
  }

  // The service as a friendly word (never the raw key). null when there is nothing worth showing.
  function serviceInfo(p) {
    var raw = String(p.service == null ? '' : p.service).trim();
    if (!raw) return null;
    var key = raw.toLowerCase();
    if (SVC_ICON[key]) return { icon: SVC_ICON[key], label: t('svc_' + key) };
    if (key === 'other') return null;
    return { icon: 'tag', label: raw.charAt(0).toUpperCase() + raw.slice(1) };
  }

  // One label and one value. The value is HTML (already escaped by the caller).
  function factRow(label, valueHtml) {
    return '<div class="fact"><dt>' + esc(label) + '</dt><dd>' + valueHtml + '</dd></div>';
  }

  function commentsFor(p, deliverableId) {
    return (p.comments || [])
      .filter(function (c) { return (c.deliverableId || null) === (deliverableId || null); })
      .slice()
      .sort(byCreated);
  }

  // One comment. In the shared thread (showFile) a comment about a file carries that file's name.
  function commentItem(c, showFile) {
    var team = c.authorRole === 'team';
    var file = '';
    if (showFile && c.deliverableId) {
      var ctx = findDeliverable(c.deliverableId);
      if (ctx) file = '<span class="comment-file">' + ico(KIND_ICON[ctx.d.kind] || 'doc') + '<span>' + esc(ctx.d.title) + '</span></span>';
    }
    return '<li class="comment">' +
      '<p class="comment-meta"><strong>' + esc(c.authorName) + '</strong>' +
      (team ? '<span class="comment-role">' + esc(t('roleTeam')) + '</span>' : '') +
      file +
      '<time datetime="' + esc(c.createdAt) + '">' + esc(fmtDate(c.createdAt)) + '</time></p>' +
      '<p class="comment-body">' + esc(c.body) + '</p>' +
      '</li>';
  }

  // The one comment box of a project. A file's "Comment on this file" link puts that file's name above the box.
  function composerHead(id, d) {
    return '<label class="field-label" for="' + esc(id) + '">' + esc(d ? t('composerOn', { title: d.title }) : t('composerLabel')) + '</label>' +
      (d ? '<button type="button" class="link-btn" data-action="ctx-clear">' + ico('x') + '<span>' + esc(t('ctxClear')) + '</span></button>' : '');
  }

  function composer(p) {
    var key = 'p:' + p.id;
    var id = 'c-' + key.replace(':', '-');
    var draft = state.drafts[key] || '';
    var did = state.ctx[p.id] || null;
    var ctx = did ? findDeliverable(did) : null;
    if (did && !ctx) delete state.ctx[p.id];
    return '<form class="composer" data-form="comment" data-key="' + esc(key) + '" data-project="' + esc(p.id) + '"' + (ctx ? ' data-deliverable="' + esc(did) + '"' : '') + ' novalidate>' +
      '<div class="field">' +
        '<div class="composer-head">' + composerHead(id, ctx && ctx.d) + '</div>' +
        '<textarea id="' + esc(id) + '" class="input textarea" rows="2" maxlength="' + COMMENT_MAX + '" data-draft="' + esc(key) + '" data-focus-key="draft:' + esc(key) + '" aria-describedby="' + esc(id) + '-count">' + esc(draft) + '</textarea>' +
      '</div>' +
      '<p class="field-error" role="alert" hidden></p>' +
      '<div class="composer-foot"><p class="counter" id="' + esc(id) + '-count">' + esc(counterText(draft.length)) + '</p>' +
        '<button type="submit" class="btn btn-primary" data-focus-key="send:' + esc(key) + '">' + esc(t('sendComment')) + '</button></div>' +
      '</form>';
  }

  // The project's shared thread: newest last. A long thread starts with its latest comments.
  function threadInner(p) {
    var pid = esc(p.id);
    var all = (p.comments || []).slice().sort(byCreated);
    var hidden = !state.threadAll[p.id] && all.length > THREAD_SHOW ? all.length - THREAD_SHOW : 0;
    var shown = hidden ? all.slice(-THREAD_SHOW) : all;
    return '<h3 id="pt-' + pid + '" class="thread-title" tabindex="-1" data-focus-key="thread:' + pid + '">' + esc(t('projectComments')) + '</h3>' +
      (hidden ? '<p><button type="button" class="link-btn" data-action="earlier" data-id="' + pid + '">' + esc(t('earlier', { n: hidden })) + '</button></p>' : '') +
      (shown.length
        ? '<ol class="thread-list">' + shown.map(function (c) { return commentItem(c, true); }).join('') + '</ol>'
        : '<p class="empty">' + esc(t('noComments')) + '</p>') +
      composer(p);
  }

  function renderThread(p) {
    return '<section class="thread" id="comments-' + esc(p.id) + '" aria-labelledby="pt-' + esc(p.id) + '">' + threadInner(p) + '</section>';
  }

  // The picture of a card or of an opened file: the image, the video player, or an icon tile that opens the file.
  function bigPic(d) {
    var icon = KIND_ICON[d.kind] || 'doc';
    if (d.url && (d.kind === 'image' || d.kind === 'post')) {
      return '<figure class="pic pic-media preview"><a class="pic-link" data-file-ref="' + esc(d.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(t('openFile')) + '"' + srcAttr(d.url, 'href') + '>' +
        '<img data-file-ref="' + esc(d.url) + '" data-preview-kind="image" alt="' + esc(d.title) + '" loading="lazy" decoding="async"' + srcAttr(d.url, 'src') + '></a></figure>';
    }
    if (d.url && d.kind === 'video') {
      return '<figure class="pic pic-media preview"><video data-file-ref="' + esc(d.url) + '" data-preview-kind="video" controls preload="metadata" playsinline aria-label="' + esc(d.title) + '"' + srcAttr(d.url, 'src') + '><p>' + esc(t('videoFail')) + '</p></video></figure>';
    }
    // A video with no link yet still shows its still image, when the record has one (local sample data).
    if (!d.url && d.kind === 'video' && d.posterUrl) {
      return '<figure class="pic pic-media preview"><img data-file-ref="' + esc(d.posterUrl) + '" data-preview-kind="image" alt="' + esc(d.title) + '" loading="lazy" decoding="async"' + srcAttr(d.posterUrl, 'src') + '><figcaption class="pic-note">' + esc(t('videoPosterNote')) + '</figcaption></figure>';
    }
    if (d.url) {
      var openLabel = d.kind === 'document' ? t('openDoc') : d.kind === 'link' ? t('openLink') : t('openFile');
      return '<div class="pic"><a class="pic-tile" data-file-ref="' + esc(d.url) + '" target="_blank" rel="noopener noreferrer"' + srcAttr(d.url, 'href') + '>' +
        ico(icon, 'ico-big') + '<span>' + esc(openLabel) + '</span><span class="sr-only"> · ' + esc(d.title) + '</span></a></div>';
    }
    return '<div class="pic"><div class="pic-tile pic-empty">' + ico(icon, 'ico-big') + '<span>' + esc(t('noFile')) + '</span></div></div>';
  }

  // The small picture in a thumbnail: the image, a video's still, or the icon of the kind of file.
  function thumbInner(d) {
    var src = d.kind === 'image' || d.kind === 'post' ? d.url : d.kind === 'video' ? d.posterUrl : null;
    if (!src) return '<span class="thumb-icon">' + ico(KIND_ICON[d.kind] || 'doc', 'ico-big') + '</span>';
    return '<img data-file-ref="' + esc(src) + '" data-preview-kind="image" alt="" loading="lazy" decoding="async"' + srcAttr(src, 'src') + '>' +
      (d.kind === 'video' ? '<span class="thumb-play">' + ico('play', 'ico-fill') + '</span>' : '');
  }

  // Like and dislike: an icon and a number. ctx keeps the focus key unique when a file shows in two places.
  function reactBtn(d, value, r, ctx) {
    var pressed = r.mine === value;
    var count = value === 'like' ? r.likes : r.dislikes;
    return '<button type="button" class="btn btn-ghost btn-toggle btn-icon" aria-pressed="' + (pressed ? 'true' : 'false') + '" data-action="react" data-id="' + esc(d.id) + '" data-value="' + value + '" data-focus-key="react:' + esc(d.id) + ':' + value + ':' + ctx + '">' +
      ico(value) + '<span class="sr-only">' + esc(t(value)) + '</span><span class="count">' + count + '</span></button>';
  }

  function reactions(d, ctx, both) {
    var r = d.reactions || { likes: 0, dislikes: 0, mine: null };
    return '<div class="reactions" role="group" aria-label="' + esc(t('reactionGroup', { title: d.title })) + '">' +
      reactBtn(d, 'like', r, ctx) + (both ? reactBtn(d, 'dislike', r, ctx) : '') + '</div>';
  }

  // "Comment on this file": puts the file's name above the project's comment box and moves there.
  function commentLink(p, d, short) {
    return '<a class="link-btn" href="#comments-' + esc(p.id) + '" data-comment-on="' + esc(d.id) + '" data-project="' + esc(p.id) + '">' + ico('chat') +
      '<span>' + esc(short ? t('commentShort') : t('commentOnFile')) + '</span>' +
      (short ? '<span class="sr-only"> · ' + esc(d.title) + '</span>' : '') + '</a>';
  }

  function decisionBlock(a) {
    var date = fmtDate(a.createdAt);
    if (a.decision === 'approve') {
      return '<div class="decision" data-decision="approve"><p>' + th('decisionApproved', { name: a.byName, date: date }) + '</p></div>';
    }
    var head = a.note ? th('decisionChanges', { name: a.byName, date: date }) : th('decisionChangesNoNote', { name: a.byName, date: date });
    return '<div class="decision" data-decision="changes"><p>' + head + '</p>' +
      (a.note ? '<p class="decision-note">' + esc(a.note) + '</p>' : '') + '</div>';
  }

  // The facts about a file: type, version, due date, file name and size (only the ones that are set).
  function fileFacts(d) {
    var rows = [factRow(t('factType'), esc(kindLabel(d.kind)))];
    rows.push(factRow(t('factVersion'), '<span class="mono">' + esc(d.version) + '</span>'));
    if (d.dueDate) rows.push(factRow(t('factDue'), esc(fmtDay(d.dueDate))));
    if (d.fileName) rows.push(factRow(t('factFile'), '<span class="file-name">' + esc(d.fileName) + '</span>'));
    var size = fmtSize(d.fileSize);
    if (size) rows.push(factRow(t('factSize'), esc(size)));
    return '<dl class="file-facts">' + rows.join('') + '</dl>';
  }

  // The closed "Details" under a file: its note, its facts and (withComments) the comments made about it.
  function fileMore(p, d, withComments) {
    var key = 'm:' + d.id;
    var list = withComments ? commentsFor(p, d.id) : [];
    var inner = (d.description ? '<p class="file-desc">' + esc(d.description) + '</p>' : '') + fileFacts(d);
    if (list.length) {
      inner += '<div class="mini-thread"><p class="mini-title">' + esc(t('commentsCount', { n: list.length })) + '</p><ol class="thread-list">' + list.map(function (c) { return commentItem(c, false); }).join('') + '</ol></div>';
    }
    return '<details class="more" data-more="' + esc(key) + '"' + (state.openMore[key] ? ' open' : '') + '><summary>' + ico('chev', 'chev') + '<span>' + esc(t('details')) + '</span></summary><div class="more-body">' + inner + '</div></details>';
  }

  // A file that waits for a decision: a card with the picture, the title, Like, Dislike, Approve and Request changes.
  function needCard(w, multi) {
    var p = w.p, s = w.s, d = w.d;
    var id = esc(d.id);
    var where = (multi ? p.title + ' · ' : '') + s.title + (d.dueDate ? ' · ' + dueText(d.dueDate) : '');
    return '<li class="need" id="f-' + id + '">' +
      bigPic(d) +
      '<div class="need-body">' +
        '<h3 class="need-name">' + esc(d.title) + '</h3>' +
        '<p class="need-where">' + esc(where) + '</p>' +
        '<div class="need-tools">' + reactions(d, 'n', true) + '</div>' +
        '<div class="need-actions">' +
          '<button type="button" class="btn btn-primary" data-action="approve" data-id="' + id + '" data-focus-key="approve:' + id + '">' + ico('check') + '<span>' + esc(t('approveBtn')) + '</span></button>' +
          '<button type="button" class="btn btn-ghost" data-action="changes" data-id="' + id + '" data-focus-key="changes:' + id + '">' + ico('pencil') + '<span>' + esc(t('changesBtn')) + '</span></button>' +
        '</div>' +
        '<div class="need-foot">' + fileMore(p, d, true) + commentLink(p, d, false) + '</div>' +
      '</div></li>';
  }

  // A file that is not waiting for a decision: a small thumbnail with a Like and a Comment link. Its picture opens it.
  function thumb(p, s, d) {
    var id = esc(d.id);
    var open = state.openFile === d.id;
    var st = d.status || 'draft';
    var badge = st === 'approved' || st === 'published'
      ? '<span class="thumb-badge" data-s="approved" aria-hidden="true">' + svgIcon('approved') + '</span>'
      : st === 'changes' ? '<span class="thumb-badge" data-s="changes" aria-hidden="true">' + svgIcon('changes') + '</span>' : '';
    return '<li class="thumb" id="f-' + id + '" data-status="' + esc(st) + '">' +
      '<button type="button" class="thumb-pic" data-action="open-file" data-id="' + id + '" data-kind="' + esc(d.kind) + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + (open ? ' aria-controls="fo-' + id + '"' : '') +
        ' aria-label="' + esc(t('viewFile', { title: d.title })) + '" data-focus-key="thumb:' + id + '">' + thumbInner(d) + badge + '</button>' +
      '<p class="thumb-title">' + esc(d.title) + '</p>' +
      '<p>' + fileStatusLine(st) + '</p>' +
      '<div class="thumb-tools">' + reactions(d, 't', false) + commentLink(p, d, true) + '</div>' +
      '</li>';
  }

  // One opened file: a larger picture, its status and decision, Like and Dislike, its own comments and its closed Details.
  function filePanel(p, s, d) {
    var id = esc(d.id);
    var list = commentsFor(p, d.id);
    return '<div class="file-open" id="fo-' + id + '" role="group" aria-label="' + esc(d.title) + '">' +
      bigPic(d) +
      '<div class="fo-body">' +
        '<div class="fo-head"><h4 class="fo-title" tabindex="-1">' + esc(d.title) + '</h4>' +
          '<button type="button" class="btn btn-ghost btn-icon fo-close" data-action="close-file" data-id="' + id + '" data-focus-key="thumb:' + id + '" aria-label="' + esc(t('close')) + '">' + ico('x') + '</button></div>' +
        '<p class="file-status">' + fileStatusTag(d.status) + '</p>' +
        (d.approval ? decisionBlock(d.approval) : '') +
        '<div class="fo-tools">' + reactions(d, 'o', true) + commentLink(p, d, false) + '</div>' +
        (list.length ? '<div class="mini-thread"><p class="mini-title">' + esc(t('commentsCount', { n: list.length })) + '</p><ol class="thread-list">' + list.map(function (c) { return commentItem(c, false); }).join('') + '</ol></div>' : '') +
        fileMore(p, d, false) +
      '</div></div>';
  }

  // What sits inside a step: its one-line description, then its files that are not waiting (a row of thumbnails).
  function stepBody(p, s) {
    var rest = (p.deliverables || []).filter(function (d) { return d.stepId === s.id && !isWaiting(s, d); }).slice().sort(byCreated);
    var html = s.description ? '<p class="step-desc">' + esc(s.description) + '</p>' : '';
    if (rest.length) {
      html += '<ul class="thumbs">' + rest.map(function (d) { return thumb(p, s, d); }).join('') + '</ul>';
      var open = rest.filter(function (d) { return d.id === state.openFile; })[0];
      if (open) html += filePanel(p, s, open);
    }
    return html;
  }

  // One line per step: the icon, the name, the status in a word, the date. Only a step that needs the client opens by itself.
  function renderStep(p, s) {
    var id = esc(s.id);
    var body = stepBody(p, s);
    var mark = '<span class="step-mark" aria-hidden="true">' + svgIcon(s.status) + '</span>';
    var head = '<h3 class="step-title">' + esc(s.title) + '</h3>' +
      '<span class="step-meta"><span class="step-status">' + statusTag(s.status) + '</span>' + (s.dueDate ? '<span class="step-due">' + esc(dueText(s.dueDate)) + '</span>' : '') + '</span>';
    var attrs = ' id="step-' + id + '" data-status="' + esc(s.status) + '"';
    if (!body) return '<li class="step"' + attrs + '><div class="step-sum">' + mark + head + '</div></li>';
    var view = state.stepView[s.id];
    var open = view && view.status === s.status ? view.open : s.status === 'waiting';
    return '<li class="step"' + attrs + '><details class="step-det" data-step="' + id + '" data-step-status="' + esc(s.status) + '"' + (open ? ' open' : '') + '>' +
      '<summary class="step-sum">' + mark + head + ico('chev', 'chev') + '</summary>' +
      '<div class="step-body">' + body + '</div></details></li>';
  }

  function renderProject(p) {
    var steps = (p.steps || []).slice().sort(byPosition);
    var done = steps.filter(function (s) { return s.status === 'approved'; }).length;
    var svc = serviceInfo(p);
    var chips = '<li class="chip">' + projectStatusTag(p.status) + '</li>' +
      (svc ? '<li class="chip">' + ico(svc.icon) + '<span>' + esc(svc.label) + '</span></li>' : '') +
      (p.dueDate ? '<li class="chip">' + ico('cal') + '<span>' + esc(dueText(p.dueDate)) + '</span></li>' : '') +
      (p.ownerName ? '<li class="chip">' + ico('user') + '<span>' + th('ownerLine', { name: p.ownerName }) + '</span></li>' : '');
    var rows = (p.priority ? factRow(t('factPriority'), esc(t('prio_' + p.priority))) : '') + (p.startDate ? factRow(t('factStart'), esc(fmtDay(p.startDate))) : '');
    var mkey = 'proj:' + p.id;
    var more = rows
      ? '<details class="more" data-more="' + esc(mkey) + '"' + (state.openMore[mkey] ? ' open' : '') + '><summary>' + ico('chev', 'chev') + '<span>' + esc(t('details')) + '</span></summary><div class="more-body"><dl class="file-facts">' + rows + '</dl></div></details>'
      : '';
    var bar = steps.map(function (s) { return '<i data-status="' + esc(s.status) + '"></i>'; }).join('');
    return '<section class="project" aria-labelledby="p-' + esc(p.id) + '">' +
      '<header class="project-head">' +
        '<h2 id="p-' + esc(p.id) + '" class="project-title">' + esc(p.title) + '</h2>' +
        (p.summary ? '<p class="project-summary">' + esc(p.summary) + '</p>' : '') +
        '<ul class="chips">' + chips + '</ul>' +
        '<div class="head-foot"><p class="progress-line"><span class="pbar" aria-hidden="true">' + bar + '</span><span>' + esc(t('progressA')) + ' <strong>' + done + '</strong> ' + esc(t('progressB')) + ' <strong>' + steps.length + '</strong> ' + esc(t('progressC')) + '</span></p>' + more + '</div>' +
      '</header>' +
      '<ol class="timeline" aria-label="' + esc(t('timeline')) + '">' + steps.map(function (s) { return renderStep(p, s); }).join('') + '</ol>' +
      renderThread(p) +
      '</section>';
  }

  // "What we need from you": every file waiting for a decision, each as a card. It stays first.
  function renderNeeds(items, multi) {
    var heading = '<h2 id="needs-title" class="section-title" tabindex="-1" data-focus-key="needs">' + esc(t('needsTitle')) + '</h2>';
    if (!items.length) {
      return '<section class="needs needs-empty" aria-labelledby="needs-title">' + heading +
        '<p class="needs-none">' + ico('check') + '<span>' + esc(t('needsNone')) + '</span></p></section>';
    }
    return '<section class="needs" aria-labelledby="needs-title">' +
      '<div class="needs-head">' + heading + '<span class="badge" aria-hidden="true">' + items.length + '</span></div>' +
      '<ul class="needs-list">' + items.map(function (w) { return needCard(w, multi); }).join('') + '</ul></section>';
  }

  function fig(key, v) {
    return '<div class="fig"><dt>' + esc(t(key)) + '</dt><dd>' + esc(fmtNum(v)) + '</dd></div>';
  }

  function metricRow(m, withName) {
    var month = fmtMonth(m.month);
    var name = platformLabel(m.platform);
    // only the figures that were reported
    var figs = [['figFollowers', m.followers], ['figReach', m.reach], ['figEngagement', m.engagement], ['figImpressions', m.impressions]]
      .filter(function (f) { return fmtNum(f[1]) !== null; })
      .map(function (f) { return fig(f[0], f[1]); }).join('');
    return '<div class="metric">' +
      '<div class="metric-head">' + (withName ? '<h3 class="metric-platform">' + esc(name) + '</h3>' : '') +
      '<time class="metric-month" datetime="' + esc(m.month) + '">' + esc(month) + '</time></div>' +
      (figs ? '<dl class="figs">' + figs + '</dl>' : '<p class="empty">' + esc(t('notReported')) + '</p>') +
      (m.screenshotUrl
        ? '<div class="metric-actions"><button type="button" class="link-btn" data-action="shot" data-ref="' + esc(m.screenshotUrl) + '" data-title="' + esc(name + ' · ' + month) + '" data-focus-key="shot:' + esc(m.id) + '">' + ico('image') + '<span>' + esc(t('viewShot')) + '</span></button></div>'
        : '') +
      (m.note ? '<p class="metric-note">' + esc(m.note) + '</p>' : '') +
      '</div>';
  }

  // One row for each platform: its latest month. Earlier months sit in a closed Details.
  function renderMetrics(list) {
    if (!list || !list.length) return '';
    var groups = [];
    var byPlatform = {};
    list.slice().sort(function (a, b) {
      return String(b.month).localeCompare(String(a.month)) || String(b.createdAt).localeCompare(String(a.createdAt));
    }).forEach(function (m) {
      var g = byPlatform[m.platform];
      if (!g) { g = byPlatform[m.platform] = { platform: m.platform, rows: [] }; groups.push(g); }
      g.rows.push(m);
    });
    var rows = groups.map(function (g) {
      var key = 'num:' + g.platform;
      var older = g.rows.slice(1);
      return '<li class="metric-group">' + metricRow(g.rows[0], true) +
        (older.length
          ? '<details class="more" data-more="' + esc(key) + '"' + (state.openMore[key] ? ' open' : '') + '><summary>' + ico('chev', 'chev') + '<span>' + esc(t('earlierMonths', { n: older.length })) + '</span></summary>' +
            '<div class="more-body metric-earlier">' + older.map(function (m) { return metricRow(m, false); }).join('') + '</div></details>'
          : '') +
        '</li>';
    }).join('');
    return '<section class="numbers" aria-labelledby="numbers-title">' +
      '<h2 id="numbers-title" class="section-title">' + esc(t('numbers')) + '</h2>' +
      '<ul class="metric-list">' + rows + '</ul></section>';
  }

  // Remember which closed parts the viewer opened (Details, steps), so a re-render keeps them as they were.
  // A step's choice only counts while its status is the same: an approved step goes back to one line by itself.
  function captureOpen() {
    document.querySelectorAll('details[data-more]').forEach(function (node) { state.openMore[node.getAttribute('data-more')] = node.open; });
    document.querySelectorAll('details[data-step]').forEach(function (node) {
      state.stepView[node.getAttribute('data-step')] = { status: node.getAttribute('data-step-status'), open: node.open };
    });
  }

  function renderView() {
    captureOpen();
    var d = state.data;
    var client = d.client || {};
    var projects = d.projects || [];
    var items = waitingItems(projects);
    var html = '<div class="view">' +
      '<section class="intro" aria-labelledby="client-name">' +
        '<h1 id="client-name" class="client-name">' + esc(client.company || client.name || '') + '</h1>' +
        '<p class="client-hello">' + th('hello', { name: client.name || client.company || '' }) + '</p>' +
      '</section>' +
      renderNeeds(items, projects.length > 1);
    if (!projects.length) html += '<p class="notice">' + esc(t('noProjects')) + '</p>';
    projects.forEach(function (p) { html += renderProject(p); });
    html += renderMetrics(d.metrics || []);
    html += '</div>';
    el('view').innerHTML = html;
  }

  // Draws one step's inside again (a file opened or closed) without touching the rest of the page.
  function rerenderStep(p, s, focusKey) {
    var li = el('step-' + s.id);
    var body = li && li.querySelector('.step-body');
    if (!body) return;
    captureOpen();
    body.innerHTML = stepBody(p, s);
    resolveFiles(body);
    if (focusKey) {
      var nodes = li.querySelectorAll('[data-focus-key]');
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getAttribute('data-focus-key') === focusKey) { nodes[i].focus({ preventScroll: true }); break; }
      }
    }
  }

  // A file's picture opens it (and closes the one that was open); the picture again closes it.
  function toggleFile(id) {
    var ctx = findDeliverable(id);
    if (!ctx) return;
    var before = state.openFile ? findDeliverable(state.openFile) : null;
    state.openFile = state.openFile === id ? null : id;
    if (before && before.s.id !== ctx.s.id) rerenderStep(before.p, before.s, null);
    rerenderStep(ctx.p, ctx.s, 'thumb:' + id);
  }

  function composerFor(pid) {
    var forms = document.querySelectorAll('form[data-form="comment"]');
    for (var i = 0; i < forms.length; i++) if (forms[i].getAttribute('data-project') === pid) return forms[i];
    return null;
  }

  // Shows (or removes) the file name above a project's comment box, and tells the form which file the comment is about.
  function applyContext(form) {
    var pid = form.getAttribute('data-project');
    var did = state.ctx[pid] || null;
    var ctx = did ? findDeliverable(did) : null;
    var ta = form.querySelector('textarea');
    var head = form.querySelector('.composer-head');
    if (head && ta) head.innerHTML = composerHead(ta.id, ctx && ctx.d);
    if (ctx) form.setAttribute('data-deliverable', did); else form.removeAttribute('data-deliverable');
  }

  function commentOn(pid, did) {
    var form = composerFor(pid);
    if (!form) return;
    state.ctx[pid] = did;
    applyContext(form);
    var ta = form.querySelector('textarea');
    if (ta) ta.focus();
  }

  function clearContext(form) {
    state.ctx[form.getAttribute('data-project')] = null;
    applyContext(form);
    var ta = form.querySelector('textarea');
    if (ta) ta.focus();
  }

  function showEarlier(pid) {
    var p = ((state.data && state.data.projects) || []).filter(function (x) { return x.id === pid; })[0];
    var section = el('comments-' + pid);
    if (!p || !section) return;
    state.threadAll[pid] = true;
    section.innerHTML = threadInner(p);
    var title = section.querySelector('.thread-title');
    if (title) title.focus({ preventScroll: true });
  }

  // Loads the real file URL for each [data-file-ref] under root (IndexedDB refs need an async lookup).
  function resolveFiles(root) {
    if (!root) return;
    root.querySelectorAll('[data-file-ref]').forEach(function (node) {
      var ref = node.getAttribute('data-file-ref');
      if (node.hasAttribute('data-preview-kind') && !node.__wired) {
        node.__wired = true;
        node.addEventListener('error', function () { showPreviewFallback(node, t('previewFail')); });
      }
      PA.fileUrl(ref).then(function (u) {
        if (!node.isConnected) return;
        if (!u) { unavailable(node); return; }
        urlCache[ref] = u;
        node.setAttribute(node.tagName === 'A' ? 'href' : 'src', u);
      }, function () { if (node.isConnected) unavailable(node); });
    });
  }

  function showPreviewFallback(node, text) {
    var small = node.closest('.thumb-pic');
    if (small) {
      small.innerHTML = '<span class="thumb-icon">' + ico(KIND_ICON[small.getAttribute('data-kind')] || 'doc', 'ico-big') + '</span>';
      return;
    }
    var fig = node.closest('.preview');
    if (!fig) return;
    fig.innerHTML = '<div class="preview-fallback"><p>' + esc(text) + '</p></div>';
  }

  function unavailable(node) {
    if (node.tagName === 'A') {
      var p = document.createElement('p');
      p.className = 'no-file';
      p.textContent = t('fileMissing');
      node.replaceWith(p);
      return;
    }
    showPreviewFallback(node, node.tagName === 'VIDEO' ? t('videoFail') : t('previewFail'));
  }

  function renderAll() {
    applyStatic();
    el('signout').hidden = !state.data || state.preview;   // a preview has no code, so nothing to sign out of
    var pb = el('preview-banner');
    if (pb) { pb.hidden = !state.preview; pb.textContent = state.preview ? t('previewBanner') : ''; }
    if (state.data) renderView(); else renderSignin();
    resolveFiles(el('view'));
    if (state.focusKey) {
      var key = state.focusKey;
      state.focusKey = null;
      // A late response must not steal focus: only move it when the user is on nothing in particular and no dialog is open.
      var active = document.activeElement;
      var idle = !active || active === document.body || !active.isConnected;
      if (idle && !document.querySelector('dialog[open]')) {
        var nodes = document.querySelectorAll('[data-focus-key]');
        for (var i = 0; i < nodes.length; i++) {
          if (nodes[i].getAttribute('data-focus-key') === key) { nodes[i].focus(); break; }
        }
      }
    }
  }

  // ---------------------------------------------------------------- data flow
  function refresh() {
    return PA.client.project().then(function (data) {
      state.data = data;
      renderAll();
    }, function (e) {
      actionFail(e, null);
    });
  }

  function resetView() {
    state.openMore = {};
    state.stepView = {};
    state.openFile = null;
    state.ctx = {};
    state.threadAll = {};
  }

  function endSession(key) {
    closeDialogs();
    writeSlug('');
    state.preview = false;
    state.data = null;
    state.action = null;
    resetView();
    state.signinErr = key ? { key: key } : null;
    state.focusKey = null;
    renderAll();
  }

  function actionFail(e, errNode) {
    if (e && e.code === 'unauthorised') { endSession('errSessionEnded'); return; }
    if (e && e.code === 'not_found') {
      announce(t('errGone'));
      refresh();
      return;
    }
    var msg = errorText(e, 'action');
    if (errNode) showErr(errNode, msg);
    announce(msg);
  }

  function signIn(form) {
    if (state.busy) return;
    var codeInput = el('in-code');
    var nameInput = el('in-name');
    var code = codeInput ? codeInput.value.trim() : '';
    var name = nameInput ? nameInput.value.trim() : '';
    var err = el('err-signin');
    if (!code) {
      state.signinErr = { key: 'errCodeEmpty' };
      renderSignin();
      if (el('in-code')) el('in-code').focus();
      return;
    }
    setBusy(true);
    var btn = el('signin-btn');
    if (btn) { btn.disabled = true; btn.textContent = t('signingIn'); }
    PA.client.login({ slug: state.slug, code: code, name: name }).then(function () {
      writeSlug(state.slug);
      state.signinErr = null;
      state.signinDraft = { name: '', code: '' };
      return PA.client.project();
    }).then(function (data) {
      state.data = data;
      renderAll();
      announce(t('pageTitle'));
    }, function (e) {
      state.signinErr = e;
      state.signinDraft = { name: name, code: '' };   // a wrong code is not shown back in the field
      setBusy(false);
      renderSignin();
      var again = el('err-signin');
      if (again) { again.textContent = errorText(e, 'signin'); again.hidden = false; }
      if (el('in-code')) el('in-code').focus();
      if (err) err.hidden = false;
    }).then(function () { setBusy(false); }, function () { setBusy(false); });
  }

  function doReact(id, value, focusKey) {
    if (state.busy) return;
    var ctx = findDeliverable(id);
    if (!ctx) return;
    var mine = ctx.d.reactions && ctx.d.reactions.mine;
    var next = mine === value ? null : value;
    state.focusKey = focusKey || ('react:' + id + ':' + value);
    setBusy(true);
    PA.client.react({ deliverableId: id, value: next }).then(function () {
      return refresh();
    }).then(function () { setBusy(false); }, function (e) {
      state.focusKey = null;
      setBusy(false);
      actionFail(e, null);
    });
  }

  function submitComment(form) {
    if (state.busy) return;
    var key = form.getAttribute('data-key');
    var ta = form.querySelector('textarea');
    var errNode = form.querySelector('.field-error');
    var body = ta ? ta.value.trim() : '';
    if (!body) {
      showErr(errNode, t('commentEmpty'));
      if (ta) ta.focus();
      return;
    }
    if (body.length > COMMENT_MAX) {
      showErr(errNode, t('counter', { n: body.length, max: COMMENT_MAX }));
      return;
    }
    var payload = { projectId: form.getAttribute('data-project'), body: body };
    var did = form.getAttribute('data-deliverable');
    if (did) payload.deliverableId = did;
    hideErr(errNode);
    setBusy(true);
    PA.client.comment(payload).then(function () {
      delete state.drafts[key];
      delete state.ctx[payload.projectId];
      state.focusKey = 'draft:' + key;
      announce(t('commentSent'));
      return refresh();
    }).then(function () { setBusy(false); }, function (e) {
      setBusy(false);
      actionFail(e, errNode);
    });
  }

  // ---------------------------------------------------------------- dialogs
  function openDialog(id, opener) {
    var dlg = el(id);
    if (!dlg) return;
    // the opener belongs to this dialog, so a late close event from another dialog cannot clear it
    // the user has moved on to a new dialog, so an earlier decision's pending focus target is stale
    state.focusKey = null;
    dlg._opener = opener || null;
    // a re-render can replace the opener, so remember what it was (action, ref, id) to find its new copy later
    dlg._openerKey = opener ? { action: opener.getAttribute('data-action'), ref: opener.getAttribute('data-ref'), id: opener.getAttribute('data-id') } : null;
    // The browser returns focus, at once when the dialog closes, to whatever had focus before showModal (which can be a
    // step title left by an earlier re-render). Focus the opener first so that return lands on it, not on the 'close' event.
    if (!dlg.open && opener && opener.isConnected) opener.focus({ preventScroll: true });
    if (!dlg.open) dlg.showModal();
  }

  /** The opener if it is still on the page, otherwise the control that now does the same thing. */
  function openerNow(dlg) {
    var op = dlg._opener;
    if (op && op.isConnected) return op;
    var key = dlg._openerKey;
    if (!key || !key.action) return null;
    var nodes = document.querySelectorAll('[data-action]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.getAttribute('data-action') === key.action && n.getAttribute('data-ref') === key.ref && n.getAttribute('data-id') === key.id) return n;
    }
    return null;
  }

  function closeDialogs() {
    ['dlg-approve', 'dlg-changes', 'dlg-shot'].forEach(function (id) {
      var dlg = el(id);
      if (dlg && dlg.open) dlg.close();
    });
  }

  function openApprove(id, opener) {
    var ctx = findDeliverable(id);
    if (!ctx) return;
    state.action = { type: 'approve', id: id, stepId: ctx.s.id, stepTitle: ctx.s.title };
    el('dlg-approve-text').textContent = t('approveText', { title: ctx.d.title, project: ctx.p.title, step: ctx.s.title });
    hideErr(el('err-approve'));
    openDialog('dlg-approve', opener);
  }

  function openChanges(id, opener) {
    var ctx = findDeliverable(id);
    if (!ctx) return;
    state.action = { type: 'changes', id: id, stepId: ctx.s.id, stepTitle: ctx.s.title };
    el('dlg-changes-text').textContent = t('changesText', { title: ctx.d.title, project: ctx.p.title, step: ctx.s.title });
    el('changes-note').value = '';
    hideErr(el('err-changes'));
    updateChangesCounter();
    openDialog('dlg-changes', opener);
  }

  function updateChangesCounter() {
    var ta = el('changes-note');
    var c = el('changes-count');
    if (ta && c) c.textContent = t('counter', { n: ta.value.length, max: NOTE_MAX });
  }

  function runDecision(decision, note, errNode, dlg) {
    if (state.busy || !state.action) return;
    var a = state.action;
    setBusy(true);
    PA.client.approve({ deliverableId: a.id, decision: decision, note: note || null }).then(function () {
      // a slow response can arrive after the user has opened something else: only then-idle focus moves, and only the current action is cleared
      var others = Array.prototype.some.call(document.querySelectorAll('dialog[open]'), function (d) { return d !== dlg; });
      if (!others) state.focusKey = 'needs';
      if (state.action === a) state.action = null;
      if (dlg.open) dlg.close();
      announce(decision === 'approve' ? t('approveDone', { step: a.stepTitle }) : t('changesDone', { step: a.stepTitle }));
      return refresh();
    }).then(function () { setBusy(false); }, function (e) {
      setBusy(false);
      actionFail(e, errNode);
    });
  }

  function openShot(ref, title, opener) {
    var img = el('shot-img');
    var note = el('shot-note');
    el('dlg-shot-title').textContent = title;
    img.hidden = true;
    img.removeAttribute('src');
    note.hidden = false;
    note.textContent = t('loading');
    openDialog('dlg-shot', opener);
    PA.fileUrl(ref).then(function (u) {
      if (!u) { note.textContent = t('shotNote'); return; }
      img.alt = t('shotAlt', { title: title });
      img.src = u;
      img.hidden = false;
    }, function () { note.textContent = t('shotNote'); });
  }

  // ---------------------------------------------------------------- wiring
  function wire() {
    var view = el('view');

    document.querySelectorAll('.lang a[data-lang]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        var l = a.getAttribute('data-lang');
        history.replaceState(null, '', langHref(l));
        setLang(l);
        renderAll();
      });
    });

    el('signout').addEventListener('click', function () {
      var done = function () {};
      PA.client.logout().then(done, done);
      writeSlug('');
      state.data = null;
      resetView();
      state.signinErr = null;
      state.signinDraft = { name: '', code: '' };
      closeDialogs();
      renderAll();
      announce(t('signinTitle'));
    });

    view.addEventListener('click', function (e) {
      var cmt = e.target.closest && e.target.closest('a[data-comment-on]');
      if (cmt) {
        e.preventDefault();
        commentOn(cmt.getAttribute('data-project'), cmt.getAttribute('data-comment-on'));
        return;
      }
      var btn = e.target.closest && e.target.closest('button[data-action]');
      if (!btn || btn.disabled) return;
      var action = btn.getAttribute('data-action');
      var id = btn.getAttribute('data-id');
      if (action === 'react') doReact(id, btn.getAttribute('data-value'), btn.getAttribute('data-focus-key'));
      else if (action === 'approve') openApprove(id, btn);
      else if (action === 'changes') openChanges(id, btn);
      else if (action === 'shot') openShot(btn.getAttribute('data-ref'), btn.getAttribute('data-title'), btn);
      else if (action === 'open-file') toggleFile(id);
      else if (action === 'close-file') toggleFile(id);
      else if (action === 'ctx-clear') clearContext(btn.closest('form'));
      else if (action === 'earlier') showEarlier(id);
    });

    view.addEventListener('submit', function (e) {
      var form = e.target;
      if (form.id === 'signin-form') { e.preventDefault(); signIn(form); }
      else if (form.getAttribute('data-form') === 'comment') { e.preventDefault(); submitComment(form); }
    });

    view.addEventListener('input', function (e) {
      var node = e.target;
      if (node.matches && node.matches('textarea[data-draft]')) {
        var key = node.getAttribute('data-draft');
        state.drafts[key] = node.value;
        var c = el(node.id + '-count');
        if (c) c.textContent = counterText(node.value.length);
      } else if (node.id === 'in-name') {
        state.signinDraft.name = node.value;
      } else if (node.id === 'in-code') {
        state.signinDraft.code = node.value;
      }
    });

    // Remember what the viewer opened or closed (Details, steps), so a re-render keeps it as it was.
    view.addEventListener('toggle', function (e) {
      var node = e.target;
      if (!node.matches) return;
      if (node.matches('details[data-more]')) state.openMore[node.getAttribute('data-more')] = node.open;
      else if (node.matches('details[data-step]')) state.stepView[node.getAttribute('data-step')] = { status: node.getAttribute('data-step-status'), open: node.open };
    }, true);

    el('dlg-approve').querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state.action || state.action.type !== 'approve') return;
      runDecision('approve', null, el('err-approve'), el('dlg-approve'));
    });

    el('form-changes').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state.action || state.action.type !== 'changes') return;
      var note = el('changes-note').value.trim();
      if (!note) {
        showErr(el('err-changes'), t('changesEmpty'));
        el('changes-note').focus();
        return;
      }
      runDecision('changes', note.slice(0, NOTE_MAX), el('err-changes'), el('dlg-changes'));
    });

    el('changes-note').addEventListener('input', updateChangesCounter);

    document.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dlg = b.closest('dialog');
        if (dlg && dlg.open) dlg.close();
      });
    });

    ['dlg-approve', 'dlg-changes', 'dlg-shot'].forEach(function (id) {
      el(id).addEventListener('close', function () {
        var dlg = el(id), opener = openerNow(dlg);
        dlg._opener = null;
        dlg._openerKey = null;
        if (id !== 'dlg-shot') state.action = null;
        // A decision that re-renders the view sets its own focus target; otherwise return focus to this dialog's opener.
        var decided = id !== 'dlg-shot' && !!state.focusKey;
        // closing without a decision ends any pending focus target, so a late render cannot take focus later
        if (!decided) state.focusKey = null;
        if (!decided && opener && opener.isConnected) opener.focus();
      });
    });

    var shotImg = el('shot-img');
    shotImg.addEventListener('load', function () { el('shot-note').hidden = true; });
    shotImg.addEventListener('error', function () {
      shotImg.hidden = true;
      el('shot-note').hidden = false;
      el('shot-note').textContent = t('shotNote');
    });
  }

  // ---------------------------------------------------------------- boot
  function previewFromLocation() {
    var m = /[?&]preview=([^&#]*)/.exec(location.search);
    var raw = '';
    try { raw = m ? decodeURIComponent(m[1]) : ''; } catch (e) { raw = ''; }
    raw = raw.trim().toLowerCase();
    return SLUG_RE.test(raw) ? raw : '';
  }

  // Opens a client's page with no code (local mode only). It is the page the client sees; the banner says so.
  function openPreview(slug) {
    PA.previewClient(slug).then(function () {
      return PA.client.project();
    }).then(function (data) {
      state.preview = true;
      state.data = data;
      renderAll();
    }, function (e) {
      state.preview = false;
      state.data = null;
      state.signinErr = e && e.code === 'not_found' ? { key: 'errPreviewNone' } : e;
      renderAll();
    });
  }

  function boot() {
    state.lang = pickLang();
    store(LANG_KEY, state.lang);
    applyLang();
    wire();
    // Local only: ?preview=<slug> opens that client's page with no code, for the team. Remote mode never bypasses sign-in.
    var previewSlug = PA.mode === 'local' ? previewFromLocation() : '';
    if (previewSlug) {
      openPreview(previewSlug);
      return;
    }
    state.slug = slugFromLocation();
    if (!state.slug || readSlug() !== state.slug) {
      renderAll();
      return;
    }
    // A signed-in session from this tab (local: sessionStorage; remote: the cookie) resumes the view.
    PA.client.project().then(function (data) {
      state.data = data;
      renderAll();
    }, function (e) {
      state.data = null;
      writeSlug('');
      state.signinErr = e && e.code === 'unauthorised' ? { key: 'errSessionEnded' } : e;
      renderAll();
    });
  }

  if (!PA) {
    el('view').innerHTML = '<p class="notice" role="alert">The portal could not start. Reload the page.</p>';
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Exposed for the tests in portal/tests/client.test.js only.
  window.MirasPortal = {
    state: state,
    t: t,
    strings: STR,
    refresh: refresh
  };
})();
