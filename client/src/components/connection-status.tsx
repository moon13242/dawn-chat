import { Activity, Wifi } from "lucide-react";

interface ConnectionStatusProps {
  connectedCount: number;
}

export function ConnectionStatus({ connectedCount }: ConnectionStatusProps) {
  return (
    <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20 rounded-md">
      <div className="flex items-center gap-2">
        <div className="relative">
          <Wifi className="w-4 h-4 text-primary" />
          <Activity className="w-2 h-2 text-primary absolute -top-0.5 -right-0.5 animate-pulse" />
        </div>
        <span className="text-xs font-mono text-primary/80">
          Network Active
        </span>
      </div>
      <div className="text-xs font-mono font-bold text-primary" data-testid="text-peer-count">
        {connectedCount} {connectedCount === 1 ? 'Peer' : 'Peers'}
      </div>
    </div>
  );
}
