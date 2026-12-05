"use client";

import { useState } from "react";
import { Globe2 } from "lucide-react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMasterDetail,
  AdminPageHeader,
} from "@/components/admin";
import { EmptyState, LoadingState } from "@/components/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useWorlds } from "../../hooks/use-world-content";
import { useWorldSelection } from "../../hooks/use-world-selection";
import { EntityFormDialog } from "../shared";
import { ADMIN_TABS_LIST, ADMIN_TABS_TRIGGER } from "../shared/admin-tabs";
import { WorldForm, WorldSidebar } from "../worlds";
import { ChallengeTypeCatalog } from "../challenge-types";
import { WorldWorkspace } from "./world-workspace";
import { MobileWorldSelector } from "./mobile-world-selector";

/**
 * Page-level composition only. The two top-level tabs keep the distinction the
 * architecture depends on: mechanics are global, everything else belongs to a
 * World.
 */
export function WorldManagementWorkspace() {
  const worldsQuery = useWorlds();
  const worlds = worldsQuery.data ?? [];
  const { selectedWorldId, selectedWorld, selectWorld } =
    useWorldSelection(worlds);
  const [addFirstWorldOpen, setAddFirstWorldOpen] = useState(false);

  return (
    <div dir="rtl" className="flex flex-col gap-6">
      <AdminPageHeader
        title="إدارة العوالم"
        subtitle="العالم ← النطاق ← نوع التحدي ← عنصر المحتوى"
      />

      <Tabs defaultValue="worlds">
        <TabsList className={ADMIN_TABS_LIST}>
          <TabsTrigger value="worlds" className={ADMIN_TABS_TRIGGER}>
            العوالم
          </TabsTrigger>
          <TabsTrigger value="mechanics" className={ADMIN_TABS_TRIGGER}>
            المكانيكا العامة
          </TabsTrigger>
        </TabsList>

        <TabsContent value="worlds" className="mt-4">
          {worldsQuery.isLoading ? (
            <LoadingState count={3} />
          ) : worldsQuery.isError ? (
            <AdminErrorBanner
              message={
                <>
                  <b className="block">تعذر تحميل العوالم</b>
                  <span className="font-normal">
                    لم نتمكن من جلب بيانات العوالم. تحقق من تسجيل الدخول والاتصال ثم حاول مرة أخرى.
                  </span>
                </>
              }
              retryLabel={worldsQuery.isFetching ? "جاري المحاولة..." : "إعادة المحاولة"}
              onRetry={() => void worldsQuery.refetch()}
            />
          ) : !worlds.length ? (
            <div className="space-y-4">
              <EmptyState
                icon={Globe2}
                title="لا توجد عوالم بعد"
                description="ابدأ بإضافة أول عالم، مثل كرة القدم أو الأنمي أو الألعاب."
              />
              <div className="flex justify-center">
                <AdminButton variant="primary" onClick={() => setAddFirstWorldOpen(true)}>
                  + إضافة أول عالم
                </AdminButton>
              </div>
            </div>
          ) : (
            <>
              <MobileWorldSelector
                worlds={worlds}
                isLoading={false}
                selectedWorld={selectedWorld}
                selectedWorldId={selectedWorldId}
                onSelect={selectWorld}
              />
              <AdminMasterDetail
                className="mt-4 lg:mt-0"
                list={
                  <div className="hidden lg:block">
                    <WorldSidebar
                      worlds={worlds}
                      isLoading={false}
                      selectedWorldId={selectedWorldId}
                      onSelect={selectWorld}
                    />
                  </div>
                }
                detail={
                  selectedWorld ? (
                    <AdminCard className="p-5 sm:px-6">
                      <WorldWorkspace world={selectedWorld} />
                    </AdminCard>
                  ) : (
                    <EmptyState title="اختر عالماً لعرض تفاصيله" />
                  )
                }
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="mechanics" className="mt-4">
          <ChallengeTypeCatalog />
        </TabsContent>
      </Tabs>

      <EntityFormDialog
        open={addFirstWorldOpen}
        onOpenChange={setAddFirstWorldOpen}
        title="إضافة عالم"
      >
        <WorldForm onSuccess={() => setAddFirstWorldOpen(false)} />
      </EntityFormDialog>
    </div>
  );
}
