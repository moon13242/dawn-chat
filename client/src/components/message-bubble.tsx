import { cn } from "@/lib/utils";
import { Check, CheckCheck, Lock } from "lucide-react";
import { format } from "date-fns";
import type { Message } from "@shared/schema";

interface MessageBubbleProps {
  message: Message;
  decryptedContent?: string;
  isOwn: boolean;
  showTimestamp: boolean;
}

export function MessageBubble({ message, decryptedContent, isOwn, showTimestamp }: MessageBubbleProps) {
  const displayContent = decryptedContent || message.content;
    
  return (
    <div
      className={cn(
        "flex flex-col",
        isOwn ? "items-end" : "items-start"
      )}
      data-testid={`message-${message.id}`}
    >
      <div
        className={cn(
          "max-w-lg px-4 py-3 rounded-2xl relative group",
          isOwn
            ? "bg-primary/10 border border-primary/30 text-foreground"
            : "bg-muted border border-border text-foreground"
        )}
      >
        <p className="text-sm break-words">{displayContent}</p>
        
        {message.encrypted && (
          <Lock className="absolute -top-1 -right-1 w-3 h-3 text-primary opacity-50" />
        )}
      </div>

      {showTimestamp && (
        <div className={cn(
          "flex items-center gap-1.5 mt-1 px-2",
          isOwn ? "flex-row-reverse" : "flex-row"
        )}>
          <span className="text-xs text-muted-foreground font-mono">
            {message.timestamp ? format(new Date(message.timestamp), 'HH:mm') : 'now'}
          </span>
          {isOwn && (
            <div className="text-primary/60">
              {message.status === 'delivered' ? (
                <CheckCheck className="w-3 h-3" />
              ) : (
                <Check className="w-3 h-3" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
