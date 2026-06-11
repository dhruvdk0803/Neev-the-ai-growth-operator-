import Link from "next/link";
import { NeevLogo, NeevMark } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden flex-col justify-between bg-charcoal p-12 lg:flex">
        <Link href="/">
          <NeevLogo dark />
        </Link>
        <div>
          <NeevMark size={56} className="text-terracotta" />
          <h2 className="mt-8 max-w-md text-4xl font-black leading-tight tracking-tight text-white">
            The foundation your growth has been missing.
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-white/50">
            One analysis. A complete strategy: positioning, SEO, content,
            leads, and a 90-day plan you can execute tomorrow.
          </p>
        </div>
        <p className="text-sm text-white/40">Built to grow businesses.</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-sand px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-block lg:hidden">
            <NeevLogo />
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
