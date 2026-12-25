import { Share } from "lucide-react";
import { Button } from "~/components/ui/button";

interface BlogShareButtonProps {
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  ariaLabel?: string;
}

export default function BlogShareButton({
  onClick,
  disabled,
  ariaLabel = "Share",
}: BlogShareButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="size-8.75 cursor-pointer rounded-full border-0 bg-transparent text-slate-500 hover:bg-[#eff3f8] hover:text-slate-600 disabled:opacity-100"
    >
      <Share className="size-4" />
    </Button>
  );
}
