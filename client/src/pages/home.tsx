import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PeerList } from "@/components/peer-list";
import { ChatWindow } from "@/components/chat-window";
import { PeerDiscovery } from "@/components/peer-discovery";
import { ConnectionStatus } from "@/components/connection-status";
import { useWebSocket } from "@/hooks/use-websocket";
import { useEncryption } from "@/hooks/use-encryption";
import { Shield, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import type { Peer } from "@shared/schema";

export default function Home() {
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);
  const [showDiscovery, setShowDiscovery] = useState(false);
  const [myName, setMyName] = useState(() => {
    return localStorage.getItem('cypherChat_myName') || "";
  });
  const [showNameSetup, setShowNameSetup] = useState(!myName);
  const [myPeerId] = useState(() => {
    const stored = localStorage.getItem('cypherChat_peerId');
    if (stored) return stored;
    const newId = "peer-" + crypto.randomUUID();
    localStorage.setItem('cypherChat_peerId', newId);
    return newId;
  });

  const { publicKey, addPeerKey, encrypt, decrypt, isReady } = useEncryption();

  const { data: peers = [], isLoading } = useQuery<Peer[]>({
    queryKey: ['/api/peers'],
  });

  const { isConnected, sendMessage } = useWebSocket(myPeerId);

  // Register self as a peer when keys are ready
  const registerSelf = useMutation({
    mutationFn: async () => {
      if (!publicKey || !myName) return;
      
      return apiRequest('POST', '/api/peers', {
        id: myPeerId,
        name: myName,
        publicKey: publicKey,
        status: 'online',
      });
    },
  });

  // Re-derive keys for existing peers on startup
  useEffect(() => {
    const reloadPeerKeys = async () => {
      if (!isReady) return;
      
      for (const peer of peers) {
        if (peer.id !== myPeerId && peer.publicKey) {
          await addPeerKey(peer.id, peer.publicKey);
        }
      }
    };
    
    reloadPeerKeys();
  }, [peers, myPeerId, isReady]);

  useEffect(() => {
    if (publicKey && myName && !peers.find(p => p.id === myPeerId)) {
      registerSelf.mutate();
    }
  }, [publicKey, myPeerId, myName, peers]);

  const handleNameSetup = (name: string) => {
    setMyName(name);
    localStorage.setItem('cypherChat_myName', name);
    setShowNameSetup(false);
  };

  if (showNameSetup) {
    return (
      <div className="flex h-screen bg-background items-center justify-center p-8">
        <div className="max-w-md w-full space-y-6 bg-card p-8 rounded-lg border border-border">
          <div className="space-y-2 text-center">
            <Shield className="w-16 h-16 text-primary mx-auto" />
            <h1 className="text-2xl font-bold">Welcome to CypherChat</h1>
            <p className="text-muted-foreground text-sm">
              Choose a display name for your DAWN Black Box node
            </p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Enter your name"
              className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:ring-2 focus:ring-ring focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  handleNameSetup(e.currentTarget.value.trim());
                }
              }}
              autoFocus
              data-testid="input-user-name"
            />
            <Button
              onClick={(e) => {
                const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                if (input.value.trim()) {
                  handleNameSetup(input.value.trim());
                }
              }}
              className="w-full"
              data-testid="button-save-name"
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const connectedPeers = peers.filter(p => p.status === 'online');
  const selectedPeerData = peers.find(p => p.id === selectedPeer);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold text-sidebar-foreground">
                CypherChat
              </h1>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowDiscovery(true)}
              data-testid="button-add-peer"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>
          <ConnectionStatus connectedCount={connectedPeers.length} />
        </div>

        {/* Peer List */}
        <PeerList
          peers={peers}
          selectedPeerId={selectedPeer}
          onSelectPeer={setSelectedPeer}
          isLoading={isLoading}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        <ChatWindow 
          peer={selectedPeerData} 
          myPeerId={myPeerId}
          sendMessage={sendMessage}
          isConnected={isConnected}
          encrypt={encrypt}
          decrypt={decrypt}
          onOpenDiscovery={() => setShowDiscovery(true)}
        />
      </div>

      {/* Peer Discovery Modal */}
      <PeerDiscovery
        open={showDiscovery}
        onOpenChange={setShowDiscovery}
        myPeerId={myPeerId}
        myName={myName}
        myPublicKey={publicKey || ""}
        addPeerKey={addPeerKey}
      />
    </div>
  );
}
