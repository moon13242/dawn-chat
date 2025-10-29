import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Peer } from "@shared/schema";
import { Users, Wifi, WifiOff } from "lucide-react";

interface PeerListProps {
  peers: Peer[];
  selectedPeerId: string | null;
  onSelectPeer: (peerId: string) => void;
  isLoading: boolean;
}

export function PeerList({ peers, selectedPeerId, onSelectPeer, isLoading }: PeerListProps) {
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-cyber-green/60 font-mono text-sm animate-pulse">
          Scanning network...
        </div>
      </div>
    );
  }

  if (peers.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <Users className="w-12 h-12 text-cyber-green/30 mb-3" />
        <p className="text-cyber-green/60 font-mono text-sm mb-1">No peers connected</p>
        <p className="text-cyber-green/40 text-xs">Add a peer to start messaging</p>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-2 space-y-1">
        {peers.map((peer) => (
          <button
            key={peer.id}
            onClick={() => onSelectPeer(peer.id)}
            className={cn(
              "w-full p-3 rounded-md transition-all duration-150",
              "hover-elevate active-elevate-2",
              "flex items-center gap-3",
              "border border-transparent",
              selectedPeerId === peer.id
                ? "bg-cyber-green/10 border-l-2 border-l-cyber-green"
                : "hover:bg-cyber-green/5"
            )}
            data-testid={`peer-item-${peer.id}`}
          >
            <div className="relative">
              <Avatar className="h-10 w-10 border border-cyber-green/30">
                <AvatarFallback className="bg-cyber-green/10 text-cyber-green font-mono font-bold">
                  {peer.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={cn(
                "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-black",
                peer.status === 'online' ? "bg-cyber-green" : "bg-gray-500"
              )} />
            </div>
            
            <div className="flex-1 text-left overflow-hidden">
              <div className="flex items-center gap-2">
                <p className="font-medium text-cyber-green truncate">
                  {peer.name}
                </p>
                {peer.status === 'online' ? (
                  <Wifi className="w-3 h-3 text-cyber-green" />
                ) : (
                  <WifiOff className="w-3 h-3 text-gray-500" />
                )}
              </div>
              <p className="text-xs text-cyber-green/40 font-mono truncate">
                {peer.id}
              </p>
            </div>
          </button>
        ))}
      </div>
    </ScrollArea>
  );
}
