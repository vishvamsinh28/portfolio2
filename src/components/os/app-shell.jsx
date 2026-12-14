import { TopAppBar } from "@/components/os/top-app-bar";
import { cn } from "@/lib/utils";

/**
 * Wraps a route so it reads as an Android app on a phone: the Material 3
 * top app bar, then the large headline and content. On desktop the page's
 * Windows app window covers all of this.
 */
export function AppShell({ title, subtitle, hideHeader = false, className, children }) {
  return (
    <div className={cn("w-full", className)}>
      <TopAppBar title={title} alwaysTitle={hideHeader} />

      {!hideHeader && (
        <header className="px-1 pt-9 lg:pt-0">
          <h1 className="text-[36px] font-normal leading-[44px]">{title}</h1>
          {subtitle && <p className="mt-1.5 text-body text-ink-2">{subtitle}</p>}
        </header>
      )}

      <div className={hideHeader ? "pt-10 lg:pt-0" : "mt-6"}>{children}</div>
    </div>
  );
}
