import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PeerSearch } from "@/components/peer-search";
import { ChatWindow } from "@/components/chat-window";
import { PeerDiscovery } from "@/components/peer-discovery";
import { ConnectionStatus } from "@/components/connection-status";
import { AccountSetup } from "@/components/account-setup";
import { useWebSocket } from "@/hooks/use-websocket";
import { useEncryption } from "@/hooks/use-encryption";
import { Shield, Plus, Settings, Download, Mail, User, Copy, Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import type { Peer } from "@shared/schema";
import { exportIdentity, type IdentityExport } from "@/lib/crypto";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Home() {
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);
  const [showDiscovery, setShowDiscovery] = useState(false);
  const [copiedPeerId, setCopiedPeerId] = useState(false);
  const [myName, setMyName] = useState(() => {
    // Migrate old cypherChat_ data to dawnChat_
    const oldName = localStorage.getItem('cypherChat_myName');
    if (oldName && !localStorage.getItem('dawnChat_myName')) {
      localStorage.setItem('dawnChat_myName', oldName);
      localStorage.removeItem('cypherChat_myName');
    }
    return localStorage.getItem('dawnChat_myName') || "";
  });
  const [myEmail, setMyEmail] = useState(() => {
    const oldEmail = localStorage.getItem('cypherChat_email');
    if (oldEmail && !localStorage.getItem('dawnChat_email')) {
      localStorage.setItem('dawnChat_email', oldEmail);
      localStorage.removeItem('cypherChat_email');
    }
    return localStorage.getItem('dawnChat_email') || "";
  });
  const [showAccountSetup, setShowAccountSetup] = useState(!myName);
  const [myPeerId, setMyPeerId] = useState(() => {
    // Migrate old peerId
    const oldPeerId = localStorage.getItem('cypherChat_peerId');
    if (oldPeerId && !localStorage.getItem('dawnChat_peerId')) {
      localStorage.setItem('dawnChat_peerId', oldPeerId);
      localStorage.removeItem('cypherChat_peerId');
    }
    
    const stored = localStorage.getItem('dawnChat_peerId');
    if (stored) return stored;
    const newId = "peer-" + crypto.randomUUID();
    localStorage.setItem('dawnChat_peerId', newId);
    return newId;
  });
  const { toast } = useToast();

  const { publicKey, privateKey, addPeerKey, encrypt, decrypt, hasKeyForPeer, isReady, setKeys } = useEncryption();

  const { data: peers = [] } = useQuery<Peer[]>({
    queryKey: ['/api/peers'],
  });

  const { data: selectedPeerData } = useQuery<Peer | undefined>({
    queryKey: ['/api/peers', selectedPeer],
    queryFn: async () => {
      if (!selectedPeer) return undefined;
      const response = await fetch(`/api/peers/${selectedPeer}`);
      if (!response.ok) return undefined;
      const peer = await response.json();
      
      if (peer && peer.publicKey && peer.id !== myPeerId) {
        await addPeerKey(peer.id, peer.publicKey);
      }
      
      return peer;
    },
    enabled: !!selectedPeer && isReady,
  });

  // Handle new messages by auto-selecting the sender's chat
  const handleNewMessage = useCallback((senderId: string) => {
    // Only auto-select if no chat is currently selected
    if (!selectedPeer) {
      setSelectedPeer(senderId);
    }
  }, [selectedPeer]);

  const { isConnected, sendMessage } = useWebSocket(myPeerId, handleNewMessage);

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

  // Re-derive keys for existing peers whenever peer list updates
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
  }, [peers, isReady, myPeerId]);

  // Separate effect for self-registration (runs only once when conditions are met)
  useEffect(() => {
    if (publicKey && myName && !registerSelf.isSuccess && !registerSelf.isPending) {
      const selfExists = peers.find(p => p.id === myPeerId);
      if (!selfExists) {
        registerSelf.mutate();
      }
    }
  }, [publicKey, myName, myPeerId]);

  const handleAccountComplete = (name: string, email?: string) => {
    setMyName(name);
    localStorage.setItem('dawnChat_myName', name);
    if (email) {
      setMyEmail(email);
      localStorage.setItem('dawnChat_email', email);
    }
    setShowAccountSetup(false);
  };

  const handleIdentityImport = async (identity: IdentityExport) => {
    setMyPeerId(identity.peerId);
    localStorage.setItem('dawnChat_peerId', identity.peerId);
    
    setMyName(identity.name);
    localStorage.setItem('dawnChat_myName', identity.name);
    
    if (identity.email) {
      setMyEmail(identity.email);
      localStorage.setItem('dawnChat_email', identity.email);
    }
    
    await setKeys(identity.publicKey, identity.privateKey, identity.sharedKeys);
    setShowAccountSetup(false);
  };

  const handleExportIdentity = () => {
    if (!publicKey || !privateKey) return;
    
    const sharedKeysData = localStorage.getItem('dawnChat_sharedKeys');
    const sharedKeys = sharedKeysData ? JSON.parse(sharedKeysData) : undefined;
    
    const exportData = exportIdentity(
      myPeerId,
      myName,
      publicKey,
      privateKey,
      myEmail || undefined,
      sharedKeys
    );
    
    const blob = new Blob([exportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dawn-chat-identity-${myName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyPeerId = async () => {
    await navigator.clipboard.writeText(myPeerId);
    setCopiedPeerId(true);
    setTimeout(() => setCopiedPeerId(false), 2000);
    toast({
      title: "Peer ID copied",
      description: "Your peer ID has been copied to clipboard",
    });
  };

  const handleCopyShareInfo = async () => {
    const shareText = `Connect with me on Dawn Chat!\n\nUsername: ${myName}\nPeer ID: ${myPeerId}`;
    await navigator.clipboard.writeText(shareText);
    toast({
      title: "Connection info copied",
      description: "Share this with others to connect securely",
    });
  };

  if (showAccountSetup) {
    return (
      <AccountSetup
        onComplete={handleAccountComplete}
        onImport={handleIdentityImport}
        myPeerId={myPeerId}
        publicKey={publicKey || ""}
        privateKey={privateKey || ""}
      />
    );
  }

  const connectedPeers = peers.filter(p => p.status === 'online');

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
                Dawn Chat
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowDiscovery(true)}
                data-testid="button-add-peer"
              >
                <Plus className="w-5 h-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    data-testid="button-settings"
                  >
                    <Settings className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleExportIdentity} data-testid="menu-export">
                    <Download className="w-4 h-4 mr-2" />
                    Export Identity
                  </DropdownMenuItem>
                  {myEmail && (
                    <DropdownMenuItem disabled>
                      <Mail className="w-4 h-4 mr-2" />
                      {myEmail}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* User Profile */}
          <div className="mb-3 p-3 bg-sidebar-accent/50 rounded-lg border border-sidebar-border">
            <div className="flex items-center gap-3 mb-2">
              <Avatar className="h-10 w-10 border border-sidebar-border">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {myName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <User className="w-3 h-3 text-muted-foreground" />
                  <p className="text-sm font-semibold text-sidebar-foreground truncate" data-testid="text-username">
                    {myName}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <p className="text-xs text-muted-foreground font-mono truncate flex-1" data-testid="text-peer-id">
                    {myPeerId}
                  </p>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleCopyPeerId}
                    className="h-6 w-6"
                    data-testid="button-copy-peer-id"
                  >
                    {copiedPeerId ? (
                      <Check className="w-3 h-3 text-primary" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyShareInfo}
              className="w-full"
              data-testid="button-share-info"
            >
              <Share2 className="w-3 h-3 mr-2" />
              Share Connection Info
            </Button>
          </div>

          <ConnectionStatus connectedCount={connectedPeers.length} />
        </div>

        {/* Peer Search */}
        <PeerSearch
          selectedPeerId={selectedPeer}
          onSelectPeer={setSelectedPeer}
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
          hasKeyForPeer={hasKeyForPeer}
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
