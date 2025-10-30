import { Shield, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function EncryptionBadge() {
  return (
    <Badge 
      variant="outline" 
      className="bg-primary/10 text-primary border-primary/30 text-xs gap-1.5"
      data-testid="badge-encryption"
    >
      <Lock className="w-3 h-3" />
      Encrypted
      <Shield className="w-3 h-3" />
    </Badge>
  );
}
