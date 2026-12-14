import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface PanelPlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

export function PanelPlaceholder({ title, phase, description }: PanelPlaceholderProps) {
  return (
    <Card className="space-y-2 py-8 text-center">
      <div className="flex justify-center">
        <Badge tone="info">{phase}</Badge>
      </div>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mx-auto max-w-md text-sm text-[var(--serf-mut)]">{description}</p>
    </Card>
  );
}
