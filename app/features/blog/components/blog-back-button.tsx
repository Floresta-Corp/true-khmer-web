import BackToButton from "~/components/back-to-button";

const BLOG_BACK_BUTTON_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-slate-700 no-underline transition-all duration-200 hover:border-[#2f6fe4] hover:bg-[#2f6fe4]/5 hover:text-[#2f6fe4] hover:no-underline focus-visible:ring-2 focus-visible:ring-[#2f6fe4]/40 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]";

interface BlogBackButtonProps {
  to: string;
  text?: string;
}

export default function BlogBackButton({ to, text }: BlogBackButtonProps) {
  return (
    <BackToButton to={to} text={text} className={BLOG_BACK_BUTTON_CLASS} />
  );
}
