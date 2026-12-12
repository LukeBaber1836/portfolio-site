"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { addReferenceAction } from "@/app/portal/_actions";
import { ReferenceForm } from "@/components/shared/ReferenceForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AddReferenceDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus /> Add reference
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add a reference</DialogTitle>
            <DialogDescription>A site you like, or a note about what you have in mind.</DialogDescription>
          </DialogHeader>
          <ReferenceForm
            submit={(input) => addReferenceAction(projectId, input)}
            onDone={() => setOpen(false)}
            notePlaceholder="What you like about it…"
            submitLabel="Add reference"
            pendingLabel="Adding…"
            successLabel="Added"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
