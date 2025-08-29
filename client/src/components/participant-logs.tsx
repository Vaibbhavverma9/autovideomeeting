import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText } from "lucide-react";
import type { Participant } from "@shared/schema";

interface ParticipantLogsProps {
  participant: Participant;
  isOpen: boolean;
  onClose: () => void;
}

export default function ParticipantLogs({
  participant,
  isOpen,
  onClose,
}: ParticipantLogsProps) {
  const logs = participant.logs || [];

  const formatTime = (timestamp: Date | string) => {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const getLogBackground = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-50';
      case 'error':
        return 'bg-red-50';
      case 'warning':
        return 'bg-yellow-50';
      default:
        return 'bg-blue-50';
    }
  };

  const getLogDotColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      case 'warning':
        return 'bg-yellow-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh]" data-testid="modal-participant-logs">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileText className="mr-2" size={20} />
            Automation Logs - {participant.name}
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 max-h-96">
          <div className="space-y-3 pr-4">
            {logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FileText className="mx-auto mb-2" size={48} />
                <div className="text-lg font-medium">No logs available</div>
                <div className="text-sm">Logs will appear here during automation</div>
              </div>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  className={`flex items-start space-x-3 p-3 rounded-lg ${getLogBackground(log.type)}`}
                  data-testid={`log-entry-${index}`}
                >
                  <div className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 ${getLogDotColor(log.type)}`} />
                  <div className="flex-1">
                    <p className="text-sm text-gray-800">{log.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{formatTime(log.timestamp)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
