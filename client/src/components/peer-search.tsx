import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Peer } from "@shared/schema";
import { Search, Users, Wifi, WifiOff } from "lucide-react";

interface PeerSearchProps {
  selectedPeerId: string | null;
  onSelectPeer: (peerId: string) => void;
}

export function PeerSearch({ selectedPeerId, onSelectPeer }: PeerSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: searchResults = [], isLoading } = useQuery<Peer[]>({
    queryKey: ['/api/peers/search', searchQuery],
    queryFn: async () => {
      if (!searchQuery.trim()) return [];
      const response = await fetch(`/api/peers/search/${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Failed to search peers');
      return response.json();
    },
    enabled: searchQuery.trim().length > 0,
  });

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-3 border-b border-sidebar-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search username or peer ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-username"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        {!searchQuery.trim() ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center mt-16">
            <Search className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground text-sm mb-1">Search for a peer</p>
            <p className="text-muted-foreground/60 text-xs">Enter a username or peer ID</p>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center p-6">
            <div className="text-muted-foreground font-mono text-sm animate-pulse">
              Searching...
            </div>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 text-center mt-8">
            <Users className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground text-sm mb-1">No peers found</p>
            <p className="text-muted-foreground/60 text-xs">Try a different username or peer ID</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {searchResults.map((peer) => (
              <button
                key={peer.id}
                onClick={() => {
                  onSelectPeer(peer.id);
                  setSearchQuery("");
                }}
                className={cn(
                  "w-full p-3 rounded-md transition-all duration-150",
                  "hover-elevate active-elevate-2",
                  "flex items-center gap-3",
                  "border border-transparent",
                  selectedPeerId === peer.id
                    ? "bg-primary/10 border-l-2 border-l-primary"
                    : ""
                )}
                data-testid={`peer-search-result-${peer.id}`}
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
                  <p className="text-xs text-muted-foreground">
                    {peer.status === 'online' ? 'Online' : 'Offline'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
