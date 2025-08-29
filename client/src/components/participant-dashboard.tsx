import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ParticipantList from "./participant-list";
import { Gauge, Clock, Download } from "lucide-react";
import type { Participant } from "@shared/schema";

interface ParticipantDashboardProps {
  participants: Participant[];
  isLoading: boolean;
  stats: {
    total: number;
    connected: number;
    connecting: number;
    failed: number;
    pending: number;
  };
}

export default function ParticipantDashboard({
  participants,
  isLoading,
  stats,
}: ParticipantDashboardProps) {
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Update last update timestamp
  const updateTimestamp = () => {
    setLastUpdate(new Date());
  };

  const getTimeSinceUpdate = () => {
    const diff = Math.floor((Date.now() - lastUpdate.getTime()) / 1000);
    if (diff < 60) return `${diff} seconds ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
    return `${Math.floor(diff / 3600)} hours ago`;
  };

  const successRate = stats.total > 0 ? ((stats.connected / stats.total) * 100).toFixed(1) : '0.0';

  return (
    <Card className="h-full">
      {/* Dashboard Header */}
      <CardHeader className="border-b border-gray-200">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <Gauge className="mr-2 text-zoom-blue" size={20} />
            Participant Dashboard
          </CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Clock size={14} />
              <span>Last updated: <span data-testid="text-last-update">{getTimeSinceUpdate()}</span></span>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="p-2"
              data-testid="button-download-logs"
            >
              <Download size={16} />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Participant List */}
      <CardContent className="p-0">
        <ParticipantList 
          participants={participants} 
          isLoading={isLoading}
          onUpdate={updateTimestamp}
        />
      </CardContent>

      {/* Dashboard Footer */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <span data-testid="text-total-participants">Total: {stats.total} participants</span>
            <span>•</span>
            <span data-testid="text-success-rate">Success Rate: {successRate}%</span>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-sm text-zoom-blue hover:text-blue-700"
              data-testid="button-export-logs"
            >
              Export Logs
            </Button>
            <span className="text-gray-300">|</span>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-sm text-zoom-blue hover:text-blue-700"
              data-testid="button-retry-failed"
            >
              Retry Failed
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
