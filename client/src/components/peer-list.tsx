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
        <div className="text-muted-foreground font-mono text-sm animate-pulse">
          Loading peers...
        </div>
      </div>
    );
  }

  if (peers.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <Users className="w-12 h-12 text-muted-foreground/40 mb-3" />
        <p className="text-muted-foreground text-sm mb-1">No peers connected</p>
        <p className="text-muted-foreground/60 text-xs">Add a peer to start messaging</p>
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
                ? "bg-primary/10 border-l-2 border-l-primary"
                : ""
            )}
            data-testid={`peer-item-${peer.id}`}
          >
            <div className="relative">
              <Avatar className="h-10 w-10 border border-border">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {peer.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={cn(
                "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-sidebar",
                peer.status === 'online' ? "bg-primary" : "bg-muted-foreground"
              )} />
            </div>
            
            <div className="flex-1 text-left overflow-hidden">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sidebar-foreground truncate">
                  {peer.name}
                </p>
                {peer.status === 'online' ? (
                  <Wifi className="w-3 h-3 text-primary" />
                ) : (
                  <WifiOff className="w-3 h-3 text-muted-foreground" />
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono truncate">
                {peer.id}
              </p>
            </div>
          </button>
        ))}
      </div>
    </ScrollArea>
  );
}
