/* MIRAS Hub: the plan. The store (MA.plan), the Schedule page (#/schedule) and the item panel (MA.planForm, MA.openItem) that every page opens.
   One list holds everything the team does: posts, shoots, tasks and campaigns. Schedule shows it by date, Tasks (tasks.js) by status, person or client.
   Store: MA.plan works on the list in MA.hub.items (store.js) and hands every change to MA.hub, which sends it to the server.
   Events: 'plan' { type: 'load'|'add'|'update'|'remove'|'depts', item, before } after every change, also when somebody else changed something.
   Roles: 'plan.edit' (owner, manager) adds, moves and changes anything. Team members see everything and change only the status, details,
   checklist and links of items they are assigned to; everyone may comment. The server checks the same rules.
   Colour = priority (High red, Normal blue, Low grey); the kind is the icon. A small icon shows Working on it, On hold or Done.
   Dates are Qatar calendar days ('YYYY-MM-DD'); times are Doha wall-clock 'HH:MM'. An item is late when its date (a campaign's
   end date, if it has one) is before today in Qatar and its status is not Done or Published. Weeks start on Sunday. */
(() => {
  const h = MA.h, esc = MA.esc, ui = MA.ui;
  const t = (k, v) => MA.t('plan.' + k, v);

  const DICT = {
    en: {
      'plan.title': 'Schedule', 'plan.add': 'Add', 'plan.new': 'New task', 'plan.addTask': 'Add task', 'plan.edit': 'Task', 'plan.view': 'Task', 'plan.open': 'Open',
      'plan.k.post': 'Post', 'plan.k.shoot': 'Shoot', 'plan.k.task': 'Task', 'plan.k.campaign': 'Campaign',
      'plan.s.idea': 'Idea', 'plan.s.writing': 'Writing', 'plan.s.production': 'Production', 'plan.s.editing': 'Editing', 'plan.s.review': 'Review', 'plan.s.scheduled': 'Scheduled', 'plan.s.published': 'Published',
      'plan.s.planned': 'To do', 'plan.s.progress': 'Working on it', 'plan.s.done': 'Done', 'plan.s.hold': 'On hold',
      'plan.v.label': 'View', 'plan.v.month': 'Month', 'plan.v.list': 'List', 'plan.prev': 'Previous', 'plan.next': 'Next',
      'plan.f.mine': 'Mine', 'plan.f.overdue': 'Late', 'plan.f.filter': 'Filter', 'plan.f.person': 'Person', 'plan.f.dept': 'Department', 'plan.f.status': 'Status', 'plan.f.kind': 'Kind', 'plan.f.clear': 'Clear', 'plan.f.label': 'Filters', 'plan.f.remove': 'Remove filter {name}',
      'plan.search': 'Search the schedule', 'plan.nodate': 'No date', 'plan.overdue': 'Late', 'plan.tentative': 'Tentative', 'plan.confirmed': 'Confirmed',
      'plan.markConfirmed': 'Mark confirmed', 'plan.markTentative': 'Mark tentative',
      'plan.fl.title': 'Task', 'plan.fl.titlePh': 'What needs to be done?', 'plan.fl.addPerson': 'Add your team', 'plan.fl.date': 'Date', 'plan.fl.time': 'Time', 'plan.fl.doha': 'Doha', 'plan.fl.end': 'End date', 'plan.fl.location': 'Location', 'plan.fl.channel': 'Channel', 'plan.fl.people': 'Assigned to',
      'plan.fl.dept': 'Department', 'plan.fl.client': 'Client', 'plan.fl.notes': 'Notes', 'plan.fl.links': 'Links and references', 'plan.fl.addLink': 'Add link', 'plan.fl.status': 'Status', 'plan.fl.kind': 'Type', 'plan.fl.more': 'More options',
      'plan.fl.tentHint': 'Not confirmed yet.', 'plan.fl.cal': 'In your calendar: {date}', 'plan.fl.removeLink': 'Remove link', 'plan.fl.link': 'Link',
      'plan.ch.website': 'Website', 'plan.ch.other': 'Other',
      'plan.moveTo': 'Move to date', 'plan.moveTitle': 'Move to which date?', 'plan.move': 'Move', 'plan.moved': 'Moved to {date}.', 'plan.unscheduled': 'Moved to No date.',
      'plan.saved': 'Saved.', 'plan.added': 'Added.', 'plan.deleted': '“{name}” deleted.', 'plan.statusSet': 'Status: {status}.',
      'plan.err.title': 'Add a title.', 'plan.err.link': 'Use a full link, like https://…', 'plan.err.end': 'The end date is before the start.', 'plan.err.denied': 'Your role can’t change this item.',
      'plan.csv': 'Export CSV', 'plan.exported': { one: 'Exported 1 item.', other: 'Exported {n} items.' },
      'plan.depts': 'Departments', 'plan.deptAdd': 'Add department', 'plan.deptName': 'Department name', 'plan.deptRemove': 'Remove {name}', 'plan.deptSaved': 'Departments saved.',
      'plan.empty': 'Nothing planned yet.', 'plan.emptyText': 'Add a post, shoot, task or campaign.', 'plan.noMatch': 'Nothing matches.', 'plan.noMatchText': 'Try fewer filters.',
      'plan.addOn': 'Add on {date}', 'plan.moreN': '+{n}', 'plan.moreDay': '{n} more on {date}',
      'plan.limited': 'You can change the status, details, checklist and links of your own items, and comment on any item.', 'plan.viewOnly': 'View only',
      'plan.noone': 'No one', 'plan.none': 'None', 'plan.badge': { one: '1 late', other: '{n} late' },
      'plan.col.title': 'Title', 'plan.col.kind': 'Kind', 'plan.col.date': 'Date', 'plan.col.people': 'People', 'plan.col.status': 'Status', 'plan.col.tent': 'Tentative', 'plan.col.actions': 'Actions',
      'plan.csv.time': 'Time', 'plan.csv.people': 'Assignees', 'plan.csv.notes': 'Notes',
      'plan.fl.priority': 'Priority', 'plan.p.low': 'Low', 'plan.p.normal': 'Normal', 'plan.p.high': 'High', 'plan.f.priority': 'Priority', 'plan.col.priority': 'Priority', 'plan.prioritySet': 'Priority: {p}.',
      'plan.fl.details': 'Details', 'plan.fl.detailsPh': 'What needs doing, who to call, what to bring…', 'plan.fl.check': 'Checklist', 'plan.fl.addStep': 'Add a step', 'plan.fl.step': 'Step', 'plan.fl.removeStep': 'Remove step', 'plan.checkN': '{done} of {n} done',
      'plan.fl.linksHint': 'Briefs, moodboards, Drive folders, anything the team should look at.', 'plan.fl.openLink': 'Open link', 'plan.fl.newClient': 'New client…', 'plan.fl.clientName': 'Client name', 'plan.fl.noClient': 'No client',
      'plan.clients': 'Clients', 'plan.clientAdd': 'Add client', 'plan.clientRemove': 'Remove {name}', 'plan.clientsSaved': 'Clients saved.', 'plan.clientsHint': 'Saved clients show up in the Client list of every item. Clients from the Clients page are listed too.', 'plan.listsTip': 'Departments and clients',
      'plan.markDone': 'Mark as done', 'plan.st.by': 'Last change by {name}, {when}', 'plan.st.when': 'Last change {when}', 'plan.lg.working': 'Working on it', 'plan.lg.label': 'Colour key', 'plan.col.client': 'Client', 'plan.csv.links': 'Links',
      'plan.cm.title': 'Comments', 'plan.cm.ph': 'Write a comment…', 'plan.cm.send': 'Send', 'plan.cm.none': 'No comments yet.', 'plan.cm.delete': 'Delete comment', 'plan.cm.deleted': 'Comment deleted.', 'plan.cm.failed': 'The comments could not load.', 'plan.cm.first': 'Save the item first, then you can comment.',
      'plan.log.title': 'History', 'plan.log.add': '{name} added this', 'plan.log.status': '{name} set the status to {value}', 'plan.log.priority': '{name} set the priority to {value}', 'plan.log.date': '{name} moved it to {value}', 'plan.log.nodate': '{name} removed the date', 'plan.log.people': '{name} changed the people', 'plan.log.restore': '{name} brought it back', 'plan.log.delete': '{name} deleted it', 'plan.log.comment': '{name} commented', 'plan.gone': 'This item was deleted.', 'plan.deptHint': 'Example: MIRAS Marketing, MIRAS Real Estate.',
      'plan.sort': 'Sort by {name}', 'plan.itemMenu': 'Actions for {name}',
    },
    ar: {
      'plan.title': 'الجدول', 'plan.add': 'إضافة', 'plan.new': 'مهمة جديدة', 'plan.addTask': 'أضف المهمة', 'plan.edit': 'المهمة', 'plan.view': 'المهمة', 'plan.open': 'فتح',
      'plan.k.post': 'منشور', 'plan.k.shoot': 'تصوير', 'plan.k.task': 'مهمة', 'plan.k.campaign': 'حملة',
      'plan.s.idea': 'فكرة', 'plan.s.writing': 'كتابة', 'plan.s.production': 'إنتاج', 'plan.s.editing': 'مونتاج', 'plan.s.review': 'مراجعة', 'plan.s.scheduled': 'مجدول', 'plan.s.published': 'نُشر',
      'plan.s.planned': 'للتنفيذ', 'plan.s.progress': 'قيد العمل', 'plan.s.done': 'منجز', 'plan.s.hold': 'متوقف مؤقتاً',
      'plan.v.label': 'العرض', 'plan.v.month': 'شهر', 'plan.v.list': 'قائمة', 'plan.prev': 'السابق', 'plan.next': 'التالي',
      'plan.f.mine': 'لي', 'plan.f.overdue': 'متأخر', 'plan.f.filter': 'تصفية', 'plan.f.person': 'الشخص', 'plan.f.dept': 'القسم', 'plan.f.status': 'الحالة', 'plan.f.kind': 'النوع', 'plan.f.clear': 'مسح', 'plan.f.label': 'عوامل التصفية', 'plan.f.remove': 'إزالة التصفية {name}',
      'plan.search': 'ابحث في الجدول', 'plan.nodate': 'بلا تاريخ', 'plan.overdue': 'متأخر', 'plan.tentative': 'مبدئي', 'plan.confirmed': 'مؤكد',
      'plan.markConfirmed': 'اجعله مؤكداً', 'plan.markTentative': 'اجعله مبدئياً',
      'plan.fl.title': 'المهمة', 'plan.fl.titlePh': 'ما المطلوب؟', 'plan.fl.addPerson': 'أضف فريقك', 'plan.fl.date': 'التاريخ', 'plan.fl.time': 'الوقت', 'plan.fl.doha': 'الدوحة', 'plan.fl.end': 'تاريخ الانتهاء', 'plan.fl.location': 'الموقع', 'plan.fl.channel': 'القناة', 'plan.fl.people': 'أسندها إلى',
      'plan.fl.dept': 'القسم', 'plan.fl.client': 'العميل', 'plan.fl.notes': 'ملاحظات', 'plan.fl.links': 'روابط ومراجع', 'plan.fl.addLink': 'أضف رابطاً', 'plan.fl.status': 'الحالة', 'plan.fl.kind': 'النوع', 'plan.fl.more': 'خيارات أكثر',
      'plan.fl.tentHint': 'لم يتأكد بعد.', 'plan.fl.cal': 'في تقويمك: {date}', 'plan.fl.removeLink': 'إزالة الرابط', 'plan.fl.link': 'رابط',
      'plan.ch.website': 'الموقع الإلكتروني', 'plan.ch.other': 'أخرى',
      'plan.moveTo': 'انقل إلى تاريخ', 'plan.moveTitle': 'إلى أي تاريخ؟', 'plan.move': 'انقل', 'plan.moved': 'نُقل إلى {date}.', 'plan.unscheduled': 'نُقل إلى «بلا تاريخ».',
      'plan.saved': 'حُفظ.', 'plan.added': 'أُضيف.', 'plan.deleted': 'حُذف «{name}».', 'plan.statusSet': 'الحالة: {status}.',
      'plan.err.title': 'أضف عنواناً.', 'plan.err.link': 'استخدم رابطاً كاملاً، مثل https://…', 'plan.err.end': 'تاريخ الانتهاء قبل البداية.', 'plan.err.denied': 'دورك لا يسمح بتغيير هذا العنصر.',
      'plan.csv': 'تصدير CSV', 'plan.exported': 'صُدّرت العناصر: {n}.',
      'plan.depts': 'الأقسام', 'plan.deptAdd': 'أضف قسماً', 'plan.deptName': 'اسم القسم', 'plan.deptRemove': 'إزالة {name}', 'plan.deptSaved': 'حُفظت الأقسام.',
      'plan.empty': 'لا شيء في الجدول بعد.', 'plan.emptyText': 'أضف منشوراً أو تصويراً أو مهمة أو حملة.', 'plan.noMatch': 'لا نتائج مطابقة.', 'plan.noMatchText': 'جرّب تصفية أقل.',
      'plan.addOn': 'أضف في {date}', 'plan.moreN': '+{n}', 'plan.moreDay': 'المزيد في {date}: {n}',
      'plan.limited': 'يمكنك تغيير الحالة والتفاصيل وقائمة الخطوات والروابط لعناصرك فقط، والتعليق على أي عنصر.', 'plan.viewOnly': 'للعرض فقط',
      'plan.noone': 'لا أحد', 'plan.none': 'لا شيء', 'plan.badge': 'متأخرة: {n}',
      'plan.col.title': 'العنوان', 'plan.col.kind': 'النوع', 'plan.col.date': 'التاريخ', 'plan.col.people': 'الأشخاص', 'plan.col.status': 'الحالة', 'plan.col.tent': 'مبدئي', 'plan.col.actions': 'إجراءات',
      'plan.csv.time': 'الوقت', 'plan.csv.people': 'المكلّفون', 'plan.csv.notes': 'ملاحظات',
      'plan.fl.priority': 'الأولوية', 'plan.p.low': 'منخفضة', 'plan.p.normal': 'عادية', 'plan.p.high': 'عالية', 'plan.f.priority': 'الأولوية', 'plan.col.priority': 'الأولوية', 'plan.prioritySet': 'الأولوية: {p}.',
      'plan.fl.details': 'التفاصيل', 'plan.fl.detailsPh': 'ما المطلوب، ومن نتصل به، وماذا نُحضر…', 'plan.fl.check': 'قائمة الخطوات', 'plan.fl.addStep': 'أضف خطوة', 'plan.fl.step': 'خطوة', 'plan.fl.removeStep': 'إزالة الخطوة', 'plan.checkN': '{done} من {n} منجزة',
      'plan.fl.linksHint': 'الموجزات ولوحات الإلهام ومجلدات Drive وكل ما يجب أن يراه الفريق.', 'plan.fl.openLink': 'افتح الرابط', 'plan.fl.newClient': 'عميل جديد…', 'plan.fl.clientName': 'اسم العميل', 'plan.fl.noClient': 'بدون عميل',
      'plan.clients': 'العملاء', 'plan.clientAdd': 'أضف عميلاً', 'plan.clientRemove': 'إزالة {name}', 'plan.clientsSaved': 'حُفظ العملاء.', 'plan.clientsHint': 'يظهر العملاء المحفوظون في قائمة العميل لكل عنصر. ويظهر أيضاً عملاء صفحة العملاء.', 'plan.listsTip': 'الأقسام والعملاء',
      'plan.markDone': 'تحديد كمنجز', 'plan.st.by': 'آخر تغيير: {name}، {when}', 'plan.st.when': 'آخر تغيير {when}', 'plan.lg.working': 'قيد العمل', 'plan.lg.label': 'دليل الألوان', 'plan.col.client': 'العميل', 'plan.csv.links': 'الروابط',
      'plan.cm.title': 'التعليقات', 'plan.cm.ph': 'اكتب تعليقاً…', 'plan.cm.send': 'أرسل', 'plan.cm.none': 'لا تعليقات بعد.', 'plan.cm.delete': 'حذف التعليق', 'plan.cm.deleted': 'حُذف التعليق.', 'plan.cm.failed': 'تعذّر تحميل التعليقات.', 'plan.cm.first': 'احفظ العنصر أولاً ثم علّق عليه.',
      'plan.log.title': 'السجل', 'plan.log.add': 'أضافه {name}', 'plan.log.status': 'غيّر {name} الحالة إلى {value}', 'plan.log.priority': 'غيّر {name} الأولوية إلى {value}', 'plan.log.date': 'نقله {name} إلى {value}', 'plan.log.nodate': 'أزال {name} التاريخ', 'plan.log.people': 'غيّر {name} المكلّفين', 'plan.log.restore': 'أعاده {name}', 'plan.log.delete': 'حذفه {name}', 'plan.log.comment': 'علّق {name}', 'plan.gone': 'حُذف هذا العنصر.', 'plan.deptHint': 'مثال: ميراس للتسويق، ميراس العقارية.',
      'plan.sort': 'رتّب حسب {name}', 'plan.itemMenu': 'إجراءات {name}',
    },
    fa: {
      'plan.title': 'برنامه', 'plan.add': 'افزودن', 'plan.new': 'کار جدید', 'plan.addTask': 'افزودن کار', 'plan.edit': 'کار', 'plan.view': 'کار', 'plan.open': 'باز کردن',
      'plan.k.post': 'پست', 'plan.k.shoot': 'تصویربرداری', 'plan.k.task': 'کار', 'plan.k.campaign': 'کمپین',
      'plan.s.idea': 'ایده', 'plan.s.writing': 'نوشتن', 'plan.s.production': 'تولید', 'plan.s.editing': 'تدوین', 'plan.s.review': 'بازبینی', 'plan.s.scheduled': 'زمان‌بندی‌شده', 'plan.s.published': 'منتشرشده',
      'plan.s.planned': 'برای انجام', 'plan.s.progress': 'در حال انجام', 'plan.s.done': 'انجام‌شده', 'plan.s.hold': 'متوقف',
      'plan.v.label': 'نما', 'plan.v.month': 'ماه', 'plan.v.list': 'فهرست', 'plan.prev': 'قبلی', 'plan.next': 'بعدی',
      'plan.f.mine': 'کارهای من', 'plan.f.overdue': 'عقب‌افتاده', 'plan.f.filter': 'فیلتر', 'plan.f.person': 'شخص', 'plan.f.dept': 'بخش', 'plan.f.status': 'وضعیت', 'plan.f.kind': 'نوع', 'plan.f.clear': 'پاک کردن', 'plan.f.label': 'فیلترها', 'plan.f.remove': 'حذف فیلتر {name}',
      'plan.search': 'جست‌وجو در برنامه', 'plan.nodate': 'بدون تاریخ', 'plan.overdue': 'عقب‌افتاده', 'plan.tentative': 'غیرقطعی', 'plan.confirmed': 'قطعی',
      'plan.markConfirmed': 'قطعی شد', 'plan.markTentative': 'هنوز قطعی نیست',
      'plan.fl.title': 'کار', 'plan.fl.titlePh': 'چه کاری باید انجام شود؟', 'plan.fl.addPerson': 'تیم خود را اضافه کنید', 'plan.fl.date': 'تاریخ', 'plan.fl.time': 'ساعت', 'plan.fl.doha': 'دوحه', 'plan.fl.end': 'تاریخ پایان', 'plan.fl.location': 'محل', 'plan.fl.channel': 'کانال', 'plan.fl.people': 'سپرده به',
      'plan.fl.dept': 'بخش', 'plan.fl.client': 'مشتری', 'plan.fl.notes': 'یادداشت‌ها', 'plan.fl.links': 'لینک‌ها و نمونه‌ها', 'plan.fl.addLink': 'افزودن لینک', 'plan.fl.status': 'وضعیت', 'plan.fl.kind': 'نوع', 'plan.fl.more': 'گزینه‌های بیشتر',
      'plan.fl.tentHint': 'هنوز قطعی نشده.', 'plan.fl.cal': 'در تقویم شما: {date}', 'plan.fl.removeLink': 'حذف لینک', 'plan.fl.link': 'لینک',
      'plan.ch.website': 'وب‌سایت', 'plan.ch.other': 'سایر',
      'plan.moveTo': 'بردن به تاریخ دیگر', 'plan.moveTitle': 'به کدام تاریخ؟', 'plan.move': 'جابه‌جایی', 'plan.moved': 'به {date} رفت.', 'plan.unscheduled': 'به «بدون تاریخ» رفت.',
      'plan.saved': 'ذخیره شد.', 'plan.added': 'اضافه شد.', 'plan.deleted': '«{name}» حذف شد.', 'plan.statusSet': 'وضعیت: {status}.',
      'plan.err.title': 'یک عنوان بنویسید.', 'plan.err.link': 'لینک کامل بنویسید، مثل https://…', 'plan.err.end': 'تاریخ پایان قبل از شروع است.', 'plan.err.denied': 'نقش شما اجازهٔ تغییر این مورد را ندارد.',
      'plan.csv': 'خروجی CSV', 'plan.exported': 'خروجی {n} مورد گرفته شد.',
      'plan.depts': 'بخش‌ها', 'plan.deptAdd': 'افزودن بخش', 'plan.deptName': 'نام بخش', 'plan.deptRemove': 'حذف {name}', 'plan.deptSaved': 'بخش‌ها ذخیره شدند.',
      'plan.empty': 'هنوز برنامه‌ای نیست.', 'plan.emptyText': 'یک پست، تصویربرداری، کار یا کمپین اضافه کنید.', 'plan.noMatch': 'چیزی پیدا نشد.', 'plan.noMatchText': 'فیلترها را کمتر کنید.',
      'plan.addOn': 'افزودن در {date}', 'plan.moreN': '+{n}', 'plan.moreDay': '{n} مورد دیگر در {date}',
      'plan.limited': 'می‌توانید وضعیت، جزئیات، چک‌لیست و لینک‌های کارهای خودتان را تغییر دهید و برای هر کاری نظر بنویسید.', 'plan.viewOnly': 'فقط دیدن',
      'plan.noone': 'هیچ‌کس', 'plan.none': 'هیچ‌کدام', 'plan.badge': '{n} کار عقب‌افتاده',
      'plan.col.title': 'عنوان', 'plan.col.kind': 'نوع', 'plan.col.date': 'تاریخ', 'plan.col.people': 'افراد', 'plan.col.status': 'وضعیت', 'plan.col.tent': 'غیرقطعی', 'plan.col.actions': 'گزینه‌ها',
      'plan.csv.time': 'ساعت', 'plan.csv.people': 'مسئولان', 'plan.csv.notes': 'یادداشت‌ها',
      'plan.fl.priority': 'اولویت', 'plan.p.low': 'کم', 'plan.p.normal': 'معمولی', 'plan.p.high': 'زیاد', 'plan.f.priority': 'اولویت', 'plan.col.priority': 'اولویت', 'plan.prioritySet': 'اولویت: {p}.',
      'plan.fl.details': 'جزئیات', 'plan.fl.detailsPh': 'چه کاری لازم است، به چه کسی زنگ بزنیم، چه چیزی بیاوریم…', 'plan.fl.check': 'چک‌لیست', 'plan.fl.addStep': 'افزودن مرحله', 'plan.fl.step': 'مرحله', 'plan.fl.removeStep': 'حذف مرحله', 'plan.checkN': '{done} از {n} انجام شد',
      'plan.fl.linksHint': 'بریف‌ها، مودبوردها، پوشه‌های Drive و هر چیزی که تیم باید ببیند.', 'plan.fl.openLink': 'باز کردن لینک', 'plan.fl.newClient': 'مشتری جدید…', 'plan.fl.clientName': 'نام مشتری', 'plan.fl.noClient': 'بدون مشتری',
      'plan.clients': 'مشتری‌ها', 'plan.clientAdd': 'افزودن مشتری', 'plan.clientRemove': 'حذف {name}', 'plan.clientsSaved': 'مشتری‌ها ذخیره شدند.', 'plan.clientsHint': 'مشتری‌های ذخیره‌شده در فهرست مشتری هر کار دیده می‌شوند. مشتری‌های صفحهٔ مشتری‌ها هم هستند.', 'plan.listsTip': 'بخش‌ها و مشتری‌ها',
      'plan.markDone': 'انجام شد', 'plan.st.by': 'آخرین تغییر: {name}، {when}', 'plan.st.when': 'آخرین تغییر: {when}', 'plan.lg.working': 'در حال انجام', 'plan.lg.label': 'راهنمای رنگ‌ها', 'plan.col.client': 'مشتری', 'plan.csv.links': 'لینک‌ها',
      'plan.cm.title': 'نظرها', 'plan.cm.ph': 'نظری بنویسید…', 'plan.cm.send': 'فرستادن', 'plan.cm.none': 'هنوز نظری نیست.', 'plan.cm.delete': 'حذف نظر', 'plan.cm.deleted': 'نظر حذف شد.', 'plan.cm.failed': 'نظرها بارگذاری نشدند.', 'plan.cm.first': 'اول این مورد را ذخیره کنید، بعد نظر بنویسید.',
      'plan.log.title': 'تاریخچه', 'plan.log.add': '{name} این را اضافه کرد', 'plan.log.status': '{name} وضعیت را «{value}» کرد', 'plan.log.priority': '{name} اولویت را «{value}» کرد', 'plan.log.date': '{name} آن را به {value} برد', 'plan.log.nodate': '{name} تاریخ را برداشت', 'plan.log.people': '{name} افراد را تغییر داد', 'plan.log.restore': '{name} آن را برگرداند', 'plan.log.delete': '{name} آن را حذف کرد', 'plan.log.comment': '{name} نظر داد', 'plan.gone': 'این مورد حذف شده است.', 'plan.deptHint': 'مثال: بازاریابی میراس، املاک میراس.',
      'plan.sort': 'مرتب‌سازی بر اساس {name}', 'plan.itemMenu': 'گزینه‌های {name}',
    },
  };
  MA.i18n.add(DICT);

  Object.assign(MA.icons, {
    'pl-working': '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
    'pl-post': '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M4.5 15.5l4-3.6 3.6 3 2.6-2.2 4.8 4"/><circle cx="15.3" cy="8.7" r="1.4"/>',
    'pl-shoot': '<path d="M3.5 8.8a2 2 0 0 1 2-2h2.2l1.6-2.3h5.4l1.6 2.3h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13.2" r="3.6"/>',
    'pl-task': '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.3 12.3l2.6 2.6 4.8-5.2"/>',
    'pl-campaign': '<path d="M4 10v4a1 1 0 0 0 1 1h2.2l6.3 4V5L7.2 9H5a1 1 0 0 0-1 1z"/><path d="M16.6 9.2a4 4 0 0 1 0 5.6"/><path d="M19 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  });

  /* ================= store ================= */
  const KINDS = ['post', 'shoot', 'task', 'campaign'];
  const WORK = ['planned', 'progress', 'review', 'done', 'hold'];
  const STATUS = { post: ['idea', 'writing', 'production', 'editing', 'review', 'scheduled', 'published', 'hold'], shoot: WORK, task: WORK, campaign: WORK };
  const DONE = new Set(['done', 'published']);
  const PRIORITIES = ['high', 'normal', 'low'], PRI_RANK = { high: 1, normal: 2, low: 3 };
  const priOf = v => v === 'urgent' ? 'high' : PRIORITIES.includes(v) ? v : 'normal'; // older items could be Urgent: they show as High
  const PRI_ICON = { high: 'flag' };
  const CHANNELS = ['instagram', 'tiktok', 'linkedin', 'x', 'youtube', 'website', 'other'];
  const CH_NAME = { instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', youtube: 'YouTube' };
  const KIND_ICON = { post: 'pl-post', shoot: 'pl-shoot', task: 'pl-task', campaign: 'pl-campaign' };
  const DEFAULT_DEPTS = [
    { id: 'mkt', name: { en: 'MIRAS Marketing', ar: 'ميراس للتسويق', fa: 'بازاریابی میراس' } },
    { id: 're', name: { en: 'MIRAS Real Estate', ar: 'ميراس العقارية', fa: 'املاک میراس' } },
  ];
  const VIEW_KEY = 'schedule.view';
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const str = (v, max = 400) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const okUrl = s => { try { const u = new URL(String(s || '').trim()); return (u.protocol === 'https:' || u.protocol === 'http:') && !!u.hostname; } catch (e) { return false; } };
  const qToday = () => MA.qDay(Date.now());
  const myId = () => MA.team?.me?.()?.id || '';
  const canEdit = () => MA.can('plan.edit');
  const isMine = it => !!it && (it.assignees || []).includes(myId());
  const canPatch = it => canEdit() || isMine(it);

  const normClient = c => {
    if (typeof c === 'string') return c.trim() ? { label: c.trim().slice(0, 200) } : null;
    if (!MA.isObj(c)) return null;
    const o = { label: str(c.label, 200) }; if (str(c.projectId)) o.projectId = str(c.projectId); if (str(c.clientId)) o.clientId = str(c.clientId);
    return o.label || o.projectId ? o : null;
  };
  /** Any stored or incoming record → a clean item. Unknown fields are kept (the server may add some). */
  function norm(x) {
    const kind = KINDS.includes(x.kind) ? x.kind : 'task';
    const out = {
      id: String(x.id), title: str(x.title, 200), kind, status: STATUS[kind].includes(x.status) ? x.status : STATUS[kind][0],
      date: DATE_RE.test(x.date) ? x.date : '', time: TIME_RE.test(x.time) ? x.time : '', end: DATE_RE.test(x.end) ? x.end : '',
      location: str(x.location, 200), channel: CHANNELS.includes(x.channel) ? x.channel : '',
      assignees: Array.isArray(x.assignees) ? [...new Set(x.assignees.filter(a => typeof a === 'string' && a))] : [],
      dept: str(x.dept, 80), client: normClient(x.client), tentative: !!x.tentative, notes: str(x.notes, 10000),
      priority: priOf(x.priority),
      checklist: Array.isArray(x.checklist) ? x.checklist.filter(c => MA.isObj(c) && str(c.text, 300)).slice(0, 50).map((c, i) => ({ id: str(c.id, 40) || 'c' + i, text: str(c.text, 300), done: !!c.done })) : [],
      links: Array.isArray(x.links) ? x.links.map(s => String(s || '').trim()).filter(okUrl).slice(0, 20) : [],
      createdBy: str(x.createdBy, 80), createdAt: str(x.createdAt, 40), updatedAt: str(x.updatedAt, 40), statusBy: str(x.statusBy, 80), statusAt: str(x.statusAt, 40),
    };
    return { ...x, ...out };
  }
  /** The list as clean items (kept until the server or this page changes it). */
  let memo = { from: null, list: [] };
  const visible = () => { if (memo.from !== MA.hub.items) memo = { from: MA.hub.items, list: MA.hub.items.map(norm) }; return memo.list; };
  const write = list => { MA.hub.items = list; };

  const dueOf = it => (it.kind === 'campaign' && it.end) || it.date;
  const isOverdue = (it, today = qToday()) => { const d = dueOf(it); return !!d && d < today && !DONE.has(it.status); };
  /** Where the work is: 'todo' (first status), 'working', 'hold' or 'done'. */
  const stageOf = it => DONE.has(it.status) ? 'done' : it.status === 'hold' ? 'hold' : it.status === STATUS[it.kind][0] ? 'todo' : 'working';
  const finalStatus = it => it.kind === 'post' ? 'published' : 'done';
  const byDate = (a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || String(a.date).localeCompare(String(b.date)) || String(a.time || '99').localeCompare(String(b.time || '99')) || (PRI_RANK[a.priority] ?? 2) - (PRI_RANK[b.priority] ?? 2) || a.title.localeCompare(b.title);

  const P = MA.plan = {
    KINDS, STATUS, DONE: [...DONE], CHANNELS, PRIORITIES, 
    /** filter: { kind | kinds: [], person: 'me'|member id, dept, status, priority, overdue: bool, q, from, to (dates, inclusive), dated: true|false } */
    list(f = {}) {
      const kinds = f.kinds?.length ? f.kinds : f.kind ? [f.kind] : null, me = myId(), today = qToday(), q = MA.fold(f.q || '').trim();
      return visible().filter(it => (!kinds || kinds.includes(it.kind))
        && (!f.person || it.assignees.includes(f.person === 'me' ? me : f.person))
        && (!f.dept || it.dept === f.dept) && (!f.status || it.status === f.status) && (!f.priority || it.priority === f.priority)
        && (!f.overdue || isOverdue(it, today))
        && (f.dated == null || !!it.date === !!f.dated)
        && (!f.from || (it.date && it.date >= f.from)) && (!f.to || (it.date && it.date <= f.to))
        && (!q || [it.title, it.notes, it.location, it.client?.label, ...it.checklist.map(c => c.text), ...it.assignees.map(a => MA.team.name(a))].some(s => MA.fold(s || '').includes(q)))).sort(byDate);
    },
    get: id => visible().find(x => x.id === id) || null,
    /**
     * Add (no id), bring back (an item that remove() returned) or change an item. A change merges into what is stored, so a patch can be partial.
     * Needs a title. 'plan.edit' may change anything; others may change only status, notes, checklist and links of items assigned to them.
     * A change of status records who and when (statusBy, statusAt).
     * It shows at once and goes to the server right after; await MA.hub.settled() to know that it arrived.
     * → the saved item, or null (no title, or not allowed). Emits 'plan'.
     */
    save(input) {
      if (!MA.isObj(input)) return null;
      const list = [...visible()], i = input.id ? list.findIndex(x => x.id === input.id) : -1, before = i >= 0 ? list[i] : null, now = new Date().toISOString();
      let next;
      if (before) {
        if (canEdit()) next = { ...before, ...input };
        else if (isMine(before)) next = { ...before, ...('status' in input ? { status: input.status } : {}), ...('notes' in input ? { notes: input.notes } : {}), ...('checklist' in input ? { checklist: input.checklist } : {}), ...('links' in input ? { links: input.links } : {}) };
        else return null;
      } else {
        if (!canEdit()) return null;
        next = { tentative: false, createdBy: myId(), createdAt: now, ...input, id: input.id || MA.hub.newId() };
      }
      if (!str(next.title, 200)) return null;
      next = norm({ ...next, updatedAt: now });
      if (before && next.status !== before.status) { next.statusBy = myId(); next.statusAt = now; }
      if (before) { const strip = o => { const { updatedAt, ...r } = o; return r; }; if (MA.eq(strip(before), strip(next))) return before; }
      if (before) list[i] = next; else list.push(next);
      write(list);
      if (!before && input.id) MA.hub.itemRestored(next.id); else MA.hub.itemSaved(next, before);
      MA.emit('plan', { type: before ? 'update' : 'add', item: next, before });
      return next;
    },
    /** → the removed item (keep it for an undo: save() puts it back), or null. Needs 'plan.edit'. */
    remove(id) {
      if (!canEdit()) return null;
      const list = visible(), it = list.find(x => x.id === id); if (!it) return null;
      write(list.filter(x => x.id !== id)); MA.hub.itemRemoved(id); MA.emit('plan', { type: 'remove', item: it }); return it;
    },
    isOverdue,
    /** Overdue items, today = a Qatar day 'YYYY-MM-DD' (default: today in Qatar). */
    overdue: (today = qToday()) => visible().filter(it => isOverdue(it, today)).sort(byDate),
    /** Items assigned to the current person. */
    mine: () => { const me = myId(); return visible().filter(it => it.assignees.includes(me)).sort(byDate); },
    canEdit, canPatch, isMine, today: qToday,
    statusName: s => t('s.' + s), kindName: k => t('k.' + k), priorityName: p => t('p.' + priOf(p)),
    channelName: c => CH_NAME[c] || (c ? t('ch.' + c) : ''),
    depts: () => MA.hub.depts || MA.clone(DEFAULT_DEPTS),
    deptName(id) { const d = P.depts().find(x => x.id === id); return d ? MA.L(d.name) : ''; },
    /** Replace the department list: [{ id?, name }]. Needs 'plan.edit'. */
    saveDepts(list) {
      if (!canEdit() || !Array.isArray(list)) return false;
      const clean = list.map(d => ({ id: str(d.id, 80) || MA.uid('d-'), name: MA.isObj(d.name) ? d.name : str(d.name, 80) })).filter(d => MA.isObj(d.name) || d.name);
      MA.hub.depts = clean; MA.hub.send('POST', '/depts', { depts: clean }); MA.emit('plan', { type: 'depts' }); return true;
    },
    /** Client names typed on items, A to Z. The form lists them together with the clients of the Clients page. */
    clients() {
      const seen = new Map();
      for (const it of visible()) { const s = str(it.client?.label, 200); if (s && !seen.has(MA.fold(s))) seen.set(MA.fold(s), s); }
      return [...seen.values()].sort((a, b) => a.localeCompare(b, MA.locale()));
    },
    /** The status an item gets when it is put in 'todo', 'working', 'hold' or 'done' (an item already there keeps its status). */
    statusFor: (it, stage) => it.status && stageOf(it) === stage ? it.status : ({ todo: STATUS[it.kind][0], working: it.kind === 'post' ? 'writing' : 'progress', hold: 'hold', done: finalStatus(it) })[stage],
    dueOf, byDate,
    stageOf,
    /** CSV of items (UTF-8 with a byte order mark, so Excel shows Arabic and Persian). */
    csv(items) {
      return MA.csv.stringify(items, [
        { label: t('col.title'), key: 'title' }, { label: t('col.kind'), get: it => t('k.' + it.kind) }, { label: t('col.status'), get: it => t('s.' + it.status) }, { label: t('col.priority'), get: it => t('p.' + it.priority) },
        { label: t('col.date'), key: 'date' }, { label: t('csv.time'), key: 'time' }, { label: t('csv.people'), get: it => it.assignees.map(a => MA.team.name(a)).filter(Boolean).join('; ') },
        { label: t('col.client'), get: it => it.client?.label || '' }, { label: t('fl.dept'), get: it => P.deptName(it.dept) }, { label: t('csv.links'), get: it => it.links.join(' ') }, { label: t('col.tent'), get: it => MA.t(it.tentative ? 'yes' : 'no') }, { label: t('csv.notes'), key: 'notes' },
      ]);
    },
  };
  // the sidebar count (my overdue items) follows every change
  MA.on('plan', () => MA.renderNav?.());

  /* ================= dates ================= */
  const add = (ds, n) => MA.addDays(ds, n);
  const wd = ds => new Date(ds + 'T12:00:00Z').getUTCDay(); // 0 = Sunday (the week starts on Sunday in Qatar)
  const fmt = (ds, o) => MA.date(ds + 'T12:00:00Z', { ...o, timeZone: 'UTC' });
  const calStart = ds => ds.slice(0, 8) + '01';
  const calEnd = ds => add(calStart(add(calStart(ds), 32)), -1);
  const dayNum = ds => new Intl.DateTimeFormat(MA.locale(), { day: 'numeric', timeZone: 'UTC' }).format(new Date(ds + 'T12:00:00Z'));
  const fmtTime = hm => { const [H, M] = hm.split(':').map(Number); return new Intl.DateTimeFormat(MA.locale(), { hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hourCycle: 'h23' }).format(Date.UTC(2000, 0, 1, H, M)); };
  const shortDate = ds => fmt(ds, ds.slice(0, 4) === qToday().slice(0, 4) ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  function monthYear(ds) {
    const parts = new Intl.DateTimeFormat(MA.locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(ds + 'T12:00:00Z'));
    const m = parts.find(p => p.type === 'month')?.value, y = parts.filter(p => p.type === 'year' || p.type === 'era').map(p => p.value).join(' ');
    return m && y ? `${m} ${y}` : fmt(ds, { month: 'long', year: 'numeric' });
  }

  /* ================= page state (kept while the Hub is open) ================= */
  const VIEWS = ['month', 'list'];
  const ST = { view: VIEWS.includes(MA.db.get(VIEW_KEY, 'month')) ? MA.db.get(VIEW_KEY, 'month') : 'month', anchor: qToday(), sort: { k: 'date', d: 1 }, tray: true,
    f: { mine: false, overdue: false, kinds: [], person: '', dept: '', status: '', priority: '' }, role: null };
  /** "Mine" is where someone who can't edit starts; set again whenever the role changes. */
  const initFilters = () => { const r = MA.role(); if (ST.role === r) return; ST.role = r; ST.f = { mine: !canEdit(), overdue: false, kinds: [], person: '', dept: '', status: '', priority: '' }; };
  const filterObj = () => ({ kinds: ST.f.kinds, person: ST.f.mine ? 'me' : ST.f.person, dept: ST.f.dept, status: ST.f.status, priority: ST.f.priority, overdue: ST.f.overdue });
  function period() {
    const ms = calStart(ST.anchor), me = calEnd(ST.anchor);
    return { from: add(ms, -wd(ms)), to: add(me, 6 - wd(me)), ms, me };
  }
  /** The items the page shows now (CSV exports exactly these): filtered, and for Month the days on screen plus the No date tray. */
  function viewItems() {
    const all = P.list(filterObj()); if (ST.view === 'list') return sortList(all);
    const p = period(); return all.filter(it => !it.date || (it.date >= p.from && it.date <= p.to));
  }
  const memberName = id => MA.team.name(id) || '';

  let S = null; // the mounted page
  let dragEndAt = 0;

  /* ================= page ================= */
  function render(view, ctx) {
    initFilters();
    const root = h('div.m-plan');
    view.append(root);
    const actions = [ui.iconBtn('download', { tip: t('csv'), onclick: () => exportCsv() })];
    if (canEdit()) actions.push(ui.iconBtn('settings', { tip: t('depts'), onclick: () => deptsModal() }));
    root.append(ui.pageHead({ title: esc(t('title')), main: MA.newTaskBtn(), actions }));
    if (!canEdit()) root.append(h('p.pl-note', { html: MA.icon('info', 'sm') }, h('span', t('limited'))));

    const seg = ui.seg(VIEWS.map(v => ({ value: v, label: t('v.' + v), icon: { month: 'calendar', list: 'list' }[v] })), ST.view, v => { ST.view = v; MA.db.set(VIEW_KEY, v); draw(); }, { label: t('v.label') });
    seg.classList.add('pl-views');
    const label = h('h2.pl-period', { 'aria-live': 'polite' });
    const step = dir => { const p = period(); ST.anchor = dir < 0 ? calStart(add(p.ms, -1)) : add(p.me, 1); draw(); };
    const nav = h('div.pl-nav', ui.iconBtn('chevLeft', { tip: t('prev'), size: 'sm', onclick: () => step(-1) }), ui.btn(MA.t('today'), { size: 'sm', kind: 'ghost', onclick: () => { ST.anchor = qToday(); draw(); } }), ui.iconBtn('chevRight', { tip: t('next'), size: 'sm', onclick: () => step(1) }), label);
    const bar = h('div.pl-bar', seg, nav);
    const filters = h('div.pl-filters', { role: 'group', 'aria-label': t('f.label') });
    const body = h('div.pl-body');
    root.append(bar, filters, body);
    S = { root, body, filters, label, nav };
    let queued = false;
    const schedule = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (S?.root.isConnected) draw(); }); };
    MA.onView('plan', schedule); MA.onView('team', schedule);
    MA.cleanup(() => { S = null; });
    draw();
    handleQuery(ctx);
  }
  function handleQuery(ctx) {
    const q = ctx.query;
    if (VIEWS.includes(q.get('view')) && q.get('view') !== ST.view) { ST.view = q.get('view'); MA.db.set(VIEW_KEY, ST.view); S?.root.querySelector('.pl-views')?.set(ST.view); draw(); }
    if (q.get('f') === 'overdue') { ST.f = { mine: q.get('mine') === '1', overdue: true, kinds: [], person: '', dept: '', status: '', priority: '' }; draw(); }
    const id = q.get('item');
    if (id) { const it = P.get(id); if (it) setTimeout(() => openForm(it), 30); }
    else if (q.has('new') && canEdit()) setTimeout(() => openForm(null, { date: q.get('date') || '' }), 30);
    if (q.has('item') || q.has('new') || q.has('f') || q.has('view') || q.has('mine')) MA.setQuery({ item: null, new: null, f: null, date: null, view: null, mine: null });
  }
  /** Redraw what depends on the data, keeping keyboard focus on the same control (chips, filters and rows carry data-fk). */
  function draw() {
    if (!S) return;
    const fk = document.activeElement?.closest?.('[data-fk]')?.dataset.fk;
    drawFilters(); drawBody();
    S.nav.hidden = ST.view === 'list';
    if (fk && (!document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected)) S.root.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  }

  /* ---- filter chips ---- */
  function chipBtn(label, on, onclick, { fk, icon, count } = {}) {
    const b = h('button.tag.pl-fchip', { type: 'button', 'aria-pressed': String(!!on), dataset: { fk }, onclick, html: (icon ? MA.icon(icon, 'sm') : '') + `<span>${esc(label)}</span>` + (count ? `<span class="pl-fn">${esc(MA.num(count))}</span>` : '') });
    return b;
  }
  function drawFilters() {
    const F = ST.f, el = S.filters; el.innerHTML = '';
    const toggle = k => () => { F[k] = !F[k]; if (k === 'mine' && F.mine) F.person = ''; draw(); };
    const nOver = P.list({ ...filterObj(), overdue: true }).length;
    el.append(chipBtn(t('f.mine'), F.mine, toggle('mine'), { fk: 'f:mine', icon: 'user' }), chipBtn(t('f.overdue'), F.overdue, toggle('overdue'), { fk: 'f:overdue', icon: 'warn', count: nOver }));
    const more = ui.btn(t('f.filter'), { icon: 'filter', size: 'sm', kind: 'ghost' }); more.dataset.fk = 'f:more'; more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', e => filterMenu(e.currentTarget));
    el.append(more);
    // active extra filters as removable chips
    const extra = F.kinds.map(k => ['kinds', t('k.' + k)]);
    if (F.person) extra.push(['person', memberName(F.person) || F.person]);
    if (F.dept) extra.push(['dept', P.deptName(F.dept) || F.dept]);
    if (F.status) extra.push(['status', t('s.' + F.status)]);
    if (F.priority) extra.push(['priority', t('fl.priority') + ': ' + t('p.' + F.priority)]);
    for (const [k, name] of extra) el.append(h('span.tag.on.pl-xchip', h('span', name), h('button', { type: 'button', 'aria-label': t('f.remove', { name }), dataset: { fk: 'fx:' + k }, html: MA.icon('close', 'sm'), onclick: () => { F[k] = k === 'kinds' ? [] : ''; draw(); S?.filters.querySelector('[data-fk="f:more"]')?.focus(); } })));
    if (F.mine || F.overdue || extra.length) el.append(ui.btn(t('f.clear'), { size: 'sm', kind: 'ghost', onclick: () => { ST.f = { mine: false, overdue: false, kinds: [], person: '', dept: '', status: '', priority: '' }; draw(); S?.filters.querySelector('[data-fk="f:mine"]')?.focus(); } }));
  }
  function filterMenu(anchor) {
    const F = ST.f, items = [{ heading: t('f.person') }];
    items.push({ label: t('f.mine'), checked: F.mine, run: () => { F.mine = !F.mine; F.person = ''; draw(); } });
    for (const m of MA.team.all()) if (m.id !== myId()) items.push({ label: MA.team.display(m), checked: !F.mine && F.person === m.id, run: () => { F.mine = false; F.person = F.person === m.id ? '' : m.id; draw(); } });
    items.push('-', { heading: t('fl.kind') });
    for (const k of KINDS) items.push({ label: t('k.' + k), checked: F.kinds.includes(k), run: () => { F.kinds = F.kinds.includes(k) ? [] : [k]; draw(); } });
    items.push('-', { heading: t('f.dept') });
    for (const d of P.depts()) items.push({ label: MA.L(d.name), checked: F.dept === d.id, run: () => { F.dept = F.dept === d.id ? '' : d.id; draw(); } });
    items.push('-', { heading: t('f.status') });
    const sts = [...new Set((F.kinds.length ? F.kinds : KINDS).flatMap(k => STATUS[k]))];
    for (const s of sts) items.push({ label: t('s.' + s), checked: F.status === s, run: () => { F.status = F.status === s ? '' : s; draw(); } });
    items.push('-', { heading: t('f.priority') });
    for (const pr of PRIORITIES) items.push({ label: t('p.' + pr), checked: F.priority === pr, run: () => { F.priority = F.priority === pr ? '' : pr; draw(); } });
    ui.menu(anchor, items, { label: t('f.filter') });
  }

  /* ---- body ---- */
  function drawBody() {
    const body = S.body; body.innerHTML = '';
    body.dataset.view = ST.view;
    const all = P.list(filterObj()), any = visible().length > 0;
    if (ST.view === 'list') {
      S.label.textContent = '';
      if (!all.length) { body.append(emptyState(any)); return; }
      body.append(listView(sortList(all)));
      return;
    }
    const p = period();
    S.label.textContent = monthYear(p.ms);
    const dated = all.filter(it => it.date && it.date >= p.from && it.date <= p.to), undated = all.filter(it => !it.date);
    body.append(legend(), calendar(p, dated));
    body.append(tray(undated));
    if (!any) body.append(h('div.pl-empty-note', h('b', t('empty')), ' ', h('span', t('emptyText'))));
  }
  const emptyState = any => ui.empty({ title: esc(t(any ? 'noMatch' : 'empty')), text: esc(t(any ? 'noMatchText' : 'emptyText')), icon: 'calendar', compact: true,
    actions: !any && canEdit() ? [ui.btn(t('add'), { icon: 'plus', onclick: () => openForm(null, { date: '' }) })] : [] });

  /** What the colours and small icons mean. */
  function legend() {
    const st = (s, icon, label) => h('span.pl-lgi', h('span.pl-sti', { dataset: { st: s }, html: MA.icon(icon, 'sm') }), h('span', label));
    return h('div.pl-legend', { role: 'note', 'aria-label': t('lg.label') }, ...PRIORITIES.map(pr => h('span.pl-lgi', h('span.pl-dot', { dataset: { pri: pr } }), h('span', t('p.' + pr)))),
      h('span.pl-lgsep'), st('working', 'pl-working', t('lg.working')), st('hold', 'pause', t('s.hold')), st('done', 'check', t('s.done')));
  }
  /** An item on the calendar: kind icon + title (long: also the time, Late, Tentative and people). Click → its menu. Drag → another day. */
  function chip(it, long = false) {
    const over = isOverdue(it), done = DONE.has(it.status), stg = stageOf(it);
    const parts = [it.title, t('k.' + it.kind), t('s.' + it.status)];
    if (it.time) parts.push(fmtTime(it.time)); if (it.priority !== 'normal') parts.push(t('fl.priority') + ': ' + t('p.' + it.priority)); if (it.tentative) parts.push(t('tentative')); if (over) parts.push(t('overdue'));
    const cl = it.checklist.length, cd = it.checklist.filter(c => c.done).length; if (cl) parts.push(t('checkN', { done: MA.num(cd), n: MA.num(cl) })); if (it.client?.label) parts.push(it.client.label); if (it.links.length) parts.push(t('fl.links') + ': ' + MA.num(it.links.length));
    const b = h('button.pl-chip', { type: 'button', class: [it.tentative && 'tent', over && 'over', done && 'done', 'pri-' + it.priority].filter(Boolean).join(' ') || null,
      dataset: { id: it.id, kind: it.kind, pri: it.priority, fk: 'chip:' + it.id }, 'aria-label': parts.join(', '), title: parts.join(' · '), 'aria-haspopup': 'menu', 'aria-expanded': 'false',
      onclick: e => itemMenu(e.currentTarget, it) });
    b.append(h('span.pl-ki', { html: MA.icon(KIND_ICON[it.kind], 'sm') }));
    if (long && it.time) b.append(h('span.pl-time', fmtTime(it.time)));
    if (PRI_ICON[it.priority] && !done) b.append(h('span.pl-pri', { dataset: { pri: it.priority }, html: MA.icon(PRI_ICON[it.priority], 'sm') }));
    b.append(MA.siteText(it.title, 'auto', { cls: 'pl-ct' }));
    if (long && cl) b.append(h('span.pl-ck', { class: cd === cl ? 'all' : null, html: MA.icon('check', 'sm') }, h('span', `${MA.num(cd)}/${MA.num(cl)}`)));
    if (long && it.assignees.length) { const ms = it.assignees.map(id => MA.team.get(id)).filter(Boolean).slice(0, 3); if (ms.length) b.append(h('span.avatars.pl-av', ms.map(m => ui.avatar(m, 'xs')))); }
    if (over) b.append(h('span.pl-over', { html: MA.icon('warn', 'sm') }, long ? h('span', t('overdue')) : null));
    if (long && it.tentative) b.append(h('span.pl-tw', t('tentative')));
    if (long && it.links.length) b.append(h('span.pl-lk', { html: MA.icon('link', 'sm') }));
    if (stg === 'working' || stg === 'hold') b.append(h('span.pl-sti', { dataset: { st: stg }, html: MA.icon(stg === 'hold' ? 'pause' : 'pl-working', 'sm') }, long ? h('span', t('s.' + it.status)) : null));
    if (done) b.append(h('span.pl-dn', { html: MA.icon('check', 'sm') }));
    return b;
  }
  function calendar(p, items) {
    const today = qToday(), byDay = new Map();
    for (const it of items) (byDay.get(it.date) || byDay.set(it.date, []).get(it.date)).push(it);
    const cal = h('div.pl-cal.month');
    const head = h('div.pl-wds', { 'aria-hidden': 'true' });
    for (let i = 0; i < 7; i++) head.append(h('span', fmt(add('2023-01-01', i), { weekday: 'short' }))); // 1 Jan 2023 was a Sunday
    cal.append(head);
    const grid = h('div.pl-grid');
    const limit = 3;
    for (let ds = p.from; ds <= p.to; ds = add(ds, 1)) {
      const list = byDay.get(ds) || [], out = ds < p.ms || ds > p.me;
      const cell = h('div.pl-day', { role: 'group', 'aria-label': fmt(ds, { weekday: 'long', day: 'numeric', month: 'long' }) + (ds === today ? ' · ' + MA.t('today') : ''), class: [out && 'out', ds === today && 'today'].filter(Boolean).join(' ') || null,
        dataset: { date: ds, drop: ds }, 'aria-current': ds === today ? 'date' : null });
      cell.append(h('div.pl-dh', h('span.pl-dn-num', dayNum(ds))));
      const box = h('div.pl-items');
      list.slice(0, limit).forEach(it => box.append(chip(it)));
      if (list.length > limit) {
        const n = list.length - limit, more = h('button.pl-moreday', { type: 'button', dataset: { fk: 'more:' + ds }, 'aria-label': t('moreDay', { n: MA.num(n), date: fmt(ds, { day: 'numeric', month: 'long' }) }) }, t('moreN', { n: MA.num(n) }));
        more.addEventListener('click', e => { const pop = h('div.pl-daypop', h('p.label', fmt(ds, { weekday: 'long', day: 'numeric', month: 'long' })), list.map(it => chip(it, true))); ui.pop(e.currentTarget, pop, { width: 280, label: fmt(ds, { day: 'numeric', month: 'long' }) }); });
        box.append(more);
      }
      cell.append(box);
      // a click on the day's empty space adds an item on that day
      if (canEdit()) cell.addEventListener('click', e => { if (Date.now() - dragEndAt < 400 || e.target.closest('button,a,input')) return; openForm(null, { date: ds }); });
      grid.append(cell);
    }
    cal.append(grid);
    dragChips(cal);
    return cal;
  }
  function tray(items) {
    const id = MA.uid('pltray'), open = ST.tray;
    const btn = h('button.pl-trayhead', { type: 'button', 'aria-expanded': String(open), 'aria-controls': id, dataset: { fk: 'tray' },
      html: `${MA.icon('chevDown', 'sm chev')}<span>${esc(t('nodate'))}</span><span class="pl-fn">${esc(MA.num(items.length))}</span>`,
      onclick: () => { ST.tray = !ST.tray; draw(); } });
    const list = h('div.pl-trayitems', { id, hidden: !open }, items.map(it => chip(it, true)));
    const box = h('section.pl-tray', { dataset: { drop: '' }, class: open ? 'open' : null }, btn, list);
    dragChips(box);
    return box;
  }

  /* ---- drag a chip to another day (or to No date). The keyboard way is "Move to date" in the chip's menu. ---- */
  function dragChips(root) {
    root.addEventListener('pointerdown', e => {
      const c = e.target.closest('.pl-chip'); if (!c || !root.contains(c) || e.button !== 0 || !canEdit()) return;
      const d = { c, id: c.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, over: null };
      const hit = ev => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]');
      const move = ev => {
        if (ev.pointerId !== d.pid) return;
        if (!d.on) { if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 6) return; d.on = true; c.classList.add('dragging'); c.style.pointerEvents = 'none'; document.body.classList.add('pl-dragging'); }
        c.style.transform = `translate(${ev.clientX - d.x}px,${ev.clientY - d.y}px)`;
        const tgt = hit(ev); if (tgt !== d.over) { d.over?.classList.remove('drop'); d.over = tgt; tgt?.classList.add('drop'); }
      };
      const up = ev => {
        if (ev.pointerId !== d.pid) return;
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); off();
        if (!d.on) return;
        dragEndAt = Date.now(); d.over?.classList.remove('drop'); document.body.classList.remove('pl-dragging');
        c.classList.remove('dragging'); c.style.transform = ''; c.style.pointerEvents = '';
        const tgt = ev.type === 'pointerup' ? hit(ev) : null; if (!tgt) return;
        moveItem(P.get(d.id), tgt.dataset.drop || '');
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const off = MA.cleanup(() => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.body.classList.remove('pl-dragging'); });
    });
    // the click that ends a drag never opens a menu or the add form
    root.addEventListener('click', e => { if (Date.now() - dragEndAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function moveItem(it, date) {
    if (!it || it.date === date) return;
    const was = it.date, res = P.save({ id: it.id, title: it.title, date });
    if (!res) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
    MA.toast(esc(date ? t('moved', { date: shortDate(date) }) : t('unscheduled')), { undo: () => P.save({ id: it.id, title: it.title, date: was }) });
  }

  /* ---- list ---- */
  const SORTS = { title: it => MA.fold(it.title), kind: it => KINDS.indexOf(it.kind), date: it => it.date ? it.date + (it.time || '99') : '9999', status: it => STATUS[it.kind].indexOf(it.status) + (DONE.has(it.status) ? 100 : 0), tent: it => it.tentative ? 0 : 1, priority: it => PRI_RANK[it.priority] ?? 2, people: it => it.assignees.map(memberName).join(), client: it => it.client?.label ? MA.fold(it.client.label) : '\uffff' };
  function sortList(items) {
    const k = ST.sort.k, f = SORTS[k] || SORTS.date, d = ST.sort.d;
    return [...items].sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * d || byDate(a, b); });
  }
  function listView(items) {
    const th = (k, label) => { const on = ST.sort.k === k; return h('th', { 'aria-sort': on ? (ST.sort.d > 0 ? 'ascending' : 'descending') : null, scope: 'col' },
      h('button', { type: 'button', dataset: { fk: 'sort:' + k }, 'aria-label': t('sort', { name: label }), onclick: () => { ST.sort = { k, d: on ? -ST.sort.d : 1 }; draw(); },
        html: `<span>${esc(label)}</span>` + (on ? MA.icon(ST.sort.d > 0 ? 'chevUp' : 'chevDown', 'sm') : '') })); };
    const table = h('table.table.pl-table', h('thead', h('tr', th('title', t('col.title')), th('client', t('col.client')), th('kind', t('col.kind')), th('priority', t('col.priority')), th('date', t('col.date')), th('people', t('col.people')), th('status', t('col.status')), th('tent', t('col.tent')), h('th.shrink', h('span.sr-only', t('col.actions'))))));
    const tb = h('tbody');
    for (const it of items) {
      const over = isOverdue(it), people = it.assignees.map(id => MA.team.get(id)).filter(Boolean);
      tb.append(h('tr', { dataset: { id: it.id, kind: it.kind }, class: it.tentative ? 'tent' : null },
        h('td.pl-tt', { dataset: { label: t('col.title') } }, h('button.pl-rowtitle', { type: 'button', dataset: { fk: 'row:' + it.id }, onclick: () => openForm(it) }, MA.siteText(it.title, 'auto'))),
        h('td', { dataset: { label: t('col.client') } }, it.client?.label ? h('span', { dir: 'auto' }, it.client.label) : h('span.faint', '—')),
        h('td', { dataset: { label: t('col.kind') } }, h('span.pl-kind', { dataset: { kind: it.kind }, html: MA.icon(KIND_ICON[it.kind], 'sm') }, h('span', t('k.' + it.kind)))),
        h('td', { dataset: { label: t('col.priority') } }, h('span.pl-prib', { dataset: { pri: it.priority } }, h('span.pl-dot', { dataset: { pri: it.priority } }), h('span', t('p.' + it.priority)))),
        h('td.num', { dataset: { label: t('col.date') } }, it.date ? h('span', shortDate(it.date) + (it.time ? ' · ' + fmtTime(it.time) : '') + (it.kind === 'campaign' && it.end ? ' – ' + shortDate(it.end) : '')) : h('span.faint', t('nodate')),
          over ? h('span.pl-over', { html: MA.icon('warn', 'sm') }, h('span', t('overdue'))) : null),
        h('td', { dataset: { label: t('col.people') } }, people.length ? h('span.avatars', people.map(m => ui.avatar(m, 'sm'))) : h('span.faint', '—'), people.length ? h('span.sr-only', people.map(m => MA.team.display(m)).join(', ')) : null),
        h('td', { dataset: { label: t('col.status') } }, h('span', { class: 'badge ' + (DONE.has(it.status) ? 'good' : it.status === 'hold' ? 'warn' : over ? 'bad' : '') }, t('s.' + it.status))),
        h('td', { dataset: { label: t('col.tent') } }, it.tentative ? h('span.pl-tw', t('tentative')) : h('span.faint', t('confirmed'))),
        h('td.shrink', ui.iconBtn('more', { tip: t('itemMenu', { name: it.title }), size: 'sm', menu: true, onclick: e => itemMenu(e.currentTarget, it) }))));
      tb.lastChild.querySelector('.icon-btn').dataset.fk = 'rowmenu:' + it.id;
    }
    table.append(tb);
    return h('div.table-wrap.pl-listwrap', table);
  }

  /* ---- an item's menu: open, status, move, tentative, delete ---- */
  function itemMenu(anchor, it) {
    if (Date.now() - dragEndAt < 400) return;
    it = P.get(it.id) || it;
    const edit = canEdit(), items = [{ label: edit ? MA.t('edit') : t('open'), icon: edit ? 'edit' : 'eye', run: () => openForm(it) }];
    if (canPatch(it) && !DONE.has(it.status)) items.push({ label: t('markDone'), icon: 'check', run: () => setStatus(it, finalStatus(it)) });
    if (canPatch(it)) { items.push('-', { heading: t('fl.status') }); STATUS[it.kind].forEach(s => items.push({ label: t('s.' + s), checked: it.status === s, run: () => setStatus(it, s) })); }
    if (edit) { items.push('-', { heading: t('fl.priority') }); PRIORITIES.forEach(pr => items.push({ label: t('p.' + pr), checked: it.priority === pr, run: () => setPriority(it, pr) })); }
    if (edit) items.push('-', { label: t('moveTo'), icon: 'calendar', run: () => moveDialog(it) },
      { label: it.tentative ? t('markConfirmed') : t('markTentative'), icon: it.tentative ? 'check' : 'flag', run: () => { const was = it.tentative; P.save({ id: it.id, title: it.title, tentative: !was }); MA.toast(esc(t('saved')), { undo: () => P.save({ id: it.id, title: it.title, tentative: was }) }); } },
      { label: MA.t('delete'), icon: 'trash', danger: true, run: () => del(it) });
    ui.menu(anchor, items, { label: it.title });
  }
  function setStatus(it, s) {
    if (it.status === s) return;
    const was = it.status, res = P.save({ id: it.id, title: it.title, status: s });
    if (!res) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
    MA.toast(esc(t('statusSet', { status: t('s.' + s) })), { undo: () => P.save({ id: it.id, title: it.title, status: was }) });
  }
  function setPriority(it, pr) {
    if (it.priority === pr) return;
    const was = it.priority, res = P.save({ id: it.id, title: it.title, priority: pr });
    if (!res) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
    MA.toast(esc(t('prioritySet', { p: t('p.' + pr) })), { undo: () => P.save({ id: it.id, title: it.title, priority: was }) });
  }
  function del(it) {
    const gone = P.remove(it.id); if (!gone) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
    MA.toast(esc(t('deleted', { name: gone.title })), { undo: () => P.save(gone) });
  }
  function moveDialog(it) {
    const inp = h('input.input', { type: 'date', value: it.date || qToday() });
    ui.modal({ title: esc(t('moveTitle')), body: ui.field(t('fl.date'), inp), initial: () => inp,
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: t('move'), kind: 'primary', run: () => { if (inp.value && !DATE_RE.test(inp.value)) return false; moveItem(P.get(it.id), inp.value || ''); } }] });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.closest('.modal')?.querySelector('.modal-foot .btn.primary')?.click(); } });
  }

  /* ---- add / edit window, in the middle of the screen: the task, its details and links, who, priority, date and client. The rest is under "More options". ---- */
  let pcCache = null;
  MA.on('access', () => { pcCache = null; });
  /** Clients from the Clients page (PortalAPI), as [{ id, label }]; [] when there are none or it is slow. */
  async function portalClients() {
    const api = window.PortalAPI?.admin; if (!api?.listClients) return [];
    if (pcCache) return pcCache;
    try {
      const cs = await Promise.race([api.listClients(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1500))]);
      pcCache = (cs || []).map(c => ({ id: String(c.id || ''), label: str(c.company || c.name || '', 200) })).filter(c => c.id && c.label);
      setTimeout(() => { pcCache = null; }, 30000);
      return pcCache;
    } catch (e) { return []; }
  }
  function openForm(it, preset = {}) {
    it = it ? (P.get(it.id) || it) : null;
    const edit = canEdit(), patch = it ? canPatch(it) : edit, full = edit; // full: every field; patch: status + notes only
    const F = { kind: it?.kind || preset.kind || 'task' };
    const dis = !full;
    const errs = {};
    const errEl = k => (errs[k] = h('p.err', { hidden: true, id: MA.uid('ple'), role: 'alert' }));
    // kind: four big icon choices (a radio group)
    const kinds = h('div.pl-kinds', { role: 'radiogroup', 'aria-label': t('fl.kind') });
    const kindBtns = KINDS.map(k => h('button.pl-kindbtn', { type: 'button', role: 'radio', dataset: { kind: k }, disabled: dis, html: `<span class="pl-kbi">${MA.icon(KIND_ICON[k])}</span><span>${esc(t('k.' + k))}</span>`, onclick: () => setKind(k) }));
    kinds.append(...kindBtns);
    kinds.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault();
      const rtl = getComputedStyle(kinds).direction === 'rtl', fwd = e.key === 'ArrowDown' || (e.key === 'ArrowRight') !== rtl;
      const i = KINDS.indexOf(F.kind), k = KINDS[(i + (fwd ? 1 : -1) + 4) % 4]; setKind(k); kindBtns[KINDS.indexOf(k)].focus();
    });
    const title = h('input.input.pl-title', { value: it?.title || '', maxlength: 200, dir: 'auto', placeholder: t('fl.titlePh'), disabled: dis, autofocus: !dis, 'aria-describedby': null });
    const date = h('input.input', { type: 'date', value: it ? it.date : (preset.date || ''), disabled: dis });
    const calHint = h('p.hint.pl-calhint');
    const syncCal = () => { const v = date.value, cal = MA.prefs.get('calendar'); calHint.hidden = !(v && DATE_RE.test(v) && cal && cal !== 'gregory'); if (!calHint.hidden) calHint.textContent = t('fl.cal', { date: fmt(v, { day: 'numeric', month: 'long', year: 'numeric' }) }); };
    date.addEventListener('input', syncCal); date.addEventListener('change', syncCal);
    // more details
    const status = h('select.select', { disabled: !patch });
    const fillStatus = keep => { status.innerHTML = ''; STATUS[F.kind].forEach(s => status.append(h('option', { value: s, selected: s === keep }, t('s.' + s)))); if (!STATUS[F.kind].includes(keep)) status.value = STATUS[F.kind][0]; };
    const time = h('input.input', { type: 'time', value: it?.time || '', disabled: dis });
    const end = h('input.input', { type: 'date', value: it?.end || '', disabled: dis });
    const location = h('input.input', { value: it?.location || '', maxlength: 200, disabled: dis });
    const channel = ui.select([{ value: '', label: t('none') }, ...CHANNELS.map(c => ({ value: c, label: P.channelName(c) }))], it?.channel || '', () => {}); channel.disabled = dis;
    const people = h('div.pl-people', { role: 'group' });
    const chosen = new Set(it?.assignees || preset.assignees || []);
    const team = MA.team.all(), meFirst = [...team.filter(m => m.id === myId()), ...team.filter(m => m.id !== myId())];
    for (const m of meFirst) people.append(h('label.pl-person', h('input.check', { type: 'checkbox', value: m.id, checked: chosen.has(m.id), disabled: dis }), ui.avatar(m, 'sm'), h('span', MA.team.display(m))));
    const dept = ui.select([{ value: '', label: t('none') }, ...P.depts().map(d => ({ value: d.id, label: MA.L(d.name) }))], it?.dept || (it ? '' : P.depts()[0]?.id || ''), () => {}); dept.disabled = dis;
    // client: pick one from the saved list (and the Clients page), or "New client…" and type it: it is saved for next time
    const curClient = it?.client || preset.client || null;
    const clientSel = h('select.select', { disabled: dis, 'aria-label': t('fl.client') });
    const clientNew = h('input.input', { maxlength: 200, dir: 'auto', placeholder: t('fl.clientName'), 'aria-label': t('fl.clientName'), hidden: true });
    let clientOpts = [];
    const fillClients = (portal = []) => {
      const keep = clientSel.value, seen = new Map();
      const add = (value, label, client) => { const k = MA.fold(label); if (label && !seen.has(k)) seen.set(k, { value, label, client }); };
      portal.forEach(c => add('c:' + c.id, c.label, { label: c.label, clientId: c.id }));
      P.clients().forEach(n => add('n:' + n, n, { label: n }));
      if (curClient?.label) add('cur', curClient.label, curClient);
      clientOpts = [...seen.values()].sort((a, b) => a.label.localeCompare(b.label, MA.locale()));
      const match = curClient?.label ? seen.get(MA.fold(curClient.label)) : null;
      clientSel.innerHTML = '';
      clientSel.append(h('option', { value: '' }, t('fl.noClient')), ...(dis || !MA.hub.me?.allClients ? [] : [h('option', { value: '__new' }, '+ ' + t('fl.newClient'))]), ...clientOpts.map(o => h('option', { value: o.value }, o.label)));
      clientSel.value = keep && [...clientSel.options].some(o => o.value === keep) ? keep : (match ? match.value : '');
    };
    clientSel.addEventListener('change', () => { clientNew.hidden = clientSel.value !== '__new'; if (!clientNew.hidden) clientNew.focus(); });
    fillClients();
    if (full) portalClients().then(list => { if (list.length && clientSel.isConnected) fillClients(list); });
    const clientVal = () => {
      const v = clientSel.value; if (!v) return null;
      if (v === '__new') return normClient(clientNew.value);
      const o = clientOpts.find(x => x.value === v); if (!o) return null;
      return curClient && MA.fold(o.label) === MA.fold(curClient.label) ? curClient : { ...o.client };
    };
    const clientBox = h('div.pl-client', clientSel, clientNew);
    const tent = ui.switch(it ? it.tentative : false, () => {}, esc(t('tentative')), { disabled: dis });
    const notes = h('textarea.textarea.pl-details', { rows: 3, dir: 'auto', 'aria-label': t('fl.details'), disabled: !patch, maxlength: 10000, placeholder: patch ? t('fl.detailsPh') : '' }); notes.value = it?.notes || '';
    // priority: three buttons; who can't edit sees it but can't change it
    let pri = it?.priority || preset.priority || 'normal';
    const priSeg = ui.seg([...PRIORITIES].reverse().map(pr => ({ value: pr, label: t('p.' + pr) })), pri, v => { pri = v; }, { label: t('fl.priority'), disabled: dis });
    priSeg.classList.add('pl-pris');
    // checklist: steps with a tick box. Assignees may tick; only editors add, rename or remove steps.
    const checkBox = h('div.pl-checklist');
    const stepRow = (c = { id: MA.uid('c'), text: '', done: false }) => {
      const box = h('input.check', { type: 'checkbox', checked: !!c.done, disabled: !patch, 'aria-label': t('fl.step') });
      const txt = h('input.input.sm', { value: c.text, maxlength: 300, disabled: dis, dir: 'auto', 'aria-label': t('fl.step') });
      const row = h('div.pl-step', { dataset: { cid: c.id }, class: c.done ? 'done' : null }, box, txt, dis ? null : ui.iconBtn('close', { tip: t('fl.removeStep'), size: 'sm', onclick: () => { row.remove(); } }));
      box.addEventListener('change', () => row.classList.toggle('done', box.checked));
      txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!dis) { const r = stepRow(); row.after(r); r.querySelector('.input').focus(); } } });
      return row;
    };
    (it?.checklist || []).forEach(c => checkBox.append(stepRow(c)));
    const addStep = dis ? null : ui.btn(t('fl.addStep'), { icon: 'plus', size: 'sm', kind: 'ghost', onclick: () => { const r = stepRow(); checkBox.append(r); r.querySelector('.input').focus(); } });
    const readChecklist = () => [...checkBox.querySelectorAll('.pl-step')].map(r => ({ id: r.dataset.cid, text: r.querySelector('.input').value.trim(), done: r.querySelector('.check').checked })).filter(c => c.text);
    const linksBox = h('div.pl-links');
    const canLink = patch; // editors, and the people it is assigned to
    const linkRow = v => { const inp = h('input.input', { type: 'url', value: v || '', placeholder: 'https://', dir: 'ltr', 'aria-label': t('fl.link') });
      const open = ui.iconBtn('external', { tip: t('fl.openLink'), size: 'sm', onclick: () => { const u = inp.value.trim(); if (okUrl(u)) window.open(u, '_blank', 'noopener,noreferrer'); else inp.focus(); } });
      const row = h('div.pl-linkrow', inp, open, ui.iconBtn('close', { tip: t('fl.removeLink'), size: 'sm', onclick: () => { row.remove(); } })); return row; };
    (it?.links || []).forEach(u => linksBox.append(canLink ? linkRow(u) : h('a.pl-linkout.ltr', { href: u, target: '_blank', rel: 'noopener noreferrer' }, u)));
    const addLink = !canLink ? null : ui.btn(t('fl.addLink'), { icon: 'link', size: 'sm', kind: 'ghost', onclick: () => { const r = linkRow(''); linksBox.append(r); r.querySelector('input').focus(); } });

    const fld = (label, ctl, opts = {}) => { const f = ui.field(esc(label), ctl, opts); if (opts.kinds) f.dataset.kinds = opts.kinds.join(' '); return f; };
    const titleF = fld(t('fl.title'), title); titleF.append(errEl('title')); title.setAttribute('aria-describedby', errs.title.id);
    const dateF = fld(t('fl.date'), date); dateF.append(calHint);
    const endF = fld(t('fl.end'), end, { kinds: ['campaign'] }); endF.append(errEl('end'));
    const timeF = fld(t('fl.time'), h('div.input-group', time, h('span.addon', t('fl.doha'))));
    errEl('links');
    const statusF = fld(t('fl.status'), status);
    if (it?.statusAt) { const who = MA.team.name(it.statusBy); statusF.append(h('p.hint', who ? t('st.by', { name: who, when: MA.ago(it.statusAt) }) : t('st.when', { when: MA.ago(it.statusAt) }))); }
    const clientF = full || curClient ? fld(t('fl.client'), clientBox) : null;
    const peopleF = h('div.field', h('span.field-label', { id: MA.uid('plp') }, t('fl.people')), people); people.setAttribute('aria-labelledby', peopleF.firstChild.id);
    const moreId = MA.uid('plmore');
    if (edit && team.length < 2) people.append(ui.btn(t('fl.addPerson'), { icon: 'plus', size: 'sm', kind: 'ghost', onclick: () => { L.close(); MA.go('#/team?add=1'); } }));
    const priF = h('div.field', h('span.field-label', { id: MA.uid('plpr') }, t('fl.priority')), priSeg); priSeg.setAttribute('aria-labelledby', priF.firstChild.id);
    const checkF = (it?.checklist?.length || !dis) ? h('div.field', h('span.field-label', t('fl.check')), checkBox, addStep) : null;
    const kindF = h('div.field', h('span.field-label', t('fl.kind')), kinds), showLinks = it?.links?.length || canLink;
    /** A line of the window: an icon and a word, then the control. */
    const line = (icon, f, cls = '') => { if (!f) return null; f.classList.add('pl-line'); if (cls) f.classList.add(cls); f.firstElementChild.prepend(h('span.pl-li', { html: MA.icon(icon, 'sm') })); return f; };
    const noteBox = h('div.pl-notebox', notes, showLinks ? h('div.pl-notelinks', linksBox, addLink, errs.links) : null);
    const hasCheck = !!it?.checklist?.length;
    const moreSec = h('div.pl-moresec', { id: moreId, hidden: true }, kindF, hasCheck ? null : checkF, timeF, endF, it ? null : statusF,
      fld(t('fl.location'), location, { kinds: ['shoot'] }), fld(t('fl.channel'), channel, { kinds: ['post'] }), fld(t('fl.dept'), dept), h('div.field.pl-tentf', tent, h('p.hint', t('fl.tentHint'))));
    const moreBtn = h('button.pl-morebtn', { type: 'button', 'aria-expanded': 'false', 'aria-controls': moreId, html: `${MA.icon('chevDown', 'sm chev')}<span>${esc(t('fl.more'))}</span>`,
      onclick: () => { const o = moreSec.hidden; moreSec.hidden = !o; moreBtn.setAttribute('aria-expanded', String(o)); } });
    function setKind(k) {
      F.kind = k; kindBtns.forEach(b => { const on = b.dataset.kind === k; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      fillStatus(status.value || it?.status);
      moreSec.querySelectorAll('[data-kinds]').forEach(el => { el.hidden = !el.dataset.kinds.split(' ').includes(k); });
    }
    fillStatus(it?.status || preset.status || ''); setKind(F.kind); syncCal();

    let busy = false;
    const opened = it ? MA.clone(it) : null;
    /** Only what was changed in this panel is saved, so a change that somebody else made meanwhile stays. */
    const changed = data => ({ id: it.id, ...Object.fromEntries(Object.entries(data).filter(([k, v]) => !MA.eq(v, opened[k]))) });
    /** Closes only when the server has it, so nothing typed is lost when the connection drops. */
    const finish = async (L, res, msg) => {
      busy = true; const ok = await MA.hub.settled(); busy = false;
      if (!ok) return;
      L.close(); MA.toast(esc(msg));
      if (res.date && S && ST.view !== 'list') { const p = period(); if (res.date < p.from || res.date > p.to) { ST.anchor = res.date; draw(); } }
    };
    const submit = L => {
      if (busy) return;
      if (it && !P.get(it.id)) { MA.toast(esc(t('gone')), { tone: 'bad' }); return; }
      Object.values(errs).forEach(e => { e.hidden = true; e.textContent = ''; }); title.removeAttribute('aria-invalid');
      const fail = (k, msg, focusEl) => { errs[k].textContent = msg; errs[k].hidden = false; if (k === 'title') title.setAttribute('aria-invalid', 'true'); if (moreSec.contains(errs[k]) && moreSec.hidden) moreBtn.click(); focusEl?.focus(); return false; };
      const readLinks = () => { const ins = [...linksBox.querySelectorAll('input')], urls = ins.map(i => i.value.trim()).filter(Boolean), bad = urls.find(u => !okUrl(u));
        if (bad) { fail('links', t('err.link'), ins.find(i => i.value.trim() === bad)); return null; } return urls; };
      if (!full) {
        if (!it || !patch) return L.close();
        const links = readLinks(); if (!links) return false;
        const res = P.save(changed({ status: status.value, notes: notes.value.trim(), checklist: readChecklist(), links }));
        if (!res) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
        finish(L, res, t('saved')); return;
      }
      const ttl = title.value.trim(); if (!ttl) return fail('title', t('err.title'), title);
      if (F.kind === 'campaign' && end.value && date.value && end.value < date.value) return fail('end', t('err.end'), end);
      const urls = readLinks(); if (!urls) return false;
      const data = { title: ttl, kind: F.kind, date: date.value, status: status.value, time: time.value, end: F.kind === 'campaign' ? end.value : (it?.end || ''),
        location: location.value, channel: channel.value, assignees: [...people.querySelectorAll('input:checked')].map(i => i.value).concat((it?.assignees || []).filter(a => !MA.team.get(a))),
        dept: dept.value, client: clientVal(), tentative: tent.input.checked, notes: notes.value.trim(), links: urls, priority: pri, checklist: readChecklist() };
      const res = P.save(it ? changed(data) : data);
      if (!res) { MA.toast(esc(t('err.denied')), { tone: 'bad' }); return; }
      finish(L, res, t(it ? 'saved' : 'added'));
    };
    title.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(L); } });
    const acts = [];
    if (it && edit) acts.push({ label: MA.t('delete'), icon: 'trash', kind: 'ghost danger', run: () => { L.close(); del(it); } });
    if (full || patch) acts.push({ label: MA.t('cancel'), kind: 'ghost' }, { label: it ? MA.t('save') : t('addTask'), kind: 'primary', run: () => { submit(L); return false; } });
    else acts.push({ label: MA.t('close') });
    const L = ui.modal({ title: esc(it ? (full ? t('edit') : t('view')) : t('new')), size: 'pl-drawer', actions: acts, dismissable: !(full || patch), // a click beside the window never loses what was typed
      initial: () => full && !it ? title : null,
      body: body => {
        body.classList.add('pl-form');
        if (!full) body.append(h('p.pl-note', { html: MA.icon(patch ? 'info' : 'eye', 'sm') }, h('span', patch ? t('limited') : t('viewOnly'))));
        if (it && isOverdue(it)) body.append(h('p.pl-over.pl-overline', { html: MA.icon('warn', 'sm') }, h('span', t('overdue'))));
        body.append(...[titleF, noteBox, line('users', peopleF), it ? line('pl-working', statusF) : null, line('flag', priF), line('calendar', dateF), line('user', clientF), hasCheck ? checkF : null, moreBtn, moreSec, it ? talk(it) : null].filter(Boolean));
      } });
    return L;
  }

  /* ---- comments and history of an item, at the end of its panel ---- */
  /** One line of the history, or of "What the team did" on Home. */
  const logLine = l => {
    const name = '\u2068' + (MA.team.name(l.userId) || '…') + '\u2069';
    if (l.kind === 'date') return l.value ? t('log.date', { name, value: shortDate(l.value) }) : t('log.nodate', { name });
    return t('log.' + l.kind, { name, value: l.kind === 'status' ? t('s.' + l.value) : l.kind === 'priority' ? t('p.' + priOf(l.value)) : '' });
  };
  P.logLine = logLine;
  function talk(it) {
    const list = h('div.pl-cms', { role: 'log', 'aria-label': t('cm.title') }, h('div.skel', { style: 'height:44px' })), hist = h('ul.pl-log');
    const box = h('textarea.textarea', { rows: 2, maxlength: 2000, dir: 'auto', placeholder: t('cm.ph'), 'aria-label': t('cm.ph') });
    const count = h('span.pl-fn');
    const fail = e => MA.toast(esc(e.message), { tone: 'bad' });
    const load = async () => {
      let d; try { d = await MA.hub.call('GET', `/items/${it.id}/thread`); } catch (e) { list.innerHTML = ''; list.append(h('p.hint', t('cm.failed') + ' ' + e.message)); return; }
      list.innerHTML = ''; count.textContent = d.comments.length ? MA.num(d.comments.length) : '';
      if (!d.comments.length) list.append(h('p.hint', t('cm.none')));
      for (const c of d.comments) {
        const who = MA.team.get(c.userId);
        list.append(h('article.pl-cm', ui.avatar(who, 'sm'), h('div.grow', h('p.pl-cmh', h('b', MA.team.display(who)), h('span.tiny.faint', MA.ago(c.createdAt))), h('p.pl-cmt', { dir: 'auto' }, c.body)),
          c.userId === myId() || canEdit() ? ui.iconBtn('trash', { tip: t('cm.delete'), size: 'sm', onclick: async () => { try { await MA.hub.call('DELETE', '/comments/' + c.id); MA.toast(esc(t('cm.deleted'))); await load(); MA.hub.refresh().catch(() => {}); } catch (e) { fail(e); } } }) : null));
      }
      hist.innerHTML = ''; d.log.forEach(l => hist.append(h('li', h('span', { dir: 'auto' }, logLine(l)), h('span.tiny.faint', MA.ago(l.createdAt)))));
    };
    const send = ui.btn(t('cm.send'), { size: 'sm', kind: 'primary', onclick: async () => {
      const body = box.value.trim(); if (!body) { box.focus(); return; }
      send.disabled = true;
      try { await MA.hub.call('POST', `/items/${it.id}/comments`, { body }); box.value = ''; await load(); MA.hub.refresh().catch(() => {}); } catch (e) { fail(e); } finally { send.disabled = false; }
    } });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); send.click(); } });
    load();
    return h('section.pl-talk', h('h3.h4', t('cm.title'), ' ', count), list, h('div.pl-cmbox', box, send), h('details.pl-hist', h('summary', t('log.title')), hist));
  }

  /* ---- departments (a small settings menu on the page) ---- */
  function deptsModal() {
    if (!canEdit()) return;
    const orig = P.depts(), rows = orig.map(d => ({ id: d.id, name: MA.L(d.name), orig: d.name }));
    const list = h('div.pl-depts'), err = h('p.err', { hidden: true, role: 'alert' });
    const drawRows = () => {
      list.innerHTML = '';
      rows.forEach((r, i) => {
        const inp = h('input.input', { value: r.name, maxlength: 80, 'aria-label': t('deptName'), oninput: e => { r.name = e.target.value; } });
        list.append(h('div.pl-deptrow', inp, ui.iconBtn('trash', { tip: t('deptRemove', { name: r.name || '…' }), size: 'sm', onclick: () => { rows.splice(i, 1); drawRows(); list.querySelector('input')?.focus(); } })));
      });
    };
    drawRows();
    const addBtn = ui.btn(t('deptAdd'), { icon: 'plus', size: 'sm', kind: 'ghost', onclick: () => { rows.push({ id: '', name: '' }); drawRows(); [...list.querySelectorAll('input')].pop()?.focus(); } });
    ui.modal({ title: esc(t('depts')), body: h('div.pl-deptbox', h('p.hint', t('deptHint')), list, addBtn, err),
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: MA.t('save'), kind: 'primary', run: () => {
        const clean = rows.map(r => ({ id: r.id, name: r.orig && r.name.trim() === MA.L(r.orig) ? r.orig : r.name.trim() })).filter(r => MA.isObj(r.name) || r.name);
        P.saveDepts(clean); MA.toast(esc(t('deptSaved')));
      } }] });
  }

  /* ---- CSV of what is on screen ---- */
  function exportCsv(items = S ? viewItems() : P.list({})) {
    MA.download(`miras-plan-${qToday()}.csv`, P.csv(items), 'text/csv');
    MA.toast(esc(t('exported', { n: items.length, count: items.length })), { icon: 'download' });
    return items.length;
  }

  /* ================= register ================= */
  /** Opens the panel of an item (id), from any page. */
  MA.openItem = id => { const it = P.get(id); if (it) openForm(it); else MA.toast(esc(t('gone')), { tone: 'bad' }); };
  /** The panel for an item, or for a new one (it = null; preset: { kind, date, status, assignees, client }). */
  MA.planForm = openForm;
  /** The "New task" button of a page. preset(): what the page already knows (person, client). */
  MA.newTaskBtn = preset => canEdit() ? ui.btn(t('new'), { icon: 'plus', kind: 'primary', onclick: () => openForm(null, preset?.() || {}) }) : null;
  Object.assign(P, { shortDate, fmtTime, KIND_ICON, itemMenu, setStatus, finalStatus, DONE_SET: DONE });
  MA.module({
    id: 'schedule', group: 'work', order: 20, icon: 'calendar', perm: 'schedule', shortcut: 'g s',
    title: { en: 'Schedule', ar: 'الجدول', fa: 'برنامه' },
    keywords: 'schedule plan calendar content posts shoots campaigns month الجدول الخطة تقويم محتوى تصوير حملات برنامه تقویم تصویربرداری کمپین',
    render,
    update(ctx) { if (!S?.root.isConnected) return false; handleQuery(ctx); return true; },
    search(q) {
      const fq = MA.fold(q).trim(); if (!fq) return [];
      return visible().filter(it => [it.title, it.notes, it.location, it.client?.label, ...it.checklist.map(c => c.text)].some(s => MA.fold(s || '').includes(fq))).slice(0, 8)
        .map(it => ({ title: it.title, sub: [t('k.' + it.kind), it.date ? shortDate(it.date) : t('nodate'), t('s.' + it.status)].join(' · '), icon: KIND_ICON[it.kind], key: 'plan:' + it.id, run: () => openForm(it) }));
    },
  });
  MA.commands.add({ id: 'new', title: { en: 'Add an item', ar: 'أضف عنصراً', fa: 'افزودن مورد' }, icon: 'plus', shortcut: 'c', keywords: 'new add task post shoot campaign جديد أضف مهمة کار جدید افزودن', when: canEdit, run: () => openForm(null) });
})();
