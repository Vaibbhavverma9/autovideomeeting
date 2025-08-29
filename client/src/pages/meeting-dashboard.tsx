import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import MeetingConfig from "@/components/meeting-config";
import ParticipantDashboard from "@/components/participant-dashboard";
import { Video, Settings, CheckCircle } from "lucide-react";
import type { Meeting, Participant } from "@shared/schema";

export default function MeetingDashboard() {
  const [currentMeetingId, setCurrentMeetingId] = useState<string | null>(null);
  const { toast } = useToast();

  // WebSocket connection for real-time updates
  const { isConnected } = useWebSocket(currentMeetingId);

  // Query for participants
  const { data: participants = [], isLoading: participantsLoading } = useQuery<Participant[]>({
    queryKey: ['/api/meetings', currentMeetingId, 'participants'],
    enabled: !!currentMeetingId,
    refetchInterval: 5000, // Fallback polling
  });

  // Query for meeting details
  const { data: meeting } = useQuery<Meeting>({
    queryKey: ['/api/meetings', currentMeetingId],
    enabled: !!currentMeetingId,
  });

  // Create meeting mutation
  const createMeetingMutation = useMutation({
    mutationFn: async (data: { meetingId: string; password?: string }) => {
      const response = await apiRequest('POST', '/api/meetings', data);
      return response.json();
    },
    onSuccess: (meeting: Meeting) => {
      setCurrentMeetingId(meeting.id);
      queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
      toast({
        title: "Meeting Created",
        description: `Meeting ${meeting.meetingId} is ready for participants.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create meeting: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Add participants mutation
  const addParticipantsMutation = useMutation({
    mutationFn: async (data: { meetingId: string; participantNames: string[] }) => {
      const response = await apiRequest('POST', `/api/meetings/${data.meetingId}/participants`, {
        participantNames: data.participantNames
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/meetings', currentMeetingId, 'participants'] });
      toast({
        title: "Participants Added",
        description: "Participants have been added to the meeting.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add participants: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Start automation mutation
  const startAutomationMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      const response = await apiRequest('POST', `/api/meetings/${meetingId}/start-automation`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Automation Started",
        description: "Participants are now joining the meeting automatically.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to start automation: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Stop automation mutation
  const stopAutomationMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      const response = await apiRequest('POST', `/api/meetings/${meetingId}/stop-automation`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Automation Stopped",
        description: "All automation processes have been stopped.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error", 
        description: `Failed to stop automation: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleCreateMeeting = (meetingId: string, password?: string) => {
    createMeetingMutation.mutate({ meetingId, password });
  };

  const handleAddParticipants = (participantNames: string[]) => {
    if (!currentMeetingId) return;
    addParticipantsMutation.mutate({ meetingId: currentMeetingId, participantNames });
  };

  const handleStartAutomation = () => {
    if (!currentMeetingId) return;
    startAutomationMutation.mutate(currentMeetingId);
  };

  const handleStopAutomation = () => {
    if (!currentMeetingId) return;
    stopAutomationMutation.mutate(currentMeetingId);
  };

  // Calculate stats
  const stats = {
    total: participants.length,
    connected: participants.filter(p => p.status === 'connected').length,
    connecting: participants.filter(p => p.status === 'connecting').length,
    failed: participants.filter(p => p.status === 'failed').length,
    pending: participants.filter(p => p.status === 'pending').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-8 h-8 bg-zoom-blue rounded-lg">
                <Video className="text-white" size={18} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Zoom Meeting Automation Tool</h1>
                <p className="text-sm text-gray-500">Automate participant joining for large meetings</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`} />
                <span>{isConnected ? 'Server Online' : 'Server Offline'}</span>
              </div>
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100" data-testid="button-settings">
                <Settings size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column - Meeting Configuration */}
          <div className="lg:col-span-4">
            <MeetingConfig
              onCreateMeeting={handleCreateMeeting}
              onAddParticipants={handleAddParticipants}
              onStartAutomation={handleStartAutomation}
              onStopAutomation={handleStopAutomation}
              isCreating={createMeetingMutation.isPending}
              isAddingParticipants={addParticipantsMutation.isPending}
              isStarting={startAutomationMutation.isPending}
              isStopping={stopAutomationMutation.isPending}
              hasMeeting={!!currentMeetingId}
              hasParticipants={participants.length > 0}
              stats={stats}
              participantCount={participants.length}
            />
          </div>

          {/* Right Column - Participant Dashboard */}
          <div className="lg:col-span-8">
            <ParticipantDashboard
              participants={participants}
              isLoading={participantsLoading}
              stats={stats}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
