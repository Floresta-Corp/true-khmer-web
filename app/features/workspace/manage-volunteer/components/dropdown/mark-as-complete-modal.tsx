import PopupModal from "~/shared/component/PopupModal";
import { Spinner } from "~/components/ui/spinner";
export interface CloseRecruitmentModalRef {
  onLoadingChange: (loading: boolean) => void;
}
interface Props {
  onClose: () => void;
  onConfirm: () => void;
  actionLoading?: boolean;
}

export default function MarkAsCompleteModal({
  onClose,
  onConfirm,
  actionLoading,
}: Props) {
  const baseButton =
    "rounded-lg p-2 font-bold hover:cursor-pointer hover:opacity-80 transition duration-300";

  return (
    <PopupModal className="items-center justify-center" onClose={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col gap-2 rounded-lg bg-white p-4"
      >
        <h1 className="text-xl font-bold">Mark as Completed</h1>
        <div className="flex flex-col gap-4">
          <h2>Mark post as completed. This action is irreversible.</h2>
          <div className="flex justify-end gap-4">
            <button onClick={onClose} className={`${baseButton} bg-gray-300`}>
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className={`${baseButton} bg-blue-500 text-white`}
            >
              {actionLoading ? <Spinner className="w-12" /> : "Confirm"}
            </button>
          </div>
        </div>
      </div>
    </PopupModal>
  );
}
