/**
 * Every admin write the audit log knows, keyed `Controller.handler`, with the
 * words the log shows after the admin's name («معاذ اعتمد سؤال»).
 *
 * `skip` marks POSTs that change nothing (previews, validations) and retired
 * routes that only answer 410: they are not written to the log.
 *
 * A handler missing here is still logged, under its key, and
 * `audit-actions.spec.ts` fails until it is named.
 */
export const AUDIT_AREAS = ['content', 'engine', 'sales', 'accounts'] as const;
export type AuditArea = (typeof AUDIT_AREAS)[number];

export interface AuditActionInfo {
  label: string;
  area: AuditArea;
  skip?: true;
  /** A successful run is also in `admin_deletion_log`, which says more. */
  deletion?: true;
}

const content = (label: string, extra: Partial<AuditActionInfo> = {}) =>
  ({ label, area: 'content', ...extra }) as AuditActionInfo;
const engine = (label: string, extra: Partial<AuditActionInfo> = {}) =>
  ({ label, area: 'engine', ...extra }) as AuditActionInfo;
const sales = (label: string) => ({ label, area: 'sales' }) as AuditActionInfo;
const accounts = (label: string) =>
  ({ label, area: 'accounts' }) as AuditActionInfo;
const SKIP = { skip: true } as const;
const DELETION = { deletion: true } as const;

