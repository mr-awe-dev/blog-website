interface FormActionsProps {
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
  isDirty?: boolean;
}

export default function FormActions({
  onSave,
  onCancel,
  isSaving = false,
  isDirty = false,
}: FormActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
      <button
        type="button"
        onClick={onCancel}
        disabled={!isDirty || isSaving}
        className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        Batal
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={!isDirty || isSaving}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isSaving ? "Menyimpan..." : "Simpan"}
      </button>
    </div>
  );
}
