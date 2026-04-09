import Link from "next/link";
import { Zap } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0f1117] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-white hover:opacity-80 transition-opacity">
            <Zap className="w-6 h-6 text-indigo-400" />
            AgentFlow
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