export const AUDIT_ACTIONS: Record<string, AuditActionInfo> = {
  // Content
  'WorldsController.create': content('أنشأ عالم'),
  'WorldsController.update': content('عدّل عالم'),
  'WorldsController.validateMatchSelection': content('فحص اختيار عوالم', SKIP),
  'WorldsController.setQuestionFallback': content('غيّر خلفية أسئلة عالم'),
  'WorldsController.clearQuestionFallback': content('شال خلفية أسئلة عالم'),
  'WorldsController.remove': content('حذف عالم', SKIP),
  'WorldsController.permanentDelete': content('حذف عالم نهائيًا', DELETION),
  'ScopesController.create': content('أضاف نطاق'),
  'ScopesController.update': content('عدّل نطاق'),
  'ScopesController.remove': content('حذف نطاق', SKIP),
  'ScopesController.permanentDelete': content('حذف نطاق نهائيًا', DELETION),
  'ChallengeTypesController.create': content('أضاف تحدي'),
  'ChallengeTypesController.update': content('عدّل تحدي'),
  'ChallengeTypesController.permanentDelete': content(
    'حذف تحدي نهائيًا',
    DELETION,
  ),
  'WorldChallengeConfigurationsController.create': content('أضاف تحدي لعالم'),
  'WorldChallengeConfigurationsController.update': content('عدّل تحدي في عالم'),
  'WorldChallengeConfigurationsController.detach': content(
    'فصل تحدي عن عالم',
    DELETION,
  ),
  'ContentItemsController.uploadAsset': content('رفع صورة'),
  'ContentItemsController.uploadAudio': content('رفع مقطع صوتي'),
  'ContentItemsController.create': content('أضاف سؤال'),
  'ContentItemsController.update': content('عدّل سؤال'),
  'ContentItemsController.setFallback': content('غيّر أسئلة الاحتياطي'),
  'ContentItemsController.permanentDelete': content(
    'حذف سؤال نهائيًا',
    DELETION,
  ),
  'AdminMechanicTutorialsController.saveDraft': content('حفظ مسودة شرح تحدي'),
  'AdminMechanicTutorialsController.validate': content('فحص شرح تحدي', SKIP),
  'AdminMechanicTutorialsController.publish': content('نشر شرح تحدي'),
  'AdminWorldMechanicTutorialsController.saveDraft': content(
    'حفظ مسودة شرح تحدي لعالم',
  ),
  'AdminWorldMechanicTutorialsController.validate': content(
    'فحص شرح تحدي لعالم',
    SKIP,
  ),
  'AdminWorldMechanicTutorialsController.publish':
    content('نشر شرح تحدي لعالم'),
  'AdminWorldMechanicTutorialsController.restore': content(
    'رجّع نسخة سابقة من شرح تحدي',
  ),
  'AdminWorldMechanicTutorialsController.withdraw': content(
    'سحب شرح تحدي من عالم',
  ),
  'AdminMediaRightsController.record': content('سجّل حقوق صورة'),
  'SavedVoiceClipsAdminController.remove': content('حذف مقطع صوت لاعب'),
  'TrialReplyPostAdminController.save': content('غيّر منشور ردود التجربة'),
  'BombAdminController.switch': content('شغّل أو قفّل قنبلة أكوان'),
  'BombAdminController.post': content('غيّر منشور ردود القنبلة'),
  'BombAdminController.clearName': content('شال اسم من لوحة القنبلة'),

  // Content engine
  'ContentEngineReviewController.edit': engine('عدّل سؤال من المحرك'),
  'ContentEngineReviewController.assess': engine('سجّل تقييمه لسؤال'),
  'ContentEngineReviewController.approve': engine('اعتمد سؤال'),
  'ContentEngineReviewController.favourite': engine('علّم سؤال «عجبني»'),
  'ContentEngineReviewController.reject': engine('رفض سؤال'),
  'ContentEngineReviewController.rescreen': engine('أعاد فحص سؤال'),
  'ContentEngineReviewController.createDraft': engine('حوّل سؤال لمسودة'),
  'ContentEngineReviewController.publishReady': engine('جهّز سؤال للنشر'),
  'ContentEngineReviewController.attachSuggestedMedia': engine(
    'أرفق صورة مقترحة لسؤال',
  ),
  'ContentEngineReviewController.reviewMedia': engine('راجع صورة سؤال'),
  'ContentEngineReviewController.acknowledgeMediaRights': engine(
    'أكّد حقوق صورة سؤال',
  ),
  'ContentEngineMediaFetchController.attachMedia': engine('أرفق ملف لسؤال'),
  'ContentEngineMediaFetchController.attachPreparedClip': engine(
    'جهّز مقطع صوت لسؤال',
  ),
  'ContentEngineMediaFetchController.finishVoicePreparation': engine(
    'خلّص تجهيز مقاطع سؤال',
  ),
  'ContentEngineMediaFetchController.reportMediaFetchFailure': engine(
    'ما قدر يجيب مقطع سؤال',
  ),
  'ContentEngineMediaFetchLinkController.link': engine('ربط خدمة المقاطع'),
  'ContentEngineMediaFetchLinkController.revoke': engine(
    'ألغى ربط خدمة المقاطع',
  ),
  'ContentEngineJobsController.preflight': engine('فحص دفعة قبل إطلاقها', SKIP),
  'ContentEngineJobsController.submit': engine('أطلق دفعة توليد'),
  'ContentEngineJobsController.run': engine('شغّل الدفعات المنتظرة'),
  'ContentEngineJobsController.runById': engine('شغّل دفعة توليد'),
  'ContentEngineJobsController.cancel': engine('ألغى دفعة توليد'),
  'ContentEngineAutopilotController.update': engine(
    'غيّر إعدادات التوليد التلقائي',
  ),
  'ContentEngineAutopilotController.resume': engine(
    'رجّع خانة للتوليد التلقائي',
  ),
  'ContentEngineMediaLibraryController.suggestions': engine(
    'طلب صور مقترحة',
    SKIP,
  ),
  'ContentEngineMediaLibraryController.adopt': engine('اعتمد صورة للمكتبة'),
  'ContentEngineMediaLibraryController.add': engine('أضاف صورة للمكتبة'),
  'ContentEngineMediaLibraryController.remove': engine('حذف صورة من المكتبة'),
  'ContentEngineSongLibraryController.decide': engine(
    'قرّر في أغنية من المكتبة',
  ),
  'ContentEngineSongLibraryController.decideSinger':
    engine('قرّر في فنان جديد'),
  'ContentEngineTasteController.save': engine('عدّل ملاحظة ذوق'),
  'ContentEngineAnswerAliasController.create': engine('أضاف إجابة بديلة'),
  'ContentEngineAnswerAliasController.update': engine('عدّل إجابة بديلة'),
  'ContentEngineAnswerAliasController.remove': engine('حذف إجابة بديلة'),
  'ContentEngineAnswerAliasController.importCharacters': engine(
    'استورد أسماء شخصيات',
  ),

  // Sales
  'DiscountCodesAdminController.create': sales('أنشأ كود خصم'),
  'DiscountCodesAdminController.setActive': sales('غيّر حالة كود خصم'),
  'TokensController.createGiftCode': sales('أنشأ كود هدية'),
  'TokensController.setGiftCodeActive': sales('غيّر حالة كود هدية'),
  'TokensController.setCampaign': sales('غيّر الحملة والعدد المجاني'),

  // Accounts
  'TokensController.grant': accounts('أضاف مباريات لحساب'),
  'SubscriptionsController.updateUserSubscription':
    accounts('عدّل اشتراك حساب'),
};

/** Handlers that moved to another controller; rows written before keep the old key. */
const MOVED: Record<string, string> = {
  'ContentEngineReviewController.attachMedia':
    'ContentEngineMediaFetchController.attachMedia',
};

export const auditAction = (key: string): AuditActionInfo | undefined =>
  AUDIT_ACTIONS[MOVED[key] ?? key];

export const AUDIT_RETENTION_DAYS = 365;
export const AUDIT_PAGE_LIMIT = 50;
export const AUDIT_PAGE_MAX = 200;
