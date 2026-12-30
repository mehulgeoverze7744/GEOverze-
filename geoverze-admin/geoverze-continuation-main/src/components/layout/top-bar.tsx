import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  Command,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  UserCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { signOut } from "@/lib/supabase/auth-sync";
import { cn } from "@/lib/utils";
import { selectRole, selectUser, useAuthStore } from "@/stores/authStore";

export interface TopBarProps {
  onOpenCommand: () => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenMobileNav: () => void;
  unreadCount: number;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

function initialsFor(email: string) {
  const name = email.split("@")[0] ?? "";
  const parts = name.split(/[._-]/).filter(Boolean);
  const initials =
    parts.length > 1 ? `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` : name.slice(0, 2);
  return (initials || "?").toUpperCase();
}

function roleLabel(role: string | null) {
  if (!role) return "Signed in";
  return role
    .split("_")
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

const searchTriggerClass =
  "focus-visible:ring-ring/50 group flex min-h-11 w-full min-w-0 items-center gap-2 rounded-md border border-border bg-background/60 px-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground focus-visible:ring-2 focus-visible:outline-none md:h-9 md:max-w-md md:flex-1 md:px-2.5";

function SearchTrigger({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(searchTriggerClass, className)}
      aria-label="Open global search"
    >
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">Search users, quizzes, orders…</span>
      <kbd className="ml-auto hidden shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline">
        /
      </kbd>
    </button>
  );
}

export function TopBar({
  onOpenCommand,
  onOpenSearch,
  onOpenNotifications,
  onOpenMobileNav,
  unreadCount,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const navigate = useNavigate();
  const user = useAuthStore(selectUser);
  const role = useAuthStore(selectRole);

  const handleSignOut = () => {
    void signOut().then(() => navigate({ to: "/login" }));
  };

  return (
    <header className="admin-top-bar shrink-0 border-b border-border bg-surface/80 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 min-w-0 items-center gap-1.5 px-2 sm:gap-2 sm:px-3 md:gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 lg:hidden"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
        >
          <Menu className="size-4" aria-hidden="true" />
        </Button>

        <Link
          to="/"
          className="flex shrink-0 items-center gap-1.5 lg:hidden"
          aria-label="GVRZE Admin home"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-primary/15 text-primary">
            <span className="text-xs font-bold">G</span>
          </span>
          <span className="text-sm font-semibold tracking-tight">GVRZE</span>
        </Link>

        <SearchTrigger onClick={onOpenSearch} className="hidden md:flex" />

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Badge
            variant="outline"
            className="hidden border-warning/40 bg-warning/10 text-[10px] tracking-wide text-warning uppercase md:inline-flex"
          >
            Development
          </Badge>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hidden size-9 sm:inline-flex"
                onClick={onOpenCommand}
                aria-label="Open command palette"
              >
                <Command className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Command palette · ⌘K</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hidden size-9 sm:inline-flex"
                    aria-label="Quick actions"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Quick actions</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-xs">Quick actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {["New quiz", "Invite admin", "Create announcement", "Issue credits"].map(
                (action) => (
                  <DropdownMenuItem
                    key={action}
                    onSelect={() => toast.info(`${action} — available once modules ship.`)}
                  >
                    {action}
                  </DropdownMenuItem>
                ),
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative size-10 sm:size-9"
                onClick={onOpenNotifications}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              >
                <Bell className="size-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary"
                  />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Notifications</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 sm:size-9"
                onClick={onToggleTheme}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {theme === "dark" ? (
                  <Sun className="size-4" aria-hidden="true" />
                ) : (
                  <Moon className="size-4" aria-hidden="true" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle theme</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-10 gap-1.5 pl-1 sm:h-9 sm:gap-2 sm:pl-1.5"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                  {initialsFor(user?.email ?? "?")}
                </span>
                <span className="hidden max-w-[8rem] truncate text-sm sm:inline md:max-w-[12rem]">
                  {user?.email ?? "Signed in"}
                </span>
                <ChevronDown
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="space-y-0.5">
                <span className="block truncate text-sm">{user?.email ?? "Signed in"}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {roleLabel(role)}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => toast.info("Profile management arrives in a later phase.")}
              >
                <UserCircle2 className="size-4" aria-hidden="true" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  <Settings className="size-4" aria-hidden="true" />
                  System settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/support">
                  <LifeBuoy className="size-4" aria-hidden="true" />
                  Support
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={handleSignOut}>
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="min-w-0 border-t border-border px-2 pb-2 md:hidden">
        <SearchTrigger onClick={onOpenSearch} />
      </div>
    </header>
  );
}
