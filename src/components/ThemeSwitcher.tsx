
'use client';

import { useTheme } from 'next-themes';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Paintbrush, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const themes = [
  { name: 'Default (Dark)', theme: 'dark' },
  { name: 'Default (Light)', theme: 'light' },
  { name: 'Blue', theme: 'theme-blue' },
  { name: 'Gold', theme: 'theme-gold' },
  { name: 'Pink', theme: 'theme-pink' },
  { name: 'Green', theme: 'theme-green' },
  { name: 'Red', theme: 'theme-red' },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <Paintbrush className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {themes.map((t) => (
          <DropdownMenuItem
            key={t.theme}
            onClick={() => setTheme(t.theme)}
            className="flex justify-between items-center"
          >
            <span>{t.name}</span>
            {theme === t.theme && <Check className="h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
