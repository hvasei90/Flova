import { Category, Language, TaskItem, TimeSession, UserPreferences, UserRole } from '../types/flowtask';
import { addDaysIso, getTodayIso } from '../utils/jalali';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_work', nameEn: 'Core Work', nameFa: 'کار اصلی', color: '#0F766E' },
  { id: 'cat_study', nameEn: 'Study & Learning', nameFa: 'مطالعه و یادگیری', color: '#2563EB' },
  { id: 'cat_health', nameEn: 'Health & Routine', nameFa: 'سلامت و روتین', color: '#16A34A' },
  { id: 'cat_admin', nameEn: 'Admin & Errands', nameFa: 'اداری و هماهنگی', color: '#D97706' },
  { id: 'cat_personal', nameEn: 'Personal', nameFa: 'شخصی', color: '#64748B' },
];

export function createDefaultPreferences(partial?: Partial<UserPreferences>): UserPreferences {
  return {
    id: 'user_prefs',
    language: 'en',
    theme: 'light',
    role: 'personal',
    displayName: '',
    onboardingCompleted: false,
    dailyGoalMinutes: 180,
    pomodoroFocusMinutes: 25,
    pomodoroBreakMinutes: 5,
    notificationsEnabled: false,
    sampleDataSeeded: false,
    updatedAt: new Date().toISOString(),
    ...partial,
  };
}

interface RoleSeedItem {
  titleEn: string;
  titleFa: string;
  descEn: string;
  descFa: string;
  categoryId: string;
  priority: TaskItem['priority'];
  est: number;
  dayOffset: number;
  time?: string;
}

