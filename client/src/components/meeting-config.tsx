import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Video, Users, Play, Square, RotateCcw, Eye, EyeOff, Loader2, Upload } from "lucide-react";

const meetingSchema = z.object({
  meetingId: z.string().min(1, "Meeting ID is required"),
  password: z.string().optional(),
});

const participantsSchema = z.object({
  participantNames: z.string().min(1, "At least one participant is required"),
});

type MeetingFormData = z.infer<typeof meetingSchema>;
type ParticipantsFormData = z.infer<typeof participantsSchema>;

interface MeetingConfigProps {
  onCreateMeeting: (meetingId: string, password?: string) => void;
  onAddParticipants: (participantNames: string[]) => void;
  onStartAutomation: () => void;
  onStopAutomation: () => void;
  isCreating: boolean;
  isAddingParticipants: boolean;
  isStarting: boolean;
  isStopping: boolean;
  hasMeeting: boolean;
  hasParticipants: boolean;
  stats: {
    total: number;
    connected: number;
    connecting: number;
    failed: number;
    pending: number;
  };
  participantCount: number;
}

export default function MeetingConfig({
  onCreateMeeting,
  onAddParticipants,
  onStartAutomation,
  onStopAutomation,
  isCreating,
  isAddingParticipants,
  isStarting,
  isStopping,
  hasMeeting,
  hasParticipants,
  stats,
  participantCount,
}: MeetingConfigProps) {
  const [showPassword, setShowPassword] = useState(false);

  const meetingForm = useForm<MeetingFormData>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      meetingId: "",
      password: "",
    },
  });

  const participantsForm = useForm<ParticipantsFormData>({
    resolver: zodResolver(participantsSchema),
    defaultValues: {
      participantNames: "",
    },
  });

  const handleMeetingSubmit = (data: MeetingFormData) => {
    onCreateMeeting(data.meetingId, data.password || undefined);
  };

  const handleParticipantsSubmit = (data: ParticipantsFormData) => {
    const names = data.participantNames
      .split('\n')
      .map(name => name.trim())
      .filter(name => name.length > 0);
    onAddParticipants(names);
  };

  const participantNames = participantsForm.watch("participantNames");
  const currentParticipantCount = participantNames
    ? participantNames.split('\n').filter(name => name.trim().length > 0).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Meeting Details Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <Video className="mr-2 text-zoom-blue" size={20} />
            Meeting Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={meetingForm.handleSubmit(handleMeetingSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="meetingId">Meeting ID</Label>
              <Input
                id="meetingId"
                placeholder="Enter Zoom Meeting ID (e.g., 123 456 7890)"
                {...meetingForm.register("meetingId")}
                disabled={hasMeeting}
                data-testid="input-meeting-id"
              />
              {meetingForm.formState.errors.meetingId && (
                <p className="text-sm text-red-600 mt-1">
                  {meetingForm.formState.errors.meetingId.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="password">Password (Optional)</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Meeting password"
                  {...meetingForm.register("password")}
                  disabled={hasMeeting}
                  data-testid="input-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </Button>
              </div>
            </div>

            {!hasMeeting && (
              <Button
                type="submit"
                className="w-full bg-zoom-blue hover:bg-blue-700"
                disabled={isCreating}
                data-testid="button-create-meeting"
              >
                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Meeting
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Participants Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <Users className="mr-2 text-zoom-blue" size={20} />
            Participants
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={participantsForm.handleSubmit(handleParticipantsSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="participantNames">Participant Names</Label>
              <Textarea
                id="participantNames"
                rows={8}
                placeholder="Enter participant names (one per line)&#10;John Doe&#10;Jane Smith&#10;Bob Johnson"
                className="resize-none font-mono text-sm"
                {...participantsForm.register("participantNames")}
                disabled={!hasMeeting}
                data-testid="textarea-participants"
              />
              <div className="flex justify-between items-center mt-2">
                <div className="text-xs text-gray-500">
                  Count: {hasMeeting ? participantCount : currentParticipantCount} people
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-zoom-blue hover:text-blue-700"
                  disabled={!hasMeeting}
                  data-testid="button-import-csv"
                >
                  <Upload className="mr-1" size={12} />
                  Import CSV
                </Button>
              </div>
              {participantsForm.formState.errors.participantNames && (
                <p className="text-sm text-red-600 mt-1">
                  {participantsForm.formState.errors.participantNames.message}
                </p>
              )}
            </div>

            {hasMeeting && !hasParticipants && (
              <Button
                type="submit"
                className="w-full bg-zoom-blue hover:bg-blue-700"
                disabled={isAddingParticipants}
                data-testid="button-add-participants"
              >
                {isAddingParticipants && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Participants
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Action Controls */}
      {hasParticipants && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Play className="mr-2 text-zoom-blue" size={20} />
              Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              onClick={onStartAutomation}
              className="w-full bg-zoom-blue hover:bg-blue-700"
              disabled={isStarting}
              data-testid="button-start-automation"
            >
              {isStarting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2" size={16} />
              )}
              Start Automation
            </Button>

            <Button
              onClick={onStopAutomation}
              variant="destructive"
              className="w-full"
              disabled={isStopping}
              data-testid="button-stop-automation"
            >
              {isStopping ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Square className="mr-2" size={16} />
              )}
              Stop All
            </Button>

            <Button
              variant="secondary"
              className="w-full"
              data-testid="button-reset-all"
            >
              <RotateCcw className="mr-2" size={16} />
              Reset All
            </Button>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-3 mt-6 pt-4 border-t border-gray-200">
              <div className="text-center">
                <div className="text-xl font-bold text-green-600" data-testid="stat-connected">{stats.connected}</div>
                <div className="text-xs text-gray-500">Connected</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-zoom-blue" data-testid="stat-connecting">{stats.connecting}</div>
                <div className="text-xs text-gray-500">Connecting</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-red-600" data-testid="stat-failed">{stats.failed}</div>
                <div className="text-xs text-gray-500">Failed</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
