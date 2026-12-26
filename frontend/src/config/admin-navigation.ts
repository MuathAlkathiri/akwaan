import {
  Inbox,
  LayoutDashboard,
  ScanSearch,
  Ticket,
  Users,
  Network,
  Gift,
  Heart,
  MessageSquareIcon,
  Mic,
  Music,
  SpellCheck,
  Receipt,
  History,
  Activity,
  BarChart3,
} from "lucide-react";
import { LucideIcon } from "lucide-react";

export interface AdminNavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
  dashboardDescription?: string;
  dashboardTitle?: string;
  showOnDashboard?: boolean;
}

/** Every engine question waiting for the owner; the menu shows how many. */
export const REVIEW_INBOX_HREF = "/admin/content-engine/inbox";

/**
 * The admin sidebar, in the order the approved design lists it. Every label is
 * Arabic: the admin shows no English names, and no raw values.
 */
export const adminNavigation: AdminNavigationItem[] = [
  { label: "لوحة التحكم", href: "/admin", icon: LayoutDashboard },
  {
    label: "العوالم",
    href: "/admin/worlds",
    icon: Network,
    showOnDashboard: true,
    dashboardTitle: "العوالم",
    dashboardDescription:
      "إدارة العوالم والنطاقات والمكانيكا وعناصر المحتوى.",
  },
  {
    // The page holds generation, the batch log and candidate review, so it is
    // named for the engine rather than for review alone.
    label: "محرّك المحتوى",
    href: "/admin/content-engine",
    icon: ScanSearch,
    showOnDashboard: true,
    dashboardTitle: "محرّك المحتوى",
    dashboardDescription: "مراجعة المرشحات واعتمادها كمسودات فقط.",
  },
  { label: "صندوق المراجعة", href: REVIEW_INBOX_HREF, icon: Inbox },
  {
    label: "ذوقي",
    href: "/admin/taste",
    icon: Heart,
    showOnDashboard: true,
    dashboardTitle: "ذوقي",
    dashboardDescription: "ملاحظاتك لكل عالم، ووش قبلت ورفضت وعجبك.",
  },
  {
    label: "مكتبة الأغاني",
    href: "/admin/song-library",
    icon: Music,
    showOnDashboard: true,
    dashboardTitle: "مكتبة الأغاني",
    dashboardDescription: "اسمع الأغاني المقترحة واختر الحلوة منها.",
  },
  {
    label: "ملاحظات اللاعبين",
    href: "/admin/player-feedback",
    icon: MessageSquareIcon,
    showOnDashboard: true,
    dashboardTitle: "ملاحظات اللاعبين",
    dashboardDescription: "الأسئلة اللي بلّغ عنها اللاعبين إن فيها غلط، واللي عجبتهم.",
  },
  {
    label: "أصوات اللاعبين",
    href: "/admin/voice-clips",
    icon: Mic,
    showOnDashboard: true,
    dashboardTitle: "أصوات اللاعبين",
    dashboardDescription:
      "تقليدات وافق أصحابها على حفظها ونشرها: اسمعها، نزّلها، أو احذفها.",
  },
  {
    label: "الإجابات البديلة",
    href: "/admin/answer-aliases",
    icon: SpellCheck,
    showOnDashboard: true,
    dashboardTitle: "الإجابات البديلة",
    dashboardDescription: "طرق كتابة ثانية لنفس الإجابة تنحسب صح.",
  },
  {
    label: "المستخدمين",
    href: "/admin/subscriptions",
    icon: Users,
    showOnDashboard: true,
    dashboardTitle: "المستخدمين",
    dashboardDescription: "إدارة اشتراكات وصلاحيات المستخدمين.",
  },
  {
    label: "المبيعات",
    href: "/admin/sales",
    icon: Receipt,
    showOnDashboard: true,
    dashboardTitle: "المبيعات",
    dashboardDescription: "كل طلب شراء: مين اشترى، أي باقة، بكم، وهل اكتمل الدفع.",
  },
  {
    label: "المباريات والحملة",
    href: "/admin/matches",
    icon: Gift,
    showOnDashboard: true,
    dashboardTitle: "المباريات والحملة",
    dashboardDescription:
      "كل مباراة انلعبت ومين صاحبها، وأضف مباريات لحساب وأكواد هدايا.",
  },
  {
    label: "أكواد الخصم",
    href: "/admin/discount-codes",
    icon: Ticket,
    showOnDashboard: true,
    dashboardTitle: "أكواد الخصم",
    dashboardDescription: "سوِّ أكواد خصم وأوقفها، وشوف كم استُخدم كل واحد.",
  },
  {
    label: "أرقام التجربة",
    href: "/admin/trial-stats",
    icon: BarChart3,
    showOnDashboard: true,
    dashboardTitle: "أرقام التجربة",
    dashboardDescription:
      "كم مرة انفتحت التجربة المجانية، ووين يوقفون، وكم مرة انهزم مقمق.",
  },
  {
    label: "سجل العمليات",
    href: "/admin/audit-log",
    icon: History,
    showOnDashboard: true,
    dashboardTitle: "سجل العمليات",
    dashboardDescription: "كل تعديل سوّاه أدمن: مين، وش سوّى، ومتى، ونجح ولا لا.",
  },
  {
    label: "حالة النظام",
    href: "/admin/system-health",
    icon: Activity,
    showOnDashboard: true,
    dashboardTitle: "حالة النظام",
    dashboardDescription: "الخادم، والمحرك، والدفع، واللعب: شغّالة ولا فيها مشكلة.",
  },
];

/** Pages with no sidebar item of their own, and the item they belong under. */
const NAVIGATION_PARENT: Array<[prefix: string, href: string]> = [
  ["/admin/accounts/", "/admin/subscriptions"],
];

/** The item a path belongs to; where one item's path holds another's, the longer one wins. */
export function isAdminNavigationActive(pathname: string, href: string) {
  return (
    covers(pathname, href) &&
    !adminNavigation.some(
      (item) => item.href.startsWith(`${href}/`) && covers(pathname, item.href),
    )
  );
}

function covers(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === href;
  if (NAVIGATION_PARENT.some(([prefix, parent]) => parent === href && pathname.startsWith(prefix)))
    return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
