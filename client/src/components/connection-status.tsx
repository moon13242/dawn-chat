import { Activity, Wifi } from "lucide-react";

interface ConnectionStatusProps {
  connectedCount: number;
}

export function ConnectionStatus({ connectedCount }: ConnectionStatusProps) {
  return (
    <div className="flex items-center justify-between p-3 bg-cyber-green/5 border border-cyber-green/20 rounded-md">
      <div className="flex items-center gap-2">
        <div className="relative">
          <Wifi className="w-4 h-4 text-cyber-green" />
          <Activity className="w-2 h-2 text-cyber-green absolute -top-0.5 -right-0.5 animate-pulse" />
        </div>
        <span className="text-xs font-mono text-cyber-green/80">
          MESH ACTIVE
        </span>
      </div>
      <div className="text-xs font-mono font-bold text-cyber-green" data-testid="text-peer-count">
        {connectedCount} {connectedCount === 1 ? 'PEER' : 'PEERS'}
      </div>
    </div>
  );
}
