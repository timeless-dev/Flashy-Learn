import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "success" | "dark" | "cream";
type Size = "sm" | "md" | "lg" | "xl" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800",
  secondary: "bg-lemon text-ink hover:bg-[#ecc91a]",
  outline: "border-2 border-ink/15 bg-card text-ink hover:border-ink",
  ghost: "text-slate-600 hover:bg-ink/5 hover:text-ink",
  danger: "bg-pop-rose text-ink hover:bg-[#ff6549]",
  success: "bg-leaf text-ink hover:bg-pop-emerald",
  dark: "bg-ink text-cream hover:bg-slate-700",
  cream: "bg-cream text-ink hover:bg-card",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 rounded-full px-3.5 text-xs gap-1.5",
  md: "h-10 rounded-full px-5 text-sm gap-2",
  lg: "h-12 rounded-full px-6 text-[15px] gap-2",
  xl: "h-14 rounded-full px-8 text-base gap-2.5",
  icon: "h-10 w-10 rounded-full",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-bold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonVariants({ variant, size, className })} {...props} />;
}
