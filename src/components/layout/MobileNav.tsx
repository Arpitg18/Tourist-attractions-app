'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/dashboard', label: 'Home', icon: '📊' },
  { href: '/receipts/upload', label: 'Scan', icon: '📷' },
  { href: '/expenses/new', label: 'Add', icon: '➕' },
  { href: '/summary', label: 'Summary', icon: '📅' },
  { href: '/compare', label: 'Compare', icon: '🏷️' },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex z-50">
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          className={`flex-1 flex flex-col items-center py-2 text-xs font-medium transition ${
            pathname === href ? 'text-blue-600' : 'text-gray-500'
          }`}
        >
          <span className="text-xl">{icon}</span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
