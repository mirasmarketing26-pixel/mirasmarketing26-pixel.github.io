/* MIRAS client portal: sign-in and the client's view of their projects.
 * Plain browser script, no dependencies. Needs portal/api.js first (window.PortalAPI).
 * Every piece of stored text (names, titles, notes, comments) goes through esc() before it reaches innerHTML.
 * Language: English, Arabic or Persian (both RTL). Remembered in localStorage 'miras-lang'; ?lang=en|ar|fa wins and is remembered.
 * Persian words and the ready step names in three languages are in words.js. Light or dark: 'miras-theme', else what the device uses.
 *
 * A signed-in client sees a menu at the side (on a phone, a bar at the bottom) with the pages of the project: Overview, Waiting for you,
 * Steps, Files, Comments and Numbers. The page is kept in history.state, because the address holds the client's code after the #.
 */
(function () {
  'use strict';

  var PA = window.PortalAPI;
  var LANG_KEY = 'miras-lang';
  var SLUG_KEY = 'miras.portal.slug';
  var NAME_KEY = 'miras.portal.name';
  var COMMENT_MAX = 2000;
  var NOTE_MAX = 1000;
  var THREAD_SHOW = 5;   // comments shown before "Show earlier comments"
  var SHARED_SHOW = 6;     // files shown in "Recently shared" before "See all"
  var SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

  // ---------------------------------------------------------------- strings
  var STR = {
    en: {
      pageTitle: 'MIRAS client portal', brand: 'MIRAS', skip: 'Skip to content', signOut: 'Sign out',
      langLabel: 'Language', footer: 'Lusail, Qatar', toDark: 'Dark mode', toLight: 'Light mode', menu: 'Sections',
      pgHome: 'Overview', pgReview: 'Waiting for you', pgSteps: 'Steps', pgFiles: 'Files', pgMessages: 'Comments', pgNumbers: 'Numbers',
      tileSteps: 'Steps done', tileFiles: 'Files', tileWait: 'Waiting for you', tileMsgs: 'Comments', tileOf: '{n} of {total}',
      latestNone: 'Messages from the team show here.', writeUs: 'Write to us', filesNone: 'Your files show here.',
      welcomeTitle: 'Welcome.', welcomeLead: 'Write your name to open your projects.', yourName: 'Your name', open: 'Open', opening: 'Opening…',
      errNameEmpty: 'Write your name.', errOldLink: 'This link does not work any more. Ask us for the new one.',
      signinTitle: 'Welcome.',
      signinLead: 'Write your name and the code we sent you.',
      noLink: 'Open the private link we sent you to sign in.',
      previewBanner: 'Preview: this is the page the client sees. No code is needed here.',
      errPreviewNone: 'No client uses that link name. Check the address and try again.',
      videoPosterNote: 'Video file. The link is added later.',
      nameHint: 'Shown on your comments.',
      codeLabel: 'Access code', codeHint: 'Three groups of four letters or numbers.',
      errCodeEmpty: 'Enter your access code.',
      errMismatch: 'That code does not match this link. Check it and try again.',
      errLocked: 'Too many wrong codes. Wait {m} minutes and try again.',
      errNetwork: 'We could not reach the portal. Check your connection and try again.',
      errGeneric: 'Something went wrong. Try again in a moment.',
      errSessionEnded: 'Your session has ended. Write your name again.',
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
      projectsNav: 'Your projects', process: 'The process', stepsDone: '{done} of {total} steps done', stepOf: 'Step {n} of {total}', allDone: 'All steps are done',
      lineNow: 'Working on: {title}', lineWait: 'Waiting for you: {title}', lineNext: 'Up next: {title}', lineChanges: 'Making your changes: {title}', lineDone: 'Your project is ready.',
      wordDone: 'Done', wordNow: 'Now', wordWait: 'Your turn', wordChanges: 'Changes', wordNext: 'Up next', wordLater: 'Later',
      ringLabel: '{n}% done', ringWord: 'Done', reviewNow: 'Review now', openStep: 'Open {title}', seeFiles: 'See your files', stepEmpty: 'Nothing is shared in this step yet.',
      latest: 'Latest from the team', reply: 'Reply', shared: 'Recently shared', seeAll: 'See all ({n})', seeLess: 'Show less',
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
      approveBtn: 'Approve', changesBtn: 'Needs changes', edit: 'Edit', remove: 'Delete', save: 'Save', removeAsk: 'Delete this comment?', removeYes: 'Yes, delete',
      confirmAsk: '{name}, press Yes to confirm. An approval cannot be undone.', confirmAskNoName: 'Press Yes to confirm. An approval cannot be undone.', confirmYes: 'Yes, approve',
      errApproved: 'This is already approved.', commentSaved: 'Comment saved.', commentGone: 'Comment deleted.',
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
      changesTitle: 'What should change?',
      changesText: '"{title}" in {project}. The step "{step}" will show that changes were requested.',
      changesLabel: 'Your comment', changesHint: 'Be specific. The Miras team receives this note.',
      changesSend: 'Send request', changesEmpty: 'Write what should change, so the team knows what to do.',
      approveDone: 'Approved. "{step}" is now marked as approved.',
      changesDone: 'Request sent. "{step}" now shows that changes were requested.',
      plat_instagram: 'Instagram', plat_facebook: 'Facebook', plat_tiktok: 'TikTok', plat_linkedin: 'LinkedIn',
      plat_youtube: 'YouTube', plat_x: 'X', plat_snapchat: 'Snapchat', plat_website: 'Website', plat_other: 'Other'
    },
    ar: {
      pageTitle: 'بوابة عملاء ميراس', brand: 'ميراس', skip: 'انتقل إلى المحتوى', signOut: 'تسجيل الخروج',
      langLabel: 'اللغة', footer: 'لوسيل، قطر', toDark: 'الوضع الداكن', toLight: 'الوضع الفاتح', menu: 'الأقسام',
      pgHome: 'نظرة عامة', pgReview: 'بانتظارك', pgSteps: 'الخطوات', pgFiles: 'الملفات', pgMessages: 'التعليقات', pgNumbers: 'الأرقام',
      tileSteps: 'خطوات اكتملت', tileFiles: 'الملفات', tileWait: 'بانتظارك', tileMsgs: 'التعليقات', tileOf: '{n} من {total}',
      latestNone: 'رسائل الفريق تظهر هنا.', writeUs: 'اكتب لنا', filesNone: 'ملفاتك تظهر هنا.',
      welcomeTitle: 'أهلًا بك.', welcomeLead: 'اكتب اسمك لفتح مشاريعك.', yourName: 'اسمك', open: 'افتح', opening: 'جارٍ الفتح…',
      errNameEmpty: 'اكتب اسمك.', errOldLink: 'لم يعد هذا الرابط يعمل. اطلب منا الرابط الجديد.',
      signinTitle: 'أهلًا بك.',
      signinLead: 'اكتب اسمك والرمز الذي أرسلناه إليك.',
      noLink: 'افتح الرابط الخاص الذي أرسلناه إليك لتسجيل الدخول.',
      previewBanner: 'معاينة: هذه الصفحة التي يراها العميل. لا حاجة إلى رمز هنا.',
      errPreviewNone: 'لا يستخدم أي عميل اسم الرابط هذا. تحقّق من العنوان وحاول مرة أخرى.',
      videoPosterNote: 'ملف فيديو. يُضاف الرابط لاحقًا.',
      nameHint: 'يظهر على تعليقاتك.',
      codeLabel: 'رمز الوصول', codeHint: 'ثلاث مجموعات، كل منها أربعة أحرف أو أرقام.',
      errCodeEmpty: 'أدخل رمز الوصول.',
      errMismatch: 'هذا الرمز لا يطابق هذا الرابط. تحقق منه وحاول مرة أخرى.',
      errLocked: 'محاولات كثيرة بأرقام خاطئة. انتظر {m} دقيقة ثم حاول مرة أخرى.',
      errNetwork: 'تعذّر الوصول إلى البوابة. تحقق من اتصالك ثم حاول مرة أخرى.',
      errGeneric: 'حدث خطأ ما. حاول مرة أخرى بعد قليل.',
      errSessionEnded: 'انتهت جلستك. اكتب اسمك مرة أخرى.',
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
      projectsNav: 'مشاريعك', process: 'خطوات العمل', stepsDone: 'اكتملت {done} من {total} مراحل', stepOf: 'المرحلة {n} من {total}', allDone: 'اكتملت كل المراحل',
      lineNow: 'نعمل الآن على: {title}', lineWait: 'بانتظارك: {title}', lineNext: 'التالي: {title}', lineChanges: 'ننفّذ تعديلاتك: {title}', lineDone: 'مشروعك جاهز.',
      wordDone: 'تم', wordNow: 'الآن', wordWait: 'دورك', wordChanges: 'تعديلات', wordNext: 'التالي', wordLater: 'لاحقًا',
      ringLabel: 'اكتمل {n}٪', ringWord: 'مكتمل', reviewNow: 'راجع الآن', openStep: 'افتح {title}', seeFiles: 'شاهد ملفاتك', stepEmpty: 'لم يُشارك شيء في هذه المرحلة بعد.',
      latest: 'آخر رسالة من الفريق', reply: 'رد', shared: 'آخر ما شاركناه', seeAll: 'عرض الكل ({n})', seeLess: 'عرض أقل',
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
      approveBtn: 'اعتماد', changesBtn: 'يحتاج تعديلات', edit: 'تعديل', remove: 'حذف', save: 'حفظ', removeAsk: 'هل تريد حذف هذا التعليق؟', removeYes: 'نعم، احذف',
      confirmAsk: '{name}، اضغط نعم للتأكيد. لا يمكن التراجع عن الاعتماد.', confirmAskNoName: 'اضغط نعم للتأكيد. لا يمكن التراجع عن الاعتماد.', confirmYes: 'نعم، أعتمد',
      errApproved: 'تم اعتماد هذا من قبل.', commentSaved: 'حُفظ التعليق.', commentGone: 'حُذف التعليق.',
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
      changesTitle: 'ما الذي يجب تغييره؟',
      changesText: '"{title}" في مشروع {project}. ستُظهر مرحلة "{step}" أنه تم طلب تعديلات.',
      changesLabel: 'تعليقك', changesHint: 'كن محددًا. تصل هذه الملاحظة إلى فريق ميراس.',
      changesSend: 'إرسال الطلب', changesEmpty: 'اكتب ما يجب تغييره حتى يعرف الفريق ما عليه فعله.',
      approveDone: 'تم الاعتماد. مرحلة "{step}" معتمدة الآن.',
      changesDone: 'تم إرسال الطلب. مرحلة "{step}" تُظهر الآن أنه تم طلب تعديلات.',
      plat_instagram: 'Instagram', plat_facebook: 'Facebook', plat_tiktok: 'TikTok', plat_linkedin: 'LinkedIn',
      plat_youtube: 'YouTube', plat_x: 'X', plat_snapchat: 'Snapchat', plat_website: 'الموقع الإلكتروني', plat_other: 'أخرى'
    }
  };

  // Small line icons (24 x 24, drawn with the current text colour). They always sit next to a word or have a text label.
  var THUMB_UP = '<path d="M8 10.5V20H4.5a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1H8z"/><path d="M8 10.5l3.4-6.3a1.7 1.7 0 0 1 2.3.8c.2.4.3.8.3 1.2V9h5a1.7 1.7 0 0 1 1.7 2l-1.2 7a2 2 0 0 1-2 1.7H8"/>';
  if (window.PORTAL_FA) STR.fa = window.PORTAL_FA;
  var LANGS = ['en', 'ar', 'fa'].filter(function (l) { return STR[l]; });
  var THEME_KEY = 'miras-theme';

  var ICONS = {
    home: '<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>',
    steps: '<path d="M10 6h10M10 12h10M10 18h10"/><circle cx="5" cy="6" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="5" cy="18" r="1.6"/>',
    files: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.5l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5h4"/>',
    chart: '<path d="M4 20h16M7 16.5v-5M12 16.5v-10M17 16.5v-7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    out: '<path d="M10 4.5H5.5v15H10M14.5 8l4 4-4 4M18 12H9.5"/>',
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
    key: '',               // the code inside the client's link (/portal/<slug>#<code>); with it, only a name is asked
    preview: false,        // true when the page is open as the team's preview (local mode only, no code)
    data: null,            // the last project() response, with the ready step names in the page's language
    raw: null,             // the same response as it came
    page: 'home',          // the page of the menu: home, review, steps, files, messages, numbers
    busy: false,
    drafts: {},            // unsent comment text, by composer key
    openMore: {},          // closed "Details" the viewer opened, by key
    project: null,         // the project on the page (with several projects, the row of names at the top changes it)
    openStep: {},          // the step opened under the process line, by project id
    openFile: null,        // the file open in the window
    confirm: null,         // the file whose Approve button is asking for a Yes
    editing: null,         // the comment being corrected, or about to be deleted
    removing: null,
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

  function rtl() { return state.lang === 'ar' || state.lang === 'fa'; }

  // A value inside a right-to-left sentence keeps its own direction (an English title in an Arabic line).
  function own(v) { return rtl() && /[A-Za-z]/.test(v) ? '\u2068' + v + '\u2069' : String(v); }

  function t(key, vars) {
    var dict = STR[state.lang] || STR.en;
    var s = dict[key] != null ? dict[key] : STR.en[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? own(vars[k]) : ''; });
    return s;
  }

  // Same as t(), but every value is escaped: the result is safe for innerHTML.
  function th(key, vars) {
    var safe = {};
    Object.keys(vars || {}).forEach(function (k) { safe[k] = esc(own(vars[k])); });
    var dict = STR[state.lang] || STR.en;
    var s = dict[key] != null ? dict[key] : STR.en[key] || key;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return safe[k] != null ? safe[k] : ''; });
  }

  function locale() { return state.lang === 'ar' ? 'ar-u-nu-latn' : state.lang === 'fa' ? 'fa-IR-u-ca-gregory-nu-latn' : 'en-GB'; }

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
      return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: rtl() ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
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
  // which client this browser is signed in as: kept as long as the session itself (remote: a cookie; local: this tab)
  function slugStore() { return PA && PA.mode === 'remote' ? localStorage : sessionStorage; }
  function readSlug() { try { return slugStore().getItem(SLUG_KEY) || ''; } catch (e) { return ''; } }
  function writeSlug(v) { try { if (v) slugStore().setItem(SLUG_KEY, v); else slugStore().removeItem(SLUG_KEY); } catch (e) { /* ignore */ } }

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

  // The code in the link, after the #. It is never sent with the page address.
  function keyFromLocation() {
    var raw = '';
    try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { raw = ''; }
    raw = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return raw.length === 12 ? raw : '';
  }

  function pickLang() {
    var q = /[?&]lang=(en|ar|fa)(?![\w-])/.exec(location.search);
    if (q) return q[1];
    var saved = load(LANG_KEY);
    if (LANGS.indexOf(saved) >= 0) return saved;
    var m = /^(ar|fa)\b/i.exec(navigator.language || '');
    return m ? m[1].toLowerCase() : 'en';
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
    if (e.code === 'unauthorised') return ctx === 'signin' ? t(state.key ? 'errOldLink' : 'errMismatch') : t('errSessionEnded');
    if (e.code === 'invalid') return ctx === 'signin' ? t('errCodeEmpty') : t('errInvalid');
    if (e.code === 'not_found') return t('errGone');
    if (e.code === 'conflict') return t('errApproved');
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
    applyTheme();
  }

  function applyLang() {
    var html = document.documentElement;
    html.setAttribute('lang', state.lang);
    html.setAttribute('dir', rtl() ? 'rtl' : 'ltr');
    document.title = t('pageTitle');
    document.querySelectorAll('select[data-lang-pick]').forEach(function (n) { n.value = state.lang; });
    applyStatic();
  }

  function setLang(lang) {
    state.lang = LANGS.indexOf(lang) >= 0 ? lang : 'en';
    store(LANG_KEY, state.lang);
    applyLang();
  }

  // ---------------------------------------------------------------- light and dark
  function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }

  function applyTheme() {
    var word = t(isDark() ? 'toLight' : 'toDark');
    document.querySelectorAll('[data-action="theme"]').forEach(function (b) {
      b.setAttribute('aria-label', word);
      b.innerHTML = ico(isDark() ? 'sun' : 'moon') + '<span class="theme-word">' + esc(word) + '</span>';
    });
  }

  function flipTheme() {
    var next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store(THEME_KEY, next);
    applyTheme();
  }

  // The ready step names (from the templates) in the language of the page. What the team wrote stays as it is.
  function localize(data) {
    var word = window.PORTAL_WORD;
    if (!word || !data) return data;
    function w(o, keys) { var c = Object.assign({}, o); keys.forEach(function (k) { if (c[k]) c[k] = word(c[k], state.lang); }); return c; }
    var out = Object.assign({}, data);
    out.projects = (data.projects || []).map(function (p) {
      var q = w(p, ['title', 'summary']);
      q.steps = (p.steps || []).map(function (x) { return w(x, ['title', 'description']); });
      q.deliverables = (p.deliverables || []).map(function (x) { return w(x, ['title', 'description']); });
      return q;
    });
    return out;
  }

  // ---------------------------------------------------------------- the menu
  function pages(p) {
    var wait = p ? waitingItems([p]).length : 0;
    var list = [{ id: 'home', icon: 'home', word: 'pgHome' }];
    if (p) {
      list.push({ id: 'review', icon: 'bell', word: 'pgReview', n: wait, hot: true });
      list.push({ id: 'steps', icon: 'steps', word: 'pgSteps' });
      list.push({ id: 'files', icon: 'files', word: 'pgFiles', n: allFiles(p).length });
      list.push({ id: 'messages', icon: 'chat', word: 'pgMessages', n: (p.comments || []).length });
    }
    if (((state.data || {}).metrics || []).length) list.push({ id: 'numbers', icon: 'chart', word: 'pgNumbers' });
    return list;
  }

  function renderSide() {
    var side = el('side'), on = !!state.data;
    document.body.classList.toggle('has-side', on);
    side.hidden = !on;
    if (!on) { side.innerHTML = ''; return; }
    var client = state.data.client || {}, projects = state.data.projects || [], now = projectNow();
    var name = state.preview ? '' : load(NAME_KEY) || '';
    side.innerHTML =
      '<div class="side-brand"><span class="brand-mark" aria-hidden="true"></span></div>' +
      '<div class="side-tools"><button type="button" class="tool" data-action="theme"></button>' + el('lang-box').outerHTML.replace(' id="lang-box"', '') + '</div>' +
      '<p class="side-client"><strong>' + esc(client.company || client.name || '') + '</strong></p>' +
      (projects.length > 1
        ? '<p class="side-label">' + esc(t('projectsNav')) + '</p><ul class="side-projects">' + projects.map(function (p) {
            var n = waitingItems([p]).length;
            return '<li><button type="button" data-action="project" data-id="' + esc(p.id) + '" data-focus-key="project:' + esc(p.id) + '"' + (p === now ? ' aria-current="true"' : '') + '><span class="side-word">' + esc(p.title) + '</span>' + (n ? '<span class="badge">' + n + '</span>' : '') + '</button></li>';
          }).join('') + '</ul>'
        : '') +
      '<nav class="side-nav" aria-label="' + esc(t('menu')) + '">' + pages(now).map(function (x) {
        return '<button type="button" data-action="page" data-id="' + x.id + '" data-focus-key="page:' + x.id + '"' + (x.id === state.page ? ' aria-current="page"' : '') + '>' + ico(x.icon) +
          '<span class="side-word">' + esc(t(x.word)) + '</span>' + (x.n ? '<span class="' + (x.hot ? 'badge' : 'side-n') + '">' + x.n + '</span>' : '') + '</button>';
      }).join('') + '</nav>' +
      '<div class="side-foot">' + (name ? '<p class="side-me">' + ico('user') + '<span class="side-word">' + esc(name) + '</span></p>' : '') +
        (state.preview ? '' : '<button type="button" class="tool" data-action="signout">' + ico('out') + '<span>' + esc(t('signOut')) + '</span></button>') + '</div>';
    side.querySelector('select').value = state.lang;
  }

  // Opens a page of the menu. The address stays the same; Back returns to the page before.
  function go(page, opts) {
    opts = opts || {};
    if (page !== state.page && !opts.back) { try { history.pushState({ page: page }, ''); } catch (e) { /* keep going */ } }
    state.page = page;
    state.confirm = null;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (opts.focus !== false) { var h = el('page-title'); if (h) h.focus({ preventScroll: true }); }
  }

  // ---------------------------------------------------------------- rendering: sign in
  var TIDE_SVG = '<svg class="tide tide-hero" viewBox="0 0 1200 16" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="' + TIDE_PATH + '"/></svg>';

  // Mira, the MIRAS character. Decorative: the words beside Mira already say it. Poses ending in "-shore" are for dark backgrounds.
  var MIRA = { 'wave-blue': [420, 560], 'wave-shore': [421, 560], 'present-shore': [402, 491], 'ride-shore': [594, 560], face: [192, 192] };
  function mira(pose, cls) {
    return '<img class="mira ' + cls + '" src="/assets/mira/' + pose + '.webp" width="' + MIRA[pose][0] + '" height="' + MIRA[pose][1] + '" alt="" decoding="async">';
  }

  function renderSignin() {
    var err = state.signinErr ? errorText(state.signinErr, 'signin') : '';
    var hasLink = !!state.slug;
    var draft = state.signinDraft, open = !!state.key;   // open: the link holds the code, so only the name is asked
    var html =
      '<section class="signin" aria-labelledby="signin-title">' +
        '<div class="signin-hero"><div class="signin-hero-in">' +
          '<h1 id="signin-title" class="signin-title">' + esc(t(open ? 'welcomeTitle' : 'signinTitle')) + '</h1>' +
          '<p class="signin-lead">' + esc(t(open ? 'welcomeLead' : 'signinLead')) + '</p>' +
          mira('wave-shore', 'mira-signin') + '</div>' + TIDE_SVG + '</div>' +
        '<div class="signin-body"><div class="card">';
    if (hasLink) {
      html +=
        '<form class="card-form" id="signin-form" novalidate>' +
          '<div class="field">' +
            '<label class="field-label" for="in-name">' + esc(t('yourName')) + '</label>' +
            '<input id="in-name" class="input" name="name" type="text" autocomplete="name" maxlength="120" value="' + esc(draft.name || load(NAME_KEY) || '') + '" aria-required="true" aria-describedby="in-name-hint err-signin">' +
            '<p class="hint" id="in-name-hint">' + esc(t('nameHint')) + '</p>' +
          '</div>' +
          (open ? '' : '<div class="field">' +
            '<label class="field-label" for="in-code">' + esc(t('codeLabel')) + '</label>' +
            '<input id="in-code" class="input" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="' + esc(draft.code) + '" aria-required="true" aria-describedby="in-code-hint err-signin"' + (err ? ' aria-invalid="true"' : '') + '>' +
            '<p class="hint" id="in-code-hint">' + esc(t('codeHint')) + '</p>' +
          '</div>') +
          '<p class="field-error" id="err-signin" role="alert"' + (err ? '' : ' hidden') + '>' + esc(err) + '</p>' +
          '<div class="submit-row"><button class="btn btn-primary" type="submit" id="signin-btn">' + esc(t('open')) + '</button></div>' +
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

  // A file waits for a decision when it is in review, or when its stage waits for the client and nothing was decided on it yet.
  function isWaiting(s, d) {
    if (d.status === 'approved' || d.status === 'changes' || d.status === 'published') return false;
    return d.status === 'in_review' || (!!s && s.status === 'waiting');
  }

  // Every file that a decision is waiting for, in project and stage order.
  function waitingItems(projects) {
    var out = [];
    projects.forEach(function (p) {
      (p.steps || []).slice().sort(byPosition).forEach(function (s) {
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
    var id = esc(c.id);
    if (c.mine && state.editing === c.id) {
      return '<li class="comment"><form class="comment-edit" data-form="edit-comment" data-id="' + id + '" novalidate>' +
        '<textarea class="input textarea" rows="3" maxlength="' + COMMENT_MAX + '" aria-label="' + esc(t('changesLabel')) + '" data-focus-key="edit:' + id + '" dir="auto">' + esc(c.body) + '</textarea>' +
        '<p class="field-error" role="alert" hidden></p><div class="row-btns"><button type="submit" class="btn btn-primary btn-small">' + esc(t('save')) + '</button><button type="button" class="btn btn-ghost btn-small" data-action="edit-stop">' + esc(t('cancel')) + '</button></div></form></li>';
    }
    var tools = !c.mine ? '' : state.removing === c.id
      ? '<div class="row-btns" role="alert"><span>' + esc(t('removeAsk')) + '</span><button type="button" class="btn btn-danger btn-small" data-action="remove-yes" data-id="' + id + '" data-focus-key="remove:' + id + '">' + esc(t('removeYes')) + '</button><button type="button" class="btn btn-ghost btn-small" data-action="edit-stop">' + esc(t('cancel')) + '</button></div>'
      : '<div class="comment-tools"><button type="button" class="link-btn" data-action="edit" data-id="' + id + '">' + esc(t('edit')) + '</button><button type="button" class="link-btn" data-action="remove" data-id="' + id + '">' + esc(t('remove')) + '</button></div>';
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
      '<p class="comment-body" dir="auto">' + esc(c.body) + '</p>' + tools +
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
    return '<h3 id="pt-' + pid + '" class="sr-only" tabindex="-1" data-focus-key="thread:' + pid + '">' + esc(t('projectComments')) + '</h3>' +
      (hidden ? '<p><button type="button" class="link-btn" data-action="earlier" data-id="' + pid + '">' + esc(t('earlier', { n: hidden })) + '</button></p>' : '') +
      (shown.length
        ? '<ol class="thread-list">' + shown.map(function (c) { return commentItem(c, true); }).join('') + '</ol>'
        : '<p class="empty">' + esc(t('noComments')) + '</p>') +
      composer(p);
  }

  function renderThread(p) {
    return '<section class="panel thread" id="comments-' + esc(p.id) + '" aria-labelledby="pt-' + esc(p.id) + '">' + threadInner(p) + '</section>';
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

  // The two answers for a file: Approve (asks once more, and is final) and Needs changes (asks for a comment).
  function decide(s, d) {
    var id = esc(d.id);
    if (!isWaiting(s, d) && d.status !== 'changes') return '';
    if (state.confirm === d.id) {
      var name = load(NAME_KEY);
      return '<div class="decide confirm" data-decide="' + id + '"><div class="confirm-top">' + mira('face', 'mira-face') + '<p role="alert">' + esc(name ? t('confirmAsk', { name: name }) : t('confirmAskNoName')) + '</p></div><div class="need-actions">' +
        '<button type="button" class="btn btn-yes" data-action="approve-yes" data-id="' + id + '" data-focus-key="yes:' + id + '">' + ico('check') + '<span>' + esc(t('confirmYes')) + '</span></button>' +
        '<button type="button" class="btn btn-ghost" data-action="approve-no" data-id="' + id + '">' + esc(t('cancel')) + '</button></div></div>';
    }
    return '<div class="decide" data-decide="' + id + '"><div class="need-actions">' +
      '<button type="button" class="btn btn-primary" data-action="approve" data-id="' + id + '" data-focus-key="approve:' + id + '">' + ico('check') + '<span>' + esc(t('approveBtn')) + '</span></button>' +
      '<button type="button" class="btn btn-ghost" data-action="changes" data-id="' + id + '" data-focus-key="changes:' + id + '">' + ico('pencil') + '<span>' + esc(t('changesBtn')) + '</span></button></div></div>';
  }

  // Shows or hides the "press Yes" question for one file, on the page and in the file window.
  function askApprove(id, on) {
    var ctx = findDeliverable(id);
    if (!ctx) return;
    var before = state.confirm;
    state.confirm = on ? id : null;
    [before, id].forEach(function (x) {
      var c = x && findDeliverable(x);
      if (c) document.querySelectorAll('[data-decide="' + x + '"]').forEach(function (n) { n.outerHTML = decide(c.s, c.d); });
    });
    focusIn(el('dlg-file').open ? el('dlg-file') : el('view'), (on ? 'yes:' : 'approve:') + id);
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
    if ((findDeliverable(a.deliverableId || '') || { p: {} }).p.comments && findDeliverable(a.deliverableId).p.comments.some(function (c) { return c.createdAt === a.createdAt && c.body === a.note; })) a = { byName: a.byName, note: null };   // the note stands among the comments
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
        decide(s, d) +
        '<div class="need-foot">' + fileMore(p, d, true) + commentLink(p, d, false) + '</div>' +
      '</div></li>';
  }

  // A file that is not waiting for a decision: a small picture. It opens the file in a window.
  function thumb(p, s, d, place) {
    var id = esc(d.id);
    var st = d.status || 'draft';
    var badge = st === 'approved' || st === 'published'
      ? '<span class="thumb-badge" data-s="approved" aria-hidden="true">' + svgIcon('approved') + '</span>'
      : st === 'changes' ? '<span class="thumb-badge" data-s="changes" aria-hidden="true">' + svgIcon('changes') + '</span>' : '';
    return '<li class="thumb"' + (place === 'grid' ? ' id="f-' + id + '"' : '') + ' data-status="' + esc(st) + '">' +
      '<button type="button" class="thumb-pic" data-action="open-file" data-id="' + id + '" data-kind="' + esc(d.kind) + '" aria-haspopup="dialog" aria-label="' + esc(t('viewFile', { title: d.title })) + '" data-focus-key="thumb:' + id + '">' + thumbInner(d) + badge + '</button>' +
      '<p class="thumb-title">' + esc(d.title) + '</p>' +
      '<p>' + fileStatusLine(st) + '</p>' +
      '</li>';
  }

  // One opened file, in a window: a larger picture, its status and decision, Like and Dislike, its own comments and its closed Details.
  function filePanel(p, s, d) {
    var id = esc(d.id);
    var list = commentsFor(p, d.id);
    return '<div class="file-open" id="fo-' + id + '">' +
      bigPic(d) +
      '<div class="fo-body">' +
        '<div class="fo-head"><h2 class="fo-title" id="dlg-file-title" tabindex="-1">' + esc(d.title) + '</h2>' +
          '<button type="button" class="btn btn-ghost btn-icon fo-close" data-action="close-file" data-id="' + id + '" data-focus-key="thumb:' + id + '" aria-label="' + esc(t('close')) + '">' + ico('x') + '</button></div>' +
        '<p class="file-status">' + fileStatusTag(d.status) + '</p>' +
        (d.approval ? decisionBlock(d.approval) : '') +
        decide(s, d) +
        '<div class="fo-tools">' + commentLink(p, d, false) + '</div>' +
        (list.length ? '<div class="mini-thread"><p class="mini-title">' + esc(t('commentsCount', { n: list.length })) + '</p><ol class="thread-list">' + list.map(function (c) { return commentItem(c, false); }).join('') + '</ol></div>' : '') +
        fileMore(p, d, false) +
      '</div></div>';
  }

  function stepsOf(p) { return (p.steps || []).slice().sort(byPosition); }

  // The step the project is on: the first one being worked on (or waiting), or the first one that has not started. null when all are done.
  function currentStep(steps) {
    var active = steps.filter(function (s) { return s.status !== 'approved' && s.status !== 'pending'; });
    var yours = active.filter(function (s) { return s.status === 'waiting'; });
    return yours[0] || active[0] || steps.filter(function (s) { return s.status === 'pending'; })[0] || null;
  }

  function stepFiles(p, s) {
    return (p.deliverables || []).filter(function (d) { return d.stepId === s.id && !isWaiting(s, d) && (d.url || d.posterUrl); }).slice().sort(byCreated);
  }

  // The files that have been shared, newest first (the ones waiting for a decision have their own cards).
  function sharedFiles(p) {
    var out = [];
    stepsOf(p).forEach(function (s) { stepFiles(p, s).forEach(function (d) { if (d.url || d.posterUrl) out.push({ s: s, d: d }); }); });
    return out.sort(function (a, b) { return byCreated(b.d, a.d); });
  }

  // The ring: how much is done, with the newest pictures around it.
  function ring(p, done, total) {
    var pct = total ? Math.round(done / total * 100) : 0;
    var len = 2 * Math.PI * 80;
    var pics = [];
    (p.deliverables || []).slice().sort(byCreated).reverse().forEach(function (d) {
      var src = d.kind === 'image' || d.kind === 'post' ? d.url : d.kind === 'video' ? d.posterUrl : null;
      if (src && pics.length < 5) pics.push(src);
    });
    var orbit = pics.map(function (src, i) {
      return '<span class="orb orb-' + (i + 1) + '"><img data-file-ref="' + esc(src) + '" data-preview-kind="orb" alt="" decoding="async"' + srcAttr(src, 'src') + '></span>';
    }).join('');
    return '<div class="ring" role="img" aria-label="' + esc(t('ringLabel', { n: pct })) + '">' +
      '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><circle class="ring-orbit" cx="100" cy="100" r="98"/><circle class="ring-bg" cx="100" cy="100" r="80"/>' +
        '<circle class="ring-fg" cx="100" cy="100" r="80" stroke-dasharray="' + (len * pct / 100).toFixed(1) + ' ' + len.toFixed(1) + '"' + (pct ? '' : ' stroke="none"') + '/></svg>' +
      '<p class="ring-text" aria-hidden="true"><strong>' + pct + '%</strong><span>' + esc(t('ringWord')) + '</span></p>' + orbit + '</div>';
  }

  // The first thing on the page: the project, where it is, and one button for what comes next.
  function renderHero(p, waiting) {
    var steps = stepsOf(p);
    var done = steps.filter(function (s) { return s.status === 'approved'; }).length;
    var now = currentStep(steps);
    var svc = serviceInfo(p);
    var over = !now && steps.length > 0;
    var line = over ? t('lineDone') : !now ? '' : t(now.status === 'waiting' ? 'lineWait' : now.status === 'in_progress' ? 'lineNow' : now.status === 'changes' ? 'lineChanges' : 'lineNext', { title: now.title });
    var count = over ? t('allDone') : now ? t('stepOf', { n: steps.indexOf(now) + 1, total: steps.length }) : '';
    var btn = waiting.length
      ? '<a class="btn btn-hero" href="#needs-title" data-jump="needs-title">' + esc(t('reviewNow')) + ' <span class="count">' + waiting.length + '</span></a>'
      : now ? '<button type="button" class="btn btn-hero" data-action="hero-step" data-id="' + esc(now.id) + '" data-focus-key="needs">' + esc(t('openStep', { title: now.title })) + '</button>'
      : sharedFiles(p).length ? '<a class="btn btn-hero" href="#shared-title" data-jump="shared-title" data-focus-key="needs">' + esc(t('seeFiles')) + '</a>' : '';
    var chips = (svc ? '<li class="chip">' + ico(svc.icon) + '<span>' + esc(svc.label) + '</span></li>' : '') +
      (p.dueDate ? '<li class="chip">' + ico('cal') + '<span>' + esc(dueText(p.dueDate)) + '</span></li>' : '') +
      (p.ownerName ? '<li class="chip">' + ico('user') + '<span>' + esc(p.ownerName) + '</span></li>' : '');
    return '<header class="hero">' +
      '<div class="hero-main">' +
        '<h2 id="p-' + esc(p.id) + '" class="hero-title">' + esc(p.title) + '</h2>' +
        (count ? '<p class="hero-count">' + esc(count) + '</p>' : '') +
        (line ? '<p class="hero-line">' + esc(line) + '</p>' : '') +
        (p.summary ? '<p class="hero-summary">' + esc(p.summary) + '</p>' : '') +
        btn + (chips ? '<ul class="chips">' + chips + '</ul>' : '') +
      '</div>' + mira(over ? 'ride-shore' : 'present-shore', 'mira-hero') + (steps.length ? ring(p, done, steps.length) : '') + '</header>';
  }

  // The process: one circle for each step on a line. A circle opens its step below the line.
  function renderProcess(p) {
    var steps = stepsOf(p);
    if (!steps.length) return '';
    var now = currentStep(steps);
    var done = steps.filter(function (s) { return s.status === 'approved'; }).length;
    var openId = state.openStep[p.id] || null;
    var open = steps.filter(function (s) { return s.id === openId; })[0];
    var items = steps.map(function (s, i) {
      var id = esc(s.id);
      var word = s.status === 'approved' ? 'wordDone' : s.status === 'waiting' ? 'wordWait' : s.status === 'changes' ? 'wordChanges' : s.status === 'in_progress' ? 'wordNow' : s === now ? 'wordNext' : 'wordLater';
      return '<li class="pstep" id="step-' + id + '" data-status="' + esc(s.status) + '"' + (s === now ? ' data-now aria-current="step"' : '') + '>' +
        '<button type="button" data-action="step" data-id="' + id + '" aria-expanded="' + (s === open ? 'true' : 'false') + '"' + (s === open ? ' aria-controls="step-open-' + id + '"' : '') + ' data-focus-key="step:' + id + '">' +
          '<span class="pdot">' + (s.status === 'approved' ? ico('check') + '<span class="sr-only">' + (i + 1) + '</span>' : i + 1) + '</span>' +
          '<span class="ptext"><span class="pword">' + esc(t(word)) + '</span><span class="pname">' + esc(s.title) + '</span></span></button></li>';
    }).join('');
    return '<div class="panel-head"><h3 class="panel-title">' + esc(t('process')) + '</h3><p class="panel-note">' + esc(t('stepsDone', { done: done, total: steps.length })) + '</p></div>' +
      '<ol class="track" aria-label="' + esc(t('timeline')) + '">' + items + '</ol>' + (open ? stepOpen(p, open) : '');
  }

  // The step opened under the line: its state, its date, its description and its files.
  function stepOpen(p, s) {
    var files = stepFiles(p, s);
    return '<div class="step-open" id="step-open-' + esc(s.id) + '">' +
      '<div class="step-open-head"><h4 class="step-title">' + esc(s.title) + '</h4>' + statusTag(s.status) + (s.dueDate ? '<span class="step-due">' + esc(dueText(s.dueDate)) + '</span>' : '') + '</div>' +
      (s.description ? '<p class="step-desc">' + esc(s.description) + '</p>' : '') +
      (files.length ? '<ul class="thumbs">' + files.map(function (d) { return thumb(p, s, d, 'step'); }).join('') + '</ul>' : s.description ? '' : '<div class="step-none">' + mira('wave-blue', 'mira-small') + '<p>' + esc(t('stepEmpty')) + '</p></div>') + '</div>';
  }

  // The Steps page: every step in order, with what it is, its date and its files.
  function renderSteps(p) {
    var steps = stepsOf(p), now = currentStep(steps);
    if (!steps.length) return blank(t('stepEmpty'));
    return '<ol class="plan">' + steps.map(function (s, i) {
      var files = (p.deliverables || []).filter(function (d) { return d.stepId === s.id && (d.url || d.posterUrl); }).sort(byCreated);
      return '<li class="panel plan-step" id="plan-' + esc(s.id) + '" data-status="' + esc(s.status) + '"' + (s === now ? ' data-now' : '') + '>' +
        '<span class="pdot">' + (s.status === 'approved' ? ico('check') : i + 1) + '</span><div class="plan-body">' +
        '<div class="step-open-head"><h2 class="step-title">' + esc(s.title) + '</h2>' + statusTag(s.status) + (s.dueDate ? '<span class="step-due">' + esc(dueText(s.dueDate)) + '</span>' : '') + '</div>' +
        (s.description ? '<p class="step-desc">' + esc(s.description) + '</p>' : '') +
        (files.length ? '<ul class="thumbs">' + files.map(function (d) { return thumb(p, s, d, 'step'); }).join('') + '</ul>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }

  // Every file with something to see, newest first, the ones waiting for a decision included.
  function allFiles(p) {
    return (p.deliverables || []).filter(function (d) { return d.url || d.posterUrl; }).slice().sort(function (a, b) { return byCreated(b, a); });
  }

  function renderFiles(p) {
    var files = allFiles(p);
    if (!files.length) return blank(t('filesNone'));
    return '<section class="panel"><ul class="thumbs thumbs-big">' + files.map(function (d) {
      return thumb(p, (p.steps || []).filter(function (x) { return x.id === d.stepId; })[0] || {}, d, 'grid');
    }).join('') + '</ul></section>';
  }

  // An empty page is not blank: Mira says what will be here.
  function blank(text, btn) {
    return '<div class="panel blank">' + mira('wave-blue', 'mira-blank') + '<p>' + esc(text) + '</p>' + (btn || '') + '</div>';
  }

  // Four numbers under the project card. Each opens its page.
  function renderTiles(p) {
    var steps = stepsOf(p), done = steps.filter(function (s) { return s.status === 'approved'; }).length, wait = waitingItems([p]).length;
    return '<ul class="tiles">' + [
      ['steps', 'steps', 'tileSteps', t('tileOf', { n: done, total: steps.length })], ['review', 'bell', 'tileWait', wait, wait ? ' data-hot' : ''],
      ['files', 'files', 'tileFiles', allFiles(p).length], ['messages', 'chat', 'tileMsgs', (p.comments || []).length]
    ].map(function (x) {
      return '<li><button type="button" class="tile" data-action="page" data-id="' + x[0] + '"' + (x[4] || '') + '>' + ico(x[1]) + '<strong>' + esc(x[3]) + '</strong><span>' + esc(t(x[2])) + '</span></button></li>';
    }).join('') + '</ul>';
  }

  // The last thing the team wrote.
  function renderLatest(p) {
    var last = (p.comments || []).filter(function (c) { return c.authorRole === 'team'; }).sort(byCreated).pop();
    if (!last) {
      return '<section class="panel latest" aria-labelledby="latest-title"><div class="panel-head"><h3 id="latest-title" class="panel-title">' + esc(t('latest')) + '</h3></div>' +
        '<div class="latest-row">' + mira('wave-blue', 'mira-small') + '<p class="latest-text">' + esc(t('latestNone')) + '</p>' +
        '<button type="button" class="btn btn-ghost" data-action="write">' + ico('chat') + '<span>' + esc(t('writeUs')) + '</span></button></div></section>';
    }
    var name = String(last.authorName || '').trim();
    return '<section class="panel latest" aria-labelledby="latest-title"><div class="panel-head"><h3 id="latest-title" class="panel-title">' + esc(t('latest')) + '</h3></div>' +
      '<div class="latest-row">' + mira('face', 'mira-face') + '<div class="latest-text"><p class="comment-meta"><strong>' + esc(name) + '</strong><time datetime="' + esc(last.createdAt) + '">' + esc(fmtDate(last.createdAt)) + '</time></p>' +
      '<p class="comment-body" dir="auto">' + esc(last.body) + '</p></div>' +
      '<a class="btn btn-ghost" href="#comments-' + esc(p.id) + '" data-comment-on="" data-project="' + esc(p.id) + '">' + ico('chat') + '<span>' + esc(t('reply')) + '</span></a></div></section>';
  }

  // The newest files, as pictures. "See all" opens the Files page.
  function renderShared(p) {
    var files = sharedFiles(p), n = allFiles(p).length;
    return '<section class="panel" id="shared" aria-labelledby="shared-title"><div class="panel-head"><h3 id="shared-title" class="panel-title" tabindex="-1">' + esc(t('shared')) + '</h3>' +
      (n ? '<button type="button" class="btn btn-ghost btn-small" data-action="page" data-id="files">' + esc(t('seeAll', { n: n })) + '</button>' : '') + '</div>' +
      (files.length ? '<ul class="thumbs">' + files.slice(0, files.length >= SHARED_SHOW ? SHARED_SHOW : files.length > 3 ? 3 : files.length).map(function (x) { return thumb(p, x.s, x.d, 'grid'); }).join('') + '</ul>'
        : '<div class="latest-row">' + mira('wave-blue', 'mira-small') + '<p class="latest-text">' + esc(t('filesNone')) + '</p></div>') + '</section>';
  }

  function renderHome(p) {
    var waiting = waitingItems([p]);
    return '<article class="project" aria-labelledby="p-' + esc(p.id) + '">' +
      renderHero(p, waiting) +
      (waiting.length ? renderNeeds(waiting) : '') +
      renderTiles(p) +
      '<section class="panel" id="process">' + renderProcess(p) + '</section>' +
      '<div class="duo">' + renderShared(p) + renderLatest(p) + '</div></article>';
  }

  // "What we need from you": every file waiting for a decision, each as a card. It stays first.
  function renderNeeds(items) {
    return '<section class="panel needs" aria-labelledby="needs-title">' +
      '<div class="needs-head"><h3 id="needs-title" class="panel-title" tabindex="-1" data-focus-key="needs">' + esc(t('needsTitle')) + '</h3><span class="badge" aria-hidden="true">' + items.length + '</span></div>' +
      '<ul class="needs-list">' + items.map(function (w) { return needCard(w, false); }).join('') + '</ul></section>';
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
    return '<section class="panel numbers" aria-labelledby="numbers-title">' +
      '<h2 id="numbers-title" class="sr-only">' + esc(t('numbers')) + '</h2>' +
      '<ul class="metric-list">' + rows + '</ul></section>';
  }

  // Remember which closed Details the viewer opened, so a re-render keeps them as they were.
  function captureOpen() {
    document.querySelectorAll('details[data-more]').forEach(function (node) { state.openMore[node.getAttribute('data-more')] = node.open; });
  }

  // The project on the page: the one that was chosen, or the first that waits for the client, or the first that is not done.
  function projectNow() {
    var list = (state.data && state.data.projects) || [];
    var chosen = list.filter(function (p) { return p.id === state.project; })[0];
    return chosen || list.filter(function (p) { return waitingItems([p]).length; })[0] || list.filter(function (p) { return p.status !== 'done'; })[0] || list[0] || null;
  }

  function renderView() {
    captureOpen();
    var d = state.data, client = d.client || {}, now = projectNow();
    if (now) state.project = now.id;
    var here = pages(now).filter(function (x) { return x.id === state.page; })[0];
    if (!here) { state.page = 'home'; here = pages(now)[0]; }
    var html = '<div class="view" data-page="' + here.id + '">';
    if (here.id === 'home') {
      html += '<section class="intro"><p class="client-hello">' + th('hello', { name: load(NAME_KEY) || client.name || client.company || '' }) + '</p>' +
        '<h1 id="page-title" class="client-name" tabindex="-1">' + esc(client.company || client.name || '') + '</h1>' + mira('wave-blue', 'mira-intro') + '</section>' +
        (now ? renderHome(now) : blank(t('noProjects')));
    } else {
      html += '<header class="page-head"><h1 id="page-title" class="client-name" tabindex="-1">' + esc(t(here.word)) + '</h1>' + (here.id !== 'numbers' ? '<p class="client-hello">' + esc(now.title) + '</p>' : '') + '</header>';
      if (here.id === 'review') { var w = waitingItems([now]); html += w.length ? renderNeeds(w) : blank(t('needsNone')); }
      else if (here.id === 'steps') html += renderSteps(now);
      else if (here.id === 'files') html += renderFiles(now);
      else if (here.id === 'messages') html += renderThread(now);
      else html += renderMetrics(d.metrics || []);
    }
    el('view').innerHTML = html + '</div>';
  }

  function focusIn(root, key) {
    var nodes = root.querySelectorAll('[data-focus-key]');
    for (var i = 0; i < nodes.length; i++) if (nodes[i].getAttribute('data-focus-key') === key) { nodes[i].focus({ preventScroll: true }); return true; }
    return false;
  }

  // Draws one part of the page again without touching the rest.
  function redraw(id, html, focusKey) {
    var box = el(id);
    if (!box) return;
    box.innerHTML = html;
    resolveFiles(box);
    if (focusKey) focusIn(box, focusKey);
  }

  function openStep(id, keepOpen) {
    var p = projectNow();
    if (!p) return;
    state.openStep[p.id] = state.openStep[p.id] === id && !keepOpen ? null : id;
    redraw('process', renderProcess(p), 'step:' + id);
    if (keepOpen) scrollToEl(el('process'));
  }

  // From the project card: the Steps page, at this step.
  function showStep(id) {
    go('steps', { focus: false });
    var node = el('plan-' + id);
    if (node) { scrollToEl(node); node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true }); }
  }

  function scrollToEl(node) {
    if (node) node.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // A file opens in a window in the middle. It is drawn again after a Like, so the numbers are right.
  function fillFile() {
    var ctx = state.openFile ? findDeliverable(state.openFile) : null;
    if (!ctx) return false;
    var box = el('dlg-file-body');
    box.innerHTML = filePanel(ctx.p, ctx.s, ctx.d);
    resolveFiles(box);
    return true;
  }

  function openFile(id, opener) {
    state.openFile = id;
    if (fillFile()) openDialog('dlg-file', opener);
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
    if (el('dlg-file').open) { el('dlg-file')._opener = null; el('dlg-file')._openerKey = null; el('dlg-file').close(); }
    if (!composerFor(pid)) go('messages', { focus: false });
    var form = composerFor(pid);
    if (!form) return;
    state.ctx[pid] = did || null;
    applyContext(form);
    var ta = form.querySelector('textarea');
    if (ta) { form.scrollIntoView({ block: 'center' }); ta.focus({ preventScroll: true }); }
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
    var title = section.querySelector('h3');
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
    var orb = node.closest('.orb');
    if (orb) { orb.remove(); return; }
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
    // new data, or a new language: the ready names are put in the page's language again
    if (state.data && (state.data !== state.shown || state.shownLang !== state.lang)) {
      if (state.data !== state.shown) state.raw = state.data;
      state.data = state.shown = localize(state.raw);
      state.shownLang = state.lang;
    }
    applyStatic();
    el('signout').hidden = !state.data || state.preview;   // a preview has no code, so nothing to sign out of
    el('signout').innerHTML = ico('out');
    el('signout').setAttribute('aria-label', t('signOut'));
    var pb = el('preview-banner');
    if (pb) { pb.hidden = !state.preview; pb.textContent = state.preview ? t('previewBanner') : ''; }
    if (state.data) renderView(); else renderSignin();
    renderSide();   // after the view: it knows the project and the page
    applyTheme();
    resolveFiles(el('view'));
    if (el('dlg-file').open) {
      if (!state.data || !fillFile()) el('dlg-file').close();
      else if (state.focusKey) { focusIn(el('dlg-file'), state.focusKey); state.focusKey = null; }
    }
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
    state.project = null;
    state.page = 'home';
    state.openStep = {};
    state.openFile = state.confirm = state.editing = state.removing = null;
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
    var code = state.key || (codeInput ? codeInput.value.trim() : '');
    var name = nameInput ? nameInput.value.trim() : '';
    var err = el('err-signin');
    if (!name || !code) {
      state.signinErr = { key: name ? 'errCodeEmpty' : 'errNameEmpty' };
      state.signinDraft = { name: name, code: code };
      renderSignin();
      var empty = el(name ? 'in-code' : 'in-name');
      if (empty) empty.focus();
      return;
    }
    setBusy(true);
    var btn = el('signin-btn');
    if (btn) { btn.disabled = true; btn.textContent = t('opening'); }
    PA.client.login({ slug: state.slug, code: code, name: name }).then(function () {
      writeSlug(state.slug);
      store(NAME_KEY, name);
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
      var field = el('in-code') || el('in-name');
      if (field) field.focus();
      if (err) err.hidden = false;
    }).then(function () { setBusy(false); }, function () { setBusy(false); });
  }

  function saveEdit(form) {
    var ta = form.querySelector('textarea'), body = ta.value.trim(), err = form.querySelector('.field-error');
    if (state.busy) return;
    if (!body) { showErr(err, t('commentEmpty')); ta.focus(); return; }
    changeComment(PA.client.editComment(form.getAttribute('data-id'), body), 'commentSaved', err);
  }

  function changeComment(work, done, err) {
    setBusy(true);
    work.then(function () {
      state.editing = state.removing = null;
      announce(t(done));
      return refresh();
    }).then(function () { setBusy(false); }, function (e) { setBusy(false); actionFail(e, err); });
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
    ['dlg-changes', 'dlg-shot', 'dlg-file'].forEach(function (id) {
      var dlg = el(id);
      if (dlg && dlg.open) dlg.close();
    });
  }

  function approveYes(id) {
    var ctx = findDeliverable(id);
    if (!ctx) return;
    state.action = { type: 'approve', id: id, stepId: ctx.s.id, stepTitle: ctx.d.title };
    state.confirm = null;
    runDecision('approve', null, null, null);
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
      if (dlg && dlg.open) dlg.close();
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

    document.addEventListener('change', function (e) {
      if (!e.target.matches || !e.target.matches('select[data-lang-pick]')) return;
      var inSide = !!e.target.closest('#side');
      history.replaceState(history.state, '', langHref(e.target.value));
      setLang(e.target.value);
      renderAll();
      var again = document.querySelector((inSide ? '#side' : '#top') + ' select[data-lang-pick]');
      if (again) again.focus();
    });
    window.addEventListener('popstate', function (e) {
      if (state.data) go((e.state && e.state.page) || 'home', { back: true });
    });
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () {
      if (load(THEME_KEY)) return;
      document.documentElement.setAttribute('data-theme', mq.matches ? 'dark' : 'light');
      applyTheme();
    });
    document.querySelector('#top [data-action="theme"]').addEventListener('click', flipTheme);
    el('side').addEventListener('click', onClick);

    el('signout').addEventListener('click', signOut);
    function signOut() {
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
    }

    function onClick(e) {
      var jump = e.target.closest && e.target.closest('a[data-jump]');
      if (jump) {
        e.preventDefault();   // the address keeps the client's code after the #
        var target = el(jump.getAttribute('data-jump'));
        if (target) { scrollToEl(target.closest('.panel') || target); target.focus({ preventScroll: true }); }
        return;
      }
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
      if (action === 'approve') askApprove(id, true);
      else if (action === 'approve-no') askApprove(id, false);
      else if (action === 'approve-yes') approveYes(id);
      else if (action === 'edit') { state.editing = id; state.removing = null; state.focusKey = 'edit:' + id; btn.blur(); renderAll(); }
      else if (action === 'remove') { state.removing = id; state.editing = null; state.focusKey = 'remove:' + id; btn.blur(); renderAll(); }
      else if (action === 'edit-stop') { state.editing = state.removing = null; renderAll(); }
      else if (action === 'remove-yes') { if (!state.busy) changeComment(PA.client.deleteComment(id), 'commentGone', null); }
      else if (action === 'changes') openChanges(id, btn);
      else if (action === 'shot') openShot(btn.getAttribute('data-ref'), btn.getAttribute('data-title'), btn);
      else if (action === 'open-file') openFile(id, btn);
      else if (action === 'close-file') el('dlg-file').close();
      else if (action === 'step') openStep(id, false);
      else if (action === 'hero-step') showStep(id);
      else if (action === 'page') go(id);
      else if (action === 'write') commentOn(projectNow().id, null);
      else if (action === 'theme') flipTheme();
      else if (action === 'signout') signOut();
      else if (action === 'project') { state.project = id; state.focusKey = 'project:' + id; btn.blur(); renderAll(); window.scrollTo({ top: 0, behavior: 'instant' }); }
      else if (action === 'ctx-clear') clearContext(btn.closest('form'));
      else if (action === 'earlier') showEarlier(id);
    }
    view.addEventListener('click', onClick);
    el('dlg-file').addEventListener('click', function (e) { if (e.target === this) this.close(); else onClick(e); });

    function onSubmit(e) {
      var form = e.target;
      if (form.getAttribute('data-form') === 'edit-comment') { e.preventDefault(); saveEdit(form); return; }
      if (form.id === 'signin-form') { e.preventDefault(); signIn(form); }
      else if (form.getAttribute('data-form') === 'comment') { e.preventDefault(); submitComment(form); }
    }
    view.addEventListener('submit', onSubmit);
    el('dlg-file').addEventListener('submit', onSubmit);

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

    // Remember what the viewer opened or closed (Details), so a re-render keeps it as it was.
    function onToggle(e) {
      var node = e.target;
      if (!node.matches) return;
      if (node.matches('details[data-more]')) state.openMore[node.getAttribute('data-more')] = node.open;
    }
    view.addEventListener('toggle', onToggle, true);
    el('dlg-file').addEventListener('toggle', onToggle, true);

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

    ['dlg-changes', 'dlg-shot', 'dlg-file'].forEach(function (id) {
      el(id).addEventListener('close', function () {
        var dlg = el(id), opener = openerNow(dlg);
        dlg._opener = null;
        dlg._openerKey = null;
        var decides = id === 'dlg-changes';
        if (id === 'dlg-file') { state.openFile = null; el('dlg-file-body').innerHTML = ''; }   // a playing video stops
        if (decides) state.action = null;
        // A decision that re-renders the view sets its own focus target; otherwise return focus to this dialog's opener.
        var decided = decides && !!state.focusKey;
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
    state.key = state.slug ? keyFromLocation() : '';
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
      // the time is over: with the full link, the name is simply asked again
      state.signinErr = e && e.code === 'unauthorised' ? (state.key ? null : { key: 'errSessionEnded' }) : e;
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
