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
      if (!publicKey) return;
      
      return apiRequest('POST', '/api/peers', {
        id: myPeerId,
        name: "My BlackBox",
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
    if (publicKey && !peers.find(p => p.id === myPeerId)) {
      registerSelf.mutate();
    }
  }, [publicKey, myPeerId, peers]);

  const connectedPeers = peers.filter(p => p.status === 'online');
  const selectedPeerData = peers.find(p => p.id === selectedPeer);

  return (
    <div className="flex h-screen bg-cyber-dark overflow-hidden relative">
      {/* Grid pattern background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{
             backgroundImage: `
               linear-gradient(rgba(0, 255, 65, 0.1) 1px, transparent 1px),
               linear-gradient(90deg, rgba(0, 255, 65, 0.1) 1px, transparent 1px)
             `,
             backgroundSize: '20px 20px'
           }} 
      />

      {/* Sidebar */}
      <div className="w-80 bg-black/40 backdrop-blur-sm border-r border-cyber-green/20 flex flex-col relative z-10">
        {/* Header */}
        <div className="p-4 border-b border-cyber-green/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-cyber-green" />
              <h1 className="text-xl font-bold text-cyber-green font-mono tracking-wider">
                CYPHERCHA<span className="animate-pulse">T</span>
              </h1>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowDiscovery(true)}
              className="text-cyber-green hover:bg-cyber-green/10 border border-cyber-green/30"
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
      <div className="flex-1 flex flex-col relative z-10">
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
        myPublicKey={publicKey || ""}
        addPeerKey={addPeerKey}
      />
    </div>
  );
}
