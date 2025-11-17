import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*', // In production, specify your frontend URL
  },
})
export class LecturesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LecturesGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Broadcast lecture status update to all clients watching this lecture
   */
  broadcastStatusUpdate(lectureId: string, status: string, progress?: number) {
    this.server.to(`lecture:${lectureId}`).emit('lecture.status_changed', {
      lectureId,
      status,
      progress,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Broadcasted status update for ${lectureId}: ${status}`);
  }

  /**
   * Notify when artifact (PDF) is ready
   */
  broadcastArtifactReady(lectureId: string, artifactKind: string, url: string) {
    this.server.to(`lecture:${lectureId}`).emit('lecture.artifact_ready', {
      lectureId,
      artifactKind,
      url,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Broadcasted artifact ready for ${lectureId}: ${artifactKind}`);
  }

  /**
   * Allow clients to subscribe to lecture updates
   */
  @SubscribeMessage('subscribe')
  subscribeToLecture(client: Socket, lectureId: string) {
    client.join(`lecture:${lectureId}`);
    this.logger.log(`Client ${client.id} subscribed to lecture:${lectureId}`);
  }
}

