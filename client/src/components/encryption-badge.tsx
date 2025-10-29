import { Shield, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function EncryptionBadge() {
  return (
    <Badge 
      variant="outline" 
      className="bg-cyber-green/10 text-cyber-green border-cyber-green/30 font-mono text-xs gap-1.5"
      data-testid="badge-encryption"
    >
      <Lock className="w-3 h-3" />
      E2E Encrypted
      <Shield className="w-3 h-3" />
    </Badge>
  );
}
