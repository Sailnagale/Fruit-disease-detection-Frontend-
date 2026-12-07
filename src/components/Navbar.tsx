"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, UserCheck, LogIn, Settings } from "lucide-react";
import { motion } from "framer-motion";
import { useAuthSession } from "@/lib/auth";

const navLinks = [
  { href: "/analyze", label: "Analyze" },
  { href: "/factory", label: "Factory" },
  { href: "/guava-video", label: "Guava Video" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, subscription } = useAuthSession();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center px-4 md:px-6">
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <Link href="/" className="flex items-center gap-2 group">
            <motion.span
              whileHover={{ rotate: [-6, 8, 0] }}
              transition={{ duration: 0.4 }}
              className="inline-flex"
            >
              <Leaf className="h-6 w-6 text-primary transition-transform duration-200 group-hover:scale-110" />
            </motion.span>
            <span className="font-bold tracking-tight text-lg">GUAVA AI</span>
          </Link>
        </motion.div>

        <nav className="ml-auto flex items-center gap-2 sm:gap-3">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <motion.div
                key={link.href}
                whileHover={{ y: -1.5, scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 450, damping: 26 }}
                className="relative"
              >
                <Link
                  href={link.href}
                  className={`relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors duration-200 inline-flex items-center ${
                    isActive
                      ? "text-primary font-semibold"
                      : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-underline"
                      className="absolute inset-x-2 -bottom-[13px] h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    />
                  )}
                </Link>
              </motion.div>
            );
          })}

          <motion.div
            whileHover={{ y: -1.5, scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
          >
            <Link
              href="/banana"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 border ${
                pathname?.startsWith("/banana")
                  ? "bg-yellow-400 text-slate-950 border-yellow-500 shadow-sm"
                  : "bg-yellow-400/15 text-amber-800 dark:text-yellow-300 border-yellow-400/40 hover:bg-yellow-400/25 hover:shadow-sm"
              }`}
            >
              <span aria-hidden="true">🍌</span>
              <span>Banana</span>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5, scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
          >
            <Link
              href="/settings"
              aria-label="Settings and Payment"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200 border ${
                pathname?.startsWith("/settings")
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground border-border hover:bg-muted"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Settings</span>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5, scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
          >
            <Link
              href="/auth"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 border ${
                pathname?.startsWith("/auth") || pathname?.startsWith("/login")
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : user
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/20"
                  : "bg-muted/60 text-foreground border-border hover:bg-muted"
              }`}
            >
              {user ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span className="max-w-[96px] truncate">
                    {user.full_name}
                  </span>
                  {subscription && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">
                      {subscription.planName.split(" ")[0]}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </>
              )}
            </Link>
          </motion.div>
        </nav>
      </div>
    </header>
  );
}
