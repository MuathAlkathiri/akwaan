import { AccountProfileScreen } from "@/features/activity/account-profile-screen";

export const metadata = { title: "ملف الحساب" };

export default async function AdminAccountPage({ params }: { params: Promise<{ accountId: string }> }) {
  const { accountId } = await params;
  return <AccountProfileScreen accountId={accountId} />;
}