const ROLE_SEEDS: Record<UserRole, RoleSeedItem[]> = {
  school_student: [
    {
      titleEn: 'Complete Algebra practice set (Ch. 4)',
      titleFa: 'حل تمرین‌های جبر فصل ۴',
      descEn: 'Focus on quadratic equations 1–12',
      descFa: 'تمرکز روی معادلات درجه دوم سوالات ۱ تا ۱۲',
      categoryId: 'cat_study',
      priority: 'high',
      est: 45,
      dayOffset: 0,
      time: '16:00',
    },
    {
      titleEn: 'Read Biology chapter summary & flashcards',
      titleFa: 'مرور خلاصه فصل زیست‌شناسی و فلش‌کارت‌ها',
      descEn: 'Prepare for tomorrow’s quiz',
      descFa: 'آمادگی برای آزمون فردا',
      categoryId: 'cat_study',
      priority: 'urgent',
      est: 30,
      dayOffset: 0,
      time: '17:30',
    },
    {
      titleEn: 'Organize backpack & tomorrow’s notebooks',
      titleFa: 'مرتب کردن کیف و دفترهای فردا',
      descEn: 'Check lab sheet and geometry ruler',
      descFa: 'بررسی برگه آزمایشگاه و وسایل هندسه',
      categoryId: 'cat_personal',
      priority: 'low',
      est: 15,
      dayOffset: 1,
    },
  ],
  university_student: [
    {
      titleEn: 'Draft literature review section for term paper',
      titleFa: 'نگارش بخش پیشینه پژوهش مقاله پایان ترم',
      descEn: 'Synthesize 4 peer-reviewed papers with citations',
      descFa: 'جمع‌بندی ۴ مقاله علمی همراه با ارجاعات',
      categoryId: 'cat_study',
      priority: 'urgent',
      est: 90,
      dayOffset: 0,
      time: '10:00',
    },
    {
      titleEn: 'Review lecture slides for Algorithms lab',
      titleFa: 'مرور اسلایدهای درس آزمایشگاه الگوریتم',
      descEn: 'Dynamic programming examples',
      descFa: 'مثال‌های برنامه‌نویسی پویا',
      categoryId: 'cat_study',
      priority: 'high',
      est: 45,
      dayOffset: 0,
      time: '15:00',
    },
    {
      titleEn: 'Submit weekly assignment on university portal',
      titleFa: 'ارسال تکلیف هفتگی در سامانه دانشگاه',
      descEn: 'Double-check PDF formatting before upload',
      descFa: 'بررسی فرمت PDF پیش از بارگذاری',
      categoryId: 'cat_admin',
      priority: 'medium',
      est: 20,
      dayOffset: 1,
    },
  ],
  teacher: [
    {
      titleEn: 'Prepare Thursday lesson plan & interactive slides',
      titleFa: 'آماده‌سازی طرح درس و اسلایدهای جلسه پنج‌شنبه',
      descEn: 'Include 10-minute group discussion prompt',
      descFa: 'افزودن ۱۰ دقیقه فعالیت گروهی کلاسی',
      categoryId: 'cat_work',
      priority: 'high',
      est: 60,
      dayOffset: 0,
      time: '09:30',
    },
    {
      titleEn: 'Grade midterm quizzes (Section B)',
      titleFa: 'تصحیح برگه‌های آزمون میان‌ترم گروه ب',
      descEn: 'Record scores and note common mistakes',
      descFa: 'ثبت نمرات و یادداشت اشکالات رایج',
      categoryId: 'cat_work',
      priority: 'urgent',
      est: 75,
      dayOffset: 0,
      time: '14:00',
    },
    {
      titleEn: 'Reply to parent & student office-hour emails',
      titleFa: 'پاسخ به ایمیل‌ها و پیام‌های اولیا و دانش‌آموزان',
      descEn: 'Confirm Friday tutoring slots',
      descFa: 'تأیید زمان‌های رفع اشکال',
      categoryId: 'cat_admin',
      priority: 'medium',
      est: 25,
      dayOffset: 1,
    },
  ],
  employee: [
    {
      titleEn: 'Finalize Q4 sprint status brief',
      titleFa: 'نهایی‌سازی گزارش وضعیت اسپرینت فصل چهارم',
      descEn: 'Highlight blockers and completed milestones',
      descFa: 'برجسته‌سازی موانع و دستاوردهای تکمیل‌شده',
      categoryId: 'cat_work',
      priority: 'urgent',
      est: 50,
      dayOffset: 0,
      time: '09:30',
    },
    {
      titleEn: 'Clear inbox & confirm afternoon sync agenda',
      titleFa: 'پاسخ‌گویی به ایمیل‌ها و تنظیم دستور جلسه عصر',
      descEn: 'Share pre-read notes with team',
      descFa: 'ارسال نکات پیش‌نیاز جلسه برای تیم',
      categoryId: 'cat_admin',
      priority: 'medium',
      est: 25,
      dayOffset: 0,
      time: '11:30',
    },
    {
      titleEn: '30-minute evening walk away from screens',
      titleFa: '۳۰ دقیقه پیاده‌روی عصرانه دور از صفحه‌نمایش',
      descEn: 'Recharge after work hours',
      descFa: 'تجدید انرژی بعد از ساعت کاری',
      categoryId: 'cat_health',
      priority: 'low',
      est: 30,
      dayOffset: 0,
    },
  ],
  manager: [
    {
      titleEn: 'Prepare 1:1 coaching notes for direct reports',
      titleFa: 'آماده‌سازی نکات جلسات یک‌به‌یک با اعضای تیم',
      descEn: 'Review career goals and workload balance',
      descFa: 'بررسی اهداف رشد و تعادل حجم کار',
      categoryId: 'cat_work',
      priority: 'high',
      est: 45,
      dayOffset: 0,
      time: '10:00',
    },
    {
      titleEn: 'Approve quarterly resource allocation plan',
      titleFa: 'بررسی و تأیید برنامه تخصیص منابع فصلی',
      descEn: 'Verify engineering and design bandwidth',
      descFa: 'تطبیق ظرفیت تیم‌های فنی و طراحی',
      categoryId: 'cat_work',
      priority: 'urgent',
      est: 60,
      dayOffset: 0,
      time: '13:30',
    },
    {
      titleEn: 'Review weekly KPI dashboard before leadership sync',
      titleFa: 'مرور شاخص‌های هفتگی پیش از جلسه مدیریت',
      descEn: 'Note key trends and action owners',
      descFa: 'یادداشت روندها و مسئولان پیگیری',
      categoryId: 'cat_admin',
      priority: 'medium',
      est: 30,
      dayOffset: 1,
    },
  ],
  healthcare: [
    {
      titleEn: 'Review morning patient charts & lab updates',
      titleFa: 'بررسی پرونده بیماران صبح و نتایج آزمایش‌ها',
      descEn: 'Flag follow-up diagnostic items before rounds',
      descFa: 'علامت‌گذاری موارد نیازمند پیگیری پیش از ویزیت',
      categoryId: 'cat_work',
      priority: 'urgent',
      est: 40,
      dayOffset: 0,
      time: '08:30',
    },
    {
      titleEn: 'Complete clinical discharge summaries',
      titleFa: 'تکمیل خلاصه پرونده‌های ترخیص بیماران',
      descEn: 'Update medication reconciliation notes',
      descFa: 'به‌روزرسانی دستور دارویی بیماران',
      categoryId: 'cat_admin',
      priority: 'high',
      est: 50,
      dayOffset: 0,
      time: '13:00',
    },
    {
      titleEn: 'Read latest CME journal guideline update',
      titleFa: 'مطالعه آخرین دستورالعمل بازآموزی پزشکی',
      descEn: '20 minutes focused clinical reading',
      descFa: '۲۰ دقیقه مطالعه متمرکز علمی',
      categoryId: 'cat_study',
      priority: 'medium',
      est: 25,
      dayOffset: 1,
    },
  ],
  freelancer: [
    {
      titleEn: 'Deliver client UI design revision v2',
      titleFa: 'تحویل نسخه دوم بازنگری طراحی رابط کاربری کارفرما',
      descEn: 'Export responsive views and write Loom walkthrough',
      descFa: 'خروجی صفحات ریسپانسیو و ارسال توضیحات',
      categoryId: 'cat_work',
      priority: 'urgent',
      est: 90,
      dayOffset: 0,
      time: '10:00',
    },
    {
      titleEn: 'Send monthly invoices & log billable hours',
      titleFa: 'ارسال فاکتورهای ماهانه و ثبت ساعات کاری',
      descEn: 'Reconcile tracked sessions with retainer cap',
      descFa: 'تطبیق زمان‌های ثبت‌شده با قرارداد',
      categoryId: 'cat_admin',
      priority: 'high',
      est: 30,
      dayOffset: 0,
      time: '16:00',
    },
    {
      titleEn: 'Update portfolio case study metrics',
      titleFa: 'به‌روزرسانی نتایج پروژه در نمونه‌کارها',
      descEn: 'Add before/after conversion summary',
      descFa: 'افزودن خلاصه نتایج و دستاوردها',
      categoryId: 'cat_personal',
      priority: 'low',
      est: 45,
      dayOffset: 2,
    },
  ],
  business_owner: [
    {
      titleEn: 'Review weekly cashflow & supplier invoices',
      titleFa: 'بررسی جریان نقدینگی هفتگی و فاکتور تأمین‌کنندگان',
      descEn: 'Confirm Friday vendor payouts',
      descFa: 'تأیید پرداخت‌های پایان هفته',
      categoryId: 'cat_admin',
      priority: 'urgent',
      est: 45,
      dayOffset: 0,
      time: '09:30',
    },
    {
      titleEn: 'Follow up on 3 key customer proposals',
      titleFa: 'پیگیری ۳ پیشنهاد فروش کلیدی مشتریان',
      descEn: 'Personalize follow-up notes and pricing options',
      descFa: 'ارسال پیام پیگیری اختصاصی و گزینه‌های قیمت',
      categoryId: 'cat_work',
      priority: 'high',
      est: 50,
      dayOffset: 0,
      time: '11:30',
    },
    {
      titleEn: 'Plan next month’s promotional campaign brief',
      titleFa: 'تدوین برنامه کمپین بازاریابی ماه آینده',
      descEn: 'Set channel budget and target KPIs',
      descFa: 'تعیین بودجه کانال‌ها و اهداف فروش',
      categoryId: 'cat_work',
      priority: 'medium',
      est: 60,
      dayOffset: 1,
    },
  ],
  personal: [
    {
      titleEn: 'Plan weekly meals & grocery checklist',
      titleFa: 'برنامه‌ریزی وعده‌های هفته و لیست خرید',
      descEn: 'Check pantry staples before shopping',
      descFa: 'بررسی اقلام موجود در خانه پیش از خرید',
      categoryId: 'cat_personal',
      priority: 'medium',
      est: 25,
      dayOffset: 0,
      time: '10:30',
    },
    {
      titleEn: 'Pay monthly utility bills & review budget',
      titleFa: 'پرداخت قبوض ماهانه و مرور بودجه شخصی',
      descEn: 'Verify automatic renewals',
      descFa: 'بررسی اشتراک‌ها و هزینه‌های ثابت',
      categoryId: 'cat_admin',
      priority: 'high',
      est: 20,
      dayOffset: 0,
      time: '15:00',
    },
    {
      titleEn: '40-minute workout & stretching session',
      titleFa: '۴۰ دقیقه ورزش و حرکات کششی',
      descEn: 'Cardio + mobility routine',
      descFa: 'تمرین هوازی و انعطاف‌پذیری',
      categoryId: 'cat_health',
      priority: 'medium',
      est: 40,
      dayOffset: 0,
    },
  ],
};

