import Link from 'next/link';

import { Button } from '@/shared/components/ui/button';

export function BuiltWith() {
  return (
    <Button asChild variant="outline" size="sm" className="hover:bg-primary/10">
      <Link href="https://github.com/sxyseo/melody-forge" target="_blank">
        🎵 MelodyForge
      </Link>
    </Button>
  );
}
