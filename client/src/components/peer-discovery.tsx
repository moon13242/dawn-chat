import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, Scan, UserPlus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PeerConnectionData } from "@shared/schema";

interface PeerDiscoveryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  myPeerId: string;
  myName: string;
  myPublicKey: string;
  addPeerKey: (peerId: string, publicKey: string) => Promise<void>;
}

export function PeerDiscovery({ open, onOpenChange, myPeerId, myName, myPublicKey, addPeerKey }: PeerDiscoveryProps) {
  const [copied, setCopied] = useState(false);
  const [peerCode, setPeerCode] = useState("");
  const { toast } = useToast();

  const myPeerData: PeerConnectionData = {
    id: myPeerId,
    name: myName,
    publicKey: myPublicKey,
  };

  const connectionString = JSON.stringify(myPeerData);

  const addPeer = useMutation({
    mutationFn: async (data: PeerConnectionData) => {
      // Add peer to storage
      const result = await apiRequest('POST', '/api/peers', {
        id: data.id,
        name: data.name,
        publicKey: data.publicKey,
        status: 'offline',
      });
      
      // Derive shared encryption key
      await addPeerKey(data.id, data.publicKey);
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/peers'] });
      toast({
        title: "Peer added successfully",
        description: "Encryption keys exchanged. You can now send encrypted messages.",
      });
      setPeerCode("");
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Failed to add peer",
        description: "Invalid connection code or peer already exists",
        variant: "destructive",
      });
    },
  });

  const handleCopy = async () => {
    await navigator.clipboard.writeText(connectionString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied to clipboard",
      description: "Share this code with your peer",
    });
  };

  const handleAddPeer = () => {
    try {
      const data = JSON.parse(peerCode) as PeerConnectionData;
      addPeer.mutate(data);
    } catch {
      toast({
        title: "Invalid code",
        description: "Please enter a valid peer connection code",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-popover border-popover-border text-popover-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground text-xl">
            Peer Connection
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Share your QR code or add a peer manually
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="share" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger 
              value="share" 
              data-testid="tab-share"
            >
              <Scan className="w-4 h-4 mr-2" />
              Share
            </TabsTrigger>
            <TabsTrigger 
              value="add"
              data-testid="tab-add"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Add
            </TabsTrigger>
          </TabsList>

          <TabsContent value="share" className="space-y-4 mt-4">
            <div className="flex justify-center p-6 bg-white rounded-lg">
              <QRCodeSVG
                value={connectionString}
                size={200}
                level="H"
                includeMargin={true}
                data-testid="qr-code"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-muted-foreground text-xs">
                Connection Code
              </Label>
              <div className="flex gap-2">
                <Input
                  value={connectionString}
                  readOnly
                  className="font-mono text-xs"
                  data-testid="input-connection-code"
                />
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  size="icon"
                  data-testid="button-copy-code"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="add" className="space-y-4 mt-4">
            <div className="space-y-3">
              <Label>
                Peer Connection Code
              </Label>
              <Input
                placeholder="Paste connection code here..."
                value={peerCode}
                onChange={(e) => setPeerCode(e.target.value)}
                className="font-mono"
                data-testid="input-peer-code"
              />
            </div>

            <Button
              onClick={handleAddPeer}
              disabled={!peerCode.trim() || addPeer.isPending}
              className="w-full"
              data-testid="button-add-peer-submit"
            >
              {addPeer.isPending ? "Adding..." : "Add Peer"}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Scan the QR code or paste the connection code from your peer
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