export function buildSampleData(
  role: UserRole,
  lang: Language
): { tasks: TaskItem[]; sessions: TimeSession[] } {
  const today = getTodayIso();
  const nowIso = new Date().toISOString();
  const items = ROLE_SEEDS[role] ?? ROLE_SEEDS.personal;

  const tasks: TaskItem[] = items.map((item, idx) => ({
    id: `sample_task_${role}_${idx}_${Date.now()}`,
    title: lang === 'fa' ? item.titleFa : item.titleEn,
    description: lang === 'fa' ? item.descFa : item.descEn,
    categoryId: item.categoryId,
    priority: item.priority,
    status: 'todo',
    dueDate: addDaysIso(today, item.dayOffset),
    scheduledStart: item.time,
    estimatedMinutes: item.est,
    actualMinutes: 0,
    subtasks: [],
    recurrence: 'none',
    isSample: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // Add one completed sample task from yesterday so Analytics has immediate comparison data
  const completedSampleId = `sample_task_done_${Date.now()}`;
  const yesterdayIso = addDaysIso(today, -1);
  const completedTask: TaskItem = {
    id: completedSampleId,
    title: lang === 'fa' ? 'مرور برنامه‌ریزی هفتگی و اولویت‌ها' : 'Weekly planning & priority review',
    description: lang === 'fa' ? 'تنظیم اهداف کلیدی هفته' : 'Aligned top priorities for the week',
    categoryId: 'cat_work',
    priority: 'medium',
    status: 'completed',
    dueDate: yesterdayIso,
    estimatedMinutes: 30,
    actualMinutes: 28,
    subtasks: [],
    recurrence: 'weekly',
    isSample: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 82800000).toISOString(),
    completedAt: new Date(Date.now() - 82800000).toISOString(),
  };

  tasks.push(completedTask);

  const sessionStart = new Date(Date.now() - 84480000);
  const sessionEnd = new Date(Date.now() - 82800000);

  const sessions: TimeSession[] = [
    {
      id: `sample_session_${Date.now()}`,
      taskId: completedSampleId,
      taskTitle: completedTask.title,
      categoryId: 'cat_work',
      startedAt: sessionStart.toISOString(),
      endedAt: sessionEnd.toISOString(),
      durationSeconds: 28 * 60,
      mode: 'pomodoro',
      isSample: true,
    },
  ];

  return { tasks, sessions };
}
