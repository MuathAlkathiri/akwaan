"use client";
import {
  createContext,
  useContext,
  useId,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { AdminButton, AdminDrawer } from "@/components/admin";
import { Button } from "@/components/ui/button";

interface EntityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What is being edited («القنبلة»، «عالم الأغاني»), under the title. */
  subject?: ReactNode;
  children: ReactNode;
}

interface EntityFormSlot {
  formId: string;
  footer: HTMLElement | null;
}

const EntityFormContext = createContext<EntityFormSlot | null>(null);

/**
 * Shared chrome for every create/edit form in the content management
 * workspace (World, Scope, Challenge, Mechanic, Content item): the admin side
 * drawer, so no form ever lives permanently on the page or in a centred modal.
 *
 * The forms keep their own `<form>` and submit logic. They read the form id
 * from context, and `EntityFormSubmit` moves their save button into the
 * drawer's fixed footer so it stays visible however long the form is.
 */
export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  subject,
  children,
}: EntityFormDialogProps) {
  const formId = useId();
  const [footer, setFooter] = useState<HTMLElement | null>(null);

  return (
    <AdminDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      subject={subject}
      primaryAction={<span ref={setFooter} className="contents" />}
    >
      <EntityFormContext.Provider value={{ formId, footer }}>
        <div className="admin-form pt-5">{children}</div>
      </EntityFormContext.Provider>
    </AdminDrawer>
  );
}

/** The id a form inside the drawer should carry, so the footer button can submit it. */
export function useEntityFormId() {
  return useContext(EntityFormContext)?.formId;
}

/**
 * A form's save button. Inside the drawer it renders in the footer, gold;
 * anywhere else it stays where the form put it.
 */
export function EntityFormSubmit({
  disabled,
  children,
}: {
  disabled?: boolean;
  children: ReactNode;
}) {
  const slot = useContext(EntityFormContext);
  if (!slot) {
    return (
      <Button type="submit" disabled={disabled} className="w-full">
        {children}
      </Button>
    );
  }
  if (!slot.footer) return null;
  return createPortal(
    <AdminButton type="submit" form={slot.formId} variant="primary" disabled={disabled}>
      {children}
    </AdminButton>,
    slot.footer,
  );
}
