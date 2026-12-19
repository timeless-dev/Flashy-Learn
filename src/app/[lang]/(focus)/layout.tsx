// Focus mode: study sessions hide the navigation so nothing competes for
// attention (each page renders its own minimal top bar with an exit button).
export default function FocusLayout({ children }: LayoutProps<"/[lang]">) {
  return <div className="flex min-h-dvh flex-col bg-gradient-to-b from-canvas via-canvas to-brand-50/40">{children}</div>;
}
