import type { HTMLAttributes, PropsWithChildren } from "react";
import type { ClassNameValue } from "tailwind-merge";

interface Props extends PropsWithChildren {
  onClose?: () => void;
  className?: string;
}
export default function PopupModal(props: Props) {
  return (
    <div
      onClick={props.onClose}
      className={`fixed top-0 left-0 z-9999 h-screen w-screen items-center justify-center bg-black/30 ${props.className} flex`}
    >
      {props.children}
    </div>
  );
}
