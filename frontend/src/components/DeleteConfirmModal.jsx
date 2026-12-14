export default function DeleteConfirmModal({ event, onCancel, onConfirm, deleting }) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#16181D] p-6 text-white shadow-2xl"
      >
        <h2 id="delete-modal-title" className="text-lg font-bold text-white">
          Delete Event
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Are you sure you want to delete <span className="font-semibold text-white">{event.name}</span>?
          This action cannot be undone.
        </p>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/10 bg-[#1F222A] px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-[#272B35]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="rounded-full bg-[#EF4444] px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
