import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ParticipantLogs from "./participant-logs";
import { 
  ChevronDown, 
  ChevronRight, 
  CheckCircle, 
  Loader2, 
  XCircle, 
  Clock, 
  RotateCcw, 
  FileText 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Participant } from "@shared/schema";

interface ParticipantListProps {
  participants: Participant[];
  isLoading: boolean;
  onUpdate: () => void;
}

export default function ParticipantList({ 
  participants, 
  isLoading, 
  onUpdate 
}: ParticipantListProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const { toast } = useToast();

  // Retry participant mutation
  const retryParticipantMutation = useMutation({
    mutationFn: async (participantId: string) => {
      const response = await apiRequest('POST', `/api/participants/${participantId}/retry`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Retry Started",
        description: "Participant automation has been restarted.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
      onUpdate();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to retry participant: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const toggleExpanded = (participantId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(participantId)) {
      newExpanded.delete(participantId);
    } else {
      newExpanded.add(participantId);
    }
    setExpandedRows(newExpanded);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="text-green-500" size={12} />;
      case 'connecting':
        return <Loader2 className="text-zoom-blue animate-spin" size={12} />;
      case 'failed':
        return <XCircle className="text-red-500" size={12} />;
      default:
        return <Clock className="text-gray-400" size={12} />;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    switch (status) {
      case 'connected':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'connecting':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  const getLatestAction = (participant: Participant) => {
    if (participant.errorMessage) {
      return `Error - ${participant.errorMessage}`;
    }
    
    const logs = participant.logs || [];
    if (logs.length > 0) {
      return logs[logs.length - 1].message;
    }
    
    switch (participant.status) {
      case 'connected':
        return 'Successfully joined the meeting';
      case 'connecting':
        return 'Joining meeting...';
      case 'failed':
        return 'Failed to join meeting';
      default:
        return 'Waiting to start...';
    }
  };

  const formatTime = (timestamp: Date | string) => {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin" size={24} />
        <span className="ml-2">Loading participants...</span>
      </div>
    );
  }

  if (participants.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <div className="text-lg font-medium">No participants added yet</div>
        <div className="text-sm">Add participants to get started with automation</div>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y divide-gray-200">
        {participants.map((participant) => {
          const isExpanded = expandedRows.has(participant.id);
          const logs = participant.logs || [];
          
          return (
            <div key={participant.id} className="participant-row" data-testid={`row-participant-${participant.id}`}>
              {/* Main Row */}
              <div className="flex items-center space-x-4 p-4 hover:bg-gray-50 transition-colors">
                {/* Expand/Collapse Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-shrink-0 p-1 hover:bg-gray-200 rounded"
                  onClick={() => toggleExpanded(participant.id)}
                  data-testid={`button-expand-${participant.id}`}
                >
                  {isExpanded ? (
                    <ChevronDown className="text-gray-400" size={16} />
                  ) : (
                    <ChevronRight className="text-gray-400" size={16} />
                  )}
                </Button>

                {/* Avatar with Status Dot */}
                <div className="relative flex-shrink-0">
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${participant.name}`}
                    alt={participant.name}
                    className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                    data-testid={`img-avatar-${participant.id}`}
                  />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full border-2 border-white flex items-center justify-center">
                    {getStatusIcon(participant.status)}
                  </div>
                </div>

                {/* Name and Status */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900 truncate" data-testid={`text-name-${participant.id}`}>
                      {participant.name}
                    </h4>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusBadge(participant.status)} data-testid={`badge-status-${participant.id}`}>
                        {participant.status === 'connecting' && <Loader2 className="mr-1 animate-spin" size={10} />}
                        {participant.status.charAt(0).toUpperCase() + participant.status.slice(1)}
                      </Badge>
                      {participant.status === 'failed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-1 text-zoom-blue hover:text-blue-800"
                          onClick={() => retryParticipantMutation.mutate(participant.id)}
                          disabled={retryParticipantMutation.isPending}
                          data-testid={`button-retry-${participant.id}`}
                        >
                          <RotateCcw size={12} />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 text-gray-400 hover:text-gray-600"
                        onClick={() => setSelectedParticipant(participant)}
                        data-testid={`button-logs-${participant.id}`}
                      >
                        <FileText size={12} />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-1">
                    <p className={`text-xs truncate ${
                      participant.status === 'failed' ? 'text-red-600' : 'text-gray-500'
                    }`} data-testid={`text-latest-${participant.id}`}>
                      {getLatestAction(participant)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Expandable Logs Section */}
              {isExpanded && (
                <div className="border-t bg-gray-50 p-4" data-testid={`logs-expanded-${participant.id}`}>
                  <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                    <FileText className="mr-2" size={16} />
                    Live Automation Steps
                  </h4>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {logs.length === 0 ? (
                      <div className="text-sm text-gray-500 italic">No logs available yet</div>
                    ) : (
                      logs.map((log, index) => (
                        <div key={index} className="flex items-start space-x-3 p-2 rounded text-sm">
                          <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${getLogDotColor(log.type)}`} />
                          <div className="flex-1">
                            <p className="text-gray-800">{log.message}</p>
                            <p className="text-xs text-gray-500 mt-1">{formatTime(log.timestamp)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Logs Modal */}
      {selectedParticipant && (
        <ParticipantLogs
          participant={selectedParticipant}
          isOpen={!!selectedParticipant}
          onClose={() => setSelectedParticipant(null)}
        />
      )}
    </>
  );
}
