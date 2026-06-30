'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/receipts/upload', label: 'Scan Receipt', icon: '📷' },
  { href: '/expenses/new', label: 'Add Expense', icon: '➕' },
  { href: '/summary', label: 'Summary', icon: '📅' },
  { href: '/compare', label: 'Price Compare', icon: '🏷️' },
  { href: '/export', label: 'Export', icon: '📤' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="hidden md:flex flex-col fixed left-0 top-0 h-full w-60 bg-white border-r border-gray-200 p-4">
      <div className="flex items-center gap-2 mb-8 px-2">
        <span className="text-2xl">🧾</span>
        <span className="font-bold text-gray-900">ReceiptTracker</span>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
              pathname === href
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{icon}</span>
            {label}
          </Link>
        ))}
      </nav>

      <div className="border-t pt-4">
        <p className="text-xs text-gray-400 px-3 mb-2 truncate">{session?.user?.email}</p>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
